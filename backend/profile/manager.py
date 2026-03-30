"""In-memory profile store with interaction-driven updates."""

from __future__ import annotations

import copy
import json
from pathlib import Path

from backend.config import settings


# Interaction weights: how much each action type affects the profile
ACTION_WEIGHTS = {
    "click": 0.1,
    "favorite": 0.3,
    "add_to_cart": 0.5,
}

MAX_RECENT = 10  # max items in short_term lists


def _empty_profile(user_id: str) -> dict:
    """Return a neutral cold-start profile."""
    return {
        "id": user_id,
        "name": "Новый пользователь",
        "role": "Неизвестно",
        "department": "Неизвестно",
        "short_term": {
            "recent_queries": [],
            "recent_categories": [],
            "recent_brands": [],
        },
        "long_term": {
            "preferred_categories": {},
            "preferred_brands": {},
            "price_sensitivity": 0.5,
            "quality_preference": 0.5,
        },
        "confidence": 0.0,
    }


class ProfileManager:
    """In-memory user profile store loaded from users.json."""

    def __init__(self, users_path: Path | None = None) -> None:
        self._profiles: dict[str, dict] = {}
        path = users_path or (settings.DATA_DIR / "users.json")
        self._load(path)

    def _load(self, path: Path) -> None:
        if path.exists():
            with open(path, "r", encoding="utf-8") as f:
                users = json.load(f)
            for u in users:
                self._profiles[u["id"]] = copy.deepcopy(u)

    def list_users(self) -> list[dict]:
        """Return summary list of all known users."""
        return [
            {
                "id": p["id"],
                "name": p["name"],
                "role": p["role"],
                "department": p["department"],
            }
            for p in self._profiles.values()
        ]

    def get_profile(self, user_id: str) -> dict:
        """Return full profile for a user. Returns neutral profile for unknown users."""
        if user_id in self._profiles:
            return copy.deepcopy(self._profiles[user_id])
        return _empty_profile(user_id)

    def get_profile_response(self, user_id: str) -> dict:
        """Return profile shaped for the API response."""
        p = self.get_profile(user_id)
        return {
            "user_id": p["id"],
            "name": p["name"],
            "role": p["role"],
            "department": p["department"],
            "short_term": p.get("short_term", {}),
            "long_term": p.get("long_term", {}),
            "confidence": p.get("confidence", 0.0),
        }

    def update_from_interaction(
        self,
        user_id: str,
        product: dict,
        action: str,
        query: str,
    ) -> list[str]:
        """Update profile based on a user interaction. Returns list of updated signal names."""
        if user_id not in self._profiles:
            self._profiles[user_id] = _empty_profile(user_id)

        profile = self._profiles[user_id]
        weight = ACTION_WEIGHTS.get(action, 0.1)
        updated_signals: list[str] = []

        # --- Short-term updates ---
        st = profile.setdefault("short_term", {
            "recent_queries": [], "recent_categories": [], "recent_brands": []
        })

        # Update recent queries
        if query and query not in st["recent_queries"]:
            st["recent_queries"].insert(0, query)
            st["recent_queries"] = st["recent_queries"][:MAX_RECENT]
            updated_signals.append("recent_queries")

        # Update recent categories
        cat = product.get("category", "")
        if cat:
            if cat in st["recent_categories"]:
                st["recent_categories"].remove(cat)
            st["recent_categories"].insert(0, cat)
            st["recent_categories"] = st["recent_categories"][:MAX_RECENT]
            updated_signals.append("recent_categories")

        # Update recent brands
        brand = product.get("brand", "")
        if brand:
            if brand in st["recent_brands"]:
                st["recent_brands"].remove(brand)
            st["recent_brands"].insert(0, brand)
            st["recent_brands"] = st["recent_brands"][:MAX_RECENT]
            updated_signals.append("recent_brands")

        # --- Long-term updates ---
        lt = profile.setdefault("long_term", {
            "preferred_categories": {},
            "preferred_brands": {},
            "price_sensitivity": 0.5,
            "quality_preference": 0.5,
        })

        # Update preferred categories (exponential moving average style)
        if cat:
            current = lt["preferred_categories"].get(cat, 0.0)
            lt["preferred_categories"][cat] = min(1.0, current + weight * (1.0 - current))
            # Slight decay for other categories
            for other_cat in lt["preferred_categories"]:
                if other_cat != cat:
                    lt["preferred_categories"][other_cat] *= (1.0 - weight * 0.05)
            updated_signals.append("preferred_categories")

        # Update preferred brands
        if brand:
            current = lt["preferred_brands"].get(brand, 0.0)
            lt["preferred_brands"][brand] = min(1.0, current + weight * (1.0 - current))
            for other_brand in lt["preferred_brands"]:
                if other_brand != brand:
                    lt["preferred_brands"][other_brand] *= (1.0 - weight * 0.05)
            updated_signals.append("preferred_brands")

        # Adjust price sensitivity based on price of interacted product
        price = product.get("price", 0)
        if price > 0:
            if price < 15000:
                # Cheap products push sensitivity up
                lt["price_sensitivity"] = min(1.0, lt["price_sensitivity"] + weight * 0.05)
            elif price > 80000:
                # Expensive products push sensitivity down
                lt["price_sensitivity"] = max(0.0, lt["price_sensitivity"] - weight * 0.05)
            updated_signals.append("price_sensitivity")

        # Increase confidence with each interaction
        profile["confidence"] = min(1.0, profile.get("confidence", 0.0) + weight * 0.1)
        updated_signals.append("confidence")

        return list(set(updated_signals))

// === API Response Types ===

export interface HealthResponse {
  status: string;
  version: string;
}

export interface User {
  id: string;
  name: string;
  role: string;
  department: string;
}

export interface UsersResponse {
  users: User[];
}

export interface ShortTermSignals {
  recent_queries: string[];
  recent_categories: string[];
  recent_brands: string[];
}

export interface LongTermProfile {
  preferred_categories: Record<string, number>;
  preferred_brands: Record<string, number>;
  price_sensitivity: number;
  quality_preference: number;
}

export interface UserProfile {
  user_id: string;
  name: string;
  role: string;
  department: string;
  short_term: ShortTermSignals;
  long_term: LongTermProfile;
  confidence: number;
}

export type RankingMode = 'baseline' | 'hybrid' | 'personalized';

export interface ExplanationFactor {
  name: string;
  value: number;
  label: string;
}

export interface Explanation {
  factors: ExplanationFactor[];
  summary: string;
}

export interface SearchResult {
  id: string;
  name: string;
  category: string;
  brand: string;
  price: number;
  currency: string;
  description: string;
  specs: Record<string, string>;
  score: number;
  rank: number;
  explanation: Explanation;
}

export interface SearchResponse {
  query: string;
  mode: RankingMode;
  user_id: string;
  results: SearchResult[];
  total_found: number;
  timing_ms: number;
}

export interface Movement {
  product_id: string;
  product_name: string;
  baseline_rank: number;
  personalized_rank: number;
  delta: number;
  direction: 'up' | 'down' | 'same';
}

export interface CompareResponse {
  query: string;
  user_id: string;
  baseline: { results: SearchResult[] };
  personalized: { results: SearchResult[] };
  movements: Movement[];
  timing_ms: number;
}

export type InteractionAction = 'click' | 'favorite' | 'add_to_cart';

export interface InteractionRequest {
  user_id: string;
  product_id: string;
  action: InteractionAction;
  query: string;
}

export interface InteractionResponse {
  success: boolean;
  profile_updated: boolean;
  updated_signals: string[];
}

export interface Scenario {
  id: string;
  name: string;
  query: string;
  description: string;
  user_id: string;
}

export interface ScenariosResponse {
  scenarios: Scenario[];
}

export interface MetricSet {
  ndcg_10: number;
  mrr: number;
  precision_5: number;
  recall_10: number;
}

export interface ScenarioMetrics {
  scenario_id: string;
  query: string;
  metrics: {
    baseline: MetricSet;
    hybrid: MetricSet;
    personalized: MetricSet;
  };
  improvement: Record<string, number>;
}

export interface EvaluationResults {
  timestamp: string;
  scenarios: ScenarioMetrics[];
  summary: Record<string, number>;
}

export interface EvaluationRunResponse {
  status: string;
  artifact_path: string;
}

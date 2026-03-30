import type {
  HealthResponse,
  UsersResponse,
  UserProfile,
  SearchResponse,
  CompareResponse,
  InteractionResponse,
  InteractionAction,
  ScenariosResponse,
  EvaluationResults,
  EvaluationRunResponse,
  RankingMode,
} from '../types';

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => 'Unknown error');
    throw new ApiError(text || `HTTP ${res.status}`, res.status);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health(): Promise<HealthResponse> {
    return request<HealthResponse>('/api/health');
  },

  getUsers(): Promise<UsersResponse> {
    return request<UsersResponse>('/api/users');
  },

  getUserProfile(userId: string): Promise<UserProfile> {
    return request<UserProfile>(`/api/users/${encodeURIComponent(userId)}/profile`);
  },

  search(query: string, userId: string, mode: RankingMode, limit = 20): Promise<SearchResponse> {
    return request<SearchResponse>('/api/search', {
      method: 'POST',
      body: JSON.stringify({ query, user_id: userId, mode, limit }),
    });
  },

  compare(query: string, userId: string, limit = 20): Promise<CompareResponse> {
    return request<CompareResponse>('/api/search/compare', {
      method: 'POST',
      body: JSON.stringify({ query, user_id: userId, limit }),
    });
  },

  interact(
    userId: string,
    productId: string,
    action: InteractionAction,
    query: string
  ): Promise<InteractionResponse> {
    return request<InteractionResponse>('/api/interactions', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, product_id: productId, action, query }),
    });
  },

  getScenarios(): Promise<ScenariosResponse> {
    return request<ScenariosResponse>('/api/scenarios');
  },

  getEvaluationResults(): Promise<EvaluationResults> {
    return request<EvaluationResults>('/api/evaluation/results');
  },

  runEvaluation(): Promise<EvaluationRunResponse> {
    return request<EvaluationRunResponse>('/api/evaluation/run', {
      method: 'POST',
    });
  },
};

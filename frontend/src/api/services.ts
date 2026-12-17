import { apiClient } from './client';
import type {
  ActivityLog,
  AiFoodAnalysis,
  AnalyticsTrends,
  AuthUser,
  DashboardSummary,
  FitnessGoal,
  FoodLog,
  UserProfile,
  WeightEntry,
} from '../types';

export interface AuthResponse {
  jwt: string;
  refreshToken?: string;
  user: AuthUser;
}

export const authApi = {
  async login(identifier: string, password: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/local', { identifier, password });
    return data;
  },
  async register(username: string, email: string, password: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/local/register', {
      username,
      email,
      password,
    });
    return data;
  },
  async me(): Promise<AuthUser> {
    const { data } = await apiClient.get<AuthUser>('/users/me');
    return data;
  },
  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore logout network error when clearing client session
    }
  },
};

export const profileApi = {
  async getMe(): Promise<UserProfile | null> {
    const { data } = await apiClient.get<{ data: UserProfile | null }>('/user-profiles/me');
    return data.data;
  },
  async upsertMe(
    payload: Partial<UserProfile> & { recalculateTargets?: boolean; weeklyWorkoutTarget?: number }
  ): Promise<UserProfile> {
    const { data } = await apiClient.put<{ data: UserProfile }>('/user-profiles/me', payload);
    return data.data;
  },
};

export const foodApi = {
  async list(params?: { date?: string; pageSize?: number }): Promise<FoodLog[]> {
    const filters: Record<string, unknown> = {};
    if (params?.date) {
      filters.loggedAt = {
        $gte: `${params.date}T00:00:00.000Z`,
        $lte: `${params.date}T23:59:59.999Z`,
      };
    }
    const { data } = await apiClient.get<{ data: FoodLog[] }>('/food-logs', {
      params: {
        filters,
        sort: 'loggedAt:desc',
        pagination: { pageSize: params?.pageSize || 50 },
      },
    });
    return data.data;
  },
  async create(payload: Omit<FoodLog, 'documentId'>): Promise<FoodLog> {
    const { data } = await apiClient.post<{ data: FoodLog }>('/food-logs', { data: payload });
    return data.data;
  },
  async update(documentId: string, payload: Partial<Omit<FoodLog, 'documentId'>>): Promise<FoodLog> {
    const { data } = await apiClient.put<{ data: FoodLog }>(`/food-logs/${documentId}`, {
      data: payload,
    });
    return data.data;
  },
  async remove(documentId: string): Promise<void> {
    await apiClient.delete(`/food-logs/${documentId}`);
  },
};

export const activityApi = {
  async list(params?: { date?: string; pageSize?: number }): Promise<ActivityLog[]> {
    const filters: Record<string, unknown> = {};
    if (params?.date) {
      filters.loggedAt = {
        $gte: `${params.date}T00:00:00.000Z`,
        $lte: `${params.date}T23:59:59.999Z`,
      };
    }
    const { data } = await apiClient.get<{ data: ActivityLog[] }>('/activity-logs', {
      params: {
        filters,
        sort: 'loggedAt:desc',
        pagination: { pageSize: params?.pageSize || 50 },
      },
    });
    return data.data;
  },
  async create(payload: Omit<ActivityLog, 'documentId'>): Promise<ActivityLog> {
    const { data } = await apiClient.post<{ data: ActivityLog }>('/activity-logs', { data: payload });
    return data.data;
  },
  async update(
    documentId: string,
    payload: Partial<Omit<ActivityLog, 'documentId'>>
  ): Promise<ActivityLog> {
    const { data } = await apiClient.put<{ data: ActivityLog }>(`/activity-logs/${documentId}`, {
      data: payload,
    });
    return data.data;
  },
  async remove(documentId: string): Promise<void> {
    await apiClient.delete(`/activity-logs/${documentId}`);
  },
};

export const weightApi = {
  async list(pageSize = 30): Promise<WeightEntry[]> {
    const { data } = await apiClient.get<{ data: WeightEntry[] }>('/weight-histories', {
      params: {
        sort: 'recordedAt:desc',
        pagination: { pageSize },
      },
    });
    return data.data;
  },
  async create(payload: Omit<WeightEntry, 'documentId'>): Promise<WeightEntry> {
    const { data } = await apiClient.post<{ data: WeightEntry }>('/weight-histories', {
      data: payload,
    });
    return data.data;
  },
  async remove(documentId: string): Promise<void> {
    await apiClient.delete(`/weight-histories/${documentId}`);
  },
};

export const goalApi = {
  async getActive(): Promise<FitnessGoal | null> {
    const { data } = await apiClient.get<{ data: FitnessGoal[] }>('/fitness-goals', {
      params: { filters: { isActive: true }, pagination: { pageSize: 1 } },
    });
    return data.data[0] || null;
  },
};

export const nutritionAiApi = {
  async status(): Promise<{
    provider: string;
    model: string;
    configured: boolean;
    maxFileSizeBytes: number;
  }> {
    const { data } = await apiClient.get('/nutrition-ai/status');
    return data.data;
  },
  async analyzeFood(file: File, mealHint?: string): Promise<AiFoodAnalysis> {
    const formData = new FormData();
    formData.append('image', file);
    if (mealHint?.trim()) {
      formData.append('mealHint', mealHint.trim());
    }
    const { data } = await apiClient.post<{ data: AiFoodAnalysis }>(
      '/nutrition-ai/analyze-food',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return data.data;
  },
};

export const analyticsApi = {
  async summary(date?: string): Promise<DashboardSummary> {
    const { data } = await apiClient.get<{ data: DashboardSummary }>('/analytics/summary', {
      params: date ? { date } : undefined,
    });
    return data.data;
  },
  async trends(range: '7d' | '30d' = '7d'): Promise<AnalyticsTrends> {
    const { data } = await apiClient.get<{ data: AnalyticsTrends }>('/analytics/trends', {
      params: { range },
    });
    return data.data;
  },
};

// API Client for Family Care Platform

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Types
export interface User {
  id: string;
  email: string;
  role: 'elderly' | 'family' | 'caregiver';
  familyIds: string[];
}

export interface Profile {
  id: string;
  userId: string;
  fullName: string;
  dateOfBirth?: string;
  avatarUrl?: string;
  phone?: string;
  preferences: Record<string, any>;
}

export interface DailyRecord {
  id: string;
  userId: string;
  familyId: string;
  recordDate: string;
  moodScore: number;
  moodNotes?: string;
  activities?: Array<{
    type: string;
    duration: number;
    notes?: string;
  }>;
  photos?: string[];
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  notificationType: string;
  title: string;
  body: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AIInsight {
  id: string;
  userId: string;
  insightType: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  description: string;
  data?: Record<string, any>;
  isResolved: boolean;
  createdAt: string;
}

// API Client Class
export class ApiClient {
  private token: string | null = null;

  constructor() {
    // Try to load token from localStorage
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('auth_token');
    }
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
    }
  }

  clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Auth endpoints
  async register(data: {
    email: string;
    password: string;
    fullName: string;
    role: 'elderly' | 'family' | 'caregiver';
    dateOfBirth?: string;
  }) {
    const result = await this.request<{
      user: User;
      profile: Profile;
      token: string;
    }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    this.setToken(result.token);
    return result;
  }

  async login(email: string, password: string) {
    const result = await this.request<{
      user: User;
      profile: Profile;
      token: string;
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    this.setToken(result.token);
    return result;
  }

  async getMe() {
    return this.request<{ user: User; profile: Profile }>('/api/auth/me');
  }

  async updateProfile(updates: Partial<Profile>) {
    return this.request<Profile>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  logout() {
    this.clearToken();
  }

  // Records endpoints
  async createRecord(data: {
    familyId: string;
    recordDate: string;
    moodScore: number;
    moodNotes?: string;
    activities?: Array<{ type: string; duration: number; notes?: string }>;
  }) {
    return this.request<DailyRecord>('/api/records', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getUserRecords(userId: string, startDate?: string, endDate?: string) {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    return this.request<DailyRecord[]>(
      `/api/records/user/${userId}?${params.toString()}`
    );
  }

  async getFamilyRecords(familyId: string, startDate?: string, endDate?: string) {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    return this.request<DailyRecord[]>(
      `/api/records/family/${familyId}?${params.toString()}`
    );
  }

  async getMoodTrend(userId: string, days: number = 7) {
    return this.request<{ average: number; trend: 'up' | 'down' | 'stable' }>(
      `/api/records/user/${userId}/mood-trend?days=${days}`
    );
  }

  // Notifications endpoints
  async getNotifications(unreadOnly: boolean = false) {
    return this.request<Notification[]>(
      `/api/notifications?unreadOnly=${unreadOnly}`
    );
  }

  async getUnreadCount() {
    return this.request<{ count: number }>('/api/notifications/unread-count');
  }

  async markNotificationAsRead(id: string) {
    return this.request<Notification>(`/api/notifications/${id}/read`, {
      method: 'PUT',
    });
  }

  async markAllNotificationsAsRead() {
    return this.request<{ success: boolean }>('/api/notifications/read-all', {
      method: 'PUT',
    });
  }

  // Insights endpoints
  async getInsights(severity?: string, resolved?: boolean) {
    const params = new URLSearchParams();
    if (severity) params.append('severity', severity);
    if (resolved !== undefined) params.append('resolved', String(resolved));

    return this.request<AIInsight[]>(`/api/insights?${params.toString()}`);
  }

  async triggerAnalysis(userId: string) {
    return this.request<AIInsight[]>(`/api/insights/analyze/${userId}`, {
      method: 'POST',
    });
  }

  async resolveInsight(id: string) {
    return this.request<AIInsight>(`/api/insights/${id}/resolve`, {
      method: 'PUT',
    });
  }
}

// Export singleton instance
export const apiClient = new ApiClient();

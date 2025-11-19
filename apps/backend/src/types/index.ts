// src/types/index.ts
// User Types
export type UserRole = 'elderly' | 'family' | 'caregiver';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  familyIds: string[]; // 用戶所屬的家庭ID列表
  createdAt: string;
}

export interface Profile {
  id: string;
  userId: string;
  fullName: string;
  dateOfBirth?: string;
  avatar?: string; // Stores the avatar identifier (e.g., emoji, URL)
  phone?: string;
  emergencyContact?: string;
  preferences: {
    fontSize?: string;
    theme?: string;
    notifications?: boolean;
  };
}

// Family Types
export interface Family {
  id: string;
  name: string;
  description?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface FamilyMember {
  id: string;
  familyId: string;
  userId: string;
  relationship: string;
  isPrimaryElderly: boolean;
  joinedAt: string;
}

// Daily Record Types
export interface DailyRecord {
  id: string;
  userId: string;
  familyId: string;
  recordDate: string;
  moodScore: number; // 1-5
  moodNotes?: string;
  activities?: Activity[];
  photos?: string[];
  createdAt: string;
}

export interface Activity {
  type: string;
  duration: number;
  notes?: string;
}

// Health Types
export interface HealthMetric {
  id: string;
  userId: string;
  recordedAt: string;
  metricType: 'blood_pressure' | 'heart_rate' | 'weight' | 'blood_sugar' | 'temperature' | 'other';
  value: number;
  fullValue?: string; // For storing original string like "120/80"
  unit: string;
  notes?: string;
}

// Message Types
export interface Message {
  id: string;
  familyId: string;
  senderId: string;
  recipientId?: string;
  content: string;
  messageType: 'text' | 'gift' | 'sticker';
  metadata?: Record<string, any>;
  readAt?: string;
  createdAt: string;
}

// AI Insight Types
export interface AIInsight {
  id: string;
  userId: string;
  insightType: 'mood_trend' | 'health_alert' | 'activity_pattern' | 'inactivity_alert';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  description: string;
  data?: Record<string, any>;
  isResolved: boolean;
  createdAt: string;
  resolvedAt?: string;
}

// Notification Types
export interface Notification {
  id: string;
  userId: string;
  notificationType: 'message' | 'alert' | 'reminder' | 'insight' | 'achievement';
  title: string;
  body: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

// Reminder Types
export interface Reminder {
  id: string;
  userId: string;
  createdBy: string;
  title: string;
  description?: string;
  reminderTime: string; // ISO string
  reminderType: 'medication' | 'appointment' | 'activity' | 'meal' | 'other';
  isRecurring: boolean;
  recurringPattern?: 'daily' | 'weekly' | 'monthly';
  isCompleted: boolean;
  completedAt?: string;
  createdAt: string;
}

// Storage Collections
export interface DataStore {
  users: User[];
  profiles: Profile[];
  families: Family[];
  familyMembers: FamilyMember[];
  dailyRecords: DailyRecord[];
  healthMetrics: HealthMetric[];
  messages: Message[];
  aiInsights: AIInsight[];
  notifications: Notification[];
  reminders: Reminder[];
}
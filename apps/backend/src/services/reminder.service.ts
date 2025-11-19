// src/services/reminder.service.ts
import { nanoid } from 'nanoid';
import type { Reminder } from '../types/index.js';
import { store } from '../storage/json-store.js';
import { notificationService } from './notification.service.js';

export interface CreateReminderInput {
  userId: string;
  createdBy: string;
  title: string;
  description?: string;
  reminderTime: string;
  reminderType: 'medication' | 'appointment' | 'activity' | 'meal' | 'other';
  isRecurring: boolean;
  recurringPattern?: 'daily' | 'weekly' | 'monthly';
}

export class ReminderService {
  async createReminder(input: CreateReminderInput): Promise<Reminder> {
    const reminder: Reminder = { id: nanoid(), ...input, isCompleted: false, createdAt: new Date().toISOString() };
    await store.create('reminders', reminder);
    await notificationService.createNotification({ userId: input.userId, notificationType: 'reminder', title: input.title, body: input.description || '您有一個提醒', link: '/reminders' });
    return reminder;
  }

  async getUserReminders(userId: string, includeCompleted: boolean = false): Promise<Reminder[]> {
    let reminders = await store.findMany('reminders', (r) => r.userId === userId);
    if (!includeCompleted) reminders = reminders.filter(r => !r.isCompleted);
    return reminders.sort((a, b) => new Date(a.reminderTime).getTime() - new Date(b.reminderTime).getTime());
  }

  async getTodayReminders(userId: string): Promise<Reminder[]> {
    const today = new Date().toISOString().split('T')[0];
    return store.findMany('reminders', (r) => r.userId === userId && r.reminderTime.startsWith(today));
  }
  
  async getUpcomingReminders(userId: string, days: number = 7): Promise<Reminder[]> {
    const now = new Date();
    const endDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    return store.findMany('reminders', (r) => r.userId === userId && !r.isCompleted && new Date(r.reminderTime) > now && new Date(r.reminderTime) <= endDate);
  }

  async completeReminder(id: string): Promise<Reminder | undefined> {
    return store.update('reminders', id, { isCompleted: true, completedAt: new Date().toISOString() });
  }

  async uncompleteReminder(id: string): Promise<Reminder | undefined> {
    return store.update('reminders', id, { isCompleted: false, completedAt: undefined });
  }

  async updateReminder(id: string, updates: Partial<Reminder>): Promise<Reminder | undefined> {
    return store.update('reminders', id, updates);
  }

  async deleteReminder(id: string): Promise<boolean> {
    return store.delete('reminders', id);
  }

  async getReminderStats(userId: string) {
    const all = await store.findMany('reminders', (r) => r.userId === userId);
    const completed = all.filter(r => r.isCompleted).length;
    return {
      total: all.length,
      completed,
      pending: all.length - completed,
      completionRate: all.length > 0 ? Math.round((completed / all.length) * 100) : 0,
    };
  }
}

export const reminderService = new ReminderService();
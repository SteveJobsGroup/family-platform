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
    const reminder: Reminder = {
      id: nanoid(),
      userId: input.userId,
      createdBy: input.createdBy,
      title: input.title,
      description: input.description,
      reminderTime: input.reminderTime,
      reminderType: input.reminderType,
      isRecurring: input.isRecurring,
      recurringPattern: input.recurringPattern,
      isCompleted: false,
      createdAt: new Date().toISOString(),
    };

    await store.create('reminders', reminder);

    // Create notification for the reminder
    await notificationService.createNotification({
      userId: input.userId,
      notificationType: 'reminder',
      title: input.title,
      body: input.description || '您有一個提醒',
      link: '/reminders',
    });

    return reminder;
  }

  async getUserReminders(userId: string, includeCompleted: boolean = false): Promise<Reminder[]> {
    const reminders = await store.findMany('reminders', (r) => r.userId === userId);

    if (!includeCompleted) {
      return reminders.filter(r => !r.isCompleted);
    }

    return reminders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getTodayReminders(userId: string): Promise<Reminder[]> {
    const today = new Date().toISOString().split('T')[0];
    const reminders = await store.findMany(
      'reminders',
      (r) => r.userId === userId && !r.isCompleted && r.reminderTime.startsWith(today)
    );

    return reminders.sort((a, b) => new Date(a.reminderTime).getTime() - new Date(b.reminderTime).getTime());
  }

  async getUpcomingReminders(userId: string, days: number = 7): Promise<Reminder[]> {
    const now = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + days);

    const reminders = await store.findMany(
      'reminders',
      (r) => {
        if (r.userId !== userId || r.isCompleted) return false;
        const reminderDate = new Date(r.reminderTime);
        return reminderDate >= now && reminderDate <= endDate;
      }
    );

    return reminders.sort((a, b) => new Date(a.reminderTime).getTime() - new Date(b.reminderTime).getTime());
  }

  async completeReminder(id: string): Promise<Reminder | undefined> {
    const reminder = await store.findById('reminders', id);
    if (!reminder) return undefined;

    const updated = await store.update('reminders', id, {
      isCompleted: true,
      completedAt: new Date().toISOString(),
    });

    // If recurring, create next instance
    if (updated && updated.isRecurring && updated.recurringPattern) {
      await this.createNextRecurringReminder(updated);
    }

    return updated;
  }

  async uncompleteReminder(id: string): Promise<Reminder | undefined> {
    return store.update('reminders', id, {
      isCompleted: false,
      completedAt: undefined,
    });
  }

  async updateReminder(id: string, updates: Partial<Reminder>): Promise<Reminder | undefined> {
    return store.update('reminders', id, updates);
  }

  async deleteReminder(id: string): Promise<boolean> {
    return store.delete('reminders', id);
  }

  async getReminderStats(userId: string) {
    const allReminders = await store.findMany('reminders', (r) => r.userId === userId);
    const completed = allReminders.filter(r => r.isCompleted).length;
    const pending = allReminders.filter(r => !r.isCompleted).length;
    const today = await this.getTodayReminders(userId);

    // Group by type
    const byType: Record<string, number> = {};
    allReminders.forEach(r => {
      byType[r.reminderType] = (byType[r.reminderType] || 0) + 1;
    });

    // Calculate completion rate (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentReminders = allReminders.filter(r => new Date(r.createdAt) >= thirtyDaysAgo);
    const recentCompleted = recentReminders.filter(r => r.isCompleted).length;
    const completionRate = recentReminders.length > 0
      ? (recentCompleted / recentReminders.length) * 100
      : 0;

    return {
      total: allReminders.length,
      completed,
      pending,
      todayCount: today.length,
      byType,
      completionRate: Math.round(completionRate),
    };
  }

  private async createNextRecurringReminder(reminder: Reminder) {
    const currentTime = new Date(reminder.reminderTime);
    let nextTime = new Date(currentTime);

    switch (reminder.recurringPattern) {
      case 'daily':
        nextTime.setDate(nextTime.getDate() + 1);
        break;
      case 'weekly':
        nextTime.setDate(nextTime.getDate() + 7);
        break;
      case 'monthly':
        nextTime.setMonth(nextTime.getMonth() + 1);
        break;
    }

    await this.createReminder({
      userId: reminder.userId,
      createdBy: reminder.createdBy,
      title: reminder.title,
      description: reminder.description,
      reminderTime: nextTime.toISOString(),
      reminderType: reminder.reminderType,
      isRecurring: true,
      recurringPattern: reminder.recurringPattern,
    });
  }
}

export const reminderService = new ReminderService();

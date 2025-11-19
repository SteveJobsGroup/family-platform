// src/services/notification.service.ts
import { nanoid } from 'nanoid';
import type { Notification } from '../types/index.js';
import { store } from '../storage/json-store.js';

export interface CreateNotificationInput {
  userId: string;
  notificationType: 'message' | 'alert' | 'reminder' | 'insight' | 'achievement';
  title: string;
  body: string;
  link?: string;
}

export class NotificationService {
  async createNotification(input: CreateNotificationInput): Promise<Notification> {
    const notification: Notification = { id: nanoid(), ...input, isRead: false, createdAt: new Date().toISOString() };
    await store.create('notifications', notification);
    return notification;
  }

  async getUserNotifications(userId: string, unreadOnly: boolean = false): Promise<Notification[]> {
    let notifications = await store.findMany('notifications', (n) => n.userId === userId);
    if (unreadOnly) {
      notifications = notifications.filter((n) => !n.isRead);
    }
    return notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async markAsRead(id: string): Promise<Notification | undefined> {
    return store.update('notifications', id, { isRead: true });
  }

  async markAllAsRead(userId: string): Promise<void> {
    const notifications = await store.findMany('notifications', (n) => n.userId === userId && !n.isRead);
    for (const notification of notifications) {
      await store.update('notifications', notification.id, { isRead: true });
    }
  }

  async deleteNotification(id: string): Promise<boolean> {
    return store.delete('notifications', id);
  }

  async getUnreadCount(userId: string): Promise<number> {
    const notifications = await this.getUserNotifications(userId, true);
    return notifications.length;
  }
}

export const notificationService = new NotificationService();
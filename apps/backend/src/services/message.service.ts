// src/services/message.service.ts
import { nanoid } from 'nanoid';
import type { Message } from '../types/index.js';
import { store } from '../storage/json-store.js';
import { notificationService } from './notification.service.js';

export interface CreateMessageInput {
  familyId: string;
  senderId: string;
  recipientId?: string;
  content: string;
  messageType?: 'text' | 'gift' | 'sticker';
}

export class MessageService {
  async createMessage(input: CreateMessageInput): Promise<Message> {
    const message: Message = { id: nanoid(), ...input, messageType: input.messageType || 'text', createdAt: new Date().toISOString() };
    await store.create('messages', message);
    if (input.recipientId) {
      const senderProfile = await store.findOne('profiles', (p) => p.userId === input.senderId);
      await notificationService.createNotification({ userId: input.recipientId, notificationType: 'message', title: `${senderProfile?.fullName || '家人'} 傳來訊息`, body: input.content.substring(0, 100), link: `/messages` });
    }
    return message;
  }

  async getFamilyMessages(familyId: string, limit: number = 50): Promise<Message[]> {
    const messages = await store.findMany('messages', (m) => m.familyId === familyId);
    return messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()).slice(-limit);
  }

  async getUserMessages(userId: string): Promise<Message[]> {
    const user = await store.findById('users', userId);
    if (!user) return [];
    const messages = await store.findMany('messages', (m) => user.familyIds.includes(m.familyId));
    return messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async markAsRead(id: string): Promise<Message | undefined> {
    return store.update('messages', id, { readAt: new Date().toISOString() });
  }

  async deleteMessage(id: string): Promise<boolean> {
    return store.delete('messages', id);
  }
}

export const messageService = new MessageService();
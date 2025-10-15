import type { FastifyInstance } from 'fastify';
import { notificationService } from '../services/notification.service.js';

export async function notificationRoutes(fastify: FastifyInstance) {
  // Get user's notifications
  fastify.get('/', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.user as any;
      const { unreadOnly } = request.query as any;

      const notifications = await notificationService.getUserNotifications(
        userId,
        unreadOnly === 'true'
      );

      return notifications;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Get unread count
  fastify.get('/unread-count', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.user as any;
      const count = await notificationService.getUnreadCount(userId);

      return { count };
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Mark as read
  fastify.put('/:id/read', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { id } = request.params as any;
      const notification = await notificationService.markAsRead(id);

      if (!notification) {
        return reply.status(404).send({ error: 'Notification not found' });
      }

      return notification;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Mark all as read
  fastify.put('/read-all', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.user as any;
      await notificationService.markAllAsRead(userId);

      return { success: true };
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Delete notification
  fastify.delete('/:id', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { id } = request.params as any;
      const success = await notificationService.deleteNotification(id);

      if (!success) {
        return reply.status(404).send({ error: 'Notification not found' });
      }

      return { success: true };
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });
}

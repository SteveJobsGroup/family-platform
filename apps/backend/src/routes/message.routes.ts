import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { messageService } from '../services/message.service.js';

const CreateMessageSchema = z.object({
  familyId: z.string(),
  recipientId: z.string().optional(),
  content: z.string().min(1).max(1000),
  messageType: z.enum(['text', 'gift', 'sticker']).optional(),
  metadata: z.record(z.any()).optional(),
});

export async function messageRoutes(fastify: FastifyInstance) {
  // Create message
  fastify.post('/', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.user as any;
      const body = CreateMessageSchema.parse(request.body);

      const message = await messageService.createMessage({
        senderId: userId,
        ...body,
      });

      return message;
    } catch (error: any) {
      reply.status(400).send({ error: error.message });
    }
  });

  // Get family messages
  fastify.get('/family/:familyId', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { familyId } = request.params as any;
      const { limit } = request.query as any;

      const messages = await messageService.getFamilyMessages(
        familyId,
        limit ? parseInt(limit) : 50
      );

      return messages;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Get user messages
  fastify.get('/user/:userId', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.params as any;
      const messages = await messageService.getUserMessages(userId);

      return messages;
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
      const message = await messageService.markAsRead(id);

      if (!message) {
        return reply.status(404).send({ error: 'Message not found' });
      }

      return message;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Delete message
  fastify.delete('/:id', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { id } = request.params as any;
      const success = await messageService.deleteMessage(id);

      if (!success) {
        return reply.status(404).send({ error: 'Message not found' });
      }

      return { success: true };
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });
}

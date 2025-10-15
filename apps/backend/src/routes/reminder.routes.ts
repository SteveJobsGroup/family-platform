import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { reminderService } from '../services/reminder.service.js';

const CreateReminderSchema = z.object({
  userId: z.string(),
  title: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
  reminderTime: z.string(), // ISO string
  reminderType: z.enum(['medication', 'appointment', 'activity', 'meal', 'other']),
  isRecurring: z.boolean().default(false),
  recurringPattern: z.enum(['daily', 'weekly', 'monthly']).optional(),
});

const UpdateReminderSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(500).optional(),
  reminderTime: z.string().optional(),
  reminderType: z.enum(['medication', 'appointment', 'activity', 'meal', 'other']).optional(),
  isRecurring: z.boolean().optional(),
  recurringPattern: z.enum(['daily', 'weekly', 'monthly']).optional(),
});

export async function reminderRoutes(fastify: FastifyInstance) {
  // Create reminder
  fastify.post('/', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId: createdBy } = request.user as any;
      const body = CreateReminderSchema.parse(request.body);

      const reminder = await reminderService.createReminder({
        createdBy,
        ...body,
      });

      return reminder;
    } catch (error: any) {
      reply.status(400).send({ error: error.message });
    }
  });

  // Get user's reminders
  fastify.get('/user/:userId', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.params as any;
      const { includeCompleted } = request.query as any;

      const reminders = await reminderService.getUserReminders(
        userId,
        includeCompleted === 'true'
      );

      return reminders;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Get today's reminders
  fastify.get('/user/:userId/today', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.params as any;
      const reminders = await reminderService.getTodayReminders(userId);

      return reminders;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Get upcoming reminders
  fastify.get('/user/:userId/upcoming', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.params as any;
      const { days } = request.query as any;

      const reminders = await reminderService.getUpcomingReminders(
        userId,
        days ? parseInt(days) : 7
      );

      return reminders;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Get reminder statistics
  fastify.get('/user/:userId/stats', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.params as any;
      const stats = await reminderService.getReminderStats(userId);

      return stats;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Complete a reminder
  fastify.put('/:id/complete', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { id } = request.params as any;
      const reminder = await reminderService.completeReminder(id);

      if (!reminder) {
        return reply.status(404).send({ error: 'Reminder not found' });
      }

      return reminder;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Uncomplete a reminder
  fastify.put('/:id/uncomplete', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { id } = request.params as any;
      const reminder = await reminderService.uncompleteReminder(id);

      if (!reminder) {
        return reply.status(404).send({ error: 'Reminder not found' });
      }

      return reminder;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Update reminder
  fastify.put('/:id', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { id } = request.params as any;
      const body = UpdateReminderSchema.parse(request.body);

      const reminder = await reminderService.updateReminder(id, body);

      if (!reminder) {
        return reply.status(404).send({ error: 'Reminder not found' });
      }

      return reminder;
    } catch (error: any) {
      reply.status(400).send({ error: error.message });
    }
  });

  // Delete reminder
  fastify.delete('/:id', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { id } = request.params as any;
      const success = await reminderService.deleteReminder(id);

      if (!success) {
        return reply.status(404).send({ error: 'Reminder not found' });
      }

      return { success: true };
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });
}

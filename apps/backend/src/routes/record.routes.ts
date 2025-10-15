import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { recordService } from '../services/record.service.js';

const CreateRecordSchema = z.object({
  familyId: z.string(),
  recordDate: z.string(),
  moodScore: z.number().min(1).max(5),
  moodNotes: z.string().optional(),
  activities: z.array(z.object({
    type: z.string(),
    duration: z.number(),
    notes: z.string().optional(),
  })).optional(),
  photos: z.array(z.string()).optional(),
});

export async function recordRoutes(fastify: FastifyInstance) {
  // Create daily record
  fastify.post('/', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.user as any;
      const body = CreateRecordSchema.parse(request.body);

      const record = await recordService.createRecord({
        userId,
        ...body,
      });

      return record;
    } catch (error: any) {
      reply.status(400).send({ error: error.message });
    }
  });

  // Get record by ID
  fastify.get('/:id', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { id } = request.params as any;
      const record = await recordService.getRecordById(id);

      if (!record) {
        return reply.status(404).send({ error: 'Record not found' });
      }

      return record;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Get user's records
  fastify.get('/user/:userId', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.params as any;
      const { startDate, endDate } = request.query as any;

      const records = await recordService.getUserRecords(userId, startDate, endDate);
      return records;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Get family's records
  fastify.get('/family/:familyId', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { familyId } = request.params as any;
      const { startDate, endDate } = request.query as any;

      const records = await recordService.getFamilyRecords(familyId, startDate, endDate);
      return records;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Get mood trend
  fastify.get('/user/:userId/mood-trend', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.params as any;
      const { days } = request.query as any;

      const trend = await recordService.getMoodTrend(userId, days ? parseInt(days) : 7);
      return trend;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Update record
  fastify.put('/:id', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { id } = request.params as any;
      const updates = request.body as any;

      const record = await recordService.updateRecord(id, updates);

      if (!record) {
        return reply.status(404).send({ error: 'Record not found' });
      }

      return record;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Delete record
  fastify.delete('/:id', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { id } = request.params as any;
      const success = await recordService.deleteRecord(id);

      if (!success) {
        return reply.status(404).send({ error: 'Record not found' });
      }

      return { success: true };
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });
}

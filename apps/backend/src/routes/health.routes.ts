import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { healthService } from '../services/health.service.js';

const CreateHealthMetricSchema = z.object({
  metricType: z.enum(['blood_pressure', 'heart_rate', 'weight', 'blood_sugar', 'temperature', 'other']),
  value: z.string().min(1),
  unit: z.string().min(1),
  notes: z.string().optional(),
});

export async function healthRoutes(fastify: FastifyInstance) {
  // Create health metric
  fastify.post('/', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.user as any;
      const body = CreateHealthMetricSchema.parse(request.body);

      const metric = await healthService.createHealthMetric({
        userId,
        ...body,
      });

      return metric;
    } catch (error: any) {
      reply.status(400).send({ error: error.message });
    }
  });

  // Get user's health metrics
  fastify.get('/user/:userId', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.params as any;
      const { limit } = request.query as any;

      const metrics = await healthService.getUserHealthMetrics(
        userId,
        limit ? parseInt(limit) : undefined
      );

      return metrics;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Get latest metric by type
  fastify.get('/user/:userId/latest/:metricType', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId, metricType } = request.params as any;

      const metric = await healthService.getLatestByType(userId, metricType);

      if (!metric) {
        return reply.status(404).send({ error: 'No metrics found' });
      }

      return metric;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Get health summary
  fastify.get('/user/:userId/summary', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.params as any;
      const { days } = request.query as any;

      const summary = await healthService.getHealthSummary(
        userId,
        days ? parseInt(days) : 7
      );

      return summary;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Delete health metric
  fastify.delete('/:id', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { id } = request.params as any;
      const success = await healthService.deleteHealthMetric(id);

      if (!success) {
        return reply.status(404).send({ error: 'Metric not found' });
      }

      return { success: true };
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });
}

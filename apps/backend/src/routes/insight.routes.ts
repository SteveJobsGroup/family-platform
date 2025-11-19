// src/routes/insight.routes.ts
import { FastifyInstance } from 'fastify';
import { aiService } from '../services/ai.service.js';

export async function insightRoutes(fastify: FastifyInstance) {
  fastify.get('/', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.user as any;
      const { severity, resolved } = request.query as any;
      const insights = await aiService.getInsights(userId, severity, resolved !== undefined ? resolved === 'true' : undefined);
      return insights;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  fastify.post('/analyze/:userId', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.params as any;
      const insights = await aiService.analyzeUserHealth(userId);
      return insights;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  fastify.put('/:id/resolve', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { id } = request.params as any;
      const insight = await aiService.resolveInsight(id);
      if (!insight) {
        return reply.status(404).send({ error: 'Insight not found' });
      }
      return insight;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });
}
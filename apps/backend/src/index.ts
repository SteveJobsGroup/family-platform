// src/index.ts
import Fastify, { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import { store } from './storage/json-store.js';
import { authRoutes } from './routes/auth.routes.js';
import { recordRoutes } from './routes/record.routes.js';
import { notificationRoutes } from './routes/notification.routes.js';
import { insightRoutes } from './routes/insight.routes.js';
import { messageRoutes } from './routes/message.routes.js';
import { healthRoutes } from './routes/health.routes.js';
import { reminderRoutes } from './routes/reminder.routes.js';
import { familyRoutes } from './routes/family.routes.js';

// --- Fastify 類型擴展 ---
declare module 'fastify' {
  export interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

const fastify = Fastify({
  logger: process.env.NODE_ENV === 'development' ? true : false,
});

// Register plugins
await fastify.register(cors, {
  origin: true,
  credentials: true,
});

await fastify.register(jwt, {
  secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
  sign: {
    expiresIn: '7d',
  },
});

// JWT decorator
fastify.decorate('authenticate', async function (request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.status(401).send({ error: 'Unauthorized' });
  }
});

// Initialize store
await store.init();

// Root route - API info
fastify.get('/', async () => {
  return {
    name: 'Family Care Platform API',
    version: '0.1.0',
    status: 'running',
  };
});

// Health check
fastify.get('/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Register routes
await fastify.register(authRoutes, { prefix: '/api/auth' });
await fastify.register(recordRoutes, { prefix: '/api/records' });
await fastify.register(notificationRoutes, { prefix: '/api/notifications' });
await fastify.register(insightRoutes, { prefix: '/api/insights' });
await fastify.register(messageRoutes, { prefix: '/api/messages' });
await fastify.register(healthRoutes, { prefix: '/api/health' });
await fastify.register(reminderRoutes, { prefix: '/api/reminders' });
await fastify.register(familyRoutes, { prefix: '/api/family' });

// Start server
try {
  const port = parseInt(process.env.PORT || '3001');
  await fastify.listen({ port, host: '0.0.0.0' });
  console.log(`Server listening on http://localhost:${port}`);
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}
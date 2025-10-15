import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authService } from '../services/auth.service.js';

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(1),
  role: z.enum(['elderly', 'family', 'caregiver']),
  dateOfBirth: z.string().optional(),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export async function authRoutes(fastify: FastifyInstance) {
  // Register
  fastify.post('/register', async (request, reply) => {
    try {
      const body = RegisterSchema.parse(request.body);
      const { user, profile } = await authService.register(body);

      const token = fastify.jwt.sign({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      // Don't return password hash
      const { passwordHash, ...userWithoutPassword } = user;

      return {
        user: userWithoutPassword,
        profile,
        token,
      };
    } catch (error: any) {
      reply.status(400).send({ error: error.message });
    }
  });

  // Login
  fastify.post('/login', async (request, reply) => {
    try {
      const body = LoginSchema.parse(request.body);
      const { user, profile } = await authService.login(body);

      const token = fastify.jwt.sign({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      const { passwordHash, ...userWithoutPassword } = user;

      return {
        user: userWithoutPassword,
        profile,
        token,
      };
    } catch (error: any) {
      reply.status(401).send({ error: error.message });
    }
  });

  // Get current user
  fastify.get('/me', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.user as any;
      const user = await authService.getUserById(userId);

      if (!user) {
        return reply.status(404).send({ error: 'User not found' });
      }

      const profile = await authService.getProfileByUserId(userId);

      const { passwordHash, ...userWithoutPassword } = user;

      return {
        user: userWithoutPassword,
        profile,
      };
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  // Update profile
  fastify.put('/profile', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { userId } = request.user as any;
      const updates = request.body as any;

      const profile = await authService.updateProfile(userId, updates);

      if (!profile) {
        return reply.status(404).send({ error: 'Profile not found' });
      }

      return profile;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });
}

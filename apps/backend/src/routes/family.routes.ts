// src/routes/family.routes.ts
import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { store } from '../storage/json-store.js';
import { authService } from '../services/auth.service.js';
import { nanoid } from 'nanoid';
import { FamilyMember } from '../types/index.js';

const InviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(['elderly', 'family', 'caregiver']).optional(),
});

function getAvatarForMember(role: string): string {
  switch (role) {
    // [核心修正] 將長輩的預設頭像從阿公改為奶奶
    case 'elderly': return '👵';
    case 'family': return '👨‍👩‍👧‍👦';
    case 'caregiver': return '👩‍⚕️';
    default: return '👤';
  }
}

async function getFamilyMembersDetails(familyId: string, currentUserId: string) {
    const memberAssociations = await store.findMany('familyMembers', (fm) => fm.familyId === familyId);
    const memberDetails = await Promise.all(
        memberAssociations.map(async (association) => {
            const user = await store.findById('users', association.userId);
            if (!user) return null;

            const profile = await store.findOne('profiles', (p) => p.userId === user.id);
            const fullName = profile?.fullName || user.email.split('@')[0];

            const baseDetails: any = {
                id: user.id,
                fullName,
                role: user.role,
                avatar: profile?.avatar || getAvatarForMember(user.role),
                isCurrentUser: user.id === currentUserId,
            };

            if (user.role === 'elderly') {
                Object.assign(baseDetails, {
                    moodAverage: 4.2,
                    recordCount: 25,
                    lastActive: new Date(Date.now() - 3600000).toISOString(),
                });
            } else {
                Object.assign(baseDetails, {
                    lastActive: new Date(Date.now() - 86400000).toISOString(),
                });
            }
            return baseDetails;
        })
    );
    return memberDetails.filter(d => d !== null);
}

async function inviteNewMember(familyId: string, email: string, role: z.infer<typeof InviteSchema>['role']) {
    let invitedUser = await store.findOne('users', (u) => u.email === email);
    if (!invitedUser) {
        const registerResult = await authService.register({
            email,
            password: nanoid(10),
            fullName: email.split('@')[0],
            role: role || 'family',
            familyIdToJoin: familyId,
        });
        invitedUser = registerResult.user;
    } else {
        const existingAssociation = await store.findOne('familyMembers', (fm) => fm.familyId === familyId && fm.userId === invitedUser!.id);
        if (existingAssociation) {
            throw new Error('該用戶已是此家庭成員');
        }
        const newAssociation: FamilyMember = {
            id: nanoid(),
            familyId: familyId,
            userId: invitedUser!.id,
            relationship: role || 'family',
            isPrimaryElderly: role === 'elderly',
            joinedAt: new Date().toISOString(),
        };
        await store.create('familyMembers', newAssociation);
        await store.update('users', invitedUser!.id, { familyIds: [...invitedUser!.familyIds, familyId] });
    }
    return invitedUser;
}

async function removeFamilyMember(familyId: string, memberId: string) {
    const associations = await store.findMany('familyMembers', (fm) => fm.familyId === familyId && fm.userId === memberId);
    if (associations.length === 0) return false;
    await Promise.all(associations.map(a => store.delete('familyMembers', a.id)));
    const user = await store.findById('users', memberId);
    if (user) {
        const updatedFamilyIds = user.familyIds.filter(fId => fId !== familyId);
        await store.update('users', memberId, { familyIds: updatedFamilyIds });
    }
    return true;
}

export async function familyRoutes(fastify: FastifyInstance) {
  fastify.get('/:familyId/members', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { familyId } = request.params as any;
      const { userId } = request.user as any;
      const members = await getFamilyMembersDetails(familyId, userId);
      return members;
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });

  fastify.post('/:familyId/invite', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { familyId } = request.params as any;
      const { email, role } = InviteSchema.parse(request.body);
      const invitedUser = await inviteNewMember(familyId, email, role);
      const { passwordHash, ...userWithoutPassword } = invitedUser;
      return { message: '邀請成功', user: userWithoutPassword };
    } catch (error: any) {
      reply.status(400).send({ error: error.message });
    }
  });

  fastify.delete('/:familyId/members/:memberId', {
    onRequest: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const { familyId, memberId } = request.params as any;
      const success = await removeFamilyMember(familyId, memberId);
      if (!success) {
        return reply.status(404).send({ error: '找不到成員或家庭' });
      }
      return { success: true, message: '成員已移除' };
    } catch (error: any) {
      reply.status(500).send({ error: error.message });
    }
  });
}
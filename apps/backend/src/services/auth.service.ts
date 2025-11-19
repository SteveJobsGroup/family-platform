// src/services/auth.service.ts
import bcrypt from 'bcrypt';
import { nanoid } from 'nanoid';
import type { User, Profile, UserRole, Family, FamilyMember } from '../types/index.js';
import { store } from '../storage/json-store.js';

export interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  dateOfBirth?: string;
  familyIdToJoin?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export class AuthService {
  async register(input: RegisterInput): Promise<{ user: User; profile: Profile }> {
    const existing = await store.findOne('users', (u) => u.email === input.email);
    if (existing && !input.familyIdToJoin) {
      throw new Error('該電子郵件已被註冊');
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    let familyId: string;

    if (input.email.endsWith('@demo.com')) {
      const DEMO_FAMILY_ID = 'demo-family-123';
      let demoFamily = await store.findById('families', DEMO_FAMILY_ID);
      if (!demoFamily) {
        await store.create('families', { id: DEMO_FAMILY_ID, name: '示範家庭', createdAt: new Date().toISOString() });
        await this.initializeDemoFamily(DEMO_FAMILY_ID, input.email);
      }
      familyId = DEMO_FAMILY_ID;
    } else if (input.familyIdToJoin) {
      familyId = input.familyIdToJoin;
    } else {
      const newFamily: Family = { id: nanoid(), name: `${input.fullName}的家庭`, createdAt: new Date().toISOString() };
      await store.create('families', newFamily);
      familyId = newFamily.id;
    }

    const user: User = { id: nanoid(), email: input.email, passwordHash, role: input.role, familyIds: [familyId], createdAt: new Date().toISOString() };
    await store.create('users', user);

    const familyMemberLink: FamilyMember = { id: nanoid(), familyId, userId: user.id, relationship: 'member', isPrimaryElderly: input.role === 'elderly', joinedAt: new Date().toISOString() };
    await store.create('familyMembers', familyMemberLink);

    const profile: Profile = { id: nanoid(), userId: user.id, fullName: input.fullName, dateOfBirth: input.dateOfBirth, preferences: {} };
    await store.create('profiles', profile);
    return { user, profile };
  }

  async initializeDemoFamily(familyId: string, currentRegisteringEmail: string) {
    const demoMembersData = [
      { email: 'elder@demo.com', fullName: '王奶奶', role: 'elderly' as UserRole, password: 'DemoPassw0rd!' },
      { email: 'family@demo.com', fullName: '王先生', role: 'family' as UserRole, password: 'DemoPassw0rd!' },
    ];
    for (const memberData of demoMembersData) {
      if (memberData.email !== currentRegisteringEmail) {
        const existingUser = await store.findOne('users', u => u.email === memberData.email);
        if (existingUser) continue;
        await this.register({ ...memberData, familyIdToJoin: familyId });
      }
    }
  }

  async login(input: LoginInput): Promise<{ user: User; profile: Profile }> {
    const user = await store.findOne('users', (u) => u.email === input.email);
    if (!user || !await bcrypt.compare(input.password, user.passwordHash)) {
      throw new Error('電子郵件或密碼不正確');
    }
    const profile = await store.findOne('profiles', (p) => p.userId === user.id);
    if (!profile) throw new Error('找不到此用戶的個人資料');
    return { user, profile };
  }

  async getUserById(id: string): Promise<User | undefined> {
    return store.findById('users', id);
  }

  async getProfileByUserId(userId: string): Promise<Profile | undefined> {
    return store.findOne('profiles', (p) => p.userId === userId);
  }

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile | undefined> {
    const profile = await store.findOne('profiles', (p) => p.userId === userId);
    if (!profile) return undefined;
    return store.update('profiles', profile.id, updates);
  }
}

export const authService = new AuthService();
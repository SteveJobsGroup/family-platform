import bcrypt from 'bcrypt';
import { nanoid } from 'nanoid';
import type { User, Profile, UserRole } from '../types/index.js';
import { store } from '../storage/json-store.js';

export interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  dateOfBirth?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export class AuthService {
  async register(input: RegisterInput): Promise<{ user: User; profile: Profile }> {
    // Check if user already exists
    const existing = await store.findOne('users', (u) => u.email === input.email);
    if (existing) {
      throw new Error('User already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(input.password, 12);

    // Create user
    const user: User = {
      id: nanoid(),
      email: input.email,
      passwordHash,
      role: input.role,
      familyIds: [],
      createdAt: new Date().toISOString(),
    };

    await store.create('users', user);

    // Create profile
    const profile: Profile = {
      id: nanoid(),
      userId: user.id,
      fullName: input.fullName,
      dateOfBirth: input.dateOfBirth,
      preferences: {
        fontSize: input.role === 'elderly' ? 'large' : 'medium',
        theme: 'light',
        notifications: true,
      },
    };

    await store.create('profiles', profile);

    return { user, profile };
  }

  async login(input: LoginInput): Promise<{ user: User; profile: Profile }> {
    // Find user
    const user = await store.findOne('users', (u) => u.email === input.email);
    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Verify password
    const isValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    // Get profile
    const profile = await store.findOne('profiles', (p) => p.userId === user.id);
    if (!profile) {
      throw new Error('Profile not found');
    }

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

// src/storage/json-store.ts
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import type { DataStore } from '../types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '../../../data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

// Initial empty store
const initialStore: DataStore = {
  users: [],
  profiles: [],
  families: [],
  familyMembers: [],
  dailyRecords: [],
  healthMetrics: [],
  messages: [],
  aiInsights: [],
  notifications: [],
  reminders: [],
};

export class JSONStore {
  private data: DataStore = initialStore;

  async init(): Promise<void> {
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      try {
        const content = await fs.readFile(DATA_FILE, 'utf-8');
        this.data = JSON.parse(content);
        console.log('Loaded existing data store');
      } catch {
        await this.save();
        console.log('Created new data store');
      }
    } catch (error) {
      console.error('Failed to initialize store:', error);
      throw error;
    }
  }

  private async save(): Promise<void> {
    await fs.writeFile(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
  }

  async create<K extends keyof DataStore>(
    collection: K,
    item: DataStore[K][number]
  ): Promise<DataStore[K][number]> {
    (this.data[collection] as any[]).push(item);
    await this.save();
    return item;
  }

  async findAll<K extends keyof DataStore>(collection: K): Promise<DataStore[K]> {
    return this.data[collection];
  }

  async findById<K extends keyof DataStore>(
    collection: K,
    id: string
  ): Promise<DataStore[K][number] | undefined> {
    return (this.data[collection] as any[]).find((item: any) => item.id === id);
  }

  async findOne<K extends keyof DataStore>(
    collection: K,
    predicate: (item: DataStore[K][number]) => boolean
  ): Promise<DataStore[K][number] | undefined> {
    return (this.data[collection] as any[]).find(predicate);
  }

  async findMany<K extends keyof DataStore>(
    collection: K,
    predicate: (item: DataStore[K][number]) => boolean
  ): Promise<DataStore[K]> {
    return (this.data[collection] as any[]).filter(predicate) as DataStore[K];
  }

  async update<K extends keyof DataStore>(
    collection: K,
    id: string,
    updates: Partial<DataStore[K][number]>
  ): Promise<DataStore[K][number] | undefined> {
    const items = this.data[collection] as any[];
    const index = items.findIndex((item: any) => item.id === id);
    if (index === -1) return undefined;
    items[index] = { ...items[index], ...updates };
    await this.save();
    return items[index];
  }

  async delete<K extends keyof DataStore>(
    collection: K,
    id: string
  ): Promise<boolean> {
    const items = this.data[collection] as any[];
    const index = items.findIndex((item: any) => item.id === id);
    if (index === -1) return false;
    items.splice(index, 1);
    await this.save();
    return true;
  }
}

export const store = new JSONStore();
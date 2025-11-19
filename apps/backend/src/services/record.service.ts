// src/services/record.service.ts
import { nanoid } from 'nanoid';
import type { DailyRecord } from '../types/index.js';
import { store } from '../storage/json-store.js';
import { aiService } from './ai.service.js';

export interface CreateRecordInput {
  userId: string;
  familyId: string;
  recordDate: string;
  moodScore: number;
  moodNotes?: string;
}

export class RecordService {
  async createRecord(input: CreateRecordInput): Promise<DailyRecord> {
    const record: DailyRecord = { id: nanoid(), ...input, createdAt: new Date().toISOString() };
    await store.create('dailyRecords', record);
    aiService.analyzeUserHealth(input.userId).catch(console.error);
    return record;
  }

  async getRecordById(id: string): Promise<DailyRecord | undefined> {
    return store.findById('dailyRecords', id);
  }

  async getUserRecords(userId: string, startDate?: string, endDate?: string): Promise<DailyRecord[]> {
    let records = await store.findMany('dailyRecords', (r) => r.userId === userId);
    if (startDate) records = records.filter(r => new Date(r.recordDate) >= new Date(startDate));
    if (endDate) records = records.filter(r => new Date(r.recordDate) <= new Date(endDate));
    return records;
  }

  async getFamilyRecords(familyId: string, startDate?: string, endDate?: string): Promise<DailyRecord[]> {
    let records = await store.findMany('dailyRecords', (r) => r.familyId === familyId);
    if (startDate) records = records.filter(r => new Date(r.recordDate) >= new Date(startDate));
    if (endDate) records = records.filter(r => new Date(r.recordDate) <= new Date(endDate));
    return records;
  }

  async updateRecord(id: string, updates: Partial<DailyRecord>): Promise<DailyRecord | undefined> {
    return store.update('dailyRecords', id, updates);
  }

  async deleteRecord(id: string): Promise<boolean> {
    return store.delete('dailyRecords', id);
  }
  
  async getMoodTrend(userId: string, days: number = 7): Promise<any> {
    const records = (await this.getUserRecords(userId)).sort((a,b) => new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime()).slice(0, days);
    if (records.length === 0) return { average: 0, trend: 'stable' };
    const average = records.reduce((sum, r) => sum + r.moodScore, 0) / records.length;
    return { average, trend: 'stable' }; // Simplified
  }
}

export const recordService = new RecordService();
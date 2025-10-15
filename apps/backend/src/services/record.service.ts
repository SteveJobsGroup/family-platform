import { nanoid } from 'nanoid';
import type { DailyRecord, Activity } from '../types/index.js';
import { store } from '../storage/json-store.js';
import { aiService } from './ai.service.js';

export interface CreateRecordInput {
  userId: string;
  familyId: string;
  recordDate: string;
  moodScore: number;
  moodNotes?: string;
  activities?: Activity[];
  photos?: string[];
}

export class RecordService {
  async createRecord(input: CreateRecordInput): Promise<DailyRecord> {
    // Validate mood score
    if (input.moodScore < 1 || input.moodScore > 5) {
      throw new Error('Mood score must be between 1 and 5');
    }

    const record: DailyRecord = {
      id: nanoid(),
      userId: input.userId,
      familyId: input.familyId,
      recordDate: input.recordDate,
      moodScore: input.moodScore,
      moodNotes: input.moodNotes,
      activities: input.activities || [],
      photos: input.photos || [],
      createdAt: new Date().toISOString(),
    };

    await store.create('dailyRecords', record);

    // Trigger AI analysis (async, don't wait)
    aiService.analyzeUserHealth(input.userId).catch((error) => {
      console.error('AI analysis failed:', error);
    });

    return record;
  }

  async getRecordById(id: string): Promise<DailyRecord | undefined> {
    return store.findById('dailyRecords', id);
  }

  async getUserRecords(
    userId: string,
    startDate?: string,
    endDate?: string
  ): Promise<DailyRecord[]> {
    const records = await store.findMany('dailyRecords', (r) => r.userId === userId);

    if (!startDate && !endDate) return records;

    return records.filter((r) => {
      const date = new Date(r.recordDate);
      if (startDate && date < new Date(startDate)) return false;
      if (endDate && date > new Date(endDate)) return false;
      return true;
    });
  }

  async getFamilyRecords(
    familyId: string,
    startDate?: string,
    endDate?: string
  ): Promise<DailyRecord[]> {
    const records = await store.findMany('dailyRecords', (r) => r.familyId === familyId);

    if (!startDate && !endDate) return records;

    return records.filter((r) => {
      const date = new Date(r.recordDate);
      if (startDate && date < new Date(startDate)) return false;
      if (endDate && date > new Date(endDate)) return false;
      return true;
    });
  }

  async updateRecord(id: string, updates: Partial<DailyRecord>): Promise<DailyRecord | undefined> {
    return store.update('dailyRecords', id, updates);
  }

  async deleteRecord(id: string): Promise<boolean> {
    return store.delete('dailyRecords', id);
  }

  async getMoodTrend(userId: string, days: number = 7): Promise<{ average: number; trend: 'up' | 'down' | 'stable' }> {
    const records = await this.getUserRecords(userId);
    const sortedRecords = records
      .sort((a, b) => new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime())
      .slice(0, days);

    if (sortedRecords.length === 0) {
      return { average: 0, trend: 'stable' };
    }

    const average = sortedRecords.reduce((sum, r) => sum + r.moodScore, 0) / sortedRecords.length;

    // Compare recent half vs older half
    const mid = Math.floor(sortedRecords.length / 2);
    const recentAvg = sortedRecords.slice(0, mid).reduce((sum, r) => sum + r.moodScore, 0) / mid;
    const olderAvg = sortedRecords.slice(mid).reduce((sum, r) => sum + r.moodScore, 0) / (sortedRecords.length - mid);

    let trend: 'up' | 'down' | 'stable' = 'stable';
    if (recentAvg > olderAvg + 0.5) trend = 'up';
    else if (recentAvg < olderAvg - 0.5) trend = 'down';

    return { average, trend };
  }
}

export const recordService = new RecordService();

// src/services/health.service.ts
import { nanoid } from 'nanoid';
import type { HealthMetric } from '../types/index.js';
import { store } from '../storage/json-store.js';
import { notificationService } from './notification.service.js';

export interface CreateHealthMetricInput {
  userId: string;
  metricType: 'blood_pressure' | 'heart_rate' | 'weight' | 'blood_sugar' | 'temperature' | 'other';
  value: string;
  unit: string;
  notes?: string;
}

export class HealthService {
  async createHealthMetric(input: CreateHealthMetricInput): Promise<HealthMetric> {
    const metric: HealthMetric = {
      id: nanoid(),
      userId: input.userId,
      recordedAt: new Date().toISOString(),
      metricType: input.metricType,
      value: parseFloat(input.value.split('/')[0]),
      fullValue: input.value,
      unit: input.unit,
      notes: input.notes,
    };
    await store.create('healthMetrics', metric);
    await this.checkAbnormalValues(metric);
    return metric;
  }

  async getUserHealthMetrics(userId: string, limit?: number): Promise<HealthMetric[]> {
    const metrics = await store.findMany('healthMetrics', (m) => m.userId === userId);
    const sorted = metrics.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
    return limit ? sorted.slice(0, limit) : sorted;
  }

  async getLatestByType(userId: string, metricType: string): Promise<HealthMetric | undefined> {
    const metrics = await store.findMany('healthMetrics', (m) => m.userId === userId && m.metricType === metricType);
    if (metrics.length === 0) return undefined;
    return metrics.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
  }

  async deleteHealthMetric(id: string): Promise<boolean> {
    return store.delete('healthMetrics', id);
  }

  async getHealthSummary(userId: string, days: number = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const metrics = await store.findMany('healthMetrics', (m) => m.userId === userId && new Date(m.recordedAt) >= startDate);
    const grouped: Record<string, HealthMetric[]> = {};
    metrics.forEach((m) => {
      if (!grouped[m.metricType]) grouped[m.metricType] = [];
      grouped[m.metricType].push(m);
    });
    const summary: Record<string, any> = {};
    Object.entries(grouped).forEach(([type, values]) => {
      summary[type] = {
        average: values.reduce((sum, m) => sum + m.value, 0) / values.length,
        count: values.length,
        latest: values[0].value,
      };
    });
    return summary;
  }

  private async checkAbnormalValues(metric: HealthMetric) {
    let isAbnormal = false;
    let message = '';
    const displayValue = metric.fullValue || metric.value;
    switch (metric.metricType) {
      case 'blood_pressure': if (metric.value > 140 || metric.value < 90) { isAbnormal = true; message = `血壓異常 (${displayValue} mmHg)`; } break;
      case 'heart_rate': if (metric.value > 100 || metric.value < 60) { isAbnormal = true; message = `心跳異常 (${displayValue} bpm)`; } break;
      case 'blood_sugar': if (metric.value > 140 || metric.value < 70) { isAbnormal = true; message = `血糖異常 (${displayValue} mg/dL)`; } break;
      case 'temperature': if (metric.value > 37.5 || metric.value < 36) { isAbnormal = true; message = `體溫異常 (${displayValue}°C)`; } break;
    }
    if (isAbnormal) {
      const profile = await store.findOne('profiles', (p) => p.userId === metric.userId);
      await notificationService.createNotification({ userId: metric.userId, notificationType: 'alert', title: '健康數據異常', body: message, link: '/health' });
      const user = await store.findById('users', metric.userId);
      if (user) {
        const familyMembers = await store.findMany('users', (u) => u.id !== metric.userId && u.familyIds.some(fId => user.familyIds.includes(fId)));
        for (const member of familyMembers) {
          await notificationService.createNotification({ userId: member.id, notificationType: 'alert', title: `${profile?.fullName || '家人'} 健康數據異常`, body: message, link: `/health` });
        }
      }
    }
  }
}

export const healthService = new HealthService();
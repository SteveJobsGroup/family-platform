import { nanoid } from 'nanoid';
import type { HealthMetric } from '../types/index.js';
import { store } from '../storage/json-store.js';
import { notificationService } from './notification.service.js';

export interface CreateHealthMetricInput {
  userId: string;
  metricType: 'blood_pressure' | 'heart_rate' | 'weight' | 'blood_sugar' | 'temperature' | 'other';
  value: string; // Can be "120/80" for BP or "72" for heart rate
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
      value: parseFloat(input.value.split('/')[0]), // Parse numeric value
      unit: input.unit,
      notes: input.notes,
    };

    await store.create('healthMetrics', metric);

    // Check for abnormal values and create alerts
    await this.checkAbnormalValues(metric);

    return metric;
  }

  async getUserHealthMetrics(userId: string, limit?: number): Promise<HealthMetric[]> {
    const metrics = await store.findMany('healthMetrics', (m) => m.userId === userId);
    const sorted = metrics.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());

    return limit ? sorted.slice(0, limit) : sorted;
  }

  async getLatestByType(userId: string, metricType: string): Promise<HealthMetric | undefined> {
    const metrics = await store.findMany(
      'healthMetrics',
      (m) => m.userId === userId && m.metricType === metricType
    );

    if (metrics.length === 0) return undefined;

    return metrics.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
  }

  async deleteHealthMetric(id: string): Promise<boolean> {
    return store.delete('healthMetrics', id);
  }

  async getHealthSummary(userId: string, days: number = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const metrics = await store.findMany(
      'healthMetrics',
      (m) => m.userId === userId && new Date(m.recordedAt) >= startDate
    );

    // Group by metric type
    const grouped: Record<string, HealthMetric[]> = {};
    metrics.forEach((m) => {
      if (!grouped[m.metricType]) {
        grouped[m.metricType] = [];
      }
      grouped[m.metricType].push(m);
    });

    // Calculate averages and trends
    const summary: Record<string, any> = {};
    Object.entries(grouped).forEach(([type, values]) => {
      const avg = values.reduce((sum, m) => sum + m.value, 0) / values.length;
      summary[type] = {
        average: avg,
        count: values.length,
        latest: values[0].value,
        trend: this.calculateTrend(values),
      };
    });

    return summary;
  }

  private calculateTrend(metrics: HealthMetric[]): 'increasing' | 'decreasing' | 'stable' {
    if (metrics.length < 2) return 'stable';

    const sorted = metrics.sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());
    const first = sorted.slice(0, Math.floor(sorted.length / 2));
    const second = sorted.slice(Math.floor(sorted.length / 2));

    const avgFirst = first.reduce((sum, m) => sum + m.value, 0) / first.length;
    const avgSecond = second.reduce((sum, m) => sum + m.value, 0) / second.length;

    const diff = avgSecond - avgFirst;
    const threshold = avgFirst * 0.05; // 5% change

    if (diff > threshold) return 'increasing';
    if (diff < -threshold) return 'decreasing';
    return 'stable';
  }

  private async checkAbnormalValues(metric: HealthMetric) {
    let isAbnormal = false;
    let message = '';

    switch (metric.metricType) {
      case 'blood_pressure':
        // Assuming value is systolic pressure
        if (metric.value > 140) {
          isAbnormal = true;
          message = `血壓偏高 (${metric.value} mmHg)，建議諮詢醫生`;
        } else if (metric.value < 90) {
          isAbnormal = true;
          message = `血壓偏低 (${metric.value} mmHg)，請注意身體狀況`;
        }
        break;

      case 'heart_rate':
        if (metric.value > 100) {
          isAbnormal = true;
          message = `心跳偏快 (${metric.value} bpm)，請注意休息`;
        } else if (metric.value < 60) {
          isAbnormal = true;
          message = `心跳偏慢 (${metric.value} bpm)，建議諮詢醫生`;
        }
        break;

      case 'blood_sugar':
        if (metric.value > 140) {
          isAbnormal = true;
          message = `血糖偏高 (${metric.value} mg/dL)，請注意飲食`;
        } else if (metric.value < 70) {
          isAbnormal = true;
          message = `血糖偏低 (${metric.value} mg/dL)，請及時補充糖分`;
        }
        break;

      case 'temperature':
        if (metric.value > 37.5) {
          isAbnormal = true;
          message = `體溫偏高 (${metric.value}°C)，可能發燒`;
        } else if (metric.value < 36) {
          isAbnormal = true;
          message = `體溫偏低 (${metric.value}°C)，請注意保暖`;
        }
        break;
    }

    if (isAbnormal) {
      // Get user profile for notification
      const profile = await store.findOne('profiles', (p) => p.userId === metric.userId);

      // Notify the user
      await notificationService.createNotification({
        userId: metric.userId,
        notificationType: 'alert',
        title: '健康數據異常',
        body: message,
        link: '/health',
      });

      // Notify family members (simplified - notify all users in same family)
      const user = await store.findById('users', metric.userId);
      if (user && user.familyIds.length > 0) {
        const familyMembers = await store.findMany(
          'users',
          (u) => u.id !== metric.userId && u.familyIds.some(fId => user.familyIds.includes(fId))
        );

        for (const member of familyMembers) {
          await notificationService.createNotification({
            userId: member.id,
            notificationType: 'alert',
            title: `${profile?.fullName || '家人'} 健康數據異常`,
            body: message,
            link: `/members/${metric.userId}`,
          });
        }
      }
    }
  }
}

export const healthService = new HealthService();

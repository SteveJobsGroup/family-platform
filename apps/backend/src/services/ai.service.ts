// src/services/ai.service.ts
import { nanoid } from 'nanoid';
import type { AIInsight } from '../types/index.js';
import { store } from '../storage/json-store.js';
import { notificationService } from './notification.service.js';

function analyzeSentiment(text: string): { score: number; label: string } {
  const lowerText = text.toLowerCase();
  const negativeWords = ['sad', 'lonely', 'tired', 'pain', 'hurt', 'bad', 'worried', 'anxious', 'depressed'];
  const positiveWords = ['happy', 'good', 'great', 'wonderful', 'joy', 'love', 'nice', 'better', 'well'];
  const negativeCount = negativeWords.filter((word) => lowerText.includes(word)).length;
  const positiveCount = positiveWords.filter((word) => lowerText.includes(word)).length;
  const score = positiveCount - negativeCount;
  if (score <= -2) return { score, label: 'very_negative' };
  if (score === -1) return { score, label: 'negative' };
  if (score === 0) return { score, label: 'neutral' };
  if (score === 1) return { score, label: 'positive' };
  return { score, label: 'very_positive' };
}

export class AIService {
  async analyzeUserHealth(userId: string): Promise<AIInsight[]> {
    const insights: AIInsight[] = [];
    const allRecords = await store.findMany('dailyRecords', (r) => r.userId === userId);
    const sortedRecords = allRecords.sort((a, b) => new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime()).slice(0, 7);

    if (sortedRecords.length === 0) {
      const insight = await this.createInsight({ userId, insightType: 'inactivity_alert', severity: 'warning', title: 'No recent activity', description: 'User has not logged any activity recently. Consider reaching out.', data: { daysSinceLastRecord: 7 } });
      insights.push(insight);
      return insights;
    }

    const daysSinceLastRecord = Math.floor((Date.now() - new Date(sortedRecords[0].recordDate).getTime()) / (1000 * 60 * 60 * 24));
    if (daysSinceLastRecord >= 3) {
      insights.push(await this.createInsight({ userId, insightType: 'inactivity_alert', severity: daysSinceLastRecord >= 5 ? 'critical' : 'warning', title: `No activity for ${daysSinceLastRecord} days`, description: `User hasn't checked in for ${daysSinceLastRecord} days.`, data: { daysSinceLastRecord } }));
    }

    if (sortedRecords.length >= 3) {
      const avgMood = sortedRecords.reduce((sum, r) => sum + r.moodScore, 0) / sortedRecords.length;
      const recentAvg = sortedRecords.slice(0, 3).reduce((sum, r) => sum + r.moodScore, 0) / 3;
      if (recentAvg <= 2 && recentAvg < avgMood - 0.5) {
        insights.push(await this.createInsight({ userId, insightType: 'mood_trend', severity: recentAvg <= 1.5 ? 'critical' : 'warning', title: 'Declining mood pattern detected', description: `Recent mood average (${recentAvg.toFixed(1)}) is lower than usual (${avgMood.toFixed(1)}).`, data: { recentAvg, overallAvg: avgMood } }));
      }
    }

    for (const insight of insights) {
      if (insight.severity === 'critical' || insight.severity === 'warning') {
        const user = await store.findById('users', userId);
        if (user) {
          for (const familyId of user.familyIds) {
            const familyMembers = await store.findMany('familyMembers', (fm) => fm.familyId === familyId && fm.userId !== userId);
            for (const member of familyMembers) {
              await notificationService.createNotification({ userId: member.userId, notificationType: 'alert', title: insight.title, body: insight.description, link: `/insights/${insight.id}` });
            }
          }
        }
      }
    }
    return insights;
  }

  async createInsight(data: Omit<AIInsight, 'id' | 'isResolved' | 'createdAt'>): Promise<AIInsight> {
    const insight: AIInsight = { id: nanoid(), ...data, isResolved: false, createdAt: new Date().toISOString() };
    await store.create('aiInsights', insight);
    return insight;
  }

  async getInsights(userId: string, severity?: string, resolved?: boolean): Promise<AIInsight[]> {
    let insights = await store.findMany('aiInsights', (i) => i.userId === userId);
    if (severity) insights = insights.filter((i) => i.severity === severity);
    if (resolved !== undefined) insights = insights.filter((i) => i.isResolved === resolved);
    return insights.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async resolveInsight(id: string): Promise<AIInsight | undefined> {
    return store.update('aiInsights', id, { isResolved: true, resolvedAt: new Date().toISOString() });
  }
}

export const aiService = new AIService();
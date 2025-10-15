import { nanoid } from 'nanoid';
import type { AIInsight, DailyRecord } from '../types/index.js';
import { store } from '../storage/json-store.js';
import { notificationService } from './notification.service.js';

// Simple sentiment analysis (in production, would call external API or ML model)
function analyzeSentiment(text: string): { score: number; label: string } {
  const lowerText = text.toLowerCase();

  // Negative keywords
  const negativeWords = ['sad', 'lonely', 'tired', 'pain', 'hurt', 'bad', 'worried', 'anxious', 'depressed'];
  const negativeCount = negativeWords.filter((word) => lowerText.includes(word)).length;

  // Positive keywords
  const positiveWords = ['happy', 'good', 'great', 'wonderful', 'joy', 'love', 'nice', 'better', 'well'];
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

    // Get recent records (last 7 days)
    const allRecords = await store.findMany('dailyRecords', (r) => r.userId === userId);
    const sortedRecords = allRecords
      .sort((a, b) => new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime())
      .slice(0, 7);

    // Check for inactivity
    if (sortedRecords.length === 0) {
      const insight = await this.createInsight({
        userId,
        insightType: 'inactivity_alert',
        severity: 'warning',
        title: 'No recent activity',
        description: 'User has not logged any activity recently. Consider reaching out.',
        data: { daysSinceLastRecord: 7 },
      });
      insights.push(insight);
      return insights;
    }

    const daysSinceLastRecord = Math.floor(
      (Date.now() - new Date(sortedRecords[0].recordDate).getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysSinceLastRecord >= 3) {
      const insight = await this.createInsight({
        userId,
        insightType: 'inactivity_alert',
        severity: daysSinceLastRecord >= 5 ? 'critical' : 'warning',
        title: `No activity for ${daysSinceLastRecord} days`,
        description: `User hasn't checked in for ${daysSinceLastRecord} days. Please verify their well-being.`,
        data: { daysSinceLastRecord },
      });
      insights.push(insight);
    }

    // Analyze mood trend
    if (sortedRecords.length >= 3) {
      const avgMood = sortedRecords.reduce((sum, r) => sum + r.moodScore, 0) / sortedRecords.length;
      const recentAvg = sortedRecords.slice(0, 3).reduce((sum, r) => sum + r.moodScore, 0) / 3;

      if (recentAvg <= 2 && recentAvg < avgMood - 0.5) {
        const insight = await this.createInsight({
          userId,
          insightType: 'mood_trend',
          severity: recentAvg <= 1.5 ? 'critical' : 'warning',
          title: 'Declining mood pattern detected',
          description: `Recent mood average (${recentAvg.toFixed(1)}) is significantly lower than usual (${avgMood.toFixed(1)}).`,
          data: { recentAvg, overallAvg: avgMood, days: sortedRecords.length },
        });
        insights.push(insight);
      }

      // Analyze sentiment from notes
      const notesWithSentiment = sortedRecords
        .filter((r) => r.moodNotes)
        .map((r) => ({
          date: r.recordDate,
          sentiment: analyzeSentiment(r.moodNotes!),
        }));

      const negativeCount = notesWithSentiment.filter((n) =>
        ['negative', 'very_negative'].includes(n.sentiment.label)
      ).length;

      if (negativeCount >= 3) {
        const insight = await this.createInsight({
          userId,
          insightType: 'mood_trend',
          severity: 'warning',
          title: 'Negative sentiment in recent notes',
          description: `Detected negative sentiment in ${negativeCount} out of ${notesWithSentiment.length} recent notes.`,
          data: { negativeCount, totalNotes: notesWithSentiment.length },
        });
        insights.push(insight);
      }
    }

    // Send notifications for critical insights
    for (const insight of insights) {
      if (insight.severity === 'critical' || insight.severity === 'warning') {
        // Get user's family members
        const user = await store.findById('users', userId);
        if (user) {
          for (const familyId of user.familyIds) {
            const familyMembers = await store.findMany(
              'familyMembers',
              (fm) => fm.familyId === familyId && fm.userId !== userId
            );

            for (const member of familyMembers) {
              await notificationService.createNotification({
                userId: member.userId,
                notificationType: 'alert',
                title: insight.title,
                body: insight.description,
                link: `/insights/${insight.id}`,
              });
            }
          }
        }
      }
    }

    return insights;
  }

  async createInsight(data: Omit<AIInsight, 'id' | 'isResolved' | 'createdAt'>): Promise<AIInsight> {
    const insight: AIInsight = {
      id: nanoid(),
      ...data,
      isResolved: false,
      createdAt: new Date().toISOString(),
    };

    await store.create('aiInsights', insight);
    return insight;
  }

  async getInsights(userId: string, severity?: string, resolved?: boolean): Promise<AIInsight[]> {
    let insights = await store.findMany('aiInsights', (i) => i.userId === userId);

    if (severity) {
      insights = insights.filter((i) => i.severity === severity);
    }

    if (resolved !== undefined) {
      insights = insights.filter((i) => i.isResolved === resolved);
    }

    return insights.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async resolveInsight(id: string): Promise<AIInsight | undefined> {
    return store.update('aiInsights', id, {
      isResolved: true,
      resolvedAt: new Date().toISOString(),
    });
  }
}

export const aiService = new AIService();

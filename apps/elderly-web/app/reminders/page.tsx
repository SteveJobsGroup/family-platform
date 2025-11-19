'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { ArrowLeft, CheckCircle, Clock, Calendar, Pill, Stethoscope, Activity, Utensils, Repeat } from 'lucide-react'

interface Reminder {
  id: string;
  title: string;
  description?: string;
  reminderTime: string;
  reminderType: string;
  isCompleted: boolean;
  isRecurring: boolean;
}

const getTypeIcon = (type: string) => ({
  'medication': { icon: Pill, color: 'text-red-600', bg: 'bg-red-100', label: '服藥' },
  'appointment': { icon: Stethoscope, color: 'text-blue-600', bg: 'bg-blue-100', label: '看診' },
  'activity': { icon: Activity, color: 'text-green-600', bg: 'bg-green-100', label: '活動' },
  'meal': { icon: Utensils, color: 'text-yellow-600', bg: 'bg-yellow-100', label: '用餐' },
}[type] || { icon: Clock, color: 'text-gray-600', bg: 'bg-gray-100', label: '提醒' });

export default function RemindersPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [isLoadingReminders, setIsLoadingReminders] = useState(true)

  const fetchReminders = useCallback(async () => {
    if (!user) return;
    setIsLoadingReminders(true);
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`http://localhost:3001/api/reminders/user/${user.id}/today`, { headers: { Authorization: `Bearer ${token}` } });
      if (response.ok) setReminders(await response.json());
    } catch (error) {
      console.error('Failed to fetch reminders:', error);
    } finally {
      setIsLoadingReminders(false);
    }
  }, [user]);

  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
    if (user) fetchReminders();
  }, [user, isLoading, router, fetchReminders]);

  const handleComplete = async (id: string) => {
    try {
      const token = localStorage.getItem('auth_token');
      await fetch(`http://localhost:3001/api/reminders/${id}/complete`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` } });
      fetchReminders();
    } catch (error) {
      console.error('Failed to complete reminder:', error);
    }
  };

  if (isLoading || isLoadingReminders) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-xl text-gray-600">載入中...</div></div>
  }
  if (!user) return null;

  const pendingToday = reminders.filter(r => !r.isCompleted).length;

  return (
    <div className="page-container">
      <header className="mb-8">
        <Link href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4 text-lg"><ArrowLeft size={20} /> 返回首頁</Link>
        <h1 className="page-title">今日提醒</h1>
        <p className="page-subtitle">{pendingToday > 0 ? `還有 ${pendingToday} 件事待完成` : '今天的事情都完成了！🎉'}</p>
      </header>
      {reminders.length === 0 ? (
        <div className="app-card bg-white text-center py-12"><CheckCircle size={48} className="mx-auto text-green-400 mb-4" /><p className="text-xl">今天沒有提醒事項</p></div>
      ) : (
        <div className="space-y-4">
          {reminders.map((reminder) => {
            const { icon: Icon, color, bg, label } = getTypeIcon(reminder.reminderType);
            return (
              <div key={reminder.id} className={`app-card transition-all ${reminder.isCompleted ? 'bg-gray-100 border-l-4 border-gray-300' : 'bg-white border-l-4 border-orange-500 shadow-lg'}`}>
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-full ${bg}`}><Icon className={color} size={32} /></div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <span className={`px-3 py-1 ${bg} ${color} rounded-full font-medium`}>{label}</span>
                      <div className="text-lg font-bold text-blue-600"><Clock size={20} className="inline mr-1" /> {new Date(reminder.reminderTime).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                    <h3 className={`text-xl font-bold mb-2 ${reminder.isCompleted ? 'line-through text-gray-500' : 'text-gray-800'}`}>{reminder.title}</h3>
                    {reminder.description && <p className="text-base text-gray-600 mb-3">{reminder.description}</p>}
                    {!reminder.isCompleted ? (
                      <button onClick={() => handleComplete(reminder.id)} className="px-6 py-2 bg-green-500 text-white rounded-lg">✓ 標記完成</button>
                    ) : (
                      <div className="flex items-center gap-2 text-lg text-green-600 font-bold"><CheckCircle size={24} />已完成</div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
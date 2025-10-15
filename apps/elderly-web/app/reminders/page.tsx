'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'

interface Reminder {
  id: string
  title: string
  description?: string
  reminderTime: string
  reminderType: string
  isCompleted: boolean
  isRecurring: boolean
}

export default function RemindersPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [todayReminders, setTodayReminders] = useState<Reminder[]>([])
  const [upcomingReminders, setUpcomingReminders] = useState<Reminder[]>([])
  const [isLoadingReminders, setIsLoadingReminders] = useState(true)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchReminders()
    }
  }, [user])

  const fetchReminders = async () => {
    try {
      const token = localStorage.getItem('auth_token')

      // Fetch today's reminders
      const todayResponse = await fetch(`http://localhost:3001/api/reminders/user/${user?.id}/today`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (todayResponse.ok) {
        const today = await todayResponse.json()
        setTodayReminders(today)
      }

      // Fetch upcoming reminders
      const upcomingResponse = await fetch(`http://localhost:3001/api/reminders/user/${user?.id}/upcoming?days=7`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (upcomingResponse.ok) {
        const upcoming = await upcomingResponse.json()
        setUpcomingReminders(upcoming)
      }
    } catch (error) {
      console.error('Failed to fetch reminders:', error)
    } finally {
      setIsLoadingReminders(false)
    }
  }

  const handleComplete = async (id: string) => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`http://localhost:3001/api/reminders/${id}/complete`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        fetchReminders()
      }
    } catch (error) {
      console.error('Failed to complete reminder:', error)
    }
  }

  const getTypeIcon = (type: string): string => {
    switch (type) {
      case 'medication': return '💊'
      case 'appointment': return '🏥'
      case 'activity': return '🏃'
      case 'meal': return '🍽️'
      default: return '⏰'
    }
  }

  const getTypeLabel = (type: string): string => {
    switch (type) {
      case 'medication': return '服藥'
      case 'appointment': return '看診'
      case 'activity': return '活動'
      case 'meal': return '用餐'
      default: return '提醒'
    }
  }

  const formatTime = (timeStr: string): string => {
    const time = new Date(timeStr)
    return time.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })
  }

  const formatDate = (timeStr: string): string => {
    const time = new Date(timeStr)
    return time.toLocaleDateString('zh-TW', { month: 'long', day: 'numeric', weekday: 'short' })
  }

  if (isLoading || isLoadingReminders) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-elderly-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const completedToday = todayReminders.filter(r => r.isCompleted).length
  const pendingToday = todayReminders.filter(r => !r.isCompleted).length

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link href="/">
            <button className="text-elderly-lg text-blue-600 hover:text-blue-700 mb-4">
              ← 返回首頁
            </button>
          </Link>
          <h1 className="text-elderly-2xl font-bold text-gray-800">今日提醒</h1>
          <p className="text-elderly-lg text-gray-600 mt-2">
            {pendingToday > 0 ? `還有 ${pendingToday} 件事要做` : '今天的事情都完成了！'}
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="elderly-card bg-orange-50 border-2 border-orange-200">
            <div className="text-elderly-base text-gray-600 mb-2">待完成</div>
            <div className="text-elderly-3xl font-bold text-orange-600">{pendingToday}</div>
          </div>
          <div className="elderly-card bg-green-50 border-2 border-green-200">
            <div className="text-elderly-base text-gray-600 mb-2">已完成</div>
            <div className="text-elderly-3xl font-bold text-green-600">{completedToday}</div>
          </div>
        </div>

        {/* Today's Reminders */}
        <div className="mb-8">
          <h2 className="text-elderly-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="text-4xl">📅</span>
            今天
          </h2>

          {todayReminders.length === 0 ? (
            <div className="elderly-card bg-white text-center py-12">
              <div className="text-6xl mb-4">🎉</div>
              <p className="text-elderly-xl text-gray-600">今天沒有提醒事項</p>
            </div>
          ) : (
            <div className="space-y-4">
              {todayReminders.map((reminder) => (
                <div
                  key={reminder.id}
                  className={`elderly-card ${
                    reminder.isCompleted
                      ? 'bg-gray-100 border-2 border-gray-300'
                      : 'bg-white border-2 border-orange-300 shadow-lg'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="text-5xl">{getTypeIcon(reminder.reminderType)}</div>

                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-elderly-base font-medium">
                          {getTypeLabel(reminder.reminderType)}
                        </span>
                        {reminder.isRecurring && (
                          <span className="text-elderly-base">🔄</span>
                        )}
                      </div>

                      <h3 className={`text-elderly-xl font-bold mb-2 ${
                        reminder.isCompleted ? 'line-through text-gray-500' : 'text-gray-800'
                      }`}>
                        {reminder.title}
                      </h3>

                      {reminder.description && (
                        <p className="text-elderly-base text-gray-600 mb-3">
                          {reminder.description}
                        </p>
                      )}

                      <div className="text-elderly-lg font-bold text-blue-600 mb-3">
                        ⏰ {formatTime(reminder.reminderTime)}
                      </div>

                      {!reminder.isCompleted && (
                        <button
                          onClick={() => handleComplete(reminder.id)}
                          className="elderly-button bg-green-500 hover:bg-green-600 text-white"
                        >
                          ✓ 完成
                        </button>
                      )}

                      {reminder.isCompleted && (
                        <div className="flex items-center gap-2 text-elderly-base text-green-600 font-bold">
                          <span className="text-2xl">✅</span>
                          已完成
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Reminders */}
        <div>
          <h2 className="text-elderly-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="text-4xl">📆</span>
            未來 7 天
          </h2>

          {upcomingReminders.length === 0 ? (
            <div className="elderly-card bg-white text-center py-8">
              <p className="text-elderly-base text-gray-600">沒有即將到來的提醒</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingReminders.map((reminder) => (
                <div key={reminder.id} className="elderly-card bg-blue-50 border-2 border-blue-200">
                  <div className="flex items-center gap-4">
                    <div className="text-4xl">{getTypeIcon(reminder.reminderType)}</div>

                    <div className="flex-1">
                      <div className="text-elderly-base text-gray-600 mb-1">
                        {formatDate(reminder.reminderTime)} • {formatTime(reminder.reminderTime)}
                      </div>
                      <h3 className="text-elderly-lg font-bold text-gray-800">
                        {reminder.title}
                      </h3>
                      {reminder.description && (
                        <p className="text-elderly-base text-gray-600 mt-1">
                          {reminder.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Help Section */}
        <div className="mt-8 elderly-card bg-purple-50 border-2 border-purple-200">
          <div className="text-elderly-base text-gray-700 leading-relaxed">
            <div className="flex items-start gap-3">
              <span className="text-3xl">💡</span>
              <div>
                <p className="font-bold mb-2">使用說明：</p>
                <p>• 點擊「✓ 完成」標記已完成的事項</p>
                <p>• 🔄 表示這是重複提醒</p>
                <p>• 家人可以為您新增提醒事項</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

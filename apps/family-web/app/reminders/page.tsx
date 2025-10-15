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
  recurringPattern?: string
}

export default function FamilyRemindersPage() {
  const router = useRouter()
  const { user, profile, isLoading } = useAuth()
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [stats, setStats] = useState<any>(null)
  const [isLoadingReminders, setIsLoadingReminders] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [reminderType, setReminderType] = useState('medication')
  const [reminderDate, setReminderDate] = useState('')
  const [reminderTime, setReminderTime] = useState('09:00')
  const [isRecurring, setIsRecurring] = useState(false)
  const [recurringPattern, setRecurringPattern] = useState('daily')

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchReminders()
      fetchStats()
    }
  }, [user])

  const fetchReminders = async () => {
    try {
      const token = localStorage.getItem('auth_token')

      // For demo, create reminders for the user (in production, for elderly family member)
      const response = await fetch(`http://localhost:3001/api/reminders/user/${user?.id}?includeCompleted=true`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setReminders(data)
      }
    } catch (error) {
      console.error('Failed to fetch reminders:', error)
    } finally {
      setIsLoadingReminders(false)
    }
  }

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`http://localhost:3001/api/reminders/user/${user?.id}/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    }
  }

  const handleSubmit = async () => {
    if (!title.trim() || !reminderDate) {
      alert('請填寫標題和日期')
      return
    }

    setIsSaving(true)

    try {
      const token = localStorage.getItem('auth_token')
      const reminderDateTime = `${reminderDate}T${reminderTime}:00.000Z`

      const response = await fetch('http://localhost:3001/api/reminders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId: user?.id, // In production, this would be the elderly user's ID
          title,
          description: description || undefined,
          reminderTime: reminderDateTime,
          reminderType,
          isRecurring,
          recurringPattern: isRecurring ? recurringPattern : undefined,
        }),
      })

      if (response.ok) {
        alert('✅ 提醒已建立！')
        setTitle('')
        setDescription('')
        setReminderDate('')
        setReminderTime('09:00')
        setIsRecurring(false)
        setShowAddForm(false)
        fetchReminders()
        fetchStats()
      } else {
        alert('❌ 建立失敗，請重試')
      }
    } catch (error) {
      console.error('Create reminder error:', error)
      alert('❌ 建立失敗，請重試')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('確定要刪除這個提醒嗎？')) return

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`http://localhost:3001/api/reminders/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        fetchReminders()
        fetchStats()
      }
    } catch (error) {
      console.error('Failed to delete reminder:', error)
    }
  }

  if (isLoading || isLoadingReminders) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const pendingReminders = reminders.filter(r => !r.isCompleted)
  const completedReminders = reminders.filter(r => r.isCompleted)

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
      default: return '其他'
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <Link href="/">
              <button className="text-blue-600 hover:text-blue-700 flex items-center gap-2">
                <span className="text-2xl">←</span>
                <span>返回首頁</span>
              </button>
            </Link>
            <div className="flex items-center gap-4">
              <span className="text-gray-600">👨 {profile?.fullName}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">提醒管理</h1>
              <p className="text-gray-600 mt-1">為家人建立和管理提醒事項</p>
            </div>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl shadow-lg transition-all hover:shadow-xl"
            >
              ➕ 建立新提醒
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="text-sm text-gray-600 mb-2">總提醒數</div>
              <div className="text-3xl font-bold text-gray-800">{stats.total}</div>
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="text-sm text-gray-600 mb-2">待完成</div>
              <div className="text-3xl font-bold text-orange-600">{stats.pending}</div>
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="text-sm text-gray-600 mb-2">已完成</div>
              <div className="text-3xl font-bold text-green-600">{stats.completed}</div>
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="text-sm text-gray-600 mb-2">完成率</div>
              <div className="text-3xl font-bold text-blue-600">{stats.completionRate}%</div>
            </div>
          </div>
        )}

        {/* Add Form */}
        {showAddForm && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">建立新提醒</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">標題 *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="例如：服用血壓藥"
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">類型</label>
                <select
                  value={reminderType}
                  onChange={(e) => setReminderType(e.target.value)}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                >
                  <option value="medication">💊 服藥</option>
                  <option value="appointment">🏥 看診</option>
                  <option value="activity">🏃 活動</option>
                  <option value="meal">🍽️ 用餐</option>
                  <option value="other">⏰ 其他</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">說明</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="詳細說明..."
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                  rows={2}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">日期 *</label>
                <input
                  type="date"
                  value={reminderDate}
                  onChange={(e) => setReminderDate(e.target.value)}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">時間</label>
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isRecurring}
                    onChange={(e) => setIsRecurring(e.target.checked)}
                    className="w-5 h-5"
                  />
                  <span className="text-sm font-medium text-gray-700">重複提醒</span>
                </label>

                {isRecurring && (
                  <select
                    value={recurringPattern}
                    onChange={(e) => setRecurringPattern(e.target.value)}
                    className="mt-2 w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                  >
                    <option value="daily">每天</option>
                    <option value="weekly">每週</option>
                    <option value="monthly">每月</option>
                  </select>
                )}
              </div>
            </div>

            <div className="flex gap-4 mt-6">
              <button
                onClick={handleSubmit}
                disabled={isSaving}
                className="flex-1 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg disabled:opacity-50 transition-colors font-medium"
              >
                {isSaving ? '建立中...' : '✓ 建立提醒'}
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="flex-1 px-6 py-3 bg-gray-300 hover:bg-gray-400 text-gray-800 rounded-lg transition-colors font-medium"
              >
                取消
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pending Reminders */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              待完成 ({pendingReminders.length})
            </h2>

            {pendingReminders.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-5xl mb-3">✅</div>
                <p className="text-gray-600">沒有待完成的提醒</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {pendingReminders.map((reminder) => (
                  <div key={reminder.id} className="p-4 bg-orange-50 border-2 border-orange-200 rounded-xl">
                    <div className="flex items-start gap-3">
                      <div className="text-3xl">{getTypeIcon(reminder.reminderType)}</div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs px-2 py-1 bg-orange-100 text-orange-700 rounded-full font-medium">
                            {getTypeLabel(reminder.reminderType)}
                          </span>
                          {reminder.isRecurring && <span className="text-sm">🔄</span>}
                        </div>
                        <h3 className="font-semibold text-gray-800 mb-1">{reminder.title}</h3>
                        {reminder.description && (
                          <p className="text-sm text-gray-600 mb-2">{reminder.description}</p>
                        )}
                        <div className="text-sm text-gray-700 font-medium">
                          {new Date(reminder.reminderTime).toLocaleString('zh-TW')}
                        </div>
                        <button
                          onClick={() => handleDelete(reminder.id)}
                          className="mt-2 text-sm text-red-600 hover:text-red-700"
                        >
                          刪除
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Completed Reminders */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              已完成 ({completedReminders.length})
            </h2>

            {completedReminders.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-5xl mb-3">📝</div>
                <p className="text-gray-600">還沒有完成的提醒</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {completedReminders.map((reminder) => (
                  <div key={reminder.id} className="p-4 bg-gray-50 border-2 border-gray-200 rounded-xl opacity-60">
                    <div className="flex items-start gap-3">
                      <div className="text-2xl">{getTypeIcon(reminder.reminderType)}</div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-600 line-through mb-1">
                          {reminder.title}
                        </h3>
                        <div className="text-sm text-gray-500">
                          {new Date(reminder.reminderTime).toLocaleDateString('zh-TW')}
                        </div>
                        <div className="flex items-center gap-2 mt-2 text-sm text-green-600">
                          <span>✅</span>
                          <span>已完成</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

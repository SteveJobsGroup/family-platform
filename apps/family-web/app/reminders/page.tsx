'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { ArrowLeft, Plus, Calendar as CalendarIcon, Pill, Stethoscope, Activity, Utensils, Clock, Repeat, CheckCircle, Trash2, Lightbulb } from 'lucide-react'

interface Reminder {
  id: string
  userId: string 
  title: string
  description?: string
  reminderTime: string
  reminderType: string
  isCompleted: boolean
  isRecurring: boolean
  recurringPattern?: string
  createdAt: string
}

export default function FamilyRemindersPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [stats, setStats] = useState<any>(null)
  const [isLoadingReminders, setIsLoadingReminders] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [reminderType, setReminderType] = useState('medication')
  const [reminderDate, setReminderDate] = useState(new Date().toISOString().split('T')[0]) 
  const [reminderTime, setReminderTime] = useState('09:00')
  const [isRecurring, setIsRecurring] = useState(false)
  const [recurringPattern, setRecurringPattern] = useState('daily')
  const [targetElderlyId, setTargetElderlyId] = useState<string>(''); 
  const [elderlyMembers, setElderlyMembers] = useState<any[]>([]); 


  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchReminders()
      fetchStats()
      fetchElderlyMembers();
    }
  }, [user])

  const fetchElderlyMembers = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const mockElderly = [
        { id: '1', fullName: '王奶奶', avatar: '👵' }, 
      ];
      setElderlyMembers(mockElderly);
      if (mockElderly.length > 0 && !targetElderlyId) {
        setTargetElderlyId(mockElderly[0].id);
      }
    } catch (error) {
      console.error('Failed to fetch elderly members for form:', error);
    }
  };


  const fetchReminders = async () => {
    try {
      const token = localStorage.getItem('auth_token')

      const elderlyIdForFetch = targetElderlyId || '1'; 
      
      const response = await fetch(`http://localhost:3001/api/reminders/user/${elderlyIdForFetch}?includeCompleted=true`, { 
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setReminders(data.sort((a: Reminder, b: Reminder) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      } else {
        console.error("Failed to fetch reminders from API:", response.status, response.statusText);
        setReminders([]);
      }
    } catch (error) {
      console.error('Failed to fetch reminders:', error)
      setReminders([]);
    } finally {
      setIsLoadingReminders(false)
    }
  }

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const elderlyIdForFetch = targetElderlyId || '1'; 

      const response = await fetch(`http://localhost:3001/api/reminders/user/${elderlyIdForFetch}/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setStats(data)
      } else {
        console.error("Failed to fetch stats from API:", response.status, response.statusText);
        setStats(null);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error)
      setStats(null);
    }
  }

  const handleSubmit = async () => {
    if (!title.trim() || !reminderDate || !targetElderlyId) {
      alert('請填寫標題、日期並選擇長輩')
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
          userId: targetElderlyId, 
          title,
          description: description || undefined,
          reminderTime: reminderDateTime,
          reminderType,
          isRecurring,
          recurringPattern: isRecurring ? recurringPattern : undefined,
          createdBy: user?.id, 
        }),
      })

      if (response.ok) {
        alert('✅ 提醒已建立！')
        setTitle('')
        setDescription('')
        setReminderDate(new Date().toISOString().split('T')[0])
        setReminderTime('09:00')
        setIsRecurring(false)
        setRecurringPattern('daily')
        setShowAddForm(false)
        fetchReminders()
        fetchStats()
      } else {
        console.error("Failed to create reminder:", response.status, response.statusText);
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
        alert('提醒已刪除！')
        fetchReminders()
        fetchStats()
      } else {
        console.error("Failed to delete reminder:", response.status, response.statusText);
        alert('❌ 刪除失敗，請重試')
      }
    } catch (error) {
      console.error('Failed to delete reminder:', error)
      alert('❌ 刪除失敗，請重試')
    }
  }

  if (isLoading || isLoadingReminders) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const pendingReminders = reminders.filter(r => !r.isCompleted)
  const completedReminders = reminders.filter(r => r.isCompleted)

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'medication': return <Pill size={20} className="text-red-500" />
      case 'appointment': return <Stethoscope size={20} className="text-blue-500" />
      case 'activity': return <Activity size={20} className="text-green-500" />
      case 'meal': return <Utensils size={20} className="text-yellow-500" />
      default: return <Clock size={20} className="text-gray-500" />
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
    <div className="page-container">
      <header className="app-card mb-6">
        <Link href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4">
          <ArrowLeft size={20} /> 返回儀表板
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
          <div>
            <h1 className="page-title whitespace-nowrap overflow-hidden text-ellipsis">提醒管理</h1>
            <p className="page-subtitle whitespace-nowrap overflow-hidden text-ellipsis">為家人建立和管理提醒事項</p>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="app-button app-button-secondary py-3 whitespace-nowrap !w-auto"
          >
            <Plus size={20} /> 建立新提醒
          </button>
        </div>
      </header>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="app-card">
            <div className="text-sm text-gray-600 mb-2">總提醒數</div>
            <div className="text-3xl font-bold text-gray-800">{stats.total}</div>
          </div>
          <div className="app-card">
            <div className="text-sm text-gray-600 mb-2">待完成</div>
            <div className="text-3xl font-bold text-orange-600">{stats.pending}</div>
          </div>
          <div className="app-card">
            <div className="text-sm text-gray-600 mb-2">已完成</div>
            <div className="text-3xl font-bold text-green-600">{stats.completed}</div>
          </div>
          <div className="app-card">
            <div className="text-sm text-gray-600 mb-2">完成率</div>
            <div className="text-3xl font-bold text-blue-600">{stats.completionRate}%</div>
          </div>
        </div>
      )}

      {showAddForm && (
        <div className="app-card mb-6 animate-fadeIn">
          <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <CalendarIcon size={24} /> 建立新提醒
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">標題 *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：服用血壓藥"
                className="app-input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">類型</label>
              <select
                value={reminderType}
                onChange={(e) => setReminderType(e.target.value)}
                className="app-input"
              >
                <option value="medication">💊 服藥</option>
                <option value="appointment">🏥 看診</option>
                <option value="activity">🏃 活動</option>
                <option value="meal">🍽️ 用餐</option>
                <option value="other">⏰ 其他</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">指定長輩 *</label>
              <select
                value={targetElderlyId}
                onChange={(e) => setTargetElderlyId(e.target.value)}
                className="app-input"
                required
              >
                <option value="">請選擇長輩</option>
                {elderlyMembers.map(member => (
                  <option key={member.id} value={member.id}>{member.fullName}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">說明</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="詳細說明..."
                className="app-input"
                rows={2}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">日期 *</label>
              <input
                type="date"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
                className="app-input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">時間</label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="app-input"
              />
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  className="w-5 h-5 accent-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">重複提醒</span>
              </label>

              {isRecurring && (
                <select
                  value={recurringPattern}
                  onChange={(e) => setRecurringPattern(e.target.value)}
                  className="mt-2 app-input"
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
              className="flex-1 app-button app-button-primary disabled:opacity-50"
            >
              {isSaving ? '建立中...' : '✓ 建立提醒'}
            </button>
            <button
              onClick={() => setShowAddForm(false)}
              className="flex-1 app-button app-button-ghost"
            >
              取消
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="app-card">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            待完成 ({pendingReminders.length})
          </h2>

          {pendingReminders.length === 0 ? (
            <div className="text-center py-8 text-gray-600">
              <CheckCircle size={48} className="mx-auto mb-3 text-green-400" />
              <p className="text-xl">沒有待完成的提醒</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {pendingReminders.map((reminder) => (
                <div key={reminder.id} className="p-4 bg-orange-50 border-2 border-orange-200 rounded-xl">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">{getTypeIcon(reminder.reminderType)}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs px-2 py-1 bg-orange-100 text-orange-700 rounded-full font-medium">
                          {getTypeLabel(reminder.reminderType)}
                        </span>
                        {reminder.isRecurring && <Repeat size={16} className="text-gray-500" />}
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
                        className="mt-2 text-sm text-red-600 hover:text-red-700 flex items-center gap-1"
                      >
                        <Trash2 size={16} /> 刪除
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="app-card">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            已完成 ({completedReminders.length})
          </h2>

          {completedReminders.length === 0 ? (
            <div className="text-center py-8 text-gray-600">
              <CalendarIcon size={48} className="mx-auto mb-3 text-gray-400" />
              <p className="text-xl">還沒有完成的提醒</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {completedReminders.map((reminder) => (
                <div key={reminder.id} className="p-4 bg-gray-50 border-2 border-gray-200 rounded-xl opacity-80">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">{getTypeIcon(reminder.reminderType)}</div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-600 line-through mb-1">
                        {reminder.title}
                      </h3>
                      <div className="text-sm text-gray-500">
                        {new Date(reminder.reminderTime).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div className="flex items-center gap-2 mt-2 text-sm text-green-600 font-medium">
                        <CheckCircle size={16} />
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

      <div className="mt-6 app-card bg-blue-50 border-2 border-blue-200">
        <div className="text-gray-700 flex items-start gap-3">
          <Lightbulb size={24} className="flex-shrink-0 text-blue-600" />
          <div>
            💡 提醒事項會同步顯示在長輩的「今日提醒」頁面，幫助長輩安排每日活動。
          </div>
        </div>
      </div>
    </div>
  )
}
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'

export default function FamilyDashboard() {
  const router = useRouter()
  const { user, profile, isLoading, logout } = useAuth()
  const [allRecords, setAllRecords] = useState<any[]>([])
  const [insights, setInsights] = useState<any[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  const [isLoadingData, setIsLoadingData] = useState(true)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchData()
    }
  }, [user])

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('auth_token')

      // For demo, fetch all users' records
      const usersResponse = await fetch('http://localhost:3001/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (usersResponse.ok) {
        const userData = await usersResponse.json()

        // Get all records (in production, filter by family)
        const recordsResponse = await fetch(
          `http://localhost:3001/api/records/user/${userData.user.id}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        )

        if (recordsResponse.ok) {
          const records = await recordsResponse.json()
          setAllRecords(records)
        }

        // Get insights
        const insightsResponse = await fetch('http://localhost:3001/api/insights', {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (insightsResponse.ok) {
          const insightsData = await insightsResponse.json()
          setInsights(insightsData)
        }

        // Get notifications
        const notificationsResponse = await fetch(`http://localhost:3001/api/notifications/user/${userData.user.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (notificationsResponse.ok) {
          const notificationsData = await notificationsResponse.json()
          setNotifications(notificationsData)
        }
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setIsLoadingData(false)
    }
  }

  if (isLoading || isLoadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const todayRecords = allRecords.filter(
    (r) => r.recordDate === new Date().toISOString().split('T')[0]
  )

  const recentRecords = allRecords
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)

  const criticalAlerts = insights.filter((i) => i.severity === 'critical' && !i.isResolved)
  const warningAlerts = insights.filter((i) => i.severity === 'warning' && !i.isResolved)

  const averageMood =
    allRecords.length > 0
      ? allRecords.reduce((sum, r) => sum + r.moodScore, 0) / allRecords.length
      : 0

  const unreadNotifications = notifications.filter(n => !n.readAt).length

  const moodEmoji = (score: number) => {
    if (score >= 4.5) return '😄'
    if (score >= 3.5) return '😊'
    if (score >= 2.5) return '😐'
    if (score >= 1.5) return '😔'
    return '😢'
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">家庭關懷平台</h1>
              <p className="text-sm text-gray-600 mt-1">Family Living Room</p>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/notifications">
                <button className="relative p-2 text-gray-600 hover:text-gray-900">
                  <span className="text-2xl">🔔</span>
                  {unreadNotifications > 0 && (
                    <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {unreadNotifications}
                    </span>
                  )}
                </button>
              </Link>
              <Link href="/messages">
                <button className="relative p-2 text-gray-600 hover:text-gray-900">
                  <span className="text-2xl">💌</span>
                </button>
              </Link>
              <div className="flex items-center gap-2">
                <span className="text-2xl">👨</span>
                <span className="text-sm font-medium">{profile?.fullName}</span>
              </div>
              <button
                onClick={logout}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
              >
                登出
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <p className="text-sm text-gray-600">總記錄數</p>
                <p className="text-3xl font-bold text-gray-900">{allRecords.length}</p>
              </div>
              <span className="text-4xl">📝</span>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <p className="text-sm text-gray-600">今日記錄</p>
                <p className="text-3xl font-bold text-green-600">{todayRecords.length}</p>
              </div>
              <span className="text-4xl">✅</span>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <p className="text-sm text-gray-600">待處理提醒</p>
                <p className="text-3xl font-bold text-orange-600">
                  {criticalAlerts.length + warningAlerts.length}
                </p>
              </div>
              <span className="text-4xl">⚠️</span>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <p className="text-sm text-gray-600">平均心情</p>
                <p className="text-3xl font-bold text-blue-600">
                  {moodEmoji(averageMood)} {averageMood.toFixed(1)}
                </p>
              </div>
              <span className="text-4xl">💙</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Recent Activity */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b">
                <h2 className="text-xl font-semibold text-gray-900">最近活動</h2>
              </div>
              <div className="p-6">
                {recentRecords.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500">還沒有記錄</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {recentRecords.map((record) => {
                      const moodLabels = ['', '😢', '😔', '😐', '😊', '😄']
                      return (
                        <div key={record.id} className="flex items-start gap-4 pb-4 border-b">
                          <span className="text-3xl">{moodLabels[record.moodScore]}</span>
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">記錄了心情</p>
                            <p className="text-sm text-gray-600">
                              心情分數: {record.moodScore}/5
                              {record.moodNotes && ` - "${record.moodNotes}"`}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(record.createdAt).toLocaleString('zh-TW')}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Alerts */}
            {(criticalAlerts.length > 0 || warningAlerts.length > 0) && (
              <div className="bg-orange-50 border-2 border-orange-200 rounded-lg shadow">
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <span className="text-2xl">⚠️</span>
                    需要關注
                  </h3>
                  <div className="space-y-3">
                    {criticalAlerts.map((alert) => (
                      <div key={alert.id} className="bg-red-100 p-4 rounded-lg border border-red-300">
                        <p className="font-medium text-red-900">{alert.title}</p>
                        <p className="text-sm text-red-700 mt-1">{alert.description}</p>
                        <p className="text-xs text-red-600 mt-2">
                          {new Date(alert.createdAt).toLocaleString('zh-TW')}
                        </p>
                      </div>
                    ))}
                    {warningAlerts.map((alert) => (
                      <div key={alert.id} className="bg-white p-4 rounded-lg border border-orange-300">
                        <p className="font-medium text-gray-900">{alert.title}</p>
                        <p className="text-sm text-gray-700 mt-1">{alert.description}</p>
                        <p className="text-xs text-gray-500 mt-2">
                          {new Date(alert.createdAt).toLocaleString('zh-TW')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">快速操作</h3>
                <div className="space-y-2">
                  <Link href="/messages">
                    <button className="w-full px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-left font-medium">
                      💌 發送訊息
                    </button>
                  </Link>
                  <Link href="/members">
                    <button className="w-full px-4 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg text-left font-medium">
                      👥 管理家庭成員
                    </button>
                  </Link>
                  <Link href="/notifications">
                    <button className="w-full px-4 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-left font-medium">
                      🔔 查看所有通知
                    </button>
                  </Link>
                  <Link href="/health">
                    <button className="w-full px-4 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg text-left font-medium">
                      ❤️ 健康數據儀表板
                    </button>
                  </Link>
                  <Link href="/reminders">
                    <button className="w-full px-4 py-3 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg text-left font-medium">
                      ⏰ 提醒管理
                    </button>
                  </Link>
                </div>
              </div>
            </div>

            {/* Tips */}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <span className="text-2xl">💡</span>
                關懷建議
              </h3>
              <p className="text-sm text-gray-700 leading-relaxed">
                {averageMood >= 4
                  ? '家人心情狀態良好，繼續保持關心！'
                  : averageMood >= 3
                  ? '整體情況不錯，可以多關心最近的生活。'
                  : '建議多花時間陪伴和溝通，了解是否需要幫助。'}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

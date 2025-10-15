'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'

interface Notification {
  id: string
  userId: string
  notificationType: 'message' | 'alert' | 'reminder' | 'achievement'
  title: string
  body: string
  link?: string
  isRead: boolean
  createdAt: string
}

export default function NotificationsPage() {
  const router = useRouter()
  const { user, profile, isLoading } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(true)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchNotifications()
    }
  }, [user])

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`http://localhost:3001/api/notifications/user/${user?.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setNotifications(data)
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    } finally {
      setIsLoadingNotifications(false)
    }
  }

  const markAsRead = async (notificationId: string) => {
    try {
      const token = localStorage.getItem('auth_token')
      await fetch(`http://localhost:3001/api/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      fetchNotifications()
    } catch (error) {
      console.error('Failed to mark as read:', error)
    }
  }

  const markAllAsRead = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const unreadIds = notifications.filter(n => !n.readAt).map(n => n.id)

      await Promise.all(
        unreadIds.map(id =>
          fetch(`http://localhost:3001/api/notifications/${id}/read`, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${token}` },
          })
        )
      )

      fetchNotifications()
    } catch (error) {
      console.error('Failed to mark all as read:', error)
    }
  }

  const deleteNotification = async (notificationId: string) => {
    if (!confirm('確定要刪除這則通知嗎？')) return

    try {
      const token = localStorage.getItem('auth_token')
      await fetch(`http://localhost:3001/api/notifications/${notificationId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      fetchNotifications()
    } catch (error) {
      console.error('Failed to delete notification:', error)
    }
  }

  if (isLoading || isLoadingNotifications) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const filteredNotifications = filter === 'unread'
    ? notifications.filter(n => !n.isRead)
    : notifications

  const unreadCount = notifications.filter(n => !n.isRead).length

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'message': return '💌'
      case 'alert': return '⚠️'
      case 'reminder': return '🔔'
      case 'achievement': return '🏆'
      default: return '📢'
    }
  }

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'message': return 'bg-blue-50 border-blue-300'
      case 'alert': return 'bg-red-50 border-red-300'
      case 'reminder': return 'bg-yellow-50 border-yellow-300'
      case 'achievement': return 'bg-green-50 border-green-300'
      default: return 'bg-gray-50 border-gray-300'
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-6">
      <div className="max-w-4xl mx-auto">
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
              <h1 className="text-3xl font-bold text-gray-800">通知中心</h1>
              <p className="text-gray-600 mt-1">
                {unreadCount > 0 ? `${unreadCount} 則未讀通知` : '所有通知已讀'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm transition-colors"
              >
                全部標記為已讀
              </button>
            )}
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-6">
          <div className="flex border-b">
            <button
              onClick={() => setFilter('all')}
              className={`flex-1 px-6 py-4 font-semibold transition-colors ${
                filter === 'all'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              全部通知 ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`flex-1 px-6 py-4 font-semibold transition-colors ${
                filter === 'unread'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              未讀 ({unreadCount})
            </button>
          </div>
        </div>

        {/* Notifications List */}
        {filteredNotifications.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="text-6xl mb-4">🔔</div>
            <p className="text-xl text-gray-600">
              {filter === 'unread' ? '沒有未讀通知' : '還沒有通知'}
            </p>
            <p className="text-gray-500 mt-2">
              {filter === 'unread' ? '所有通知都已閱讀' : '通知會顯示在這裡'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredNotifications.map((notification) => {
              const isUnread = !notification.readAt

              return (
                <div
                  key={notification.id}
                  className={`bg-white rounded-2xl shadow-lg overflow-hidden transition-all hover:shadow-xl ${
                    isUnread ? 'border-l-4 border-blue-500' : ''
                  }`}
                >
                  <div className="p-6">
                    <div className="flex items-start gap-4">
                      {/* Icon */}
                      <div className="text-4xl">
                        {getNotificationIcon(notification.notificationType)}
                      </div>

                      {/* Content */}
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-gray-800">
                              {notification.title}
                            </h3>
                            {isUnread && (
                              <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
                                新
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-gray-500">
                            {new Date(notification.createdAt).toLocaleString('zh-TW', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>

                        <p className="text-gray-700 mb-3">{notification.body}</p>

                        {/* Actions */}
                        <div className="flex gap-3">
                          {notification.link && (
                            <Link href={notification.link}>
                              <button
                                onClick={() => markAsRead(notification.id)}
                                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm transition-colors"
                              >
                                查看詳情
                              </button>
                            </Link>
                          )}
                          {isUnread && (
                            <button
                              onClick={() => markAsRead(notification.id)}
                              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg text-sm transition-colors"
                            >
                              標記已讀
                            </button>
                          )}
                          <button
                            onClick={() => deleteNotification(notification.id)}
                            className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg text-sm transition-colors"
                          >
                            刪除
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Help */}
        <div className="mt-6 bg-purple-50 border-2 border-purple-200 rounded-2xl p-6">
          <div className="text-gray-700">
            💡 點擊「查看詳情」可跳轉到相關頁面 • 點擊「標記已讀」可標記為已讀
          </div>
        </div>
      </div>
    </div>
  )
}

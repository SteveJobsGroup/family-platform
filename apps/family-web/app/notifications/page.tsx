'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { ArrowLeft, CheckCheck, MessageSquare, AlertTriangle, Calendar, Award, Bell as BellIcon, Trash2, Lightbulb } from 'lucide-react'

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
  const { user, isLoading } = useAuth()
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
        setNotifications(data.sort((a: Notification, b: Notification) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      } else {
        console.error("Failed to fetch notifications from API:", response.status, response.statusText);
        setNotifications([]);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
      setNotifications([]);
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
      const unreadIds = notifications.filter(n => !n.isRead).map(n => n.id)

      if (unreadIds.length === 0) { 
        alert('沒有未讀通知');
        return;
      }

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
      <div className="min-h-screen flex items-center justify-center">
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
      case 'message': return <MessageSquare size={24} className="text-blue-500"/>
      case 'alert': return <AlertTriangle size={24} className="text-red-500"/>
      case 'reminder': return <Calendar size={24} className="text-yellow-500"/>
      case 'achievement': return <Award size={24} className="text-green-500"/>
      default: return <BellIcon size={24} className="text-gray-500"/>
    }
  }

  return (
    <div className="page-container max-w-4xl">
      <header className="app-card mb-6">
        <Link href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4">
          <ArrowLeft size={20} /> 返回儀表板
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
          <div>
            <h1 className="page-title whitespace-nowrap overflow-hidden text-ellipsis">通知中心</h1>
            <p className="page-subtitle whitespace-nowrap overflow-hidden text-ellipsis">{unreadCount > 0 ? `${unreadCount} 則未讀通知` : '所有通知已讀'}</p>
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllAsRead} className="app-button app-button-ghost py-2 !w-auto px-4 text-sm whitespace-nowrap">
              <CheckCheck size={18} /> 全部標記為已讀
            </button>
          )}
        </div>
      </header>

      <div className="app-card overflow-hidden mb-6">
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

      <>
        {filteredNotifications.length === 0 ? (
          <div className="app-card text-center py-12 text-gray-600">
            <BellIcon size={48} className="mx-auto mb-4 text-gray-400" />
            <p className="text-xl">
              {filter === 'unread' ? '沒有未讀通知' : '還沒有通知'}
            </p>
            <p className="text-gray-500 mt-2">
              {filter === 'unread' ? '所有通知都已閱讀' : '通知會顯示在這裡'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredNotifications.map((notification) => {
              const isUnread = !notification.isRead

              return (
                <div
                  key={notification.id}
                  className={`app-card overflow-hidden transition-all hover:shadow-xl ${
                    isUnread ? 'border-l-4 border-blue-500' : ''
                  }`}
                >
                  <div className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0">
                        {getNotificationIcon(notification.notificationType)}
                      </div>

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
                          <div className="text-sm text-gray-500 flex-shrink-0">
                            {new Date(notification.createdAt).toLocaleString('zh-TW', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>

                        <p className="text-gray-700 mb-3">{notification.body}</p>

                        <div className="flex flex-wrap gap-3">
                          {notification.link && (
                            <Link href={notification.link} passHref>
                              <button
                                onClick={() => markAsRead(notification.id)}
                                className="app-button-primary !w-auto px-4 py-2 text-sm whitespace-nowrap"
                              >
                                查看詳情
                              </button>
                            </Link>
                          )}
                          {isUnread && (
                            <button
                              onClick={() => markAsRead(notification.id)}
                              className="app-button-ghost !w-auto px-4 py-2 text-sm whitespace-nowrap"
                            >
                              標記已讀
                            </button>
                          )}
                          <button
                            onClick={() => deleteNotification(notification.id)}
                            className="bg-red-100 hover:bg-red-200 text-red-600 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap"
                          >
                            <Trash2 size={16} className="inline-block mr-1" /> 刪除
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

        <div className="mt-6 app-card bg-purple-50 border-2 border-purple-200">
          <div className="text-gray-700 flex items-start gap-3">
            <Lightbulb size={24} className="flex-shrink-0 text-purple-600" />
            <div>
              💡 點擊「查看詳情」可跳轉到相關頁面 • 點擊「標記已讀」可標記為已讀
            </div>
          </div>
        </div>
      </>
    </div>
  )
}
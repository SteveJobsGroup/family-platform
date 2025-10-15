'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'

interface Message {
  id: string
  familyId: string
  senderId: string
  recipientId?: string
  content: string
  messageType: 'text' | 'gift' | 'sticker'
  readAt?: string
  createdAt: string
}

export default function MessagesPage() {
  const router = useRouter()
  const { user, profile, isLoading } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoadingMessages, setIsLoadingMessages] = useState(true)
  const [showCompose, setShowCompose] = useState(false)
  const [messageContent, setMessageContent] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [selectedElderlyId, setSelectedElderlyId] = useState<string>('')

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchMessages()
    }
  }, [user])

  const fetchMessages = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`http://localhost:3001/api/messages/user/${user?.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setMessages(data)
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error)
    } finally {
      setIsLoadingMessages(false)
    }
  }

  const handleSend = async () => {
    if (!messageContent.trim()) {
      alert('請輸入訊息內容')
      return
    }

    if (!selectedElderlyId) {
      alert('請選擇收件人')
      return
    }

    setIsSending(true)

    try {
      const token = localStorage.getItem('auth_token')
      const familyId = user?.familyIds[0] || 'default-family'

      const response = await fetch('http://localhost:3001/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          familyId,
          recipientId: selectedElderlyId,
          content: messageContent,
        }),
      })

      if (response.ok) {
        alert('✅ 訊息已送出！')
        setMessageContent('')
        setShowCompose(false)
        setSelectedElderlyId('')
        fetchMessages()
      }
    } catch (error) {
      console.error('Send message error:', error)
      alert('❌ 送出失敗，請重試')
    } finally {
      setIsSending(false)
    }
  }

  const markAsRead = async (messageId: string) => {
    try {
      const token = localStorage.getItem('auth_token')
      await fetch(`http://localhost:3001/api/messages/${messageId}/read`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      fetchMessages()
    } catch (error) {
      console.error('Failed to mark as read:', error)
    }
  }

  if (isLoading || isLoadingMessages) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  // Separate sent and received messages
  const receivedMessages = messages.filter((m) => m.recipientId === user.id)
  const sentMessages = messages.filter((m) => m.senderId === user.id)
  const unreadCount = receivedMessages.filter((m) => !m.readAt).length

  // Get unique elderly users for recipient selection
  const elderlyUserIds = Array.from(new Set(messages.map(m => m.senderId === user.id ? m.recipientId : m.senderId).filter(Boolean)))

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
              <h1 className="text-3xl font-bold text-gray-800">家人訊息</h1>
              <p className="text-gray-600 mt-1">
                {unreadCount > 0 ? `${unreadCount} 則未讀訊息` : '所有訊息已讀'}
              </p>
            </div>
            <button
              onClick={() => setShowCompose(!showCompose)}
              className="px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl shadow-lg transition-all hover:shadow-xl"
            >
              ✉️ 傳送新訊息
            </button>
          </div>
        </div>

        {/* Compose Form */}
        {showCompose && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 animate-fadeIn">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">新訊息</h3>

            {/* Recipient Selection */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">收件人</label>
              <select
                value={selectedElderlyId}
                onChange={(e) => setSelectedElderlyId(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
              >
                <option value="">請選擇長輩</option>
                {elderlyUserIds.map((id) => (
                  <option key={id} value={id}>
                    長輩 ({id?.substring(0, 8)}...)
                  </option>
                ))}
              </select>
            </div>

            <textarea
              value={messageContent}
              onChange={(e) => setMessageContent(e.target.value)}
              placeholder="輸入您想說的話..."
              className="w-full p-4 border-2 border-gray-300 rounded-lg min-h-[150px] focus:border-blue-500 focus:outline-none"
              maxLength={1000}
            />
            <div className="text-sm text-gray-500 mt-2 text-right">
              {messageContent.length}/1000 字
            </div>
            <div className="flex gap-4 mt-4">
              <button
                onClick={handleSend}
                disabled={isSending}
                className="flex-1 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg disabled:opacity-50 transition-colors"
              >
                {isSending ? '送出中...' : '✓ 送出'}
              </button>
              <button
                onClick={() => {
                  setShowCompose(false)
                  setMessageContent('')
                  setSelectedElderlyId('')
                }}
                className="flex-1 px-6 py-3 bg-gray-300 hover:bg-gray-400 text-gray-800 rounded-lg transition-colors"
              >
                取消
              </button>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="flex border-b">
            <button className="flex-1 px-6 py-4 font-semibold text-blue-600 border-b-2 border-blue-600 bg-blue-50">
              收到的訊息 ({receivedMessages.length})
            </button>
            <button className="flex-1 px-6 py-4 font-semibold text-gray-600 hover:bg-gray-50">
              已發送 ({sentMessages.length})
            </button>
          </div>

          {/* Messages List */}
          <div className="p-6">
            {receivedMessages.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">💌</div>
                <p className="text-xl text-gray-600">還沒有收到訊息</p>
                <p className="text-gray-500 mt-2">長輩傳來的訊息會顯示在這裡</p>
              </div>
            ) : (
              <div className="space-y-4">
                {receivedMessages.map((message) => {
                  const isUnread = !message.readAt

                  return (
                    <div
                      key={message.id}
                      className={`p-6 rounded-xl border-2 transition-all hover:shadow-md cursor-pointer ${
                        isUnread
                          ? 'bg-blue-50 border-blue-300'
                          : 'bg-white border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => isUnread && markAsRead(message.id)}
                    >
                      <div className="flex items-start gap-4">
                        {/* Avatar */}
                        <div className="text-5xl">👵</div>

                        {/* Content */}
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-gray-800">長輩</span>
                              {isUnread && (
                                <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                                  新訊息
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-gray-500">
                              {new Date(message.createdAt).toLocaleString('zh-TW', {
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>

                          <div className="text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-lg">
                            {message.content}
                          </div>

                          {/* Quick Reply */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setShowCompose(true)
                              setSelectedElderlyId(message.senderId)
                              setMessageContent('')
                            }}
                            className="mt-3 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm transition-colors"
                          >
                            快速回覆
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Help */}
        <div className="mt-6 bg-purple-50 border-2 border-purple-200 rounded-2xl p-6">
          <div className="text-gray-700">
            💡 點擊未讀訊息可標記為已讀 • 點擊「快速回覆」可回覆長輩
          </div>
        </div>
      </div>
    </div>
  )
}

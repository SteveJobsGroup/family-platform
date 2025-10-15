'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'

export default function MessagesPage() {
  const router = useRouter()
  const { user, profile, isLoading } = useAuth()
  const [messages, setMessages] = useState<any[]>([])
  const [isLoadingMessages, setIsLoadingMessages] = useState(true)
  const [showCompose, setShowCompose] = useState(false)
  const [replyTo, setReplyTo] = useState<any>(null)
  const [messageContent, setMessageContent] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [familyMembers, setFamilyMembers] = useState<any[]>([])
  const [selectedRecipient, setSelectedRecipient] = useState<string>('')

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchMessages()
      fetchFamilyMembers()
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

  const fetchFamilyMembers = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      // Get unique senders/recipients from messages to build family list
      const response = await fetch(`http://localhost:3001/api/messages/user/${user?.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        // Extract unique family member IDs
        const memberIds = new Set<string>()
        data.forEach((msg: any) => {
          if (msg.senderId !== user?.id) memberIds.add(msg.senderId)
          if (msg.recipientId && msg.recipientId !== user?.id) memberIds.add(msg.recipientId)
        })

        // Create family members array
        const members = Array.from(memberIds).map(id => ({
          id,
          name: '家人',
        }))

        setFamilyMembers(members)

        // Set default recipient if available
        if (members.length > 0 && !selectedRecipient) {
          setSelectedRecipient(members[0].id)
        }
      }
    } catch (error) {
      console.error('Failed to fetch family members:', error)
    }
  }

  const handleReply = (message: any) => {
    setReplyTo(message)
    setSelectedRecipient(message.senderId)
    setShowCompose(true)
    setMessageContent('')
  }

  const handleSend = async () => {
    if (!messageContent.trim()) {
      alert('請輸入訊息內容')
      return
    }

    // Determine recipient - either from reply or selected
    const recipientId = replyTo?.senderId || selectedRecipient

    if (!recipientId) {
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
          recipientId,
          content: messageContent,
        }),
      })

      if (response.ok) {
        alert('✅ 訊息已送出！')
        setMessageContent('')
        setShowCompose(false)
        setReplyTo(null)
        fetchMessages()
      }
    } catch (error) {
      console.error('Send message error:', error)
      alert('❌ 送出失敗，請重試')
    } finally {
      setIsSending(false)
    }
  }

  const getSenderInfo = async (senderId: string) => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch('http://localhost:3001/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const data = await response.json()
        return data.profile
      }
    } catch (error) {
      return null
    }
  }

  if (isLoading || isLoadingMessages) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-elderly-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  // Separate sent and received messages
  const receivedMessages = messages.filter((m) => m.recipientId === user.id || !m.recipientId)
  const unreadCount = receivedMessages.filter((m) => !m.readAt).length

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
          <h1 className="text-elderly-2xl font-bold text-gray-800">家人留言</h1>
          <p className="text-elderly-lg text-gray-600 mt-2">
            {unreadCount > 0 ? `${unreadCount} 則未讀訊息` : '所有訊息已讀'}
          </p>
        </div>

        {/* Compose Button */}
        <button
          onClick={() => {
            setShowCompose(true)
            setReplyTo(null)
            setMessageContent('')
          }}
          className="elderly-button w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-lg mb-6"
        >
          ✉️ 傳送新訊息給家人
        </button>

        {/* Compose Form */}
        {showCompose && (
          <div className="elderly-card bg-white mb-6 animate-fadeIn">
            <h3 className="text-elderly-xl font-semibold text-gray-800 mb-4">
              {replyTo ? '回覆訊息' : '新訊息'}
            </h3>

            {/* Quick Templates */}
            <div className="mb-4">
              <p className="text-elderly-base text-gray-700 mb-2 font-semibold">快速回覆：</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setMessageContent('我很好，不用擔心 😊')}
                  className="elderly-button bg-blue-100 hover:bg-blue-200 text-gray-800 text-elderly-base"
                >
                  ✓ 我很好
                </button>
                <button
                  onClick={() => setMessageContent('謝謝你的關心 ❤️')}
                  className="elderly-button bg-green-100 hover:bg-green-200 text-gray-800 text-elderly-base"
                >
                  ❤️ 謝謝關心
                </button>
                <button
                  onClick={() => setMessageContent('今天天氣不錯 ☀️')}
                  className="elderly-button bg-yellow-100 hover:bg-yellow-200 text-gray-800 text-elderly-base"
                >
                  ☀️ 天氣不錯
                </button>
                <button
                  onClick={() => setMessageContent('想你了 💕')}
                  className="elderly-button bg-pink-100 hover:bg-pink-200 text-gray-800 text-elderly-base"
                >
                  💕 想你了
                </button>
              </div>
            </div>

            {/* Recipient Selection - only show for new messages */}
            {!replyTo && familyMembers.length > 0 && (
              <div className="mb-4">
                <label className="text-elderly-base text-gray-700 mb-2 block font-semibold">
                  收件人：
                </label>
                <select
                  value={selectedRecipient}
                  onChange={(e) => setSelectedRecipient(e.target.value)}
                  className="w-full text-elderly-base p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                >
                  {familyMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} ({member.id.substring(0, 8)}...)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {replyTo && (
              <div className="bg-gray-100 p-4 rounded-lg mb-4">
                <p className="text-elderly-base text-gray-600">回覆給: 家人</p>
                <p className="text-sm text-gray-500 mt-1">"{replyTo.content.substring(0, 50)}..."</p>
              </div>
            )}
            <textarea
              value={messageContent}
              onChange={(e) => setMessageContent(e.target.value)}
              placeholder="輸入您想說的話..."
              className="w-full text-elderly-base p-4 border-2 border-gray-300 rounded-lg min-h-[150px] focus:border-blue-500 focus:outline-none"
              maxLength={1000}
            />
            <div className="text-elderly-base text-gray-500 mt-2 text-right">
              {messageContent.length}/1000 字
            </div>
            <div className="flex gap-4 mt-4">
              <button
                onClick={handleSend}
                disabled={isSending}
                className="elderly-button flex-1 bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50"
              >
                {isSending ? '送出中...' : '✓ 送出'}
              </button>
              <button
                onClick={() => {
                  setShowCompose(false)
                  setReplyTo(null)
                  setMessageContent('')
                }}
                className="elderly-button flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800"
              >
                取消
              </button>
            </div>
          </div>
        )}

        {/* Messages List */}
        {messages.length === 0 ? (
          <div className="elderly-card bg-white text-center py-12">
            <div className="text-6xl mb-4">💌</div>
            <p className="text-elderly-xl text-gray-600">還沒有訊息</p>
            <p className="text-elderly-base text-gray-500 mt-2">家人傳來的訊息會顯示在這裡</p>
          </div>
        ) : (
          <div className="space-y-4">
            {receivedMessages.map((message) => {
              const isFromMe = message.senderId === user.id
              const isUnread = !message.readAt && !isFromMe

              return (
                <div
                  key={message.id}
                  className={`elderly-card hover:shadow-lg transition-all cursor-pointer ${
                    isUnread ? 'bg-blue-50 border-2 border-blue-300' : 'bg-white'
                  } ${isFromMe ? 'bg-green-50' : ''}`}
                >
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className="text-6xl flex-shrink-0">
                      {isFromMe ? '👵' : '👨'}
                    </div>

                    {/* Content */}
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-elderly-lg font-semibold text-gray-800">
                          {isFromMe ? profile?.fullName : '家人'}
                          {isUnread && (
                            <span className="ml-2 bg-red-500 text-white text-sm px-2 py-1 rounded-full">
                              新
                            </span>
                          )}
                        </div>
                        <div className="text-elderly-base text-gray-500">
                          {new Date(message.createdAt).toLocaleString('zh-TW', {
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>

                      <div className="text-elderly-base text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-lg">
                        {message.content}
                      </div>

                      {/* Reply Button */}
                      {!isFromMe && (
                        <button
                          onClick={() => handleReply(message)}
                          className="mt-4 px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-elderly-base"
                        >
                          回覆
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Help */}
        <div className="mt-6 elderly-card bg-purple-50 border-2 border-purple-200">
          <div className="text-elderly-base text-gray-700">
            💡 點擊「回覆」按鈕可以回覆家人的訊息
          </div>
        </div>
      </div>
    </div>
  )
}

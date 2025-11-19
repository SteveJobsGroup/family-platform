'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { ArrowLeft, Send, MessageSquare as MessageSquareIcon, User as UserIcon, X, Smile, Heart, Sun, Zap, Reply, CheckCheck, Lightbulb } from 'lucide-react'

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
  const { user, isLoading } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoadingMessages, setIsLoadingMessages] = useState(true)
  const [showCompose, setShowCompose] = useState(false)
  const [messageContent, setMessageContent] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [selectedElderlyId, setSelectedElderlyId] = useState<string>('') 
  const [elderlyMembers, setElderlyMembers] = useState<any[]>([]) 

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchMessages()
      fetchElderlyMembers()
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
        setMessages(data.sort((a: Message, b: Message) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()))
      } else {
        console.error("Failed to fetch messages from API:", response.status, response.statusText);
        setMessages([]);
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error)
      setMessages([]);
    } finally {
      setIsLoadingMessages(false)
    }
  }

  const fetchElderlyMembers = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const profileRes = await fetch('http://localhost:3001/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (profileRes.ok) {
        const profileData = await profileRes.json();
        const familyId = profileData.user.familyIds?.[0];
        if (familyId) {
          const mockElderly = [
            { id: '1', fullName: '王奶奶', avatar: '👵' }, 
          ];
          setElderlyMembers(mockElderly);
          if (mockElderly.length > 0 && !selectedElderlyId) {
            setSelectedElderlyId(mockElderly[0].id);
          }
        }
      } else {
        console.error("Failed to fetch profile for elderly members:", profileRes.status, profileRes.statusText);
      }
    } catch (error) {
      console.error('Failed to fetch elderly members:', error);
    }
  };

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
      const familyId = user?.familyIds?.[0] || 'default-family'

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
        fetchMessages()
      } else {
        console.error("Failed to send message:", response.status, response.statusText);
        alert('❌ 送出失敗，請重試')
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
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const receivedMessages = messages.filter((m) => m.recipientId === user.id);
  const unreadCount = receivedMessages.filter((m) => !m.readAt).length;

  return (
    <div className="page-container">
      <header className="app-card mb-6">
        <Link href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4">
          <ArrowLeft size={20} /> 返回儀表板
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
          <div>
            <h1 className="page-title whitespace-nowrap overflow-hidden text-ellipsis">家人訊息</h1>
            <p className="page-subtitle whitespace-nowrap overflow-hidden text-ellipsis">{unreadCount > 0 ? `${unreadCount} 則未讀訊息` : '所有訊息已讀'}</p>
          </div>
          <button
            onClick={() => {
              setShowCompose(!showCompose);
              setMessageContent('');
              if (elderlyMembers.length > 0 && !selectedElderlyId) {
                setSelectedElderlyId(elderlyMembers[0].id);
              }
            }}
            className="app-button app-button-secondary py-3 whitespace-nowrap !w-auto"
          >
            <Send size={18} /> 傳送新訊息
          </button>
        </div>
      </header>

      {showCompose && (
        <div className="app-card mb-6 animate-fadeIn">
          <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Send size={20} /> 新訊息
          </h3>

          <div className="mb-4">
            <p className="text-sm text-gray-700 mb-2 font-semibold">快速回覆：</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button onClick={() => setMessageContent('您好嗎？😊')} className="app-button-ghost py-2 text-sm">
                <Smile size={16} className="inline mr-1" /> 您好嗎？
              </button>
              <button onClick={() => setMessageContent('我很想您 ❤️')} className="app-button-ghost py-2 text-sm">
                <Heart size={16} className="inline mr-1" /> 我很想您
              </button>
              <button onClick={() => setMessageContent('今天天氣很好 ☀️')} className="app-button-ghost py-2 text-sm">
                <Sun size={16} className="inline mr-1" /> 天氣很好
              </button>
              <button onClick={() => setMessageContent('最近怎麼樣？💬')} className="app-button-ghost py-2 text-sm">
                <Zap size={16} className="inline mr-1" /> 最近怎麼樣？
              </button>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">收件人</label>
            <select
              value={selectedElderlyId}
              onChange={(e) => setSelectedElderlyId(e.target.value)}
              className="app-input"
            >
              <option value="">請選擇長輩</option>
              {elderlyMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.fullName} ({member.avatar})
                </option>
              ))}
            </select>
          </div>

          <textarea
            value={messageContent}
            onChange={(e) => setMessageContent(e.target.value)}
            placeholder="輸入您想說的話..."
            className="app-input min-h-[120px]"
            maxLength={1000}
          />
          <div className="text-sm text-gray-500 mt-2 text-right">
            {messageContent.length}/1000 字
          </div>
          <div className="flex gap-4 mt-4">
            <button
              onClick={handleSend}
              disabled={isSending}
              className="flex-1 app-button app-button-primary disabled:opacity-50"
            >
              {isSending ? '送出中...' : '✓ 送出'}
            </button>
            <button
              onClick={() => {
                setShowCompose(false);
                setMessageContent('');
                setSelectedElderlyId(''); 
              }}
              className="flex-1 app-button app-button-ghost"
            >
              取消
            </button>
          </div>
        </div>
      )}

      <div className="app-card overflow-hidden">
        <div className="flex border-b">
          <button className="flex-1 px-6 py-4 font-semibold text-blue-600 border-b-2 border-blue-600 bg-blue-50">
            收到的訊息 ({receivedMessages.length})
          </button>
        </div>

        <div className="p-6">
          {receivedMessages.length === 0 ? (
            <div className="text-center py-12 text-gray-600">
              <MessageSquareIcon size={48} className="mx-auto mb-4 text-gray-400" />
              <p className="text-xl">還沒有收到訊息</p>
              <p className="text-gray-500 mt-2">長輩傳來的訊息會顯示在這裡</p>
            </div>
          ) : (
            <div className="space-y-4">
              {receivedMessages.map((message) => {
                const isUnread = !message.readAt

                return (
                  <div
                    key={message.id}
                    className={`app-card transition-all hover:shadow-md cursor-pointer ${
                      isUnread
                        ? 'bg-blue-50 border-l-4 border-blue-300'
                        : 'bg-white border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => isUnread && markAsRead(message.id)}
                  >
                    <div className="flex items-start gap-4">
                      <div className="text-4xl flex-shrink-0">👵</div> 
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

                        <button
                          onClick={(e) => {
                            e.stopPropagation(); 
                            setShowCompose(true);
                            setSelectedElderlyId(message.senderId); 
                            setMessageContent('');
                          }}
                          className="mt-3 px-4 py-2 app-button-primary !w-auto text-sm"
                        >
                          <Reply size={16} /> 快速回覆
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

      <div className="mt-6 app-card bg-purple-50 border-2 border-purple-200">
        <div className="text-gray-700 flex items-start gap-3">
          <Lightbulb size={24} className="flex-shrink-0 text-purple-600" />
          <div>
            💡 點擊未讀訊息可標記為已讀 • 點擊「快速回覆」可回覆長輩
          </div>
        </div>
      </div>
    </div>
  )
}
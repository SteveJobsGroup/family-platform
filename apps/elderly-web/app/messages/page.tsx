'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { ArrowLeft, Send, MessageSquare, Smile, Heart, Sun, Zap } from 'lucide-react'

interface FamilyMember {
  id: string;
  fullName: string;
  role: string;
}
interface Message {
  id: string;
  content: string;
  senderId: string;
  recipientId?: string;
  createdAt: string;
  readAt?: string;
}

export default function MessagesPage() {
  const router = useRouter()
  const { user, profile, isLoading } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoadingMessages, setIsLoadingMessages] = useState(true)
  const [showCompose, setShowCompose] = useState(false)
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const [messageContent, setMessageContent] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [selectedRecipient, setSelectedRecipient] = useState<string>('')

  const fetchMessages = useCallback(async () => {
    if (!user) return;
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`http://localhost:3001/api/messages/user/${user.id}`, { headers: { Authorization: `Bearer ${token}` } });
      if (response.ok) setMessages(await response.json());
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    } finally {
      setIsLoadingMessages(false);
    }
  }, [user]);

  const fetchFamilyMembers = useCallback(async () => {
    if (!user || !user.familyIds || user.familyIds.length === 0) return;
    try {
      const token = localStorage.getItem('auth_token');
      const familyId = user.familyIds[0];
      const response = await fetch(`http://localhost:3001/api/family/${familyId}/members`, { headers: { Authorization: `Bearer ${token}` } });
      if (response.ok) {
        const membersData = (await response.json()).filter((member: FamilyMember) => member.id !== user.id);
        setFamilyMembers(membersData);
        if (!selectedRecipient && membersData.length > 0) setSelectedRecipient(membersData[0].id);
      }
    } catch (error) {
      console.error('Failed to fetch family members:', error);
    }
  }, [user, selectedRecipient]);

  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
    if (user) { fetchMessages(); fetchFamilyMembers(); }
  }, [user, isLoading, router, fetchMessages, fetchFamilyMembers]);

  const handleReply = (message: Message) => {
    setReplyTo(message);
    setSelectedRecipient(message.senderId);
    setShowCompose(true);
    setMessageContent('');
  };

  const handleSend = async () => {
    if (!messageContent.trim()) { alert('請輸入訊息內容'); return; }
    const recipientId = replyTo?.senderId || selectedRecipient;
    if (!recipientId) { alert('請選擇一位家人'); return; }
    setIsSending(true);
    try {
      const token = localStorage.getItem('auth_token');
      const familyId = user?.familyIds?.[0];
      if (!familyId) throw new Error('找不到家庭資訊');
      await fetch('http://localhost:3001/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ familyId, recipientId, content: messageContent }),
      });
      setMessageContent(''); setShowCompose(false); setReplyTo(null); fetchMessages();
    } catch (error) {
      alert('❌ 送出失敗');
    } finally {
      setIsSending(false);
    }
  };
  
  const getSenderName = (senderId: string) => {
    if (senderId === user?.id) return profile?.fullName || '我';
    return familyMembers.find(m => m.id === senderId)?.fullName || '家人';
  };

  if (isLoading || isLoadingMessages) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-xl text-gray-600">載入中...</div></div>
  }
  if (!user) return null;

  return (
    <div className="page-container">
      <header className="mb-8">
        <Link href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4 text-lg"><ArrowLeft size={20} /> 返回首頁</Link>
        <h1 className="page-title">家人留言</h1>
      </header>
      <button onClick={() => { setShowCompose(true); setReplyTo(null); }} className="app-button app-button-secondary shadow-lg mb-6"><Send /> 傳送新訊息給家人</button>
      {showCompose && (
        <div className="app-card bg-white mb-6 animate-fadeIn">
          <h3 className="text-xl font-semibold mb-4">{replyTo ? `回覆給 ${getSenderName(replyTo.senderId)}` : '新訊息'}</h3>
          {!replyTo && familyMembers.length > 0 && (
            <div className="mb-4">
              <label className="text-base text-gray-700 mb-2 block font-semibold">傳送給：</label>
              <select value={selectedRecipient} onChange={(e) => setSelectedRecipient(e.target.value)} className="app-input">
                {familyMembers.map((member) => <option key={member.id} value={member.id}>{member.fullName}</option>)}
              </select>
            </div>
          )}
          <textarea value={messageContent} onChange={(e) => setMessageContent(e.target.value)} placeholder="輸入您想說的話..." className="app-input min-h-[120px]" />
          <div className="flex gap-4 mt-4">
            <button onClick={handleSend} disabled={isSending} className="app-button flex-1 app-button-primary disabled:opacity-50">{isSending ? '送出中...' : '✓ 送出'}</button>
            <button onClick={() => setShowCompose(false)} className="app-button flex-1 app-button-ghost">取消</button>
          </div>
        </div>
      )}
      {messages.length === 0 ? (
        <div className="app-card bg-white text-center py-12"><MessageSquare size={48} className="mx-auto text-gray-400 mb-4" /><p className="text-xl">還沒有訊息</p></div>
      ) : (
        <div className="space-y-4">
          {messages.map((message) => {
            const isFromMe = message.senderId === user.id;
            return (
              <div key={message.id} className="app-card">
                <div className="flex items-start gap-4">
                  <div className="text-4xl flex-shrink-0">{isFromMe ? '👵' : '👨‍👩‍👧‍👦'}</div>
                  <div className="flex-1">
                    <div className="font-semibold">{getSenderName(message.senderId)}</div>
                    <div className="text-base text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-lg">{message.content}</div>
                    {!isFromMe && <button onClick={() => handleReply(message)} className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg">回覆</button>}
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
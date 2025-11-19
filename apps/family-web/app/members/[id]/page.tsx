'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { ArrowLeft, UserPlus, Smile, MessageSquare, Lightbulb, Trash2, X } from 'lucide-react'

interface Member {
  id: string
  fullName: string
  role: 'elderly' | 'family' | 'caregiver'
  avatar: string
  lastActive?: string
  moodAverage?: number
  recordCount?: number
  isCurrentUser?: boolean; 
}

export default function MembersPage() {
  const router = useRouter()
  const { user, profile, isLoading } = useAuth() 
  const [members, setMembers] = useState<Member[]>([])
  const [isLoadingMembers, setIsLoadingMembers] = useState(true)
  const [showInviteForm, setShowInviteForm] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [isInviting, setIsInviting] = useState(false)
  const [inviteError, setInviteError] = useState('')

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user && profile) {
      fetchMembers()
    }
  }, [user, profile]) 

  // --- 核心修正點：簡化並修正 fetchMembers 邏輯 ---
  const fetchMembers = async () => {
    setIsLoadingMembers(true);
    try {
      const token = localStorage.getItem('auth_token');
      const familyId = user?.familyIds?.[0]; 
      
      if (!familyId || !token) {
        throw new Error("用戶未加入任何家庭或 Token 無效");
      }

      const response = await fetch(`http://localhost:3001/api/family/${familyId}/members`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('無法獲取家庭成員列表');
      }

      const fetchedMembers: Member[] = await response.json();
      
      // 在獲取到的列表基礎上，找到當前用戶並進行標記
      const processedMembers = fetchedMembers.map(member => {
        if (member.id === user?.id) {
          // 只修改找到的那個成員，而不是添加新成員
          return { 
            ...member, 
            fullName: `${profile?.fullName || member.fullName} (您)`, 
            isCurrentUser: true 
          };
        }
        return { ...member, isCurrentUser: false };
      });

      setMembers(processedMembers);
    } catch (error: any) {
      console.error('Failed to fetch members:', error);
      alert(`數據獲取失敗: ${error.message}`);
      setMembers([]); 
    } finally {
      setIsLoadingMembers(false);
    }
  }

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) {
      setInviteError('請輸入有效的電子郵件地址');
      return;
    }
    setIsInviting(true);
    setInviteError('');
    
    try {
      const token = localStorage.getItem('auth_token');
      const familyId = user?.familyIds?.[0]; 
      if (!familyId) throw new Error("找不到家庭 ID");
      
      const response = await fetch('http://localhost:3001/api/family/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email: inviteEmail }), 
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || '邀請失敗，請檢查 Email 是否已註冊');
      }

      alert(`✅ 邀請已發送至 ${inviteEmail}，請提醒對方接受邀請！`);
      setShowInviteForm(false);
      setInviteEmail('');
      fetchMembers(); 
    } catch (error: any) {
      console.error('Invitation error:', error);
      setInviteError(error.message);
    } finally {
      setIsInviting(false);
    }
  };

  const handleDeleteMember = async (memberId: string, memberName: string) => {
    const cleanMemberName = memberName.replace(/\s\(您\)$/, '');
    if (!confirm(`您確定要將「${cleanMemberName}」從家庭中移除嗎？此操作不可逆！`)) {
      return;
    }

    try {
      const token = localStorage.getItem('auth_token');
      const familyId = user?.familyIds?.[0];
      if (!familyId) throw new Error("找不到家庭 ID");
      
      const response = await fetch(`http://localhost:3001/api/family/${familyId}/members/${memberId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || '移除失敗');
      }

      alert(`✅ 已成功將「${cleanMemberName}」移除家庭。`);
      fetchMembers(); 
    } catch (error: any) {
      console.error('Deletion error:', error);
      alert(`❌ 移除失敗：${error.message}`);
    }
  };
  
  const getRoleName = (role: string) => {
    switch (role) {
      case 'elderly': return '長輩'
      case 'family': return '家人'
      case 'caregiver': return '照護者'
      default: return '成員'
    }
  }

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'elderly': return 'bg-purple-100 text-purple-700'
      case 'family': return 'bg-blue-100 text-blue-700'
      case 'caregiver': return 'bg-green-100 text-green-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  if (isLoading || isLoadingMembers || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) return null

  const elderlyMembers = members.filter(m => m.role === 'elderly')
  const generalMembers = members.filter(m => m.role === 'family' || m.role === 'caregiver');

  return (
    <div className="page-container">
      <header className="app-card mb-6">
        <Link href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4">
          <ArrowLeft size={20} /> 返回家庭小屋
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
          <div>
            <h1 className="page-title whitespace-nowrap overflow-hidden text-ellipsis">{members.length > 0 ? '家庭成員' : '尚無家庭成員'}</h1>
            <p className="page-subtitle whitespace-nowrap overflow-hidden text-ellipsis">{members.length > 0 ? `共 ${members.length} 位成員` : '點擊下方按鈕邀請新成員'}</p>
          </div>
          <button onClick={() => setShowInviteForm(true)} className="app-button app-button-secondary py-3 whitespace-nowrap !w-auto">
            <UserPlus size={20} /> 邀請新成員
          </button>
        </div>
      </header>

      {showInviteForm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="app-card w-full max-w-md animate-fadeIn">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">邀請新成員</h3>
              <button onClick={() => setShowInviteForm(false)} className="text-gray-500 hover:text-gray-800">
                <X size={24} />
              </button>
            </div>
            <p className="text-gray-600 mb-4">請輸入您想邀請的家庭成員的電子郵件地址。系統將會發送一封邀請信給他們。</p>
            <form onSubmit={handleInvite}>
              <div className="space-y-4">
                <div>
                  <label htmlFor="invite-email" className="block text-sm font-medium text-gray-700 mb-1">電子郵件</label>
                  <input
                    id="invite-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="app-input"
                    placeholder="member@example.com"
                    required
                  />
                </div>
                {inviteError && <p className="text-sm text-red-600">{inviteError}</p>}
                <button
                  type="submit"
                  disabled={isInviting}
                  className="app-button app-button-primary py-3 disabled:opacity-50"
                >
                  {isInviting ? '發送中...' : '發送邀請'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {elderlyMembers.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span className="text-2xl">👵</span>
            長輩 ({elderlyMembers.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {elderlyMembers.map((member) => (
              <div key={member.id} className="app-card relative group app-card-hover">
                <Link href={`/members/${member.id}`} className="block">
                  <div className="flex items-start gap-4">
                    <div className="text-6xl flex-shrink-0">{member.avatar}</div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xl font-semibold text-gray-800">
                          {member.fullName}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRoleColor(member.role)}`}>
                          {getRoleName(member.role)}
                        </span>
                      </div>
                      <div className="space-y-2 mb-3">
                        <div className="flex items-center gap-2 text-gray-700">
                          <Smile size={18} className="flex-shrink-0" />
                          <span>平均心情: <span className="font-semibold">{member.moodAverage?.toFixed(1) || 'N/A'}</span></span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <MessageSquare size={18} className="flex-shrink-0" />
                          <span>已記錄 <span className="font-semibold">{member.recordCount || 0}</span> 次</span>
                        </div>
                      </div>
                      {member.lastActive && (
                        <div className="text-sm text-gray-500">
                          最後活動: {new Date(member.lastActive).toLocaleString('zh-TW')}
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
                {member.id !== user?.id && (
                  <button onClick={() => handleDeleteMember(member.id, member.fullName)} className="absolute top-4 right-4 p-2 bg-red-100 text-red-600 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {generalMembers.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span className="text-2xl">👨‍👩‍👧</span>
            家人 & 照護者 ({generalMembers.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {generalMembers.map((member) => (
              <div key={member.id} className="app-card relative group">
                <div className="flex items-start gap-4">
                  <div className="text-5xl flex-shrink-0">{member.avatar}</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-semibold text-gray-800">
                        {member.fullName}
                      </h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRoleColor(member.role)}`}>
                        {getRoleName(member.role)}
                      </span>
                    </div>
                    {member.lastActive && (
                      <div className="text-sm text-gray-500">
                        最後活動: {new Date(member.lastActive).toLocaleString('zh-TW')}
                      </div>
                    )}
                  </div>
                </div>
                {member.id !== user?.id && (
                  <button onClick={() => handleDeleteMember(member.id, member.fullName)} className="absolute top-4 right-4 p-2 bg-red-100 text-red-600 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
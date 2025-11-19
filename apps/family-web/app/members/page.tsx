'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { ArrowLeft, UserPlus, Smile, MessageSquare, Trash2, X, Clock } from 'lucide-react'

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

  const fetchMembers = useCallback(async () => {
    if (!user || !profile) return;
    setIsLoadingMembers(true);
    try {
      const token = localStorage.getItem('auth_token');
      const familyId = user.familyIds?.[0];
      if (!familyId) throw new Error("您尚未加入任何家庭");

      const response = await fetch(`http://localhost:3001/api/family/${familyId}/members`, { headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error('無法獲取家庭成員列表');
      
      const fetchedMembers: Member[] = await response.json();
      setMembers(fetchedMembers);
    } catch (error: any) {
      console.error('Failed to fetch members:', error);
      setMembers([]);
    } finally {
      setIsLoadingMembers(false);
    }
  }, [user, profile]);

  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
    if (user && profile) fetchMembers();
  }, [user, profile, isLoading, router, fetchMembers]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsInviting(true);
    setInviteError('');
    try {
      const token = localStorage.getItem('auth_token');
      const familyId = user?.familyIds?.[0];
      if (!familyId) throw new Error("找不到家庭 ID");
      
      const response = await fetch(`http://localhost:3001/api/family/${familyId}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email: inviteEmail, role: 'family' }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '邀請失敗');
      }
      setShowInviteForm(false);
      setInviteEmail('');
      fetchMembers();
    } catch (error: any) {
      setInviteError(error.message);
    } finally {
      setIsInviting(false);
    }
  };

  const handleDeleteMember = async (member: Member) => {
    if (member.isCurrentUser) return;
    if (!confirm(`確定要將「${member.fullName}」從家庭中移除嗎？`)) return;
    try {
      const token = localStorage.getItem('auth_token');
      const familyId = user?.familyIds?.[0];
      if (!familyId) throw new Error("找不到家庭 ID");
      await fetch(`http://localhost:3001/api/family/${familyId}/members/${member.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      fetchMembers();
    } catch (error: any) {
      alert(`❌ 移除失敗：${error.message}`);
    }
  };

  const getRoleName = (role: string) => ({ elderly: '長輩', family: '家人', caregiver: '照護者' }[role] || '成員');
  const getRoleColor = (role: string) => ({ elderly: 'bg-purple-100 text-purple-700', family: 'bg-blue-100 text-blue-700', caregiver: 'bg-green-100 text-green-700' }[role] || 'bg-gray-100 text-gray-700');
  const formatLastActive = (dateString?: string) => {
    if (!dateString) return '暫無活動';
    const date = new Date(dateString);
    return date.toLocaleString('zh-TW', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  if (isLoading || isLoadingMembers) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-xl">載入中...</div></div>
  }
  if (!user) return null;

  const elderlyMembers = members.filter(m => m.role === 'elderly');
  const generalMembers = members.filter(m => m.role !== 'elderly');

  return (
    <div className="page-container">
      <header className="app-card mb-6">
        <Link href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4"><ArrowLeft size={20} /> 返回家庭小屋</Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="page-title">家庭成員</h1>
            <p className="page-subtitle">共 {members.length} 位成員</p>
          </div>
          <button onClick={() => setShowInviteForm(true)} className="app-button app-button-secondary py-3 !w-full sm:!w-auto"><UserPlus size={20} /> 邀請新成員</button>
        </div>
      </header>

      {showInviteForm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="app-card w-full max-w-md animate-fadeIn">
            <div className="flex justify-between items-center mb-4"><h3 className="text-xl font-bold">邀請新成員</h3><button onClick={() => setShowInviteForm(false)}><X size={24} /></button></div>
            <form onSubmit={handleInvite} className="space-y-4">
              <input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className="app-input" placeholder="member@example.com" required />
              {inviteError && <p className="text-sm text-red-600">{inviteError}</p>}
              <button type="submit" disabled={isInviting} className="app-button app-button-primary py-3 disabled:opacity-50">{isInviting ? '發送中...' : '發送邀請'}</button>
            </form>
          </div>
        </div>
      )}
      
      {/* --- 長輩成員區塊 --- */}
      {elderlyMembers.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">👵 長輩 ({elderlyMembers.length})</h2>
          {/* [排版優化] 使用 Grid 佈局，手機為 1 欄，電腦為 2 欄 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {elderlyMembers.map((member) => (
              //  [排版優化] 卡片主體使用 Flexbox 直向佈局，確保內容能被推向底部
              <div key={member.id} className="app-card relative group app-card-hover flex flex-col h-full">
                {/*  clickable area */}
                <Link href={`/health?memberId=${member.id}`} className="flex flex-col flex-grow">
                  {/* 1. 頂部區域: 頭像、姓名、角色 */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="text-6xl flex-shrink-0">{member.avatar}</div>
                      <div className="flex-grow">
                        <h3 className="text-xl font-bold text-gray-800">{member.isCurrentUser ? `${profile?.fullName} (您)` : member.fullName}</h3>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRoleColor(member.role)}`}>{getRoleName(member.role)}</span>
                      </div>
                    </div>
                  </div>

                  {/* 2. 中間資訊區域: 統計數據 */}
                  <div className="mt-4 space-y-2 text-gray-700">
                    <div className="flex items-center gap-2">
                      <Smile size={18} className="text-blue-500" />
                      <span>平均心情: <span className="font-semibold">{member.moodAverage?.toFixed(1) || 'N/A'}</span></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MessageSquare size={18} className="text-green-500" />
                      <span>已記錄 <span className="font-semibold">{member.recordCount || 0}</span> 次</span>
                    </div>
                  </div>
                  
                  {/* 3. 底部區域: 最後活動時間 (mt-auto 將其推至底部) */}
                  <div className="mt-auto pt-4 text-sm text-gray-500 flex items-center gap-2">
                    <Clock size={16}/>
                    <span>最後活動: {formatLastActive(member.lastActive)}</span>
                  </div>
                </Link>
                
                {/* 刪除按鈕 */}
                {!member.isCurrentUser && (<button onClick={() => handleDeleteMember(member)} className="absolute top-4 right-4 p-2 bg-red-100 text-red-600 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={18} /></button>)}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* --- 家人與照護者區塊 --- */}
      {generalMembers.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold text-gray-800 mb-4">👨‍👩‍👧‍👦 家人 & 照護者 ({generalMembers.length})</h2>
           {/* [排版優化] Grid 佈局，手機 1 欄，平板 2 欄，電腦 3 欄 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {generalMembers.map((member) => (
              <div key={member.id} className="app-card relative group flex flex-col h-full">
                  {/* 1. 頂部區域 */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="text-5xl flex-shrink-0">{member.avatar}</div>
                      <div className='flex-grow'>
                        <h3 className="text-lg font-bold text-gray-800">{member.isCurrentUser ? `${profile?.fullName} (您)` : member.fullName}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRoleColor(member.role)}`}>{getRoleName(member.role)}</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* 2. 底部區域 */}
                  <div className="mt-auto pt-4 text-sm text-gray-500 flex items-center gap-2">
                     <Clock size={16}/>
                     <span>最後活動: {formatLastActive(member.lastActive)}</span>
                  </div>
                
                {!member.isCurrentUser && (<button onClick={() => handleDeleteMember(member)} className="absolute top-4 right-4 p-2 bg-red-100 text-red-600 rounded-full opacity-0 group-hover:opacity-100"><Trash2 size={18} /></button>)}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
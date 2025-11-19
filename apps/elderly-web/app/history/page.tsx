'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { ArrowLeft, Activity } from 'lucide-react'

const moodMap: Record<number, { emoji: string; label: string }> = {
  5: { emoji: '😄', label: '非常開心' }, 4: { emoji: '😊', label: '開心' }, 3: { emoji: '😐', label: '還好' },
  2: { emoji: '😔', label: '有點難過' }, 1: { emoji: '😢', label: '很難過' },
};

export default function HistoryPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [records, setRecords] = useState<any[]>([])
  const [isLoadingRecords, setIsLoadingRecords] = useState(true)

  const fetchRecords = useCallback(async () => {
    if (!user) return;
    setIsLoadingRecords(true);
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`http://localhost:3001/api/records/user/${user.id}`, { headers: { Authorization: `Bearer ${token}` } });
      if (response.ok) {
        const data = await response.json();
        setRecords(data.sort((a: any, b: any) => new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime()));
      }
    } catch (error) {
      console.error('Failed to fetch records:', error);
    } finally {
      setIsLoadingRecords(false);
    }
  }, [user]);

  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
    if (user) fetchRecords();
  }, [user, isLoading, router, fetchRecords]);

  if (isLoading || isLoadingRecords) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-xl text-gray-600">載入中...</div></div>
  }
  if (!user) return null;

  return (
    <div className="page-container">
      <header className="mb-8">
        <Link href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4 text-lg"><ArrowLeft size={20} /> 返回首頁</Link>
        <h1 className="page-title">我的心情日誌</h1>
        <p className="page-subtitle">回顧您最近的心情記錄</p>
      </header>
      {records.length === 0 ? (
        <div className="app-card bg-white text-center py-12">
          <Activity size={48} className="mx-auto text-gray-400 mb-4" />
          <p className="text-xl text-gray-600">還沒有記錄</p>
          <Link href="/record"><button className="app-button bg-blue-500 hover:bg-blue-600 text-white mt-6 max-w-xs mx-auto">立即記錄</button></Link>
        </div>
      ) : (
        <div className="space-y-4">
          {records.map((record) => {
            const moodInfo = moodMap[record.moodScore];
            return (
              <div key={record.id} className="app-card app-card-hover">
                <div className="flex items-start gap-4">
                  <div className="text-5xl flex-shrink-0">{moodInfo.emoji}</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-xl font-semibold">{moodInfo.label}</div>
                      <div className="text-base text-gray-500">{new Date(record.recordDate).toLocaleDateString('zh-TW')}</div>
                    </div>
                    {record.moodNotes && <div className="text-base text-gray-600 mt-2 bg-gray-50 p-3 rounded-lg">{record.moodNotes}</div>}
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
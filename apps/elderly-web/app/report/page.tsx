'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import MoodChart from '@/components/MoodChart'
import { ArrowLeft, BarChart2 } from 'lucide-react'

export default function ReportPage() {
  const router = useRouter()
  const { user, profile, isLoading } = useAuth()
  const [records, setRecords] = useState<any[]>([])
  const [isLoadingRecords, setIsLoadingRecords] = useState(true)
  const [period, setPeriod] = useState<'7' | '14' | '30'>('7')

  const fetchRecords = useCallback(async () => {
    if (!user) return;
    setIsLoadingRecords(true);
    try {
      const token = localStorage.getItem('auth_token');
      const endDate = new Date().toISOString().split('T')[0];
      const startDate = new Date(Date.now() - parseInt(period) * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const response = await fetch(`http://localhost:3001/api/records/user/${user.id}?startDate=${startDate}&endDate=${endDate}`, { headers: { Authorization: `Bearer ${token}` } });
      if (response.ok) {
        setRecords((await response.json()).sort((a: any, b: any) => new Date(a.recordDate).getTime() - new Date(b.recordDate).getTime()));
      }
    } catch (error) {
      console.error('Failed to fetch records:', error);
    } finally {
      setIsLoadingRecords(false);
    }
  }, [user, period]);

  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
    if (user) fetchRecords();
  }, [user, isLoading, router, fetchRecords]);

  if (isLoading || isLoadingRecords) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-xl text-gray-600">載入中...</div></div>
  }
  if (!user) return null;

  return (
    <div className="page-container max-w-6xl">
      <header className="mb-8">
        <Link href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4 text-lg"><ArrowLeft size={20} /> 返回首頁</Link>
        <h1 className="page-title">心情統計報告</h1>
        <p className="page-subtitle">{profile?.fullName} 的心情分析</p>
      </header>
      <div className="flex gap-4 mb-8">
        {(['7', '14', '30'] as const).map((p) => (
          <button key={p} onClick={() => setPeriod(p)} className={`px-6 py-3 rounded-lg text-lg font-semibold transition-all ${period === p ? 'bg-blue-500 text-white shadow-md' : 'bg-white text-gray-700 hover:bg-gray-100'}`}>最近{p}天</button>
        ))}
      </div>
      {records.length === 0 ? (
        <div className="app-card bg-white text-center py-12"><BarChart2 size={48} className="mx-auto text-gray-400 mb-4" /><p className="text-xl">這段時間還沒有記錄</p></div>
      ) : (
        <div className="app-card bg-white mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">心情趨勢圖</h2>
          <MoodChart data={records.map((r) => ({ date: r.recordDate, score: r.moodScore }))} />
        </div>
      )}
    </div>
  )
}
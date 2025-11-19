'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { ArrowLeft, Check } from 'lucide-react'

const moods = [
  { score: 5, emoji: '😄', label: '非常開心', color: 'bg-green-500', ring: 'ring-green-300' },
  { score: 4, emoji: '😊', label: '開心', color: 'bg-lime-500', ring: 'ring-lime-300' },
  { score: 3, emoji: '😐', label: '還好', color: 'bg-yellow-500', ring: 'ring-yellow-300' },
  { score: 2, emoji: '😔', label: '有點難過', color: 'bg-orange-500', ring: 'ring-orange-300' },
  { score: 1, emoji: '😢', label: '很難過', color: 'bg-red-500', ring: 'ring-red-300' },
]

export default function RecordPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [selectedMood, setSelectedMood] = useState<number | null>(null)
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isLoading && !user) router.push('/login')
  }, [user, isLoading, router])

  const handleSubmit = async () => {
    if (selectedMood === null) { alert('請選擇您今天的心情'); return; }
    if (!user) return;
    setIsSubmitting(true)
    try {
      const token = localStorage.getItem('auth_token')
      const familyId = user.familyIds?.[0]
      if (!familyId) throw new Error("未加入家庭")
      const response = await fetch('http://localhost:3001/api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ familyId, recordDate: new Date().toISOString().split('T')[0], moodScore: selectedMood, moodNotes: notes || undefined }),
      })
      if (!response.ok) throw new Error('記錄失敗')
      router.push('/')
    } catch (error) {
      alert('❌ 記錄失敗，請重試')
    } finally {
      setIsSubmitting(false)
    }
  }
  
  if (isLoading || !user) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-xl text-gray-600">載入中...</div></div>
  }

  return (
    <div className="page-container">
      <header className="mb-8">
        <Link href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4 text-lg"><ArrowLeft size={20} /> 返回家庭小屋</Link>
        <h1 className="page-title">記錄今天的心情</h1>
        <p className="page-subtitle">{new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}</p>
      </header>
      <div className="app-card bg-white mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-6">您今天感覺如何？</h2>
        <div className="grid grid-cols-1 gap-4">
          {moods.map((mood) => (
            <button key={mood.score} onClick={() => setSelectedMood(mood.score)} className={`app-button justify-start ${selectedMood === mood.score ? `${mood.color} text-white scale-[1.02] ring-4 ${mood.ring}` : 'bg-gray-100 text-gray-800 hover:bg-gray-200'}`}>
              <span className="text-4xl mr-4 w-12 text-center flex-shrink-0">{mood.emoji}</span>
              <span className="text-xl">{mood.label}</span>
            </button>
          ))}
        </div>
      </div>
      {selectedMood !== null && (
        <div className="app-card bg-white mb-6 animate-fadeIn">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">想說些什麼嗎？（選填）</h2>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="例如：今天天氣很好..." className="app-input min-h-[150px]" maxLength={500} />
          <div className="text-base text-gray-500 mt-2 text-right">{notes.length}/500 字</div>
        </div>
      )}
      {selectedMood !== null && (
        <button onClick={handleSubmit} disabled={isSubmitting} className="app-button app-button-primary shadow-lg disabled:opacity-50">{isSubmitting ? '記錄中...' : <><Check /> 送出記錄</>}</button>
      )}
    </div>
  )
}
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'

const moods = [
  { score: 5, emoji: '😄', label: '非常開心', color: 'bg-green-500' },
  { score: 4, emoji: '😊', label: '開心', color: 'bg-green-400' },
  { score: 3, emoji: '😐', label: '還好', color: 'bg-yellow-400' },
  { score: 2, emoji: '😔', label: '有點難過', color: 'bg-orange-400' },
  { score: 1, emoji: '😢', label: '很難過', color: 'bg-red-400' },
]

export default function RecordPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [selectedMood, setSelectedMood] = useState<number | null>(null)
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  const handleSubmit = async () => {
    if (selectedMood === null) {
      alert('請選擇您今天的心情')
      return
    }

    if (!user) return

    setIsSubmitting(true)

    try {
      const token = localStorage.getItem('auth_token')
      const familyId = user.familyIds[0] || 'default-family'

      const response = await fetch('http://localhost:3001/api/records', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          familyId,
          recordDate: new Date().toISOString().split('T')[0],
          moodScore: selectedMood,
          moodNotes: notes || undefined,
        }),
      })

      if (!response.ok) {
        throw new Error('記錄失敗')
      }

      alert('✅ 記錄成功！謝謝您的分享')
      router.push('/')
    } catch (error) {
      console.error('Record error:', error)
      alert('❌ 記錄失敗，請重試')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-elderly-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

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
          <h1 className="text-elderly-2xl font-bold text-gray-800">
            記錄今天的心情
          </h1>
          <p className="text-elderly-lg text-gray-600 mt-2">
            {new Date().toLocaleDateString('zh-TW', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              weekday: 'long'
            })}
          </p>
        </div>

        {/* Mood Selection */}
        <div className="elderly-card bg-white mb-6">
          <h2 className="text-elderly-xl font-semibold text-gray-800 mb-6">
            您今天感覺如何？
          </h2>

          <div className="grid grid-cols-1 gap-4">
            {moods.map((mood) => (
              <button
                key={mood.score}
                onClick={() => setSelectedMood(mood.score)}
                className={`elderly-button ${
                  selectedMood === mood.score
                    ? `${mood.color} text-white scale-105 ring-4 ring-blue-300`
                    : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                }`}
              >
                <span className="text-4xl mr-4">{mood.emoji}</span>
                <span className="text-elderly-lg">{mood.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Notes Section */}
        {selectedMood !== null && (
          <div className="elderly-card bg-white mb-6 animate-fadeIn">
            <h2 className="text-elderly-xl font-semibold text-gray-800 mb-4">
              想說些什麼嗎？（選填）
            </h2>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="例如：今天天氣很好，和朋友出去散步..."
              className="w-full text-elderly-base p-4 border-2 border-gray-300 rounded-lg min-h-[150px] focus:border-blue-500 focus:outline-none"
              maxLength={500}
            />
            <div className="text-elderly-base text-gray-500 mt-2 text-right">
              {notes.length}/500 字
            </div>
          </div>
        )}

        {/* Submit Button */}
        {selectedMood !== null && (
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="elderly-button w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-lg disabled:opacity-50"
          >
            {isSubmitting ? '記錄中...' : '✓ 送出記錄'}
          </button>
        )}

        {/* Help Text */}
        <div className="mt-8 elderly-card bg-blue-50 border-2 border-blue-200">
          <div className="text-elderly-base text-gray-700 leading-relaxed">
            💡 <strong>小提醒：</strong>
            <br />
            記錄心情可以幫助家人更了解您的生活，如果您感到不舒服或需要幫助，記得告訴我們！
          </div>
        </div>
      </div>
    </div>
  )
}

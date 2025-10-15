'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'

const moodMap: Record<number, { emoji: string; label: string }> = {
  5: { emoji: '😄', label: '非常開心' },
  4: { emoji: '😊', label: '開心' },
  3: { emoji: '😐', label: '還好' },
  2: { emoji: '😔', label: '有點難過' },
  1: { emoji: '😢', label: '很難過' },
}

export default function HistoryPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [records, setRecords] = useState<any[]>([])
  const [isLoadingRecords, setIsLoadingRecords] = useState(true)
  const [stats, setStats] = useState({ streak: 0, average: 0, total: 0 })

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchRecords()
    }
  }, [user])

  const fetchRecords = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`http://localhost:3001/api/records/user/${user?.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setRecords(data.sort((a: any, b: any) =>
          new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime()
        ))

        // Calculate stats
        if (data.length > 0) {
          const avg = data.reduce((sum: number, r: any) => sum + r.moodScore, 0) / data.length
          setStats({
            streak: calculateStreak(data),
            average: avg,
            total: data.length,
          })
        }
      }
    } catch (error) {
      console.error('Failed to fetch records:', error)
    } finally {
      setIsLoadingRecords(false)
    }
  }

  const calculateStreak = (records: any[]) => {
    if (records.length === 0) return 0

    let streak = 0
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const sortedRecords = [...records].sort((a, b) =>
      new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime()
    )

    for (let i = 0; i < sortedRecords.length; i++) {
      const recordDate = new Date(sortedRecords[i].recordDate)
      recordDate.setHours(0, 0, 0, 0)

      const daysDiff = Math.floor((today.getTime() - recordDate.getTime()) / (1000 * 60 * 60 * 24))

      if (daysDiff === i) {
        streak++
      } else {
        break
      }
    }

    return streak
  }

  if (isLoading || isLoadingRecords) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-elderly-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return new Intl.DateTimeFormat('zh-TW', {
      month: 'long',
      day: 'numeric',
      weekday: 'short'
    }).format(date)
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
            我的紀錄
          </h1>
          <p className="text-elderly-lg text-gray-600 mt-2">
            查看您最近的心情記錄
          </p>
        </div>

        {/* Summary Card */}
        <div className="elderly-card bg-gradient-to-r from-blue-500 to-blue-600 text-white mb-6">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-elderly-base mb-2">連續記錄</div>
              <div className="text-elderly-2xl font-bold">{stats.streak} 天</div>
            </div>
            <div>
              <div className="text-elderly-base mb-2">平均心情</div>
              <div className="text-elderly-2xl font-bold">
                {moodMap[Math.round(stats.average)]?.emoji || '😊'} {stats.average.toFixed(1)}
              </div>
            </div>
            <div>
              <div className="text-elderly-base mb-2">總記錄數</div>
              <div className="text-elderly-2xl font-bold">{stats.total}</div>
            </div>
          </div>
        </div>

        {/* Records List */}
        {records.length === 0 ? (
          <div className="elderly-card bg-white text-center py-12">
            <div className="text-6xl mb-4">📝</div>
            <p className="text-elderly-xl text-gray-600">還沒有記錄</p>
            <p className="text-elderly-base text-gray-500 mt-2">開始記錄您的心情吧！</p>
            <Link href="/record">
              <button className="elderly-button bg-blue-500 hover:bg-blue-600 text-white mt-6">
                立即記錄
              </button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {records.map((record, index) => {
              const moodInfo = moodMap[record.moodScore]
              return (
              <div
                key={record.id}
                className="elderly-card bg-white hover:shadow-lg transition-shadow"
              >
                <div className="flex items-start gap-4">
                  {/* Emoji */}
                  <div className="text-6xl flex-shrink-0">
                    {moodInfo.emoji}
                  </div>

                  {/* Content */}
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-elderly-lg font-semibold text-gray-800">
                        {moodInfo.label}
                      </div>
                      <div className="text-elderly-base text-gray-500">
                        {formatDate(record.recordDate)}
                      </div>
                    </div>

                    {record.moodNotes && (
                      <div className="text-elderly-base text-gray-600 mt-2 bg-gray-50 p-3 rounded-lg">
                        {record.moodNotes}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
          </div>
        )}
      </div>
    </div>
  )
}

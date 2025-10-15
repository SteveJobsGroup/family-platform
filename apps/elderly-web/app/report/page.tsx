'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import MoodChart from '@/components/MoodChart'

const moodMap: Record<number, { emoji: string; label: string; color: string }> = {
  5: { emoji: '😄', label: '非常開心', color: 'text-green-600' },
  4: { emoji: '😊', label: '開心', color: 'text-lime-600' },
  3: { emoji: '😐', label: '還好', color: 'text-yellow-600' },
  2: { emoji: '😔', label: '有點難過', color: 'text-orange-600' },
  1: { emoji: '😢', label: '很難過', color: 'text-red-600' },
}

export default function ReportPage() {
  const router = useRouter()
  const { user, profile, isLoading } = useAuth()
  const [records, setRecords] = useState<any[]>([])
  const [isLoadingRecords, setIsLoadingRecords] = useState(true)
  const [period, setPeriod] = useState<'7' | '14' | '30'>('7')

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchRecords()
    }
  }, [user, period])

  const fetchRecords = async () => {
    setIsLoadingRecords(true)
    try {
      const token = localStorage.getItem('auth_token')
      const endDate = new Date().toISOString().split('T')[0]
      const startDate = new Date(Date.now() - parseInt(period) * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]

      const response = await fetch(
        `http://localhost:3001/api/records/user/${user?.id}?startDate=${startDate}&endDate=${endDate}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (response.ok) {
        const data = await response.json()
        setRecords(
          data.sort(
            (a: any, b: any) => new Date(a.recordDate).getTime() - new Date(b.recordDate).getTime()
          )
        )
      }
    } catch (error) {
      console.error('Failed to fetch records:', error)
    } finally {
      setIsLoadingRecords(false)
    }
  }

  const getStatistics = () => {
    if (records.length === 0) {
      return {
        average: 0,
        highest: { score: 0, date: '', count: 0 },
        lowest: { score: 0, date: '', count: 0 },
        total: 0,
        trend: 'stable' as const,
      }
    }

    const scores = records.map((r) => r.moodScore)
    const average = scores.reduce((a, b) => a + b, 0) / scores.length

    const highest = Math.max(...scores)
    const lowest = Math.min(...scores)
    const highestRecord = records.find((r) => r.moodScore === highest)
    const lowestRecord = records.find((r) => r.moodScore === lowest)

    // Calculate trend
    const half = Math.floor(records.length / 2)
    const firstHalf = records.slice(0, half)
    const secondHalf = records.slice(half)
    const firstAvg = firstHalf.reduce((sum, r) => sum + r.moodScore, 0) / firstHalf.length
    const secondAvg = secondHalf.reduce((sum, r) => sum + r.moodScore, 0) / secondHalf.length
    const trend = secondAvg > firstAvg + 0.5 ? 'up' : secondAvg < firstAvg - 0.5 ? 'down' : 'stable'

    return {
      average,
      highest: {
        score: highest,
        date: highestRecord?.recordDate || '',
        count: scores.filter((s) => s === highest).length,
      },
      lowest: {
        score: lowest,
        date: lowestRecord?.recordDate || '',
        count: scores.filter((s) => s === lowest).length,
      },
      total: records.length,
      trend,
    }
  }

  const getMoodDistribution = () => {
    const dist: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    records.forEach((r) => {
      dist[r.moodScore] = (dist[r.moodScore] || 0) + 1
    })
    return dist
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

  const stats = getStatistics()
  const distribution = getMoodDistribution()
  const chartData = records.map((r) => ({ date: r.recordDate, score: r.moodScore }))

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link href="/">
            <button className="text-elderly-lg text-blue-600 hover:text-blue-700 mb-4">
              ← 返回首頁
            </button>
          </Link>
          <h1 className="text-elderly-2xl font-bold text-gray-800">每日統計報告</h1>
          <p className="text-elderly-lg text-gray-600 mt-2">{profile?.fullName} 的心情分析</p>
        </div>

        {/* Period Selector */}
        <div className="flex gap-4 mb-8">
          {[
            { value: '7', label: '最近7天' },
            { value: '14', label: '最近14天' },
            { value: '30', label: '最近30天' },
          ].map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value as any)}
              className={`px-6 py-3 rounded-lg text-lg font-semibold transition-all ${
                period === p.value
                  ? 'bg-blue-500 text-white shadow-lg'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {records.length === 0 ? (
          <div className="elderly-card bg-white text-center py-12">
            <div className="text-6xl mb-4">📊</div>
            <p className="text-elderly-xl text-gray-600">這段時間還沒有記錄</p>
            <Link href="/record">
              <button className="elderly-button bg-blue-500 hover:bg-blue-600 text-white mt-6">
                開始記錄
              </button>
            </Link>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="elderly-card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
                <div className="text-elderly-base mb-2">平均心情</div>
                <div className="text-elderly-2xl font-bold flex items-center gap-2">
                  {moodMap[Math.round(stats.average)]?.emoji}
                  <span>{stats.average.toFixed(1)}</span>
                </div>
                <div className="text-sm mt-2 opacity-90">
                  {stats.trend === 'up' && '📈 持續改善中'}
                  {stats.trend === 'down' && '📉 需要關注'}
                  {stats.trend === 'stable' && '📊 穩定狀態'}
                </div>
              </div>

              <div className="elderly-card bg-gradient-to-br from-green-500 to-green-600 text-white">
                <div className="text-elderly-base mb-2">最佳心情</div>
                <div className="text-elderly-2xl font-bold flex items-center gap-2">
                  {moodMap[stats.highest.score]?.emoji}
                  <span>{moodMap[stats.highest.score]?.label}</span>
                </div>
                <div className="text-sm mt-2 opacity-90">出現 {stats.highest.count} 次</div>
              </div>

              <div className="elderly-card bg-gradient-to-br from-orange-500 to-orange-600 text-white">
                <div className="text-elderly-base mb-2">最低心情</div>
                <div className="text-elderly-2xl font-bold flex items-center gap-2">
                  {moodMap[stats.lowest.score]?.emoji}
                  <span>{moodMap[stats.lowest.score]?.label}</span>
                </div>
                <div className="text-sm mt-2 opacity-90">出現 {stats.lowest.count} 次</div>
              </div>

              <div className="elderly-card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
                <div className="text-elderly-base mb-2">總記錄數</div>
                <div className="text-elderly-2xl font-bold">{stats.total} 天</div>
                <div className="text-sm mt-2 opacity-90">
                  {Math.round((stats.total / parseInt(period)) * 100)}% 完成率
                </div>
              </div>
            </div>

            {/* Mood Trend Chart */}
            <div className="elderly-card bg-white mb-8">
              <h2 className="text-elderly-xl font-semibold text-gray-800 mb-4">心情趨勢圖</h2>
              <MoodChart data={chartData} />
            </div>

            {/* Mood Distribution */}
            <div className="elderly-card bg-white mb-8">
              <h2 className="text-elderly-xl font-semibold text-gray-800 mb-6">心情分布</h2>
              <div className="space-y-4">
                {[5, 4, 3, 2, 1].map((score) => {
                  const count = distribution[score]
                  const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0
                  return (
                    <div key={score} className="flex items-center gap-4">
                      <div className="text-4xl w-12">{moodMap[score].emoji}</div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-lg font-medium">{moodMap[score].label}</span>
                          <span className="text-lg font-semibold">{count} 次</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                          <div
                            className="h-full transition-all duration-500 rounded-full"
                            style={{
                              width: `${percentage}%`,
                              backgroundColor:
                                score === 5
                                  ? '#10b981'
                                  : score === 4
                                  ? '#84cc16'
                                  : score === 3
                                  ? '#eab308'
                                  : score === 2
                                  ? '#f97316'
                                  : '#ef4444',
                            }}
                          />
                        </div>
                        <div className="text-sm text-gray-500 mt-1">{percentage.toFixed(1)}%</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Insights */}
            <div className="elderly-card bg-gradient-to-br from-indigo-50 to-purple-50 border-2 border-indigo-200">
              <h2 className="text-elderly-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <span className="text-3xl">💡</span>
                分析建議
              </h2>
              <div className="space-y-3 text-elderly-base text-gray-700">
                {stats.average >= 4 && <p>✨ 您的心情狀態很好，繼續保持！</p>}
                {stats.average < 4 && stats.average >= 3 && (
                  <p>😊 整體心情不錯，可以嘗試更多有趣的活動。</p>
                )}
                {stats.average < 3 && <p>💙 最近心情不太好，建議多與家人聊天，多做喜歡的事情。</p>}
                {stats.trend === 'up' && <p>📈 心情持續改善中，做得很棒！</p>}
                {stats.trend === 'down' && <p>📉 心情有下降趨勢，記得照顧好自己的情緒。</p>}
                <p>
                  📅 您在最近 {period} 天中記錄了 {stats.total} 天，完成率{' '}
                  {Math.round((stats.total / parseInt(period)) * 100)}%
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

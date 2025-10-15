'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'

interface Record {
  id: string
  recordDate: string
  moodScore: number
  moodNotes?: string
  createdAt: string
}

export default function MemberDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { user, isLoading } = useAuth()
  const [member, setMember] = useState<any>(null)
  const [records, setRecords] = useState<Record[]>([])
  const [insights, setInsights] = useState<any[]>([])
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [timeRange, setTimeRange] = useState<7 | 14 | 30>(7)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchMemberData()
    }
  }, [user])

  const fetchMemberData = async () => {
    try {
      const token = localStorage.getItem('auth_token')

      // For demo, create mock member
      const mockMember = {
        id: params.id,
        fullName: '王奶奶',
        role: 'elderly',
        avatar: '👵',
        email: 'elder@demo.com',
        phone: '0912-345-678',
        address: '台北市信義區',
        emergencyContact: '陳先生 (兒子)',
        emergencyPhone: '0912-111-222',
      }

      setMember(mockMember)

      // Fetch records
      const recordsResponse = await fetch(`http://localhost:3001/api/records/user/${user?.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (recordsResponse.ok) {
        const recordsData = await recordsResponse.json()
        setRecords(recordsData)
      }

      // Fetch insights
      const insightsResponse = await fetch('http://localhost:3001/api/insights', {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (insightsResponse.ok) {
        const insightsData = await insightsResponse.json()
        setInsights(insightsData)
      }
    } catch (error) {
      console.error('Failed to fetch member data:', error)
    } finally {
      setIsLoadingData(false)
    }
  }

  if (isLoading || isLoadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user || !member) {
    return null
  }

  // Calculate statistics
  const filteredRecords = records.slice(0, timeRange)
  const averageMood = filteredRecords.length > 0
    ? filteredRecords.reduce((sum, r) => sum + r.moodScore, 0) / filteredRecords.length
    : 0

  const moodDistribution = [1, 2, 3, 4, 5].map(score => ({
    score,
    count: filteredRecords.filter(r => r.moodScore === score).length,
  }))

  const getMoodEmoji = (score: number) => {
    const emojis = ['', '😢', '😔', '😐', '😊', '😄']
    return emojis[score] || '😐'
  }

  const getMoodLabel = (score: number) => {
    const labels = ['', '很難過', '有點難過', '還好', '開心', '非常開心']
    return labels[score] || '一般'
  }

  const recentAlerts = insights
    .filter(i => !i.isResolved)
    .slice(0, 3)

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <Link href="/members">
              <button className="text-blue-600 hover:text-blue-700 flex items-center gap-2">
                <span className="text-2xl">←</span>
                <span>返回成員列表</span>
              </button>
            </Link>
          </div>

          <div className="flex items-start gap-6">
            {/* Avatar */}
            <div className="text-8xl">{member.avatar}</div>

            {/* Info */}
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">{member.fullName}</h1>
              <div className="grid grid-cols-2 gap-4 text-gray-700">
                <div>
                  <span className="text-sm text-gray-500">角色</span>
                  <p className="font-medium">長輩</p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">電子郵件</span>
                  <p className="font-medium">{member.email}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">電話</span>
                  <p className="font-medium">{member.phone}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">地址</span>
                  <p className="font-medium">{member.address}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">緊急聯絡人</span>
                  <p className="font-medium">{member.emergencyContact}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">緊急電話</span>
                  <p className="font-medium">{member.emergencyPhone}</p>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="space-y-2">
              <Link href="/messages">
                <button className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm w-full">
                  💌 傳送訊息
                </button>
              </Link>
              <button className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm w-full">
                📞 撥打電話
                </button>
            </div>
          </div>
        </div>

        {/* Time Range Selector */}
        <div className="bg-white rounded-2xl shadow-lg p-4 mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setTimeRange(7)}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                timeRange === 7
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              最近 7 天
            </button>
            <button
              onClick={() => setTimeRange(14)}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                timeRange === 14
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              最近 14 天
            </button>
            <button
              onClick={() => setTimeRange(30)}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                timeRange === 30
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              最近 30 天
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Statistics Summary */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <div className="text-4xl mb-2">{getMoodEmoji(Math.round(averageMood))}</div>
                <div className="text-sm text-gray-600">平均心情</div>
                <div className="text-2xl font-bold text-gray-800">{averageMood.toFixed(1)}</div>
              </div>
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <div className="text-4xl mb-2">📝</div>
                <div className="text-sm text-gray-600">記錄次數</div>
                <div className="text-2xl font-bold text-gray-800">{filteredRecords.length}</div>
              </div>
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <div className="text-4xl mb-2">🔥</div>
                <div className="text-sm text-gray-600">連續記錄</div>
                <div className="text-2xl font-bold text-gray-800">{Math.min(filteredRecords.length, timeRange)} 天</div>
              </div>
            </div>

            {/* Mood Distribution */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">心情分布</h2>
              <div className="space-y-3">
                {[5, 4, 3, 2, 1].map((score) => {
                  const data = moodDistribution.find(d => d.score === score)
                  const percentage = filteredRecords.length > 0
                    ? (data!.count / filteredRecords.length) * 100
                    : 0

                  return (
                    <div key={score} className="flex items-center gap-3">
                      <div className="text-2xl w-8">{getMoodEmoji(score)}</div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-gray-700">{getMoodLabel(score)}</span>
                          <span className="text-sm font-medium text-gray-600">
                            {data!.count} 次 ({percentage.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div
                            className={`h-3 rounded-full ${
                              score >= 4 ? 'bg-green-500' : score === 3 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Recent Records */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">最近記錄</h2>
              {filteredRecords.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">📝</div>
                  <p className="text-gray-600">尚無記錄</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredRecords.slice(0, 10).map((record) => (
                    <div key={record.id} className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg">
                      <div className="text-3xl">{getMoodEmoji(record.moodScore)}</div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-gray-800">
                            {getMoodLabel(record.moodScore)}
                          </span>
                          <span className="text-sm text-gray-500">
                            {new Date(record.createdAt).toLocaleDateString('zh-TW')}
                          </span>
                        </div>
                        {record.moodNotes && (
                          <p className="text-sm text-gray-600">{record.moodNotes}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Alerts */}
            {recentAlerts.length > 0 && (
              <div className="bg-orange-50 border-2 border-orange-200 rounded-2xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="text-2xl">⚠️</span>
                  需要關注
                </h3>
                <div className="space-y-3">
                  {recentAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-4 rounded-lg border ${
                        alert.severity === 'critical'
                          ? 'bg-red-100 border-red-300'
                          : 'bg-white border-orange-300'
                      }`}
                    >
                      <p className="font-medium text-gray-900">{alert.title}</p>
                      <p className="text-sm text-gray-700 mt-1">{alert.description}</p>
                      <p className="text-xs text-gray-500 mt-2">
                        {new Date(alert.createdAt).toLocaleString('zh-TW')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Care Suggestions */}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <span className="text-2xl">💡</span>
                關懷建議
              </h3>
              <div className="space-y-2 text-sm text-gray-700">
                {averageMood >= 4 ? (
                  <>
                    <p>✨ 心情狀態良好，繼續保持關心！</p>
                    <p>📅 建議保持規律的聯繫和問候</p>
                  </>
                ) : averageMood >= 3 ? (
                  <>
                    <p>📞 整體情況不錯，可以多關心最近的生活</p>
                    <p>💬 建議增加溝通頻率</p>
                  </>
                ) : (
                  <>
                    <p>⚠️ 建議多花時間陪伴和溝通</p>
                    <p>🏥 了解是否需要專業協助</p>
                    <p>❤️ 給予更多關心和支持</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

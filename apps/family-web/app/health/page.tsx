'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'

interface HealthMetric {
  id: string
  metricType: string
  value: number
  unit: string
  notes?: string
  recordedAt: string
}

export default function FamilyHealthDashboard() {
  const router = useRouter()
  const { user, profile, isLoading } = useAuth()
  const [healthMetrics, setHealthMetrics] = useState<HealthMetric[]>([])
  const [isLoadingMetrics, setIsLoadingMetrics] = useState(true)
  const [selectedMetricType, setSelectedMetricType] = useState<string>('all')
  const [timeRange, setTimeRange] = useState<7 | 14 | 30>(7)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchHealthMetrics()
    }
  }, [user])

  const fetchHealthMetrics = async () => {
    try {
      const token = localStorage.getItem('auth_token')

      // For demo, fetch the demo elderly user's health data
      // In production, this would be the selected elderly family member
      const userData = await fetch('http://localhost:3001/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (userData.ok) {
        const data = await userData.json()

        // Fetch health metrics - in real app, fetch for selected elderly member
        const response = await fetch(`http://localhost:3001/api/health/user/${data.user.id}?limit=50`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (response.ok) {
          const metrics = await response.json()
          setHealthMetrics(metrics)
        }
      }
    } catch (error) {
      console.error('Failed to fetch health metrics:', error)
    } finally {
      setIsLoadingMetrics(false)
    }
  }

  if (isLoading || isLoadingMetrics) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  // Filter by time range
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - timeRange)
  const filteredByTime = healthMetrics.filter(m => new Date(m.recordedAt) >= cutoffDate)

  // Filter by metric type
  const filteredMetrics = selectedMetricType === 'all'
    ? filteredByTime
    : filteredByTime.filter(m => m.metricType === selectedMetricType)

  // Group by metric type for analysis
  const metricsByType: Record<string, HealthMetric[]> = {}
  filteredByTime.forEach(m => {
    if (!metricsByType[m.metricType]) {
      metricsByType[m.metricType] = []
    }
    metricsByType[m.metricType].push(m)
  })

  // Calculate statistics
  const getStats = (metrics: HealthMetric[]) => {
    if (metrics.length === 0) return null
    const values = metrics.map(m => m.value)
    const avg = values.reduce((sum, v) => sum + v, 0) / values.length
    const max = Math.max(...values)
    const min = Math.min(...values)
    return { avg, max, min, count: values.length }
  }

  const getMetricLabel = (type: string): string => {
    switch (type) {
      case 'blood_pressure': return '血壓'
      case 'heart_rate': return '心跳'
      case 'weight': return '體重'
      case 'blood_sugar': return '血糖'
      case 'temperature': return '體溫'
      default: return '其他'
    }
  }

  const getMetricIcon = (type: string): string => {
    switch (type) {
      case 'blood_pressure': return '💓'
      case 'heart_rate': return '❤️'
      case 'weight': return '⚖️'
      case 'blood_sugar': return '🩸'
      case 'temperature': return '🌡️'
      default: return '📊'
    }
  }

  const isAbnormal = (type: string, value: number): boolean => {
    switch (type) {
      case 'blood_pressure': return value > 140 || value < 90
      case 'heart_rate': return value > 100 || value < 60
      case 'blood_sugar': return value > 140 || value < 70
      case 'temperature': return value > 37.5 || value < 36
      default: return false
    }
  }

  const getTrend = (metrics: HealthMetric[]): 'up' | 'down' | 'stable' => {
    if (metrics.length < 4) return 'stable'
    const sorted = [...metrics].sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime())
    const half = Math.floor(sorted.length / 2)
    const firstHalf = sorted.slice(0, half)
    const secondHalf = sorted.slice(half)

    const avgFirst = firstHalf.reduce((sum, m) => sum + m.value, 0) / firstHalf.length
    const avgSecond = secondHalf.reduce((sum, m) => sum + m.value, 0) / secondHalf.length

    const diff = avgSecond - avgFirst
    const threshold = avgFirst * 0.05

    if (diff > threshold) return 'up'
    if (diff < -threshold) return 'down'
    return 'stable'
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <Link href="/">
              <button className="text-blue-600 hover:text-blue-700 flex items-center gap-2">
                <span className="text-2xl">←</span>
                <span>返回首頁</span>
              </button>
            </Link>
            <div className="flex items-center gap-4">
              <span className="text-gray-600">👨 {profile?.fullName}</span>
            </div>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-800">健康數據儀表板</h1>
            <p className="text-gray-600 mt-1">
              查看家人的健康狀況 • 共 {healthMetrics.length} 筆記錄
            </p>
          </div>
        </div>

        {/* Time Range & Metric Type Filters */}
        <div className="bg-white rounded-2xl shadow-lg p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Time Range */}
            <div className="flex-1">
              <label className="text-sm text-gray-600 mb-2 block">時間範圍</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setTimeRange(7)}
                  className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                    timeRange === 7
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  7天
                </button>
                <button
                  onClick={() => setTimeRange(14)}
                  className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                    timeRange === 14
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  14天
                </button>
                <button
                  onClick={() => setTimeRange(30)}
                  className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                    timeRange === 30
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  30天
                </button>
              </div>
            </div>

            {/* Metric Type Filter */}
            <div className="flex-1">
              <label className="text-sm text-gray-600 mb-2 block">數據類型</label>
              <select
                value={selectedMetricType}
                onChange={(e) => setSelectedMetricType(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none"
              >
                <option value="all">全部類型</option>
                <option value="blood_pressure">血壓</option>
                <option value="heart_rate">心跳</option>
                <option value="weight">體重</option>
                <option value="blood_sugar">血糖</option>
                <option value="temperature">體溫</option>
              </select>
            </div>
          </div>
        </div>

        {/* Statistics Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          {Object.entries(metricsByType).map(([type, metrics]) => {
            const stats = getStats(metrics)
            if (!stats) return null

            const trend = getTrend(metrics)
            const hasAbnormal = metrics.some(m => isAbnormal(type, m.value))

            return (
              <div
                key={type}
                className={`bg-white rounded-2xl shadow-lg p-6 ${
                  hasAbnormal ? 'border-2 border-red-300' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="text-4xl">{getMetricIcon(type)}</div>
                  {hasAbnormal && <span className="text-2xl">⚠️</span>}
                </div>
                <div className="text-sm text-gray-600 mb-1">{getMetricLabel(type)}</div>
                <div className="text-2xl font-bold text-gray-800">
                  {stats.avg.toFixed(1)}
                  <span className="text-sm text-gray-500 ml-1">{metrics[0].unit}</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs text-gray-500">{stats.count} 次</span>
                  {trend === 'up' && <span className="text-xs">📈</span>}
                  {trend === 'down' && <span className="text-xs">📉</span>}
                  {trend === 'stable' && <span className="text-xs">➡️</span>}
                </div>
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content - Recent Records */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                最近記錄 ({filteredMetrics.length})
              </h2>

              {filteredMetrics.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">📊</div>
                  <p className="text-gray-600">此時間範圍內沒有記錄</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {filteredMetrics.map((metric) => {
                    const abnormal = isAbnormal(metric.metricType, metric.value)

                    return (
                      <div
                        key={metric.id}
                        className={`p-4 rounded-xl border-2 ${
                          abnormal
                            ? 'bg-red-50 border-red-300'
                            : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="text-3xl">{getMetricIcon(metric.metricType)}</div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-semibold text-gray-800">
                                {getMetricLabel(metric.metricType)}
                              </span>
                              {abnormal && (
                                <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                                  異常
                                </span>
                              )}
                            </div>
                            <div className="text-xl font-bold text-gray-800">
                              {metric.value} <span className="text-sm text-gray-500">{metric.unit}</span>
                            </div>
                            {metric.notes && (
                              <div className="text-sm text-gray-600 mt-1">{metric.notes}</div>
                            )}
                            <div className="text-xs text-gray-500 mt-1">
                              {new Date(metric.recordedAt).toLocaleString('zh-TW')}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar - Detailed Stats */}
          <div className="space-y-6">
            {/* Abnormal Alerts */}
            {Object.entries(metricsByType).some(([type, metrics]) =>
              metrics.some(m => isAbnormal(type, m.value))
            ) && (
              <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="text-2xl">⚠️</span>
                  異常數據警告
                </h3>
                <div className="space-y-3">
                  {Object.entries(metricsByType).map(([type, metrics]) => {
                    const abnormalMetrics = metrics.filter(m => isAbnormal(type, m.value))
                    if (abnormalMetrics.length === 0) return null

                    return (
                      <div key={type} className="bg-white p-3 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xl">{getMetricIcon(type)}</span>
                          <span className="font-medium text-gray-800">
                            {getMetricLabel(type)}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700">
                          {abnormalMetrics.length} 次異常記錄
                        </p>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Detailed Statistics */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">詳細統計</h3>
              <div className="space-y-4">
                {Object.entries(metricsByType).map(([type, metrics]) => {
                  const stats = getStats(metrics)
                  if (!stats) return null

                  return (
                    <div key={type} className="border-b border-gray-200 pb-3 last:border-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">{getMetricIcon(type)}</span>
                        <span className="font-medium text-gray-800">
                          {getMetricLabel(type)}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-sm">
                        <div>
                          <div className="text-gray-500">平均</div>
                          <div className="font-semibold">{stats.avg.toFixed(1)}</div>
                        </div>
                        <div>
                          <div className="text-gray-500">最高</div>
                          <div className="font-semibold">{stats.max}</div>
                        </div>
                        <div>
                          <div className="text-gray-500">最低</div>
                          <div className="font-semibold">{stats.min}</div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Health Tips */}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <span className="text-2xl">💡</span>
                健康建議
              </h3>
              <div className="space-y-2 text-sm text-gray-700">
                <p>✓ 定期記錄健康數據</p>
                <p>✓ 注意異常數值變化</p>
                <p>✓ 必要時諮詢醫生</p>
                <p>✓ 保持良好生活習慣</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

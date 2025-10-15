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

export default function HealthPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [healthMetrics, setHealthMetrics] = useState<HealthMetric[]>([])
  const [isLoadingMetrics, setIsLoadingMetrics] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Form state
  const [metricType, setMetricType] = useState('blood_pressure')
  const [metricValue, setMetricValue] = useState('')
  const [metricValue2, setMetricValue2] = useState('') // For blood pressure diastolic
  const [metricNotes, setMetricNotes] = useState('')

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
      const response = await fetch(`http://localhost:3001/api/health/user/${user?.id}?limit=20`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setHealthMetrics(data)
      }
    } catch (error) {
      console.error('Failed to fetch health metrics:', error)
    } finally {
      setIsLoadingMetrics(false)
    }
  }

  const handleSave = async () => {
    if (!metricValue.trim()) {
      alert('請輸入測量值')
      return
    }

    setIsSaving(true)

    try {
      const token = localStorage.getItem('auth_token')

      // Format value based on metric type
      let finalValue = metricValue
      if (metricType === 'blood_pressure' && metricValue2) {
        finalValue = `${metricValue}/${metricValue2}`
      }

      const requestBody = {
        metricType,
        value: finalValue,
        unit: getUnit(metricType),
        notes: metricNotes || undefined,
      }

      const response = await fetch('http://localhost:3001/api/health', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      })

      if (response.ok) {
        alert('✅ 記錄已儲存！')
        setMetricValue('')
        setMetricValue2('')
        setMetricNotes('')
        setShowAddForm(false)
        fetchHealthMetrics()
      } else {
        alert('❌ 儲存失敗，請重試')
      }
    } catch (error) {
      console.error('Save error:', error)
      alert('❌ 儲存失敗，請重試')
    } finally {
      setIsSaving(false)
    }
  }

  const getUnit = (type: string): string => {
    switch (type) {
      case 'blood_pressure': return 'mmHg'
      case 'heart_rate': return 'bpm'
      case 'weight': return 'kg'
      case 'blood_sugar': return 'mg/dL'
      case 'temperature': return '°C'
      default: return ''
    }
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

  const getPlaceholder = (type: string): string => {
    switch (type) {
      case 'blood_pressure': return '例如：120'
      case 'heart_rate': return '例如：72'
      case 'weight': return '例如：65'
      case 'blood_sugar': return '例如：95'
      case 'temperature': return '例如：36.5'
      default: return '輸入測量值'
    }
  }

  if (isLoading || isLoadingMetrics) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-elderly-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  // Calculate weekly stats
  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)
  const weeklyMetrics = healthMetrics.filter(m => new Date(m.recordedAt) >= weekAgo)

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
            健康紀錄
          </h1>
          <p className="text-elderly-lg text-gray-600 mt-2">
            追蹤您的健康數據
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="elderly-card bg-green-50 border-2 border-green-200">
            <div className="text-elderly-base text-gray-600 mb-2">本週記錄</div>
            <div className="text-elderly-2xl font-bold text-green-600">{weeklyMetrics.length} 次</div>
          </div>
          <div className="elderly-card bg-blue-50 border-2 border-blue-200">
            <div className="text-elderly-base text-gray-600 mb-2">總記錄數</div>
            <div className="text-elderly-2xl font-bold text-blue-600">{healthMetrics.length} 次</div>
          </div>
        </div>

        {/* Add Button */}
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="elderly-button w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-lg mb-6"
        >
          {showAddForm ? '❌ 取消新增' : '➕ 新增健康數據'}
        </button>

        {/* Add Form */}
        {showAddForm && (
          <div className="elderly-card bg-white mb-6 animate-fadeIn">
            <h3 className="text-elderly-xl font-semibold text-gray-800 mb-4">
              新增測量數據
            </h3>

            <div className="space-y-4">
              <div>
                <label className="text-elderly-base text-gray-700 mb-2 block">
                  測量項目
                </label>
                <select
                  value={metricType}
                  onChange={(e) => {
                    setMetricType(e.target.value)
                    setMetricValue('')
                    setMetricValue2('')
                  }}
                  className="w-full text-elderly-base p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                >
                  <option value="blood_pressure">血壓</option>
                  <option value="heart_rate">心跳</option>
                  <option value="weight">體重</option>
                  <option value="blood_sugar">血糖</option>
                  <option value="temperature">體溫</option>
                </select>
              </div>

              <div>
                <label className="text-elderly-base text-gray-700 mb-2 block">
                  測量值
                </label>
                {metricType === 'blood_pressure' ? (
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="高壓 (例如：120)"
                      value={metricValue}
                      onChange={(e) => setMetricValue(e.target.value)}
                      className="flex-1 text-elderly-base p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                    />
                    <span className="text-elderly-2xl self-center">/</span>
                    <input
                      type="number"
                      placeholder="低壓 (例如：80)"
                      value={metricValue2}
                      onChange={(e) => setMetricValue2(e.target.value)}
                      className="flex-1 text-elderly-base p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                ) : (
                  <input
                    type="number"
                    step={metricType === 'temperature' ? '0.1' : '1'}
                    placeholder={getPlaceholder(metricType)}
                    value={metricValue}
                    onChange={(e) => setMetricValue(e.target.value)}
                    className="w-full text-elderly-base p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                  />
                )}
              </div>

              <div>
                <label className="text-elderly-base text-gray-700 mb-2 block">
                  備註（選填）
                </label>
                <input
                  type="text"
                  placeholder="例如：飯後測量"
                  value={metricNotes}
                  onChange={(e) => setMetricNotes(e.target.value)}
                  className="w-full text-elderly-base p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex gap-4">
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="elderly-button flex-1 bg-green-500 hover:bg-green-600 text-white disabled:opacity-50"
                >
                  {isSaving ? '儲存中...' : '✓ 儲存'}
                </button>
                <button
                  onClick={() => {
                    setShowAddForm(false)
                    setMetricValue('')
                    setMetricValue2('')
                    setMetricNotes('')
                  }}
                  className="elderly-button flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800"
                >
                  取消
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Recent Records */}
        <h2 className="text-elderly-xl font-semibold text-gray-800 mb-4">
          最近測量
        </h2>

        {healthMetrics.length === 0 ? (
          <div className="elderly-card bg-white text-center py-12">
            <div className="text-6xl mb-4">📊</div>
            <p className="text-elderly-xl text-gray-600">還沒有健康記錄</p>
            <p className="text-elderly-base text-gray-500 mt-2">點擊上方按鈕開始記錄</p>
          </div>
        ) : (
          <div className="space-y-4">
            {healthMetrics.map((metric) => (
              <div key={metric.id} className="elderly-card bg-white hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="text-elderly-lg font-semibold text-gray-800 mb-1 flex items-center gap-2">
                      <span className="text-3xl">{getMetricIcon(metric.metricType)}</span>
                      {getMetricLabel(metric.metricType)}
                    </div>
                    <div className="text-elderly-2xl font-bold text-blue-600">
                      {metric.value} <span className="text-elderly-base text-gray-500">{metric.unit}</span>
                    </div>
                    {metric.notes && (
                      <div className="text-elderly-base text-gray-600 mt-1">
                        {metric.notes}
                      </div>
                    )}
                    <div className="text-elderly-base text-gray-500 mt-1">
                      {new Date(metric.recordedAt).toLocaleString('zh-TW')}
                    </div>
                  </div>
                  <div className="text-5xl">
                    ✅
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tips */}
        <div className="mt-8 elderly-card bg-orange-50 border-2 border-orange-200">
          <div className="text-elderly-base text-gray-700 leading-relaxed">
            💡 <strong>小提醒：</strong>
            <br />
            • 每天在固定時間測量最準確
            <br />
            • 如果數值異常，請諮詢醫生
            <br />
            • 家人可以查看您的健康數據
          </div>
        </div>
      </div>
    </div>
  )
}

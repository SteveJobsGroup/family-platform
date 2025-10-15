'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'

export default function Home() {
  const router = useRouter()
  const { user, profile, isLoading } = useAuth()
  const [currentTime, setCurrentTime] = useState(new Date())

  // Redirect if not logged in
  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  // Update time every minute
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('zh-TW', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    }).format(date)
  }

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat('zh-TW', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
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
        <div className="text-center mb-12">
          <div className="text-elderly-2xl font-bold text-gray-800 mb-4">
            {profile?.fullName}，您好！
          </div>
          <div className="text-elderly-lg text-gray-600 mb-2">
            {formatDate(currentTime)}
          </div>
          <div className="text-elderly-xl font-semibold text-blue-600">
            {formatTime(currentTime)}
          </div>
        </div>

        {/* Main Actions */}
        <div className="grid grid-cols-1 gap-6 mb-8">
          {/* Record Mood Button */}
          <Link href="/record">
            <button className="elderly-button w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-lg">
              📝 記錄今天的心情
            </button>
          </Link>

          {/* View History Button */}
          <Link href="/history">
            <button className="elderly-button w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-lg">
              📖 查看我的紀錄
            </button>
          </Link>

          {/* Daily Report Button */}
          <Link href="/report">
            <button className="elderly-button w-full bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white shadow-lg">
              📊 每日統計報告
            </button>
          </Link>

          {/* Messages Button */}
          <Link href="/messages">
            <button className="elderly-button w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-lg relative">
              💌 家人留言
              <span className="absolute top-2 right-2 bg-red-500 text-white text-sm px-3 py-1 rounded-full">
                3
              </span>
            </button>
          </Link>

          {/* Health Button */}
          <Link href="/health">
            <button className="elderly-button w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow-lg">
              ❤️ 健康紀錄
            </button>
          </Link>

          {/* Reminders Button */}
          <Link href="/reminders">
            <button className="elderly-button w-full bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-white shadow-lg">
              ⏰ 今日提醒
            </button>
          </Link>
        </div>

        {/* Quick Info Cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className="elderly-card bg-white">
            <div className="text-elderly-base text-gray-600 mb-2">今天心情</div>
            <div className="text-elderly-xl">😊</div>
          </div>
          <div className="elderly-card bg-white">
            <div className="text-elderly-base text-gray-600 mb-2">連續紀錄</div>
            <div className="text-elderly-xl font-bold text-green-600">7 天</div>
          </div>
        </div>

        {/* Bottom Tip */}
        <div className="mt-12 text-center">
          <div className="elderly-card bg-yellow-50 border-2 border-yellow-200">
            <div className="text-elderly-lg text-gray-700">
              💡 記得每天記錄心情，讓家人更了解您！
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { Heart, MessageSquare, Calendar, Smile, BarChart2, LogOut, ArrowLeft } from 'lucide-react'

const navItems = [
  { href: '/record', icon: Smile, label: '記錄心情', color: 'bg-green-500', description: '分享您今天的心情' },
  { href: '/reminders', icon: Calendar, label: '今日提醒', color: 'bg-yellow-500', description: '查看待辦事項' },
  { href: '/messages', icon: MessageSquare, label: '家人留言', color: 'bg-purple-500', description: '與家人互動' },
  { href: '/health', icon: Heart, label: '健康紀錄', color: 'bg-red-500', description: '記錄血壓體重' },
  { href: '/history', icon: ArrowLeft, label: '我的日誌', color: 'bg-blue-500', description: '回顧心情紀錄' },
  { href: '/report', icon: BarChart2, label: '統計報告', color: 'bg-indigo-500', description: '查看心情趨勢' },
]

export default function DashboardPage() {
  const router = useRouter()
  const { profile, isLoading, logout } = useAuth()

  useEffect(() => {
    if (!isLoading && !profile) {
      router.push('/login')
    }
  }, [profile, isLoading, router])

  if (isLoading || !profile) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-xl text-gray-600">載入中...</div></div>
  }

  return (
    <div className="page-container">
      <header className="mb-10 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 text-lg">
          <ArrowLeft size={24} /> 返回家庭小屋
        </Link>
        <button onClick={logout} className="flex items-center gap-2 text-lg text-gray-500 hover:text-red-500 transition-colors p-2 rounded-lg">
          <LogOut size={24} /> 登出
        </button>
      </header>
      <main>
        <section>
          <h2 className="text-2xl font-bold text-gray-700 mb-2">我的儀表板</h2>
          <p className="text-lg text-gray-500 mb-6">您好，{profile?.fullName}！在這裡管理您的每日記錄。</p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
            {navItems.map((item) => (
              <Link href={item.href} key={item.href} className="block">
                <div className={`app-card app-card-hover text-center h-full p-6 flex flex-col justify-center items-center transition-all duration-300 ${item.color} text-white shadow-lg`}>
                  <item.icon size={48} className="mb-3" />
                  <span className="font-bold text-xl mb-1">{item.label}</span>
                  <span className="text-sm opacity-80">{item.description}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
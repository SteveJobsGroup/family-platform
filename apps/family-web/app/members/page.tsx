'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'

interface Member {
  id: string
  fullName: string
  role: 'elderly' | 'family' | 'caregiver'
  avatar: string
  lastActive?: string
  moodAverage?: number
  recordCount?: number
}

export default function MembersPage() {
  const router = useRouter()
  const { user, profile, isLoading } = useAuth()
  const [members, setMembers] = useState<Member[]>([])
  const [isLoadingMembers, setIsLoadingMembers] = useState(true)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchMembers()
    }
  }, [user])

  const fetchMembers = async () => {
    try {
      const token = localStorage.getItem('auth_token')

      // Fetch all profiles in the same family
      const response = await fetch('http://localhost:3001/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const userData = await response.json()

        // For demo, create mock members
        // In production, fetch from family members API
        const mockMembers: Member[] = [
          {
            id: '1',
            fullName: '王奶奶',
            role: 'elderly',
            avatar: '👵',
            lastActive: new Date().toISOString(),
            moodAverage: 4.2,
            recordCount: 25,
          },
          {
            id: '2',
            fullName: '陳先生',
            role: 'family',
            avatar: '👨',
            lastActive: new Date().toISOString(),
          },
          {
            id: '3',
            fullName: '李小姐',
            role: 'family',
            avatar: '👩',
            lastActive: new Date(Date.now() - 86400000).toISOString(),
          },
        ]

        setMembers(mockMembers)
      }
    } catch (error) {
      console.error('Failed to fetch members:', error)
    } finally {
      setIsLoadingMembers(false)
    }
  }

  if (isLoading || isLoadingMembers) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-xl text-gray-600">載入中...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const getRoleName = (role: string) => {
    switch (role) {
      case 'elderly': return '長輩'
      case 'family': return '家人'
      case 'caregiver': return '照護者'
      default: return '成員'
    }
  }

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'elderly': return 'bg-purple-100 text-purple-700'
      case 'family': return 'bg-blue-100 text-blue-700'
      case 'caregiver': return 'bg-green-100 text-green-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getMoodEmoji = (score: number) => {
    if (score >= 4.5) return '😄'
    if (score >= 3.5) return '😊'
    if (score >= 2.5) return '😐'
    if (score >= 1.5) return '😔'
    return '😢'
  }

  const elderlyMembers = members.filter(m => m.role === 'elderly')
  const familyMembers = members.filter(m => m.role === 'family')
  const caregiverMembers = members.filter(m => m.role === 'caregiver')

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-6">
      <div className="max-w-6xl mx-auto">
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">家庭成員</h1>
              <p className="text-gray-600 mt-1">
                共 {members.length} 位成員
              </p>
            </div>
            <button className="px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl shadow-lg transition-all hover:shadow-xl">
              ➕ 邀請新成員
            </button>
          </div>
        </div>

        {/* Elderly Members Section */}
        {elderlyMembers.length > 0 && (
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <span className="text-2xl">👵</span>
              長輩 ({elderlyMembers.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {elderlyMembers.map((member) => (
                <Link key={member.id} href={`/members/${member.id}`}>
                  <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all cursor-pointer border-2 border-transparent hover:border-blue-300">
                    <div className="flex items-start gap-4">
                      {/* Avatar */}
                      <div className="text-6xl">{member.avatar}</div>

                      {/* Info */}
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-xl font-semibold text-gray-800">
                            {member.fullName}
                          </h3>
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRoleColor(member.role)}`}>
                            {getRoleName(member.role)}
                          </span>
                        </div>

                        {/* Stats */}
                        {member.moodAverage !== undefined && (
                          <div className="space-y-2 mb-3">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl">{getMoodEmoji(member.moodAverage)}</span>
                              <span className="text-gray-700">
                                平均心情: <span className="font-semibold">{member.moodAverage.toFixed(1)}</span>
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <span>📝</span>
                              <span>已記錄 {member.recordCount} 次</span>
                            </div>
                          </div>
                        )}

                        {/* Last Active */}
                        {member.lastActive && (
                          <div className="text-sm text-gray-500">
                            最後活動: {new Date(member.lastActive).toLocaleString('zh-TW')}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Family Members Section */}
        {familyMembers.length > 0 && (
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <span className="text-2xl">👨</span>
              家人 ({familyMembers.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {familyMembers.map((member) => (
                <div key={member.id} className="bg-white rounded-2xl shadow-lg p-6">
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className="text-5xl">{member.avatar}</div>

                    {/* Info */}
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-semibold text-gray-800">
                          {member.fullName}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRoleColor(member.role)}`}>
                          {getRoleName(member.role)}
                        </span>
                      </div>

                      {/* Last Active */}
                      {member.lastActive && (
                        <div className="text-sm text-gray-500">
                          最後活動: {new Date(member.lastActive).toLocaleString('zh-TW')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Caregiver Members Section */}
        {caregiverMembers.length > 0 && (
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <span className="text-2xl">👨‍⚕️</span>
              照護者 ({caregiverMembers.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {caregiverMembers.map((member) => (
                <div key={member.id} className="bg-white rounded-2xl shadow-lg p-6">
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className="text-5xl">👨‍⚕️</div>

                    {/* Info */}
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-semibold text-gray-800">
                          {member.fullName}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRoleColor(member.role)}`}>
                          {getRoleName(member.role)}
                        </span>
                      </div>

                      {/* Last Active */}
                      {member.lastActive && (
                        <div className="text-sm text-gray-500">
                          最後活動: {new Date(member.lastActive).toLocaleString('zh-TW')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Help */}
        <div className="bg-purple-50 border-2 border-purple-200 rounded-2xl p-6">
          <div className="text-gray-700">
            💡 點擊長輩卡片可查看詳細資訊 • 點擊「邀請新成員」可添加家庭成員
          </div>
        </div>
      </div>
    </div>
  )
}

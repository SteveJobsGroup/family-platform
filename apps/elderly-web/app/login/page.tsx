'use client'

import { useState } from 'react'
import { useAuth } from '@/lib/auth-context'

export default function LoginPage() {
  const { login, register } = useAuth()
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      if (isLogin) {
        await login(email, password)
      } else {
        await register({
          email,
          password,
          fullName,
          role: 'elderly',
        })
      }
    } catch (err: any) {
      setError(err.message || '操作失敗，請重試')
    } finally {
      setIsLoading(false)
    }
  }

  // Demo accounts
  const useDemoAccount = async () => {
    setEmail('elder@demo.com')
    setPassword('password123')
    setIsLoading(true)

    try {
      // Try to login first
      try {
        await login('elder@demo.com', 'password123')
      } catch {
        // If login fails, register the demo account
        await register({
          email: 'elder@demo.com',
          password: 'password123',
          fullName: '王奶奶',
          role: 'elderly',
          dateOfBirth: '1950-01-01',
        })
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-gradient-to-b from-blue-50 to-blue-100">
      <div className="max-w-md w-full">
        <div className="elderly-card bg-white">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="text-6xl mb-4">👋</div>
            <h1 className="text-elderly-2xl font-bold text-gray-800 mb-2">
              歡迎使用
            </h1>
            <p className="text-elderly-lg text-gray-600">
              家庭關懷平台
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border-2 border-red-200 rounded-lg">
              <p className="text-elderly-base text-red-700">{error}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <div>
                <label className="text-elderly-lg text-gray-700 mb-2 block">
                  您的名字
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full text-elderly-base p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                  placeholder="例如：王奶奶"
                  required={!isLogin}
                />
              </div>
            )}

            <div>
              <label className="text-elderly-lg text-gray-700 mb-2 block">
                電子郵件
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-elderly-base p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                placeholder="your@email.com"
                required
              />
            </div>

            <div>
              <label className="text-elderly-lg text-gray-700 mb-2 block">
                密碼
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-elderly-base p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                placeholder="••••••"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="elderly-button w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-lg disabled:opacity-50"
            >
              {isLoading ? '處理中...' : isLogin ? '登入' : '註冊'}
            </button>
          </form>

          {/* Toggle */}
          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setIsLogin(!isLogin)
                setError('')
              }}
              className="text-elderly-base text-blue-600 hover:text-blue-700 underline"
            >
              {isLogin ? '還沒有帳號？點此註冊' : '已有帳號？點此登入'}
            </button>
          </div>

          {/* Demo Account */}
          <div className="mt-6 pt-6 border-t-2 border-gray-200">
            <button
              onClick={useDemoAccount}
              disabled={isLoading}
              className="elderly-button w-full bg-green-500 hover:bg-green-600 text-white"
            >
              🎯 使用示範帳號
            </button>
          </div>

          {/* Help Text */}
          <div className="mt-6 elderly-card bg-blue-50 border-2 border-blue-200">
            <p className="text-elderly-base text-gray-700 text-center">
              💡 首次使用請先註冊帳號
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

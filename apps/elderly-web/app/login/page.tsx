'use client'

import { useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { LogIn, UserPlus, HeartHandshake } from 'lucide-react'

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
        await register({ email, password, fullName, role: 'elderly' })
      }
    } catch (err: any) {
      setError(err.message || '操作失敗，請重試')
    } finally {
      setIsLoading(false)
    }
  }

  const useDemoAccount = async () => {
    setIsLoading(true)
    const demoEmail = 'elder@demo.com';
    const demoPassword = 'DemoPassw0rd!';
    try {
      await login(demoEmail, demoPassword);
    } catch (loginError) {
      try {
        await register({ email: demoEmail, password: demoPassword, fullName: '王奶奶', role: 'elderly' });
      } catch (registerError: any) {
        setError(registerError.message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-gradient-to-b from-blue-50 to-blue-100">
      <div className="max-w-md w-full">
        <div className="app-card bg-white">
          <div className="text-center mb-8">
            <HeartHandshake size={64} className="mx-auto text-blue-500 mb-4" />
            <h1 className="page-title mb-2">家庭小屋</h1>
            <p className="text-lg text-gray-600">{isLogin ? '長者登入' : '長者註冊'}</p>
          </div>
          {error && <div className="mb-6 p-4 bg-red-50 border-2 border-red-200 rounded-lg"><p className="text-base text-red-700 text-center font-semibold">{error}</p></div>}
          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <div>
                <label className="text-lg text-gray-700 mb-2 block">您的名字</label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="app-input" placeholder="例如：王奶奶" required={!isLogin} />
              </div>
            )}
            <div>
              <label className="text-lg text-gray-700 mb-2 block">電子郵件</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="app-input" placeholder="your@email.com" required />
            </div>
            <div>
              <label className="text-lg text-gray-700 mb-2 block">密碼</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="app-input" placeholder="••••••" required />
            </div>
            <button type="submit" disabled={isLoading} className="app-button app-button-primary shadow-lg disabled:opacity-50">{isLoading ? '處理中...' : isLogin ? <><LogIn /> 登入</> : <><UserPlus /> 註冊</>}</button>
          </form>
          <div className="mt-6 text-center">
            <button onClick={() => { setIsLogin(!isLogin); setError(''); }} className="text-base text-blue-600 hover:text-blue-700 underline">{isLogin ? '還沒有帳號？點此註冊' : '已有帳號？點此登入'}</button>
          </div>
          <div className="mt-6 pt-6 border-t border-gray-200">
            <button onClick={useDemoAccount} disabled={isLoading} className="app-button bg-green-500 hover:bg-green-600 text-white">🎯 使用示範帳號</button>
          </div>
        </div>
      </div>
    </div>
  )
}
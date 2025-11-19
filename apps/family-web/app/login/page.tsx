'use client'

import { useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { LogIn, UserPlus, Users } from 'lucide-react'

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
        await register({ email, password, fullName, role: 'family' })
      }
    } catch (err: any) {
      setError(err.message || '操作失敗，請重試')
    } finally {
      setIsLoading(false)
    }
  }

  const useDemoAccount = async () => {
    setIsLoading(true);
    setError('');
    const demoEmail = 'family@demo.com';
    const demoPassword = 'DemoPassw0rd!';
    try {
      await login(demoEmail, demoPassword);
    } catch (loginError) {
      try {
        await register({ email: demoEmail, password: demoPassword, fullName: '王先生', role: 'family' });
      } catch (registerError: any) {
        setError(registerError.message || '註冊示範帳戶失敗');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="app-card bg-white">
          <div className="text-center mb-8">
            <Users size={48} className="mx-auto text-blue-500 mb-4" />
            <h1 className="page-title mb-2">家庭小屋</h1>
            <p className="text-lg text-gray-600">家人儀表板</p>
          </div>
          {error && <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg"><p className="text-red-700 text-center font-medium">{error}</p></div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">您的姓名</label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="app-input" required={!isLogin} />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">電子郵件</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="app-input" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">密碼</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="app-input" required />
            </div>
            <button type="submit" disabled={isLoading} className="app-button app-button-primary py-3 disabled:opacity-50">{isLoading ? '處理中...' : isLogin ? <><LogIn size={20}/> 登入</> : <><UserPlus size={20}/> 註冊</>}</button>
          </form>
          <div className="mt-4 text-center">
            <button onClick={() => { setIsLogin(!isLogin); setError(''); }} className="text-blue-600 hover:text-blue-700 text-sm underline">{isLogin ? '還沒有帳號？點此註冊' : '已有帳號？點此登入'}</button>
          </div>
          <div className="mt-6 pt-6 border-t">
            <button onClick={useDemoAccount} disabled={isLoading} className="app-button app-button-secondary py-3">使用示範帳號</button>
          </div>
        </div>
      </div>
    </div>
  )
}
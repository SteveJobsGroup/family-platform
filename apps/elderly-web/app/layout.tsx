import type { Metadata } from 'next'
import './globals.css'
import { AuthProvider } from '@/lib/auth-context'

export const metadata: Metadata = {
  title: '我的生活紀錄',
  description: '家庭關懷平台 - 長者介面',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-TW">
      <body className="min-h-screen bg-gradient-to-b from-blue-50 to-blue-100">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}

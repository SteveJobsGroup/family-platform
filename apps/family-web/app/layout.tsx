import type { Metadata } from 'next'
import './globals.css'
import { AuthProvider } from '@/lib/auth-context'
import { Noto_Sans_TC } from 'next/font/google'

const notoSansTC = Noto_Sans_TC({
  weight: ['400', '700'],
  subsets: ['latin']
})

export const metadata: Metadata = {
  title: '家庭小屋 - 家人儀表板',
  description: 'Family Care Platform - Dashboard',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-TW">
      <body className={notoSansTC.className}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
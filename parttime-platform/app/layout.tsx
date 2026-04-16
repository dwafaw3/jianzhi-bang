import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '兼职平台 - 轻松找到兼职工作',
  description: '专业的兼职接单平台，为雇主和求职者提供便捷的兼职服务',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-gray-50">
        {children}
      </body>
    </html>
  )
}

import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '产品创新工坊 — AI 头脑风暴',
  description: '上传产品图片，AI 自动分析并进行头脑风暴，生成创新产品方案和效果图'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        {children}
      </body>
    </html>
  )
}

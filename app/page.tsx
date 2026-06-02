'use client'

import { useState, useRef, DragEvent, useEffect } from 'react'

const FREE_LIMIT = 3
const STORAGE_KEY_USES = 'innovator_free_uses'
const STORAGE_KEY_PAID = 'innovator_has_paid'

function getFreeUses(): number {
  if (typeof window === 'undefined') return 0
  return parseInt(localStorage.getItem(STORAGE_KEY_USES) || '0', 10)
}

function getHasPaid(): boolean {
  if (typeof window === 'undefined') return false
  return localStorage.getItem(STORAGE_KEY_PAID) === 'true'
}

interface ResultData {
  analysis: string
  imagePrompts: string[]
}

function renderAnalysis(text: string): React.ReactNode {
  const sections = text.split(/(?=##\s)/)

  return (
    <div className="space-y-6">
      {sections.map((section, idx) => {
        if (section.includes('SCAMPER') || section.includes('|')) return renderTableSection(section, idx)
        if (section.includes('方案') || section.includes('产品名称')) return renderInnovationCards(section, idx)
        if (section.includes('生图Prompt') || section.includes('Prompt')) return renderPromptCards(section, idx)
        return (
          <div key={idx} className="prose prose-sm max-w-none whitespace-pre-wrap text-gray-700 leading-relaxed">
            {section.trim()}
          </div>
        )
      })}
    </div>
  )
}

function renderTableSection(text: string, idx: number): React.ReactNode {
  const tableLines = text.split('\n').filter(l => l.includes('|'))
  if (tableLines.length < 2) return <div key={idx} className="whitespace-pre-wrap text-gray-700">{text}</div>

  const parseRow = (line: string) => line.split('|').filter(c => c.trim()).map(c => c.trim())
  const header = parseRow(tableLines[0])
  const isScamper = header.some(h => h.includes('SCAMPER') || h.includes('维度') || h.includes('想法'))

  return (
    <div key={idx} className="overflow-x-auto rounded-xl shadow-sm border border-gray-200">
      <div className="text-sm font-semibold text-gray-800 px-4 pt-3 pb-2 bg-gradient-to-r from-purple-50 to-blue-50">
        {isScamper ? '🔀 SCAMPER 创新矩阵' : '📊 数据表'}
      </div>
      <table className="w-full text-xs md:text-sm">
        <thead>
          <tr className="bg-gray-100">
            {header.map((h, i) => <th key={i} className="px-3 py-2 text-left font-semibold text-gray-600 border-b">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {tableLines.slice(2).map((row, ri) => {
            const cells = parseRow(row)
            return (
              <tr key={ri} className="border-t border-gray-100 hover:bg-blue-50/30">
                {cells.map((c, ci) => <td key={ci} className="px-3 py-2 text-gray-700 border-b border-gray-50">{c}</td>)}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function renderInnovationCards(text: string, idx: number): React.ReactNode {
  const blocks = text.split(/###\s*方案/g).filter(Boolean)
  return (
    <div key={idx} className="space-y-4">
      {blocks.map((block, bi) => {
        const lines = block.trim().split('\n')
        const titleLine = lines[0] || ''
        const cleanTitle = titleLine.replace(/^：|:/, '').trim()
        const isProductName = titleLine.includes('产品名称') || titleLine.includes('：')
        return (
          <div key={bi} className="rounded-2xl p-5 bg-white border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 text-white text-sm flex items-center justify-center">{bi + 1}</span>
              {isProductName ? cleanTitle : `方案 ${bi + 1}`}
            </h3>
            <div className="space-y-2 text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
              {lines.slice(1).join('\n').split('\n').filter(l => l.trim()).map((line, li) => {
                if (line.includes('价值主张') || line.includes('差异化') || line.includes('创新点'))
                  return <div key={li} className="font-semibold text-purple-700 mt-2">{line.trim()}</div>
                if (line.includes('Prompt') || line.includes('prompt'))
                  return (
                    <div key={li} className="bg-amber-50 border border-amber-200 rounded-lg p-3 mt-2">
                      <span className="text-xs text-amber-600 font-semibold">🎨 生图 Prompt</span>
                      <p className="text-sm text-gray-800 mt-1 italic">{line.replace(/.*rompt[：:]\s*/i, '').trim()}</p>
                    </div>
                  )
                return <div key={li}>{line.trim()}</div>
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function renderPromptCards(text: string, idx: number): React.ReactNode {
  const promptMatch = text.match(/[Pp]rompt[：:]\s*(.+)/)
  if (!promptMatch) return null
  return (
    <div key={idx} className="bg-amber-50 border border-amber-200 rounded-xl p-4">
      <p className="text-xs text-amber-600 font-semibold mb-1">🎨 DALL-E 3 生图 Prompt</p>
      <p className="text-sm text-gray-800 italic">{promptMatch[1].trim()}</p>
    </div>
  )
}

export default function Home() {
  const [image, setImage] = useState<string | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ResultData | null>(null)
  const [error, setError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [freeUses, setFreeUses] = useState(0)
  const [hasPaid, setHasPaid] = useState(false)
  const [showPaywall, setShowPaywall] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setFreeUses(getFreeUses())
    setHasPaid(getHasPaid())
  }, [])

  // 处理图片文件
  const handleImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) return

    setImageFile(file)
    const reader = new FileReader()
    reader.onload = (e) => setImage(e.target?.result as string)
    reader.readAsDataURL(file)
  }

  // 拖拽事件
  const handleDragOver = (e: DragEvent) => { e.preventDefault(); setDragOver(true) }
  const handleDragLeave = () => setDragOver(false)
  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleImageFile(file)
  }

  // 提交
  const handleSubmit = async () => {
    // 检查免费次数
    if (!hasPaid && freeUses >= FREE_LIMIT) {
      setShowPaywall(true)
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const formData = new FormData()
      if (imageFile) formData.append('image', imageFile)
      if (description.trim()) formData.append('description', description.trim())

      const res = await fetch('/api/innovate', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || '请求失败')
      setResult(data)

      // 消耗一次免费次数
      if (!hasPaid) {
        const newUses = freeUses + 1
        localStorage.setItem(STORAGE_KEY_USES, String(newUses))
        setFreeUses(newUses)
      }
    } catch (err: any) {
      setError(err.message || '发生未知错误')
    } finally {
      setLoading(false)
    }
  }

  // 赞赏解锁
  const handleConfirmPaid = () => {
    localStorage.setItem(STORAGE_KEY_PAID, 'true')
    setHasPaid(true)
    setShowPaywall(false)
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-6 pb-20">
      <header className="text-center mb-8">
        <h1 className="text-3xl font-extrabold bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 bg-clip-text text-transparent">
          🧠 产品创新工坊
        </h1>
        <p className="text-sm text-gray-500 mt-2">上传产品图片 + 补充描述，AI 帮你头脑风暴创造新产品</p>
      </header>

      {/* 输入区 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 mb-6">
        {/* 图片上传区 */}
        <label className="block text-sm font-semibold text-gray-700 mb-3">📷 上传产品图片</label>

        <div
          className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer
            ${dragOver ? 'border-purple-400 bg-purple-50' : 'border-gray-300 hover:border-purple-300 bg-gray-50'}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleImageFile(f) }}
          />

          {image ? (
            <img src={image} alt="产品预览" className="max-h-48 mx-auto rounded-lg object-contain" />
          ) : (
            <div className="py-6">
              <div className="text-4xl mb-2">📸</div>
              <p className="text-sm text-gray-500">拖拽图片到此处，或点击上传</p>
              <p className="text-xs text-gray-400 mt-1">支持 JPG / PNG / WebP</p>
            </div>
          )}

          {/* 更换图片按钮 */}
          {image && (
            <div className="absolute top-2 right-2 flex gap-2">
              <button
                className="w-7 h-7 rounded-full bg-white/90 shadow text-xs hover:bg-red-50"
                onClick={(e) => { e.stopPropagation(); setImage(null); setImageFile(null) }}
              >✕</button>
            </div>
          )}
        </div>

        {/* 描述输入 */}
        <label className="block text-sm font-semibold text-gray-700 mt-5 mb-2">📝 补充产品描述（选填）</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="例如：USB-C 数据线，1 米长，白色 TPE 材质，接头根部容易断裂..."
          rows={3}
          className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all text-sm resize-none"
        />

        {/* 免费次数提示 */}
        {!hasPaid && (
          <p className="text-center text-xs text-gray-400 mt-3">
            免费剩余 {FREE_LIMIT - freeUses} / {FREE_LIMIT} 次 ·
            <span className="text-amber-600 cursor-pointer hover:underline" onClick={() => setShowPaywall(true)}>赞赏解锁</span>
          </p>
        )}
        {hasPaid && (
          <p className="text-center text-xs text-green-600 mt-3">✨ 已解锁，无限使用</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full mt-2 py-3 rounded-xl text-white font-bold text-base transition-all
            bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700
            disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98]"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              AI 正在头脑风暴中...
            </span>
          ) : '🚀 开始头脑风暴'}
        </button>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <p className="text-sm text-red-700">❌ {error}</p>
        </div>
      )}

      {/* 赞赏弹窗 */}
      {showPaywall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowPaywall(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="text-center">
              <p className="text-2xl mb-2">🙏</p>
              <h3 className="text-lg font-bold text-gray-900 mb-1">免费次数已用完</h3>
              <p className="text-sm text-gray-500 mb-4">赞赏任意金额即可解锁无限使用</p>

              {/* 赞赏码 */}
              <div className="rounded-xl overflow-hidden mb-4 bg-gray-50 p-2">
                <img src="/donate-qr.jpg" alt="赞赏码" className="w-48 h-48 mx-auto object-contain rounded-lg" />
              </div>

              <p className="text-xs text-gray-400 mb-4">扫码赞赏任意金额后，点击下方按钮即可解锁</p>

              <button
                onClick={handleConfirmPaid}
                className="w-full py-3 rounded-xl text-white font-bold bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 active:scale-[0.98] transition-all"
              >
                ✨ 我已赞赏，立即解锁
              </button>

              <button
                onClick={() => setShowPaywall(false)}
                className="w-full mt-2 py-2 text-sm text-gray-400 hover:text-gray-600"
              >
                稍后再说
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 生图 Prompt 卡片 */}
      {result && result.imagePrompts.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-bold text-gray-800 mb-3">🎨 AI 生图 Prompt（可复制到 Midjourney/DALL-E 使用）</h2>
          <div className="grid grid-cols-1 gap-3">
            {result.imagePrompts.map((prompt, i) => (
              <div key={i} className="bg-gradient-to-r from-amber-50 to-yellow-50 rounded-xl p-4 border border-amber-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-amber-700">方案 {i + 1} 生图 Prompt</span>
                  <button
                    onClick={() => navigator.clipboard.writeText(prompt)}
                    className="text-xs px-3 py-1 rounded-full bg-amber-200 hover:bg-amber-300 text-amber-800 transition-colors"
                  >📋 复制</button>
                </div>
                <p className="text-sm text-gray-800 italic leading-relaxed">{prompt}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 分析结果 */}
      {result && result.analysis && (
        <section className="mb-6">
          <h2 className="text-lg font-bold text-gray-800 mb-3">💡 创新分析报告</h2>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
            {renderAnalysis(result.analysis)}
          </div>
        </section>
      )}

      <footer className="text-center text-xs text-gray-400 mt-10 pb-8">
        Powered by DeepSeek · 产品创新工坊
      </footer>
    </main>
  )
}

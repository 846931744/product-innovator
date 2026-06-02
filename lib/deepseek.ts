/**
 * DeepSeek API 客户端 — 调用 DeepSeek v4-pro 做产品分析和创新方案
 */

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY!
// DeepSeek 标准 API 端点（OpenAI 兼容格式），不是 Anthropic 兼容端点
const DEEPSEEK_BASE_URL = 'https://api.deepseek.com'

interface DeepSeekMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export async function callDeepSeek(messages: DeepSeekMessage[]): Promise<string> {
  const response = await fetch(`${DEEPSEEK_BASE_URL}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      temperature: 0.9,
      max_tokens: 4096
    })
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`DeepSeek API 返回错误: ${response.status} — ${err}`)
  }

  const data = await response.json()
  return data.choices[0].message.content
}

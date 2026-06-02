import { NextRequest, NextResponse } from 'next/server'
import { callDeepSeek } from '@/lib/deepseek'
import { BRAINSTORM_SYSTEM_PROMPT, buildUserPrompt } from '@/lib/prompts'

// 从 DeepSeek 输出中提取生图 prompt
function extractImagePrompts(text: string): string[] {
  const prompts: string[] = []
  const blocks = text.split(/生图Prompt[（(][^)）]*[)）]?\s*[：:]/gi)
  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i]
    const match = block.match(/^[\s*]*(.+?)(?:\n\n|\n#|\n-|\n\|)/s)
    if (match) {
      let prompt = match[1]
        .replace(/\*+/g, '')
        .replace(/\n/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (prompt.length > 20) {
        prompts.push(prompt)
      }
    }
  }
  return prompts.slice(0, 3)
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const productDesc = formData.get('description') as string | null
    const imageFile = formData.get('image') as File | null

    // 如果上传了图片但没有描述，给出提示
    if ((!productDesc || productDesc.trim().length === 0) && imageFile) {
      return NextResponse.json(
        { error: '请在上传图片后，在下方补充一段产品描述（例如品类、材质、痛点等），AI 会根据你的描述进行头脑风暴' },
        { status: 400 }
      )
    }

    if (!productDesc || productDesc.trim().length === 0) {
      return NextResponse.json({ error: '请输入产品描述' }, { status: 400 })
    }

    // 调用 DeepSeek 做产品分析和创新
    const messages = [
      { role: 'system' as const, content: BRAINSTORM_SYSTEM_PROMPT },
      { role: 'user' as const, content: buildUserPrompt(productDesc) }
    ]

    const brainstormResult = await callDeepSeek(messages)

    // 提取生图 prompt
    const imagePrompts = extractImagePrompts(brainstormResult)

    return NextResponse.json({
      analysis: brainstormResult,
      imagePrompts
    })
  } catch (err: any) {
    console.error('创新分析失败:', err)
    return NextResponse.json(
      { error: err.message || '服务器内部错误' },
      { status: 500 }
    )
  }
}

import {
  API_BASE_URL,
  clearAuthAndRedirect,
  deleteRequest,
  get,
  getToken,
  post,
  put,
} from './request'

// 获取 AI 页面经营数据概览
export async function getAIAssistantOverview() {
  const data = await get(
    '/merchant/ai-assistant/overview',
  )

  return (
    data || {
      todaySales: 0,
      todayOrderCount: 0,
      lowStockCount: 0,
      pendingShipmentCount: 0,
    }
  )
}

// 获取 AI 推荐提问
export async function getAISuggestedPrompts() {
  const data = await get(
    '/merchant/ai-assistant/prompts',
  )

  return Array.isArray(data) ? data : []
}

// 获取当前激活会话的消息
export async function getAIConversation() {
  const data = await get(
    '/merchant/ai-sessions/active/messages',
  )

  return Array.isArray(data) ? data : []
}

// 新建 AI 会话
export async function createAISession() {
  const data = await post('/merchant/ai-sessions', {})

  return data || null
}

// 获取历史会话列表
export async function getAISessionList() {
  const data = await get('/merchant/ai-sessions', {})

  return Array.isArray(data) ? data : []
}

// 根据 ID 查询 AI 会话
export async function getAISessionById(sessionId) {
  const data = await get(
    `/merchant/ai-sessions/${sessionId}`,
  )

  return data || null
}

// 激活指定会话
export async function activateAISession(sessionId) {
  const data = await put(
    `/merchant/ai-sessions/${sessionId}/active`,
  )

  return data || null
}

// 发送消息并获取更新后的消息列表
export async function sendAIMessage(content) {
  const data = await post(
    '/merchant/ai-sessions/active/messages',
    {
      content,
    },
  )

  return Array.isArray(data) ? data : []
}

// 发送消息并以 SSE 流式接收回复。
//
// EventSource 原生 API 不支持 POST 和自定义请求头（token 传不上去），
// 所以这里用 fetch + ReadableStream 手动解析 SSE 协议。后端事件：
//   delta — { t: '增量正文' }（已过滤内部提案标记，可直接渲染）
//   done  — { messages: [...] }，与 sendAIMessage 返回值同构，整体替换会话
//   error — { message: '…' }，仅在连兜底都没写成时出现
//
// 参数校验失败（如空消息）时后端返回普通 JSON 而不是 event-stream，
// 这里识别后按同步接口的错误语义抛出，调用方无需区分两种失败形态。
export async function sendAIMessageStream(content, { onDelta, signal } = {}) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}/merchant/ai-assistant/chat/stream`, {
      method: 'POST',
      headers: {
        token: getToken(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content }),
      signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error
    }

    throw new Error('网络请求失败，请确认后端服务已启动')
  }

  const contentType = response.headers.get('Content-Type') || ''

  if (!response.ok || !contentType.includes('text/event-stream')) {
    // 后端没开流：多半是参数校验失败或登录失效，按普通 JSON 错误处理
    let result = null

    try {
      result = await response.json()
    } catch {
      // 响应体不是 JSON，走下面的通用提示
    }

    if (result?.msg === 'NOT_LOGIN') {
      clearAuthAndRedirect()

      throw new Error('登录状态已失效，请重新登录')
    }

    throw new Error(result?.msg || `请求失败：HTTP ${response.status}`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')

  let buffer = ''
  let donePayload = null
  let streamError = null

  // 解析一个 SSE 块（以空行分隔）。data 可能被拆成多行，须拼回完整 JSON
  const handleBlock = (block) => {
    let event = 'message'
    const dataLines = []

    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) {
        event = line.slice(6).trim()
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).replace(/^ /, ''))
      }
    }

    if (!dataLines.length) {
      return
    }

    let payload

    try {
      payload = JSON.parse(dataLines.join('\n'))
    } catch {
      return
    }

    if (event === 'delta' && payload?.t) {
      onDelta?.(payload.t)
    } else if (event === 'done') {
      donePayload = payload
    } else if (event === 'error') {
      streamError = new Error(payload?.message || '回复生成失败，请稍后重试')
    }
  }

  for (;;) {
    const { value, done } = await reader.read()

    if (done) {
      break
    }

    buffer += decoder.decode(value, { stream: true })

    let separator

    while ((separator = buffer.indexOf('\n\n')) >= 0) {
      handleBlock(buffer.slice(0, separator))
      buffer = buffer.slice(separator + 2)
    }
  }

  if (buffer.trim()) {
    handleBlock(buffer)
  }

  if (streamError) {
    throw streamError
  }

  if (!donePayload) {
    throw new Error('连接中断，回复未完成，请重试')
  }

  return donePayload
}

// 清空当前会话
export async function clearAIConversation() {
  const data = await deleteRequest(
    '/merchant/ai-sessions/active/messages',
  )

  return Array.isArray(data) ? data : []
}

// 删除指定会话，返回剩余会话列表
export async function deleteAISession(sessionId) {
  const data = await deleteRequest(
    `/merchant/ai-sessions/${sessionId}`,
  )

  return Array.isArray(data) ? data : []
}

import { deleteRequest, get, post, put } from './request'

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

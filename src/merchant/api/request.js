const BASE_URL = '/api'
const AUTH_STORAGE_KEY = 'merchant_auth'

// 流式接口（SSE）不走 request() 封装，需要自行取 token / 处理掉线，
// 这两个导出就是为它们准备的，普通接口请继续用下面的 get/post 包装
export function getToken() {
  try {
    const storedAuth = localStorage.getItem(AUTH_STORAGE_KEY)

    if (!storedAuth) {
      return ''
    }

    const authData = JSON.parse(storedAuth)

    return authData?.token || ''
  } catch (error) {
    console.error('读取登录令牌失败：', error)

    return ''
  }
}

export const API_BASE_URL = BASE_URL

export function clearAuthAndRedirect() {
  localStorage.removeItem(AUTH_STORAGE_KEY)

  if (window.location.pathname !== '/login') {
    window.location.href = '/login'
  }
}

function buildQueryString(params) {
  const searchParams = new URLSearchParams()

  Object.entries(params || {}).forEach(([key, value]) => {
    if (
      value === undefined ||
      value === null ||
      value === ''
    ) {
      return
    }

    searchParams.set(key, value)
  })

  const queryString = searchParams.toString()

  return queryString ? `?${queryString}` : ''
}

async function request(
  path,
  { method = 'GET', params, body, formData } = {},
) {
  const url = `${BASE_URL}${path}${buildQueryString(params)}`
  const headers = {}
  const token = getToken()

  if (token) {
    headers.token = token
  }

  let requestBody

  if (formData) {
    requestBody = formData
  } else if (
    body instanceof FormData ||
    body instanceof URLSearchParams
  ) {
    requestBody = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    requestBody = JSON.stringify(body)
  }

  let response

  try {
    response = await fetch(url, {
      method,
      headers,
      body: requestBody,
    })
  } catch {
    throw new Error('网络请求失败，请确认后端服务已启动')
  }

  let result

  try {
    result = await response.json()
  } catch {
    throw new Error(`请求失败：HTTP ${response.status}`)
  }

  if (result?.msg === 'NOT_LOGIN') {
    clearAuthAndRedirect()

    throw new Error('登录状态已失效，请重新登录')
  }

  if (result?.code !== 1) {
    throw new Error(result?.msg || '请求失败')
  }

  return result.data
}

export function get(path, params) {
  return request(path, { method: 'GET', params })
}

// 业务接口统一走这几个包装函数，方法名与 HTTP 语义一一对应。
// GET/HEAD 不需要 body，其余方法按需透传。
export function post(path, body) {
  return request(path, { method: 'POST', body })
}

export function put(path, body) {
  return request(path, { method: 'PUT', body })
}

export function patch(path, body) {
  return request(path, { method: 'PATCH', body })
}

export function deleteRequest(path, body) {
  return request(path, { method: 'DELETE', body })
}

export function upload(path, file) {
  const formData = new FormData()

  formData.append('image', file)

  return request(path, { method: 'POST', formData })
}

export default request

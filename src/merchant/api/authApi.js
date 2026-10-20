import { post } from './request'

/**
 * 自助注册（后端 `POST /register`，公开接口，不带 token）。
 *
 * 响应契约与其它接口一致：`code !== 1` 时 request.js 会抛出带 `msg` 的错误，
 * 调用方直接把 `error.message` 展示给用户即可（例如「该登录账号已被注册，请换一个」）。
 *
 * 注意：这里只提交账号 / 密码 / 姓名三个字段。角色与账号状态由服务端写死为
 * 员工 + 正常，即使前端多传 role/status 也会被后端忽略。
 *
 * @returns {Promise<{id: string, username: string, name: string, role: string, status: string}>}
 */
export async function registerUser({ username, password, name }) {
  const data = await post('/register', {
    username: String(username || '').trim(),
    password: String(password || ''),
    name: String(name || '').trim(),
  })

  return data || {}
}

import { post } from '../api/request'
import {
  ROLE_ADMIN,
  getRoleLabel,
  isAdminRole,
  normalizeRoleCode,
} from './roles'

const MERCHANT_AUTH_KEY = 'merchant_auth'

// 全部页面标识。员工管理是唯一仅管理员可见的模块，其余页面
// 对所有已登录用户开放（与后端 AdminCheckInterceptor 的收口范围一致）。
const ALL_PERMISSIONS = [
  'dashboard',
  'products',
  'inventory',
  'orders',
  'shipping',
  'afterSales',
  'customers',
  'employees',
  'aiAssistant',
]

const ADMIN_ONLY_PERMISSIONS = ['employees']

/**
 * 按角色推导权限，不直接读 localStorage 里存的那份。
 *
 * 旧版本把 accountType 写死成 'owner'、权限写死成全量，登录态一旦落后于
 * 代码就会继续放行 —— 所以每次判定都重新推导，存量登录态也能被纠正。
 */
function buildPermissions(roleCode) {
  if (roleCode === ROLE_ADMIN) {
    return [...ALL_PERMISSIONS]
  }

  return ALL_PERMISSIONS.filter(
    (permission) => !ADMIN_ONLY_PERMISSIONS.includes(permission),
  )
}

function saveMerchantAuth(authData) {
  localStorage.setItem(
    MERCHANT_AUTH_KEY,
    JSON.stringify(authData),
  )
}

function decodeJwtPayload(token) {
  try {
    const payloadPart = String(token || '').split('.')[1]

    if (!payloadPart) {
      return {}
    }

    const normalizedPayload = payloadPart
      .replace(/-/g, '+')
      .replace(/_/g, '/')

    const decoded = decodeURIComponent(
      atob(normalizedPayload)
        .split('')
        .map((character) => {
          return `%${character
            .charCodeAt(0)
            .toString(16)
            .padStart(2, '0')}`
        })
        .join(''),
    )

    return JSON.parse(decoded)
  } catch (error) {
    console.error('解析登录令牌失败：', error)

    return {}
  }
}

function buildUserFromLoginData(data) {
  if (data?.user) {
    return {
      ...data.user,
      mustChangePassword: Boolean(data.user.mustChangePassword),
    }
  }

  const token = typeof data === 'string' ? data : data?.token
  const claims = decodeJwtPayload(token)

  // role 统一归一化为 admin / employee，展示用的中文标签单独放在 roleLabel，
  // 避免把「展示文案」当成业务标识（这正是旧版「未知职位」的成因）
  const roleCode = normalizeRoleCode(claims.role)

  return {
    id: claims.id,
    username: claims.username || claims.name || '',
    name: claims.name || claims.username || '商家',
    role: roleCode,
    roleLabel: getRoleLabel(roleCode),
    avatar: claims.avatar || '',
    // 管理员重置过密码的账号，登录时 JWT 里带这个标记，
    // 前端据此弹出不可关闭的改密框。旧令牌没有该 claim 就是 false。
    mustChangePassword: Boolean(claims.mustChangePassword),
  }
}

export async function loginMerchant(values) {
  const username = String(values.username || '').trim()
  const password = String(values.password || '')

  const data = await post('/login', {
    username,
    password,
  })

  const token =
    typeof data === 'string' ? data : data?.token

  if (!token) {
    return {
      success: false,
      message: '登录失败：后端未返回有效令牌',
    }
  }

  const baseUser = buildUserFromLoginData(data)
  const roleCode = normalizeRoleCode(baseUser.role)

  const authData = {
    isLoggedIn: true,
    token,
    loginTime: Date.now(),

    user: {
      ...baseUser,
      role: roleCode,
      roleLabel: getRoleLabel(roleCode),
      // accountType 保留给既有调用方，取值与 role 一致（admin / employee）。
      // 旧版这里恒为 'owner'，导致 AdminRoute 与侧边栏的员工管理入口形同虚设。
      accountType: roleCode,
      permissions: buildPermissions(roleCode),
    },
  }

  saveMerchantAuth(authData)

  return {
    success: true,
    user: authData.user,
    // 调用方（登录页）据此决定要不要立刻强插改密框
    mustChangePassword: Boolean(authData.user.mustChangePassword),
  }
}

export function getMerchantAuth() {
  const storedAuth = localStorage.getItem(
    MERCHANT_AUTH_KEY,
  )

  if (!storedAuth) {
    return null
  }

  try {
    const authData = JSON.parse(storedAuth)

    if (
      !authData?.isLoggedIn ||
      !authData?.user ||
      !authData?.token
    ) {
      localStorage.removeItem(
        MERCHANT_AUTH_KEY,
      )

      return null
    }

    return authData
  } catch (error) {
    console.error(
      '读取登录状态失败：',
      error,
    )

    localStorage.removeItem(
      MERCHANT_AUTH_KEY,
    )

    return null
  }
}

/**
 * 是否处于「可以正常使用系统」的登录态。
 *
 * <p>待改密的会话（管理员刚重置过密码）在这里<b>刻意不算已登录</b>：
 * 登录页靠它决定要不要跳后台、ProtectedRoute 靠它决定要不要放行。
 * 若把这类会话当成已登录，用户一刷新页面就会被直接送进后台，
 * 强制改密形同虚设 —— 令牌仍然保留在 localStorage 里，
 * 只是够不着任何业务路由，改密请求照常能带上它。
 */
export function isMerchantLoggedIn() {
  const authData = getMerchantAuth()

  if (!authData?.isLoggedIn) {
    return false
  }

  return !authData.user?.mustChangePassword
}

export function getMerchantUser() {
  return getMerchantAuth()?.user || null
}

/**
 * 当前登录用户是否管理员。
 *
 * 每次从 user.role 重新推导，而不是读 accountType：改造前写入 localStorage
 * 的登录态里 accountType 恒为 'owner'，若直接采信会把所有存量员工当成管理员。
 */
export function isMerchantAdmin() {
  const user = getMerchantUser()

  if (!user) {
    return false
  }

  return isAdminRole(user.role)
}

/**
 * @deprecated 语义已改为「是否管理员」，新代码请用 {@link isMerchantAdmin}。
 * 保留仅为兼容既有调用点，实现委托给它。
 */
export function isMerchantOwner() {
  return isMerchantAdmin()
}

export function hasMerchantPermission(
  permission,
) {
  const user = getMerchantUser()

  if (!user) {
    return false
  }

  return buildPermissions(
    normalizeRoleCode(user.role),
  ).includes(permission)
}

export function logoutMerchant() {
  localStorage.removeItem(MERCHANT_AUTH_KEY)
}

/**
 * 登录用户信息变更的广播事件。
 *
 * <p>为什么需要它：右上角用户名由 Header 组件在挂载时读一次 localStorage，
 * 之后就一直用自己那份 state。管理员在「员工管理」页改了自己的名字，
 * 数据库和 localStorage 都更新了，Header 却毫不知情 —— 表现为「名字改了、
 * 右上角还是旧的，非得刷新页面」。用一个全局事件把两者连起来。
 *
 * <p>用 window 事件而不是 Context，是因为改动方（员工管理页）和 Header
 * 分处不同分支的组件树，中间隔着两层布局，加 Context 反而要动很多文件。
 */
export const AUTH_USER_CHANGED_EVENT = 'merchant-auth:user-changed'

export function updateMerchantUser(userPatch) {
  const authData = getMerchantAuth()

  if (!authData) {
    return null
  }

  const updatedAuthData = {
    ...authData,
    user: {
      ...authData.user,
      ...userPatch,
    },
  }

  localStorage.setItem(
    MERCHANT_AUTH_KEY,
    JSON.stringify(updatedAuthData),
  )

  // 通知其他组件重新读取（右上角用户名、头像、角色标签都靠它同步）
  window.dispatchEvent(
    new CustomEvent(AUTH_USER_CHANGED_EVENT, {
      detail: updatedAuthData.user,
    }),
  )

  return updatedAuthData.user
}

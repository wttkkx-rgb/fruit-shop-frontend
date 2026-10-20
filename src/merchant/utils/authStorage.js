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
    return data.user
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

export function isMerchantLoggedIn() {
  return Boolean(
    getMerchantAuth()?.isLoggedIn,
  )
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

  return updatedAuthData.user
}

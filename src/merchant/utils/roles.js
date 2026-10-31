// 角色模型：只有两种。
//
// 背景：后端 user.role 曾是自由文本（管理员/运营/仓管/客服/采购/店员六种中文），
// 而员工页按 manager/warehouse/customerService/operation 四套英文 code 匹配，
// 两边从未对齐 —— 结果是「职位」列全部显示「未知职位」，筛选永远筛不出结果，
// 而且没有任何代码读这个字段做鉴权（谁能登录谁就是全权限）。
//
// 现在收敛为 admin / employee 两种角色码，与后端 RoleUtils 一一对应：
//   admin    管理员 —— 可进入员工管理，增删改任意员工
//   employee 员工   —— 只能修改自己的姓名 / 头像 / 密码
//
// 判定逻辑只在后端生效（JWT 已签名的 role claim 是唯一可信来源）。
// 这里做的是同一套归一化，用于界面展示与路由守卫 —— 前端拦得住是体验，
// 拦不住也不会造成越权，真正的门禁在 AdminCheckInterceptor。

export const ROLE_ADMIN = 'admin'
export const ROLE_EMPLOYEE = 'employee'

// 归一化为「管理员」的历史写法。只收确实代表负责人的值：
// 运营 / 仓管 / 客服 / 采购 / 店员都属于员工侧，不能被当成管理员。
const ADMIN_ALIASES = new Set([
  'admin',
  '管理员',
  'owner',
  'manager',
  '店长',
])

const ROLE_LABELS = {
  [ROLE_ADMIN]: '管理员',
  [ROLE_EMPLOYEE]: '员工',
}

/**
 * 把任意历史取值归一化为 admin / employee。
 *
 * 未知值、空值一律落到 employee —— 与后端一样是白名单式判定，
 * 宁可把管理员显示成员工，也不能把员工当成管理员。
 */
export function normalizeRoleCode(rawRole) {
  const text = String(rawRole ?? '').trim()

  return ADMIN_ALIASES.has(text.toLowerCase())
    ? ROLE_ADMIN
    : ROLE_EMPLOYEE
}

/** 角色码对应的中文标签 */
export function getRoleLabel(rawRole) {
  return ROLE_LABELS[normalizeRoleCode(rawRole)]
}

/** 是否管理员角色 */
export function isAdminRole(rawRole) {
  return normalizeRoleCode(rawRole) === ROLE_ADMIN
}

/** 员工表单/筛选用的角色选项 */
export const ROLE_OPTIONS = [
  {
    label: ROLE_LABELS[ROLE_ADMIN],
    value: ROLE_ADMIN,
  },
  {
    label: ROLE_LABELS[ROLE_EMPLOYEE],
    value: ROLE_EMPLOYEE,
  },
]

/** 角色标签的配色与头像底色 */
export const ROLE_STYLES = {
  // 品牌色系：管理员用品牌绿（店铺的管理者），员工用中性墨绿灰。
  // 取代原先的紫/蓝 AntD 默认色——随机撞色是「模板感」的来源之一。
  [ROLE_ADMIN]: {
    text: ROLE_LABELS[ROLE_ADMIN],
    color: 'green',
    avatarColor: 'var(--color-primary-dark)',
  },
  [ROLE_EMPLOYEE]: {
    text: ROLE_LABELS[ROLE_EMPLOYEE],
    color: 'default',
    avatarColor: 'var(--color-text-body)',
  },
}

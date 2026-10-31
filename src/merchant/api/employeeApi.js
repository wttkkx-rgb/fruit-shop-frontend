import { deleteRequest, get, post, put } from './request'
import { getRoleLabel, normalizeRoleCode } from '../utils/roles'

// 员工表格每页展示 8 条；分页由后端 PageHelper 完成。
const DEFAULT_PAGE_SIZE = 10

function normalizeEmployee(employee) {
  // role 统一归一化为 admin / employee：库里可能还有历史中文值，
  // 不归一化会让「职位」列落回「未知职位」的默认分支
  const roleCode = normalizeRoleCode(employee.role)

  return {
    // user 表主键是字符串（如 USR0001），不要转成数字
    id: String(employee.id),
    name: employee.name || '',
    username: employee.username || '',
    role: roleCode,
    roleLabel: getRoleLabel(roleCode),
    status: employee.status || 'active',
    hireDate: employee.hireDate,
    lastLoginAt: employee.lastLoginAt || '尚未登录',
    createdAt: employee.createdAt,
    updatedAt: employee.updateTime,
  }
}

/**
 * 员工列表（服务端分页）。
 *
 * 后端返回 PageBean { total, rows }。原实现固定 pageSize=1000 拉全量，
 * 改为按需分页后，前端需要把 page / pageSize 透传进来。
 */
export async function getEmployeePage(params = {}) {
  const data = await get('/merchant', {
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_PAGE_SIZE,
    name: params.name || '',
    gender: params.gender || '',
    hireDate: params.hireDate || '',
    lastLoginAt: params.lastLoginAt || '',
  })

  const rows = Array.isArray(data?.rows) ? data.rows : []

  return {
    rows: rows.map(normalizeEmployee),
    total: Number(data?.total || 0),
  }
}

/**
 * 兼容旧调用：只要第一页数据。
 *
 * @deprecated 新页面请用 getEmployeePage 并自行管理分页状态。
 */
export async function getEmployeeList() {
  const { rows } = await getEmployeePage({ page: 1 })

  return rows
}

/**
 * 员工统计（全库口径），供列表页顶部四张卡片使用。
 *
 * <p>为什么要单独一个接口：原先四张卡片的数来自两个数据源 ——「员工总数」
 * 取自后端分页 total（全库），「正常/停用/管理员」却是拿当前页那 8 条现算的，
 * 于是页面上会出现「21 个员工、只有 8 个正常」，翻页还会跟着变。
 */
export async function getEmployeeStatistics() {
  return get('/merchant/statistics')
}

/**
 * 查询单个员工原始数据（不经过 normalizeEmployee，因为那边会丢掉 avatar）。
 *
 * <p>后端限制：普通员工只能查自己，管理员可查本店任意员工。
 * 用途之一是让 Header 在页面加载时刷新一次右上角的姓名 / 头像 ——
 * 别人的登录态里存的是「登录那一刻」的快照，改完名字不会自己变。
 */
export async function getEmployeeProfile(employeeId) {
  return get(`/merchant/${employeeId}`)
}

export async function createEmployee(employeeValues) {
  // 后端 add 接口使用表单参数绑定（Emp emp），
  // 因此这里发送 application/x-www-form-urlencoded
  const formData = new URLSearchParams()

  formData.set('name', employeeValues.name)
  formData.set('username', employeeValues.username)
  formData.set('password', employeeValues.password)
  formData.set('role', employeeValues.role)
  formData.set('status', employeeValues.status || 'active')
  // 员工表单没有性别字段，后端 gender 列不允许为空
  formData.set('gender', 'unknown')

  await post('/merchant', formData)
}

export async function updateEmployee(
  employeeId,
  employeeValues,
) {
  await put('/merchant', {
    // id 保持字符串，与 user 表主键类型一致
    id: String(employeeId),
    name: employeeValues.name,
    username: employeeValues.username,
    role: employeeValues.role,
    status: employeeValues.status,
    hireDate: employeeValues.hireDate,
  })
}

export async function updateEmployeeStatus(
  employeeId,
  status,
) {
  await put('/merchant', {
    id: String(employeeId),
    status,
  })
}

// 用户设置：更新当前登录员工的姓名、头像，可选修改密码
export async function updateEmployeeProfile(
  employeeId,
  employeeValues,
) {
  const body = {
    id: String(employeeId),
    name: employeeValues.name,
  }

  if (employeeValues.avatar) {
    body.avatar = employeeValues.avatar
  }

  if (employeeValues.newPassword) {
    body.password = employeeValues.newPassword
  }

  await put('/merchant', body)
}

export async function deleteEmployee(employeeId) {
  await deleteRequest(`/merchant/${employeeId}`)

  return true
}

/**
 * 本人修改自己的登录密码。
 *
 * <p>走的是通用的 {@code PUT /merchant}：后端在非管理员分支里校验
 * 「只能改自己 + 不能碰 role/status/hireDate」，改密成功后会清除
 * must_change_password 标记。
 */
export async function changeOwnPassword(
  employeeId,
  newPassword,
) {
  await put('/merchant', {
    id: String(employeeId),
    password: newPassword,
  })
}

export async function resetEmployeePassword(
  employeeId,
) {
  // 临时密码由后端 SecureRandom 生成，明文只在这次响应里出现一次。
  // 改造前是前端写死 '123456' 再走 PUT /merchant 提交的 ——
  // 固定默认密码等于给所有被重置的账号一个公开口令，
  // 而且这条路径走的是通用资料更新接口，任何员工都能重置别人。
  const data = await post(
    `/merchant/${encodeURIComponent(String(employeeId))}/reset-password`,
  )

  return {
    temporaryPassword: data?.temporaryPassword || '',
    mustChangePassword: Boolean(data?.mustChangePassword),
  }
}

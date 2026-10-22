import { get, put } from './request'

/**
 * 客户分页。
 *
 * <p>关键字、会员等级、客户状态三个筛选与分页全部下推后端，卡片统计也由后端
 * 按同样条件聚合后返回。原实现用 pageSize=1000 拉全量再在前端 filter + 切片，
 * 而后端单页上限是 200 条 —— 客户超过 200 位时列表会被静默截断，
 * 「共 N 位客户」却仍取全量总数，两边对不上。
 */
export async function getCustomerPage(params = {}) {
  const data = await get('/merchant/customers', {
    keyword: params.keyword || '',
    memberLevel:
      params.memberLevel === 'all'
        ? ''
        : params.memberLevel || '',
    status:
      params.status === 'all' ? '' : params.status || '',
    page: params.page || 1,
    pageSize: params.pageSize || 8,
    // 排序下推后端：列头排序对全部数据生效，不再只排当前页
    sortField: params.sortField || '',
    sortOrder: params.sortOrder || '',
  })

  const statistics = data?.statistics || {}
  const total = Number(data?.total || 0)

  return {
    rows: Array.isArray(data?.rows) ? data.rows : [],
    total,
    statistics: {
      total: Number(
        statistics.totalCustomerCount ?? total,
      ),
      vipCount: Number(statistics.vipCount || 0),
      repeatCustomerCount: Number(
        statistics.repeatCustomerCount || 0,
      ),
      totalSpent: Number(statistics.totalSpent || 0),
    },
  }
}

export async function getCustomerById(customerId) {
  const customer = await get(
    `/merchant/customers/${customerId}`,
  )

  return customer || null
}

export async function updateCustomerProfile(
  customerId,
  profileData,
) {
  const updatedCustomer = await put(
    `/merchant/customers/${customerId}/profile`,
    profileData,
  )

  return updatedCustomer || null
}

import { get, patch } from './request'

// 默认页大小。页面表格每页展示 8 条，这里取 10 留出余量；
// 真正的翻页由后端 SQL 的 LIMIT 完成，不再一次性拉全量。
const DEFAULT_PAGE_SIZE = 10

/**
 * 售后列表（服务端分页）。
 *
 * 返回 { rows, total, statistics }，调用方需要自己维护 page 状态。
 * 原实现固定 pageSize=1000 拉全量再在前端切片，数据量上来后既慢又占内存。
 */
export async function getAfterSalesPage(params = {}) {
  const data = await get('/merchant/after-sales', {
    keyword: params.keyword || '',
    afterSalesType:
      params.afterSalesType === 'all' ? '' : params.afterSalesType,
    status: params.status === 'all' ? '' : params.status,
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_PAGE_SIZE,
  })

  return {
    rows: Array.isArray(data?.rows) ? data.rows : [],
    total: Number(data?.total || 0),
    statistics: data?.statistics || {},
  }
}

/**
 * 兼容旧调用：只要第一页数据。
 *
 * @deprecated 新页面请用 getAfterSalesPage 并自行管理分页状态。
 */
export async function getAfterSalesList(params = {}) {
  const { rows } = await getAfterSalesPage({
    ...params,
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
  })

  return rows
}

export async function getAfterSalesById(afterSalesId) {
  const item = await get(`/merchant/after-sales/${afterSalesId}`)

  return item || null
}

export async function updateAfterSalesStatus(afterSalesId, payload) {
  // 操作标题、操作人和时间由后端生成，前端只提交状态和备注
  const updatedItem = await patch(
    `/merchant/after-sales/${afterSalesId}/status`,
    {
      status: payload.status,
      merchantRemark: payload.merchantRemark || '',
    },
  )

  return updatedItem || null
}

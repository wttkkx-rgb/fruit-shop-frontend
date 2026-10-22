import { get, post } from './request'

const EMPTY_STATISTICS = {
  totalProducts: 0,
  totalStock: 0,
  lowStockCount: 0,
  outOfStockCount: 0,
}

const EMPTY_WARNING_STATISTICS = {
  totalWarningCount: 0,
  lowStockCount: 0,
  outOfStockCount: 0,
}

/**
 * 库存分页。
 *
 * <p>关键字、库存状态与分页全部下推后端，四个卡片数字由后端一次聚合得出。
 * 原实现用 pageSize=1000 拉全量再在前端 filter + 切片，而后端单页上限 200 条，
 * 商品超过 200 个时列表会静默截断。
 */
export async function getInventoryPage(params = {}) {
  const data = await get('/merchant/inventory', {
    keyword: params.keyword || '',
    stockStatus:
      params.stockStatus === 'all'
        ? ''
        : params.stockStatus || '',
    page: params.page || 1,
    pageSize: params.pageSize || 8,
    // 排序下推后端：列头排序对全部数据生效，不再只排当前页
    sortField: params.sortField || '',
    sortOrder: params.sortOrder || '',
  })

  return {
    statistics: {
      ...EMPTY_STATISTICS,
      ...(data?.statistics || {}),
    },
    total: Number(data?.total || 0),
    rows: Array.isArray(data?.rows)
      ? data.rows
      : [],
  }
}

export async function getLowStockPage(params = {}) {
  const data = await get(
    '/merchant/inventory/low-stock',
    {
      keyword: params.keyword || '',
      warningStatus:
        params.warningStatus === 'all'
          ? ''
          : params.warningStatus || '',
      page: params.page || 1,
      pageSize: params.pageSize || 8,
      sortField: params.sortField || '',
      sortOrder: params.sortOrder || '',
    },
  )

  return {
    statistics: {
      ...EMPTY_WARNING_STATISTICS,
      ...(data?.statistics || {}),
    },
    total: Number(data?.total || 0),
    rows: Array.isArray(data?.rows)
      ? data.rows
      : [],
  }
}

export async function adjustStock(
  productId,
  payload,
) {
  return post(
    `/merchant/inventory/${productId}/adjustments`,
    payload,
  )
}

export async function getStockRecordPage(
  productId,
  params = {},
) {
  const data = await get(
    `/merchant/inventory/${productId}/records`,
    {
      page: params.page || 1,
      pageSize: params.pageSize || 8,
    },
  )

  return {
    product: data?.product || null,
    total: Number(data?.total || 0),
    rows: Array.isArray(data?.rows)
      ? data.rows
      : [],
  }
}

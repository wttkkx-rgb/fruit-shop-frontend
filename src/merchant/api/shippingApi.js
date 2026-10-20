import { get, post } from './request'

function normalizeOrder(order) {
  return {
    ...order,
    id: String(order.id),
    products: Array.isArray(order.products)
      ? order.products
      : [],
    logisticsTimeline: Array.isArray(
      order.logisticsTimeline,
    )
      ? order.logisticsTimeline
      : [],
  }
}

/**
 * 发货列表分页查询：筛选与分页下推到后端，前端不再拉全量。
 *
 * @returns {{rows: Array, total: number, statistics: Object}}
 */
export async function getShippingPage(params = {}) {
  const data = await get('/merchant/shipping', {
    keyword: params.keyword || '',
    shippingStatus:
      params.shippingStatus === 'all'
        ? ''
        : params.shippingStatus || '',
    page: params.page || 1,
    pageSize: params.pageSize || 8,
  })

  const rows = Array.isArray(data?.rows)
    ? data.rows
    : []

  const statistics = data?.statistics || {}

  return {
    rows: rows.map(normalizeOrder),
    total: Number(data?.total || 0),
    statistics: {
      totalCount: Number(statistics.totalCount || 0),
      pendingShipmentCount: Number(
        statistics.pendingShipmentCount || 0,
      ),
      shippedCount: Number(statistics.shippedCount || 0),
      completionRate: Number(statistics.completionRate || 0),
    },
  }
}

export async function getShippingById(orderId) {
  const order = await get(
    `/merchant/shipping/${orderId}`,
  )

  return order ? normalizeOrder(order) : null
}

export async function shipOrder(
  orderId,
  shippingInformation,
) {
  const updatedOrder = await post(
    `/merchant/shipping/${orderId}`,
    {
      shippingCompany:
        shippingInformation.shippingCompany,
      trackingNo: shippingInformation.trackingNo,
      shippingRemark:
        shippingInformation.shippingRemark || '',
    },
  )

  return updatedOrder
    ? normalizeOrder(updatedOrder)
    : null
}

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
 * 订单分页查询：筛选条件与分页全部交给后端（LIMIT/OFFSET），
 * 前端不再把全量订单拉进内存过滤。
 *
 * @returns {{rows: Array, total: number, statistics: Object}}
 */
export async function getOrderPage(params = {}) {
  const data = await get('/merchant/orders', {
    keyword: params.keyword || '',
    orderStatus:
      params.orderStatus === 'all'
        ? ''
        : params.orderStatus || '',
    paymentStatus:
      params.paymentStatus === 'all'
        ? ''
        : params.paymentStatus || '',
    page: params.page || 1,
    pageSize: params.pageSize || 8,
    // 排序下推后端：列头排序对全部数据生效，不再只排当前页
    sortField: params.sortField || '',
    sortOrder: params.sortOrder || '',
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
      completedCount: Number(statistics.completedCount || 0),
    },
  }
}

export async function getOrderById(orderId) {
  const order = await get(
    `/merchant/orders/${orderId}`,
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

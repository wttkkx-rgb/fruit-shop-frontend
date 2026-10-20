import { get } from './request'

const EMPTY_DASHBOARD = {
  statistics: {
    todaySales: 0,
    todayOrderCount: 0,
    pendingShipmentCount: 0,
    afterSalesCount: 0,
    lowStockCount: 0,
    newCustomerCount: 0,
  },
  salesTrend: [],
  orderStatusDistribution: [],
  hotProducts: [],
  stockWarnings: [],
  recentOrders: [],
  aiInsights: [],
}

export async function getDashboardData(params = {}) {
  const data = await get('/merchant/dashboard', {
    begin: params.begin,
    end: params.end,
  })

  if (!data) {
    return EMPTY_DASHBOARD
  }

  return {
    statistics: {
      ...EMPTY_DASHBOARD.statistics,
      ...(data.statistics || {}),
    },
    salesTrend: Array.isArray(data.salesTrend)
      ? data.salesTrend
      : [],
    orderStatusDistribution: Array.isArray(
      data.orderStatusDistribution,
    )
      ? data.orderStatusDistribution
      : [],
    hotProducts: Array.isArray(data.hotProducts)
      ? data.hotProducts
      : [],
    stockWarnings: Array.isArray(data.stockWarnings)
      ? data.stockWarnings
      : [],
    recentOrders: Array.isArray(data.recentOrders)
      ? data.recentOrders
      : [],
    aiInsights: Array.isArray(data.aiInsights)
      ? data.aiInsights
      : [],
  }
}

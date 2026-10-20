import { useEffect, useRef, useState } from 'react'
import { Card } from 'antd'
import * as echarts from 'echarts'

import { getDashboardData } from '../../../api/dashboardApi'

const statusNameMap = {
  pendingPayment: '待付款',
  pendingShipment: '待发货',
  shipped: '已发货',
  completed: '已完成',
  afterSale: '售后中',
  cancelled: '已取消',
}

function OrderChart() {
  const chartRef = useRef(null)
  const [distribution, setDistribution] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadData() {
      try {
        const data = await getDashboardData()

        if (!cancelled) {
          setDistribution(
            data.orderStatusDistribution,
          )
        }
      } catch (error) {
        console.error('加载订单状态分布失败：', error)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadData()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!chartRef.current) {
      return
    }

    const chart = echarts.init(chartRef.current)

    const pieData = distribution.map((item) => ({
      value: Number(item.count || 0),
      name:
        item.name ||
        statusNameMap[item.status] ||
        item.status ||
        '未知状态',
    }))

    const option = {
      tooltip: {
        trigger: 'item',
        formatter: '{b}：{c} 单（{d}%）',
      },

      legend: {
        bottom: 0,
        left: 'center',
      },

      series: [
        {
          name: '订单状态',
          type: 'pie',
          radius: ['45%', '68%'],
          center: ['50%', '43%'],
          avoidLabelOverlap: true,
          label: {
            show: false,
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold',
            },
          },
          data: pieData,
        },
      ],
    }

    chart.setOption(option)

    const handleResize = () => {
      chart.resize()
    }

    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      chart.dispose()
    }
  }, [distribution])

  return (
    <Card
      className="dashboard-chart-card"
      title="订单状态"
      loading={loading}
    >
      <div ref={chartRef} className="order-chart-container" />
    </Card>
  )
}

export default OrderChart

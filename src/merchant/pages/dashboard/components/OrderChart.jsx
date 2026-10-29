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
      animation: false,

      // 环形图配色：绿阶为主、中性灰兜底，与整站色板同源。
      // 状态语义不必一一对应颜色，只需在同一色族里深浅分明。
      color: ['#1F7A45', '#6FB08A', '#A7D7B9', '#C08A2E', '#D3DED6', '#8FA096'],

      textStyle: {
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'HarmonyOS Sans SC', 'MiSans', 'Microsoft YaHei UI', sans-serif",
      },

      tooltip: {
        trigger: 'item',
        formatter: '{b}：{c} 单（{d}%）',
        backgroundColor: '#ffffff',
        borderColor: '#E3EAE4',
        borderWidth: 1,
        padding: [8, 12],
        textStyle: {
          color: '#3F5548',
          fontSize: 12,
        },
        extraCssText:
          'box-shadow: 0 2px 6px rgba(21,38,28,0.06), 0 20px 48px -12px rgba(21,38,28,0.16); border-radius: 8px;',
      },

      legend: {
        bottom: 0,
        left: 'center',
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        textStyle: { color: '#5F7166', fontSize: 12 },
      },

      series: [
        {
          name: '订单状态',
          type: 'pie',
          radius: ['45%', '68%'],
          center: ['50%', '43%'],
          itemStyle: {
            borderColor: '#ffffff',
            borderWidth: 2,
            borderRadius: 4,
          },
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

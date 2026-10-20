import { useEffect, useRef, useState } from 'react'
import { Card } from 'antd'
import * as echarts from 'echarts'

import { getDashboardData } from '../../../api/dashboardApi'

function SalesChart() {
  const chartRef = useRef(null)
  const [salesTrend, setSalesTrend] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadData() {
      try {
        const data = await getDashboardData()

        if (!cancelled) {
          setSalesTrend(data.salesTrend)
        }
      } catch (error) {
        console.error('加载销售趋势失败：', error)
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

    const labels = salesTrend.map(
      (item) => item.label || item.date || '',
    )

    const salesAmounts = salesTrend.map((item) =>
      Number(item.salesAmount || 0),
    )

    const orderCounts = salesTrend.map((item) =>
      Number(item.orderCount || 0),
    )

    const option = {
      tooltip: {
        trigger: 'axis',
      },

      legend: {
        data: ['销售额', '订单量'],
      },

      grid: {
        top: 55,
        right: 55,
        bottom: 35,
        left: 55,
        containLabel: true,
      },

      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: labels,
      },

      yAxis: [
        {
          type: 'value',
          name: '销售额（元）',
        },
        {
          type: 'value',
          name: '订单量（单）',
        },
      ],

      series: [
        {
          name: '销售额',
          type: 'line',
          smooth: true,
          data: salesAmounts,
          areaStyle: {},
        },
        {
          name: '订单量',
          type: 'line',
          smooth: true,
          yAxisIndex: 1,
          data: orderCounts,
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
  }, [salesTrend])

  return (
    <Card
      className="dashboard-chart-card"
      title="销售趋势"
      loading={loading}
    >
      <div ref={chartRef} className="sales-chart-container" />
    </Card>
  )
}

export default SalesChart

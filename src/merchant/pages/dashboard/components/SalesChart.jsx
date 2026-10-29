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
      // 关闭图表自带动画：入场动效只保留页面级的一次编排（见 global.css），
      // 分散的小动画反而显得廉价。
      animation: false,

      // 品牌配色：销售额走主绿，订单量用琥珀做功能区分。
      // 不给 palette 的话 ECharts 落回默认蓝红，与整站绿调打架。
      color: ['#1F7A45', '#C08A2E'],

      textStyle: {
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'HarmonyOS Sans SC', 'MiSans', 'Microsoft YaHei UI', sans-serif",
      },

      tooltip: {
        trigger: 'axis',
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
        data: ['销售额', '订单量'],
        icon: 'roundRect',
        itemWidth: 14,
        itemHeight: 4,
        textStyle: { color: '#5F7166', fontSize: 12 },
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
        axisLine: { lineStyle: { color: '#D3DED6' } },
        axisTick: { show: false },
        axisLabel: { color: '#5F7166', fontSize: 12 },
      },

      yAxis: [
        {
          type: 'value',
          name: '销售额（元）',
          splitLine: { lineStyle: { color: '#EBF0EB' } },
          axisLabel: { color: '#5F7166', fontSize: 12 },
          nameTextStyle: { color: '#64766C', fontSize: 11 },
        },
        {
          type: 'value',
          name: '订单量（单）',
          splitLine: { show: false },
          axisLabel: { color: '#5F7166', fontSize: 12 },
          nameTextStyle: { color: '#64766C', fontSize: 11 },
        },
      ],

      series: [
        {
          name: '销售额',
          type: 'line',
          smooth: true,
          data: salesAmounts,
          symbol: 'circle',
          symbolSize: 5,
          showSymbol: false,
          lineStyle: { width: 2.5 },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(31, 122, 69, 0.16)' },
                { offset: 1, color: 'rgba(31, 122, 69, 0)' },
              ],
            },
          },
        },
        {
          name: '订单量',
          type: 'line',
          smooth: true,
          yAxisIndex: 1,
          data: orderCounts,
          symbol: 'circle',
          symbolSize: 5,
          showSymbol: false,
          lineStyle: { width: 2.5 },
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

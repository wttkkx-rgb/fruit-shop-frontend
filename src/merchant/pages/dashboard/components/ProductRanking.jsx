import { useEffect, useState } from 'react'
import { Card, Table, Tag } from 'antd'

import { getDashboardData } from '../../../api/dashboardApi'

const columns = [
  {
    title: '排名',
    dataIndex: 'rank',
    key: 'rank',
    width: 80,
    render: (rank) => {
      const colors = {
        1: 'gold',
        2: 'blue',
        3: 'orange',
      }

      return <Tag color={colors[rank]}>{rank}</Tag>
    },
  },
  {
    title: '商品',
    dataIndex: 'product',
    key: 'product',
  },
  {
    title: '销量',
    dataIndex: 'sales',
    key: 'sales',
    render: (sales) => `${sales} 件`,
  },
  {
    title: '销售额',
    dataIndex: 'revenue',
    key: 'revenue',
    render: (revenue) => `¥${revenue}`,
  },
]

function ProductRanking() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadData() {
      try {
        const data = await getDashboardData()

        if (!cancelled) {
          setRows(
            data.hotProducts.map((item, index) => ({
              key: String(item.productId || index),
              rank: item.rank || index + 1,
              product: item.name,
              sales: item.sales,
              revenue: item.revenue,
            })),
          )
        }
      } catch (error) {
        console.error('加载热销排行失败：', error)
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

  return (
    <Card
      className="dashboard-analysis-card"
      title="热销商品排行"
      loading={loading}
    >
      <Table
        columns={columns}
        dataSource={rows}
        pagination={false}
        size="middle"
      />
    </Card>
  )
}

export default ProductRanking

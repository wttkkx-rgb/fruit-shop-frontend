import { useEffect, useState } from 'react'
import { Button, Card, Table, Tag } from 'antd'
import { useNavigate } from 'react-router'

import { getDashboardData } from '../../../api/dashboardApi'

function StockWarning() {
  const navigate = useNavigate()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadData() {
      try {
        const data = await getDashboardData()

        if (!cancelled) {
          setRows(
            data.stockWarnings.map((item) => ({
              key: String(item.productId),
              productId: String(item.productId),
              product: item.name,
              currentStock: item.currentStock,
              status:
                item.stockStatus === 'out'
                  ? '严重不足'
                  : '库存偏低',
            })),
          )
        }
      } catch (error) {
        console.error('加载库存预警失败：', error)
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

  const columns = [
    {
      title: '商品',
      dataIndex: 'product',
      key: 'product',
    },
    {
      title: '库存',
      dataIndex: 'currentStock',
      key: 'currentStock',
      render: (currentStock) => `${currentStock} 件`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === '严重不足' ? 'red' : 'orange'}>
          {status}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          onClick={() =>
            navigate(
              `/merchant/inventory/${record.productId}/edit`,
            )
          }
        >
          去补货
        </Button>
      ),
    },
  ]

  return (
    <Card
      className="dashboard-analysis-card"
      title="库存预警"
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

export default StockWarning

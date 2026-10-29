import { useEffect, useState } from 'react'
import { Button, Card, Table, Tag } from 'antd'
import { useNavigate } from 'react-router'

import { getDashboardData } from '../../../api/dashboardApi'
import { formatDateTime } from '../../../utils/dateTime'

const statusNameMap = {
  pendingPayment: '待付款',
  pendingShipment: '待发货',
  shipped: '已发货',
  completed: '已完成',
  afterSale: '售后中',
  cancelled: '已取消',
}

const statusColors = {
  待付款: 'default',
  已发货: 'blue',
  待发货: 'orange',
  已支付: 'green',
  已完成: 'green',
  售后中: 'red',
  已取消: 'default',
}

const columns = [
  {
    title: '订单号',
    dataIndex: 'orderId',
    key: 'orderId',
  },
  {
    title: '客户',
    dataIndex: 'customer',
    key: 'customer',
  },
  {
    title: '商品',
    dataIndex: 'product',
    key: 'product',
  },
  {
    title: '金额',
    dataIndex: 'amount',
    key: 'amount',
    render: (amount) => `¥${amount}`,
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    render: (status) => (
      <Tag color={statusColors[status]}>{status}</Tag>
    ),
  },
  {
    title: '下单时间',
    dataIndex: 'time',
    key: 'time',
      width: 150,
    render: (value) => formatDateTime(value),
},
]

function RecentOrders() {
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
            data.recentOrders.map((item) => ({
              key: String(item.id),
              orderId: item.orderNo,
              customer: item.customerName,
              product: item.productSummary || '—',
              amount: Number(item.totalAmount || 0).toFixed(2),
              status:
                statusNameMap[item.orderStatus] ||
                item.orderStatus ||
                '未知状态',
              time: item.createdAt,
            })),
          )
        }
      } catch (error) {
        console.error('加载最新订单失败：', error)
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
      className="dashboard-orders-card"
      title="最新订单"
      extra={
        <Button
          type="link"
          onClick={() => navigate('/merchant/orders')}
        >
          查看全部
        </Button>
      }
      loading={loading}
    >
      <Table
        columns={columns}
        dataSource={rows}
        pagination={false}
        size="middle"
        scroll={{ x: 900 }}
      />
    </Card>
  )
}

export default RecentOrders

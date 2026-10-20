import { useEffect, useState } from 'react'
import { Card, Col, Row, Statistic } from 'antd'

import {
  DollarOutlined,
  ShoppingCartOutlined,
  SendOutlined,
  CustomerServiceOutlined,
  WarningOutlined,
  UserAddOutlined,
} from '@ant-design/icons'

import { getDashboardData } from '../../../api/dashboardApi'

const DEFAULT_STATISTICS = {
  todaySales: 0,
  todayOrderCount: 0,
  pendingShipmentCount: 0,
  afterSalesCount: 0,
  lowStockCount: 0,
  newCustomerCount: 0,
}

function StatCards() {
  const [statistics, setStatistics] = useState(
    DEFAULT_STATISTICS,
  )
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadStatistics() {
      try {
        const data = await getDashboardData()

        if (!cancelled) {
          setStatistics(data.statistics)
        }
      } catch (error) {
        console.error('加载经营统计失败：', error)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadStatistics()

    return () => {
      cancelled = true
    }
  }, [])

  const statisticsConfig = [
    {
      key: 'sales',
      title: '今日销售额',
      value: statistics.todaySales,
      precision: 2,
      prefix: '¥',
      icon: <DollarOutlined />,
    },
    {
      key: 'orders',
      title: '今日订单',
      value: statistics.todayOrderCount,
      suffix: '单',
      icon: <ShoppingCartOutlined />,
    },
    {
      key: 'shipping',
      title: '待发货',
      value: statistics.pendingShipmentCount,
      suffix: '单',
      icon: <SendOutlined />,
    },
    {
      key: 'afterSales',
      title: '售后申请',
      value: statistics.afterSalesCount,
      suffix: '单',
      icon: <CustomerServiceOutlined />,
    },
    {
      key: 'lowStock',
      title: '低库存商品',
      value: statistics.lowStockCount,
      suffix: '件',
      icon: <WarningOutlined />,
    },
    {
      key: 'customers',
      title: '新增客户',
      value: statistics.newCustomerCount,
      suffix: '人',
      icon: <UserAddOutlined />,
    },
  ]

  return (
    <section className="stat-cards-section">
      <Row gutter={[16, 16]}>
        {statisticsConfig.map((item) => (
          <Col xs={24} sm={12} md={8} xl={4} key={item.key}>
            <Card className="stat-card" loading={loading}>
              <div className="stat-card-icon">{item.icon}</div>

              <Statistic
                title={item.title}
                value={item.value}
                precision={item.precision}
                prefix={item.prefix}
                suffix={item.suffix}
              />
            </Card>
          </Col>
        ))}
      </Row>
    </section>
  )
}

export default StatCards

import { useEffect, useState } from 'react'
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  SearchOutlined,
  ShoppingCartOutlined,
  TruckOutlined,
} from '@ant-design/icons'
import {
  App as AntdApp,
  Button,
  Card,
  Col,
  Form,
  Input,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
} from 'antd'
import { useNavigate } from 'react-router'

import { getOrderPage } from '../../api/orderApi'
import { formatDateTime } from '../../utils/dateTime'
import {
  sortOrderOf,
  sorterChanged,
  toSortParams,
} from '../../utils/tableSort'
import ProductImage from '../../components/ProductImage'
import './OrderList.css'

const orderStatusOptions = [
  {
    label: '全部订单状态',
    value: 'all',
  },
  {
    label: '待付款',
    value: 'pendingPayment',
  },
  {
    label: '待发货',
    value: 'pendingShipment',
  },
  {
    label: '已发货',
    value: 'shipped',
  },
  {
    label: '已完成',
    value: 'completed',
  },
  {
    label: '售后处理中',
    value: 'afterSale',
  },
  {
    label: '已取消',
    value: 'cancelled',
  },
]

const paymentStatusOptions = [
  {
    label: '全部支付状态',
    value: 'all',
  },
  {
    label: '未支付',
    value: 'unpaid',
  },
  {
    label: '已支付',
    value: 'paid',
  },
  {
    label: '已退款',
    value: 'refunded',
  },
]

const orderStatusConfig = {
  pendingPayment: {
    text: '待付款',
    color: 'gold',
  },
  pendingShipment: {
    text: '待发货',
    color: 'orange',
  },
  shipped: {
    text: '已发货',
    color: 'blue',
  },
  completed: {
    text: '已完成',
    color: 'green',
  },
  afterSale: {
    text: '售后处理中',
    color: 'purple',
  },
  cancelled: {
    text: '已取消',
    color: 'default',
  },
}

const paymentStatusConfig = {
  unpaid: {
    text: '未支付',
    color: 'orange',
  },
  paid: {
    text: '已支付',
    color: 'green',
  },
  refunded: {
    text: '已退款',
    color: 'default',
  },
}

function getOrderStatusTag(status) {
  const config = orderStatusConfig[status] || {
    text: '未知状态',
    color: 'default',
  }

  return <Tag color={config.color}>{config.text}</Tag>
}

function getPaymentStatusTag(status) {
  const config = paymentStatusConfig[status] || {
    text: '未知状态',
    color: 'default',
  }

  return <Tag color={config.color}>{config.text}</Tag>
}

const PAGE_SIZE = 8

function OrderList() {
  const [form] = Form.useForm()
  const { message: messageApi } = AntdApp.useApp()
  const navigate = useNavigate()

  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [statistics, setStatistics] = useState({
    totalCount: 0,
    pendingShipmentCount: 0,
    shippedCount: 0,
    completedCount: 0,
  })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  // 列头排序状态：交给后端做全量排序，前端只保留字段名与方向
  const [sorter, setSorter] = useState(null)

  const [filters, setFilters] = useState({
    keyword: '',
    orderStatus: 'all',
    paymentStatus: 'all',
  })

  // 筛选 + 分页全部走接口，页面只渲染后端返回的这一页
  useEffect(() => {
    let cancelled = false

    async function loadOrders() {
      try {
        setLoading(true)

        const result = await getOrderPage({
          ...filters,
          ...toSortParams(sorter),
          page,
          pageSize: PAGE_SIZE,
        })

        if (!cancelled) {
          setRows(result.rows)
          setTotal(result.total)
          setStatistics(result.statistics)
        }
      } catch (error) {
        console.error('加载订单失败：', error)

        if (!cancelled) {
          messageApi.error(
            error?.message || '订单数据加载失败',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadOrders()

    return () => {
      cancelled = true
    }
  }, [filters, page, sorter, messageApi])

  const handleSearch = (values) => {
    setPage(1)
    setFilters({
      keyword: values.keyword || '',
      orderStatus: values.orderStatus || 'all',
      paymentStatus: values.paymentStatus || 'all',
    })
  }

  const handleReset = () => {
    form.resetFields()
    setPage(1)
    setFilters({
      keyword: '',
      orderStatus: 'all',
      paymentStatus: 'all',
    })
  }

  const handleViewDetail = (order) => {
    navigate(`/merchant/orders/${order.id}`)
  }

  const columns = [
    {
      title: '订单编号',
      dataIndex: 'orderNo',
      key: 'orderNo',
      width: 135,
      fixed: 'left',
      render: (orderNo) => <span className="order-number">{orderNo}</span>,
    },
    {
      title: '商品信息',
      dataIndex: 'products',
      key: 'products',
      width: 210,
      render: (products) => {
        const firstProduct = products[0]
        const remainingCount = products.length - 1

        return (
          <div className="order-product">
            <ProductImage
              src={firstProduct?.image}
              size={46}
              className="order-product-image"
              fallback="商品"
            />

            <div className="order-product-content">
              <span className="order-product-name">
                {firstProduct?.name || '未知商品'}
              </span>

              <span className="order-product-spec">
                {firstProduct?.spec || '暂无规格'}
                {remainingCount > 0 && ` 等 ${products.length} 件商品`}
              </span>
            </div>
          </div>
        )
      },
    },
    {
      title: '客户信息',
      key: 'customer',
      width: 130,
      render: (_, record) => (
        <div className="order-customer">
          <span>{record.customerName}</span>
          <span>{record.customerPhone}</span>
        </div>
      ),
    },
    {
      title: '订单金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      width: 100,
      // 排序下推后端：对全部订单生效，原先只排当前页
      sorter: true,
      sortOrder: sortOrderOf(sorter, 'totalAmount'),
      render: (amount) => (
        <strong className="order-amount">
          ¥{Number(amount || 0).toFixed(2)}
        </strong>
      ),
    },
    {
      title: '订单状态',
      dataIndex: 'orderStatus',
      key: 'orderStatus',
      width: 100,
      render: (status) => getOrderStatusTag(status),
    },
    {
      title: '支付状态',
      dataIndex: 'paymentStatus',
      key: 'paymentStatus',
      width: 100,
      render: (status) => getPaymentStatusTag(status),
    },
    {
      title: '下单时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 155,
      render: (value) => formatDateTime(value),
    },
    {
      title: '操作',
      key: 'action',
      width: 105,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          onClick={() => handleViewDetail(record)}
        >
          查看详情
        </Button>
      ),
    },
  ]

  return (
    <div className="order-page">
      <Row gutter={[20, 20]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="order-stat-card">
            <Statistic
              title="全部订单"
              value={statistics.totalCount}
              suffix="笔"
              prefix={<ShoppingCartOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="order-stat-card">
            <Statistic
              title="待发货"
              value={statistics.pendingShipmentCount}
              suffix="笔"
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="order-stat-card">
            <Statistic
              title="已发货"
              value={statistics.shippedCount}
              suffix="笔"
              prefix={<TruckOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="order-stat-card">
            <Statistic
              title="已完成"
              value={statistics.completedCount}
              suffix="笔"
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card className="order-filter-card">
        <Form
          form={form}
          layout="inline"
          initialValues={{
            keyword: '',
            orderStatus: 'all',
            paymentStatus: 'all',
          }}
          onFinish={handleSearch}
        >
          <Form.Item name="keyword">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索订单号、客户、手机号或商品名"
              className="order-search-input"
            />
          </Form.Item>

          <Form.Item name="orderStatus">
            <Select
              options={orderStatusOptions}
              className="order-filter-select"
            />
          </Form.Item>

          <Form.Item name="paymentStatus">
            <Select
              options={paymentStatusOptions}
              className="order-filter-select"
            />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                查询
              </Button>

              <Button onClick={handleReset}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Card
        className="order-table-card"
        title="订单列表"
        extra={<span>共 {total} 笔订单</span>}
      >
        <Table
          columns={columns}
          dataSource={rows}
          loading={loading}
          rowKey="id"
          onChange={(pagination, filters, nextSorter) => {
            // 排序键变了就回第一页
            if (sorterChanged(sorter, nextSorter)) {
              setPage(1)
            }

            setSorter(nextSorter)
          }}
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            total,
            showSizeChanger: false,
            onChange: setPage,
            showTotal: (count) => `共 ${count} 笔订单`,
          }}
          scroll={{ x: 1035 }}
        />
      </Card>
    </div>
  )
}

export default OrderList

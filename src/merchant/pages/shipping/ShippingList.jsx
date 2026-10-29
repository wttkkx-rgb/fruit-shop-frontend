import { useEffect, useState } from 'react'
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  SearchOutlined,
  SendOutlined,
  TruckOutlined,
} from '@ant-design/icons'
import {
  App as AntdApp,
  Button,
  Card,
  Col,
  Form,
  Input,
  Progress,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
} from 'antd'
import { useNavigate } from 'react-router'

import { getShippingPage } from '../../api/shippingApi'
import { formatDateTime } from '../../utils/dateTime'
import ProductImage from '../../components/ProductImage'
import './ShippingList.css'

const shippingStatusOptions = [
  {
    label: '全部发货状态',
    value: 'all',
  },
  {
    label: '待发货',
    value: 'pendingShipment',
  },
  {
    label: '已发货',
    value: 'shipped',
  },
]

function getShippingStatusTag(status) {
  if (status === 'pendingShipment') {
    return <Tag color="orange">待发货</Tag>
  }

  if (status === 'shipped') {
    return <Tag color="blue">已发货</Tag>
  }

  return <Tag>未知状态</Tag>
}

const PAGE_SIZE = 8

function ShippingList() {
  const [form] = Form.useForm()
  const { message: messageApi } = AntdApp.useApp()
  const navigate = useNavigate()

  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [statistics, setStatistics] = useState({
    totalCount: 0,
    pendingShipmentCount: 0,
    shippedCount: 0,
    completionRate: 0,
  })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)

  const [filters, setFilters] = useState({
    keyword: '',
    shippingStatus: 'all',
  })

  // 筛选 + 分页全部走接口，页面只渲染后端返回的这一页
  useEffect(() => {
    let cancelled = false

    async function loadShippingOrders() {
      try {
        setLoading(true)

        const result = await getShippingPage({
          ...filters,
          page,
          pageSize: PAGE_SIZE,
        })

        if (!cancelled) {
          setRows(result.rows)
          setTotal(result.total)
          setStatistics(result.statistics)
        }
      } catch (error) {
        console.error('加载发货订单失败：', error)

        if (!cancelled) {
          messageApi.error(
            error?.message || '发货订单加载失败',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadShippingOrders()

    return () => {
      cancelled = true
    }
  }, [filters, page, messageApi])

  const handleSearch = (values) => {
    setPage(1)
    setFilters({
      keyword: values.keyword || '',
      shippingStatus: values.shippingStatus || 'all',
    })
  }

  const handleReset = () => {
    form.resetFields()
    setPage(1)
    setFilters({
      keyword: '',
      shippingStatus: 'all',
    })
  }

  const handleShipment = (order) => {
    navigate(`/merchant/shipping/${order.id}`)
  }

  const handleViewLogistics = (order) => {
    navigate(`/merchant/shipping/${order.id}`)
  }

  const columns = [
    {
      title: '订单编号',
      dataIndex: 'orderNo',
      key: 'orderNo',
      width: 160,
      fixed: 'left',
      render: (orderNo) => (
        <span className="shipping-order-number">{orderNo}</span>
      ),
    },
    {
      title: '商品信息',
      dataIndex: 'products',
      key: 'products',
      width: 185,
      render: (products = []) => {
        const firstProduct = products[0]
        const remainingCount = products.length - 1

        return (
          <div className="shipping-product">
            <ProductImage
              src={firstProduct?.image}
              size={46}
              className="shipping-product-image"
              fallback="商品"
            />

            <div className="shipping-product-content">
              <span className="shipping-product-name">
                {firstProduct?.name || '未知商品'}
              </span>

              <span className="shipping-product-spec">
                {firstProduct?.spec || '暂无规格'}

                {remainingCount > 0 && ` 等 ${products.length} 件商品`}
              </span>
            </div>
          </div>
        )
      },
    },
    {
      title: '收货人',
      key: 'customer',
      width: 115,
      render: (_, record) => (
        <div className="shipping-customer">
          <span>{record.customerName}</span>
          <span>{record.customerPhone}</span>
        </div>
      ),
    },
    {
      title: '收货地址',
      dataIndex: 'receiverAddress',
      key: 'receiverAddress',
      width: 140,
      ellipsis: true,
    },
    {
      title: '订单金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      width: 100,
      render: (amount) => (
        <strong className="shipping-order-amount">
          ¥{Number(amount || 0).toFixed(2)}
        </strong>
      ),
    },
    {
      title: '发货状态',
      dataIndex: 'orderStatus',
      key: 'orderStatus',
      width: 110,
      render: (status) => getShippingStatusTag(status),
    },
    {
      title: '下单时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 150,
      render: (value) => formatDateTime(value),
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          {record.orderStatus === 'pendingShipment' ? (
            <Button
              type="link"
              size="small"
              icon={<SendOutlined />}
              onClick={() => handleShipment(record)}
            >
              立即发货
            </Button>
          ) : (
            <Button
              type="link"
              size="small"
              icon={<TruckOutlined />}
              onClick={() => handleViewLogistics(record)}
            >
              查看物流
            </Button>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div className="shipping-page">
      <Row gutter={[20, 20]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="shipping-stat-card">
            <Statistic
              title="发货订单"
              value={statistics.totalCount}
              suffix="笔"
              prefix={<TruckOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="shipping-stat-card">
            <Statistic
              title="待发货"
              value={statistics.pendingShipmentCount}
              suffix="笔"
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="shipping-stat-card">
            <Statistic
              title="已发货"
              value={statistics.shippedCount}
              suffix="笔"
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="shipping-stat-card">
            <div className="shipping-progress-title">发货完成率</div>

            <Progress
              percent={statistics.completionRate}
              status={
                statistics.completionRate === 100 ? 'success' : 'active'
              }
            />
          </Card>
        </Col>
      </Row>

      <Card className="shipping-filter-card">
        <Form
          form={form}
          layout="inline"
          initialValues={{
            keyword: '',
            shippingStatus: 'all',
          }}
          onFinish={handleSearch}
        >
          <Form.Item name="keyword">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索订单号、客户、手机号或商品名"
              className="shipping-search-input"
            />
          </Form.Item>

          <Form.Item name="shippingStatus">
            <Select
              options={shippingStatusOptions}
              className="shipping-status-select"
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
        className="shipping-table-card"
        title="发货订单列表"
        extra={<span>共 {total} 笔订单</span>}
      >
        <Table
          columns={columns}
          dataSource={rows}
          loading={loading}
          rowKey="id"
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            total,
            showSizeChanger: false,
            onChange: setPage,
            showTotal: (count) => `共 ${count} 笔发货订单`,
          }}
          scroll={{ x: 1060 }}
        />
      </Card>
    </div>
  )
}

export default ShippingList

import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  IssuesCloseOutlined,
  SearchOutlined,
  SyncOutlined,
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

import { getAfterSalesPage } from '../../api/afterSalesApi'
import { formatDateTime } from '../../utils/dateTime'
import ProductImage from '../../components/ProductImage'
import './AfterSalesList.css'

const afterSalesTypeOptions = [
  {
    label: '全部售后类型',
    value: 'all',
  },
  {
    label: '仅退款',
    value: 'refundOnly',
  },
  {
    label: '退货退款',
    value: 'returnRefund',
  },
  {
    label: '换货补发',
    value: 'replacement',
  },
]

const statusOptions = [
  {
    label: '全部处理状态',
    value: 'all',
  },
  {
    label: '待处理',
    value: 'pending',
  },
  {
    label: '处理中',
    value: 'processing',
  },
  {
    label: '已通过',
    value: 'approved',
  },
  {
    label: '已完成',
    value: 'completed',
  },
  {
    label: '已拒绝',
    value: 'rejected',
  },
]

const afterSalesTypeConfig = {
  refundOnly: {
    text: '仅退款',
    color: 'blue',
  },
  returnRefund: {
    text: '退货退款',
    color: 'purple',
  },
  replacement: {
    text: '换货补发',
    color: 'cyan',
  },
}

const statusConfig = {
  pending: {
    text: '待处理',
    color: 'orange',
  },
  processing: {
    text: '处理中',
    color: 'processing',
  },
  approved: {
    text: '已通过',
    color: 'blue',
  },
  completed: {
    text: '已完成',
    color: 'green',
  },
  rejected: {
    text: '已拒绝',
    color: 'red',
  },
}

function getTypeTag(type) {
  const config = afterSalesTypeConfig[type] || {
    text: '未知类型',
    color: 'default',
  }

  return <Tag color={config.color}>{config.text}</Tag>
}

function getStatusTag(status) {
  const config = statusConfig[status] || {
    text: '未知状态',
    color: 'default',
  }

  return <Tag color={config.color}>{config.text}</Tag>
}

function AfterSalesList() {
  const [form] = Form.useForm()
  const { message: messageApi } = AntdApp.useApp()
  const navigate = useNavigate()

  const [afterSalesList, setAfterSalesList] = useState([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  // 筛选与分页状态：筛选条件下推到后端，翻页时重新请求
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [serverStatistics, setServerStatistics] = useState({})

  const [filters, setFilters] = useState({
    keyword: '',
    afterSalesType: 'all',
    status: 'all',
  })

  useEffect(() => {
    let cancelled = false

    async function loadAfterSalesList() {
      try {
        setLoading(true)

        const data = await getAfterSalesPage({
          keyword: filters.keyword,
          afterSalesType: filters.afterSalesType,
          status: filters.status,
          page,
          pageSize,
        })

        if (!cancelled) {
          setAfterSalesList(data.rows)
          setTotal(data.total)
          setServerStatistics(data.statistics)
        }
      } catch (error) {
        console.error('加载售后申请失败：', error)

        if (!cancelled) {
          messageApi.error('售后申请加载失败')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadAfterSalesList()

    return () => {
      cancelled = true
    }
  }, [filters, page, pageSize, messageApi])

  // 筛选与分页均已由后端完成，这里直接使用服务端返回的行
  const filteredList = afterSalesList

  const statistics = useMemo(
    () => ({
      total: Number(serverStatistics.total || 0),
      pendingCount: Number(serverStatistics.pendingCount || 0),
      processingCount: Number(serverStatistics.processingCount || 0),
      completedCount: Number(serverStatistics.completedCount || 0),
    }),
    [serverStatistics]
  )

  const handleSearch = (values) => {
    setFilters({
      keyword: values.keyword || '',
      afterSalesType: values.afterSalesType || 'all',
      status: values.status || 'all',
    })
    // 条件变化后回到第一页，否则可能停在超出结果集的页码上
    setPage(1)
  }

  const handleReset = () => {
    form.resetFields()

    setFilters({
      keyword: '',
      afterSalesType: 'all',
      status: 'all',
    })
    setPage(1)
  }

  const handleViewDetail = (item) => {
    navigate(`/merchant/after-sales/${item.id}`)
  }

  const columns = [
    {
      title: '售后编号',
      dataIndex: 'afterSalesNo',
      key: 'afterSalesNo',
      width: 135,
      fixed: 'left',
      render: (afterSalesNo) => (
        <span className="after-sales-number">{afterSalesNo}</span>
      ),
    },
    {
      title: '订单编号',
      dataIndex: 'orderNo',
      key: 'orderNo',
      width: 135,
    },
    {
      title: '商品信息',
      dataIndex: 'product',
      key: 'product',
      width: 155,
      render: (product) => (
        <div className="after-sales-product">
          <ProductImage
            src={product?.image}
            size={46}
            className="after-sales-product-image"
            fallback="商品"
          />

          <div className="after-sales-product-content">
            <span className="after-sales-product-name">
              {product?.name || '未知商品'}
            </span>

            <span className="after-sales-product-spec">
              {product?.spec || '暂无规格'} ×{product?.quantity || 0}
            </span>
          </div>
        </div>
      ),
    },
    {
      title: '客户信息',
      key: 'customer',
      width: 100,
      render: (_, record) => (
        <div className="after-sales-customer">
          <span>{record.customerName}</span>
          <span>{record.customerPhone}</span>
        </div>
      ),
    },
    {
      title: '售后类型',
      dataIndex: 'afterSalesType',
      key: 'afterSalesType',
      width: 92,
      render: (type) => getTypeTag(type),
    },
    {
      title: '退款金额',
      dataIndex: 'refundAmount',
      key: 'refundAmount',
      width: 92,
      render: (amount) => (
        <strong className="after-sales-amount">
          ¥{Number(amount || 0).toFixed(2)}
        </strong>
      ),
    },
    {
      title: '处理状态',
      dataIndex: 'status',
      key: 'status',
      width: 92,
      render: (status) => getStatusTag(status),
    },
    {
      title: '申请时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 140,
      render: (value) => formatDateTime(value),
    },
    {
      title: '操作',
      key: 'action',
      width: 92,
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
    <div className="after-sales-page">
      <Row gutter={[20, 20]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="after-sales-stat-card">
            <Statistic
              title="全部售后"
              value={statistics.total}
              suffix="笔"
              prefix={<IssuesCloseOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="after-sales-stat-card">
            <Statistic
              title="待处理"
              value={statistics.pendingCount}
              suffix="笔"
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="after-sales-stat-card">
            <Statistic
              title="处理中"
              value={statistics.processingCount}
              suffix="笔"
              prefix={<SyncOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="after-sales-stat-card">
            <Statistic
              title="已完成"
              value={statistics.completedCount}
              suffix="笔"
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card className="after-sales-filter-card">
        <Form
          form={form}
          layout="inline"
          initialValues={{
            keyword: '',
            afterSalesType: 'all',
            status: 'all',
          }}
          onFinish={handleSearch}
        >
          <Form.Item name="keyword">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索售后单、订单、客户或商品"
              className="after-sales-search-input"
            />
          </Form.Item>

          <Form.Item name="afterSalesType">
            <Select
              options={afterSalesTypeOptions}
              className="after-sales-filter-select"
            />
          </Form.Item>

          <Form.Item name="status">
            <Select
              options={statusOptions}
              className="after-sales-filter-select"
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
        className="after-sales-table-card"
        title="售后申请列表"
        extra={<span>共 {total} 笔售后</span>}
      >
        <Table
          columns={columns}
          dataSource={filteredList}
          loading={loading}
          rowKey="id"
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: false,
            showTotal: (count) => `共 ${count} 笔售后申请`,
            onChange: (nextPage, nextPageSize) => {
              setPage(nextPage)
              setPageSize(nextPageSize)
            },
          }}
          scroll={{ x: 1033 }}
        />
      </Card>
    </div>
  )
}

export default AfterSalesList

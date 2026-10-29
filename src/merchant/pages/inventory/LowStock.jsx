import { useEffect, useState } from 'react'
import {
  ArrowLeftOutlined,
  HistoryOutlined,
  SearchOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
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

import { getLowStockPage } from '../../api/inventoryApi'
import { formatDateTime } from '../../utils/dateTime'
import {
  sortOrderOf,
  sorterChanged,
  toSortParams,
} from '../../utils/tableSort'
import './InventoryList.css'
import './LowStock.css'

const PAGE_SIZE = 8

const EMPTY_STATISTICS = {
  totalWarningCount: 0,
  lowStockCount: 0,
  outOfStockCount: 0,
}

const warningStatusOptions = [
  {
    label: '全部预警状态',
    value: 'all',
  },
  {
    label: '库存偏低',
    value: 'low',
  },
  {
    label: '已售罄',
    value: 'out',
  },
]

function getWarningStatus(stock) {
  const numberStock = Number(stock || 0)

  if (numberStock === 0) {
    return 'out'
  }

  if (numberStock < 10) {
    return 'low'
  }

  return 'normal'
}

function getWarningTag(stock) {
  const status = getWarningStatus(stock)

  if (status === 'out') {
    return <Tag color="red">已售罄</Tag>
  }

  return <Tag color="orange">库存偏低</Tag>
}

function LowStock() {
  const [form] = Form.useForm()
  const navigate = useNavigate()

  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [warningStatistics, setWarningStatistics] = useState(EMPTY_STATISTICS)
  const [page, setPage] = useState(1)
  // 列头排序状态：交给后端做全量排序，前端只保留字段名与方向
  const [sorter, setSorter] = useState(null)
  const [loading, setLoading] = useState(true)

  const [filters, setFilters] = useState({
    keyword: '',
    warningStatus: 'all',
  })

  useEffect(() => {
    let cancelled = false

    async function loadLowStock() {
      try {
        setLoading(true)

        const data = await getLowStockPage({
          ...filters,
          ...toSortParams(sorter),
          page,
          pageSize: PAGE_SIZE,
        })

        if (!cancelled) {
          setProducts(data.rows)
          setTotal(data.total)
          setWarningStatistics(data.statistics)
        }
      } catch (error) {
        console.error('加载库存预警失败：', error)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadLowStock()

    return () => {
      cancelled = true
    }
  }, [filters, page, sorter])

  // 预警集合、关键字与状态筛选全部由后端处理，前端不再二次过滤
  const handleSearch = (values) => {
    setPage(1)
    setFilters({
      keyword: values.keyword || '',
      warningStatus: values.warningStatus || 'all',
    })
  }

  const handleReset = () => {
    form.resetFields()
    setPage(1)

    setFilters({
      keyword: '',
      warningStatus: 'all',
    })
  }

  const columns = [
    {
      title: '商品编号',
      dataIndex: 'id',
      key: 'id',
      width: 130,
      ellipsis: true,
    },
    {
      title: '商品名称',
      dataIndex: 'name',
      key: 'name',
      width: 160,
    },
    {
      title: '商品分类',
      dataIndex: 'category',
      key: 'category',
      width: 100,
      render: (category) => <Tag>{category || '未分类'}</Tag>,
    },
    {
      title: '当前库存',
      dataIndex: 'stock',
      key: 'stock',
      width: 100,
      // 排序下推后端：只发字段名，SQL 里按白名单换算成列，
      // 对全部数据生效（原先的写法只排当前页）
      sorter: true,
      sortOrder: sortOrderOf(sorter, 'stock'),
      render: (stock) => (
        <strong className="low-stock-number">
          {Number(stock || 0)}
        </strong>
      ),
    },
    {
      title: '预警状态',
      dataIndex: 'stock',
      key: 'warningStatus',
      width: 110,
      render: (stock) => getWarningTag(stock),
    },
    {
      title: '商品状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag color={status === 'onSale' ? 'green' : 'default'}>
          {status === 'onSale' ? '已上架' : '已下架'}
        </Tag>
      ),
    },
    {
      title: '更新时间',
      key: 'updatedAt',
      width: 150,
      render: (_, record) =>
        formatDateTime(record.updatedAt || record.updateTime),
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            onClick={() => navigate(`/merchant/inventory/${record.id}/edit`)}
          >
            调整库存
          </Button>

          <Button
            type="link"
            size="small"
            icon={<HistoryOutlined />}
            onClick={() =>
              navigate(`/merchant/inventory/${record.id}/records`)
            }
          >
            查看记录
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div className="inventory-page">
      <header className="inventory-page-header">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/merchant/inventory')}
        >
          返回库存管理
        </Button>
      </header>

      <Alert
        type="warning"
        showIcon
        icon={<WarningOutlined />}
        message="库存预警提醒"
        description="库存低于 10 件的商品会进入库存偏低状态，库存为 0 的商品会显示为已售罄。"
      />

      <Row gutter={[20, 20]}>
        <Col xs={24} sm={8}>
          <Card className="low-stock-stat-card">
            <Statistic
              title="预警商品"
              value={warningStatistics.totalWarningCount}
              suffix="种"
            />
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card className="low-stock-stat-card">
            <Statistic
              title="库存偏低"
              value={warningStatistics.lowStockCount}
              suffix="种"
            />
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card className="low-stock-stat-card">
            <Statistic
              title="已售罄"
              value={warningStatistics.outOfStockCount}
              suffix="种"
            />
          </Card>
        </Col>
      </Row>

      <Card className="low-stock-filter-card">
        <Form
          form={form}
          layout="inline"
          initialValues={{
            keyword: '',
            warningStatus: 'all',
          }}
          onFinish={handleSearch}
        >
          <Form.Item name="keyword">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索商品名称或编号"
              className="low-stock-search-input"
            />
          </Form.Item>

          <Form.Item name="warningStatus">
            <Select
              options={warningStatusOptions}
              className="low-stock-status-select"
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
        className="low-stock-table-card"
        title="预警商品列表"
        extra={<span>共 {total} 个商品</span>}
      >
        <Table
          columns={columns}
          dataSource={products}
          loading={loading}
          rowKey="id"
          locale={{
            emptyText: <Empty description="目前没有需要预警的商品" />,
          }}
          onChange={(pagination, filters, nextSorter) => {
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
            showTotal: (count) => `共 ${count} 条预警数据`,
          }}
          scroll={{ x: 990 }}
        />
      </Card>
    </div>
  )
}

export default LowStock

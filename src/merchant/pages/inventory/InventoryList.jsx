import { useEffect, useState } from 'react'
import {
  AlertOutlined,
  HistoryOutlined,
  InboxOutlined,
  SearchOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import {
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
  message,
} from 'antd'
import { useNavigate } from 'react-router'

import { getInventoryPage } from '../../api/inventoryApi'
import { formatDateTime } from '../../utils/dateTime'
import {
  sortOrderOf,
  sorterChanged,
  toSortParams,
} from '../../utils/tableSort'
import './InventoryList.css'

const PAGE_SIZE = 8

const EMPTY_STATISTICS = {
  totalProducts: 0,
  totalStock: 0,
  lowStockCount: 0,
  outOfStockCount: 0,
}

const stockStatusOptions = [
  {
    label: '全部库存状态',
    value: 'all',
  },
  {
    label: '库存充足',
    value: 'normal',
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

function getStockStatus(stock) {
  if (stock === 0) {
    return 'out'
  }

  if (stock < 10) {
    return 'low'
  }

  return 'normal'
}

function getStockStatusTag(stock) {
  const status = getStockStatus(stock)

  if (status === 'out') {
    return <Tag color="red">已售罄</Tag>
  }

  if (status === 'low') {
    return <Tag color="orange">库存偏低</Tag>
  }

  return <Tag color="green">库存充足</Tag>
}

function InventoryList() {
  const [form] = Form.useForm()
  const navigate = useNavigate()

  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [inventoryStatistics, setInventoryStatistics] = useState(EMPTY_STATISTICS)
  const [page, setPage] = useState(1)
  // 列头排序状态：交给后端做全量排序，前端只保留字段名与方向
  const [sorter, setSorter] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    keyword: '',
    stockStatus: 'all',
  })

  useEffect(() => {
    let cancelled = false

    async function loadInventory() {
      try {
        setLoading(true)

        const data = await getInventoryPage({
          ...filters,
          ...toSortParams(sorter),
          page,
          pageSize: PAGE_SIZE,
        })

        if (!cancelled) {
          setProducts(data.rows)
          setTotal(data.total)
          setInventoryStatistics(data.statistics)
        }
      } catch (error) {
        console.error('加载库存列表失败：', error)

        if (!cancelled) {
          message.error(
            error?.message || '库存数据加载失败',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadInventory()

    return () => {
      cancelled = true
    }
  }, [filters, page, sorter])

  // 筛选与统计口径全部由后端按同一条件算，前端不再对一页数据二次过滤/统计
  const handleSearch = (values) => {
    setPage(1)
    setFilters({
      keyword: values.keyword || '',
      stockStatus: values.stockStatus || 'all',
    })
  }

  const handleReset = () => {
    form.resetFields()
    setPage(1)

    setFilters({
      keyword: '',
      stockStatus: 'all',
    })
  }

  const handleAdjustStock = (product) => {
    navigate(`/merchant/inventory/${product.id}/edit`)
  }

  const handleViewRecords = (product) => {
    navigate(`/merchant/inventory/${product.id}/records`)
  }

  const columns = [
    {
      title: '商品编号',
      dataIndex: 'id',
      key: 'id',
      width: 150,
      ellipsis: true,
    },
    {
      title: '商品名称',
      dataIndex: 'name',
      key: 'name',
      width: 180,
    },
    {
      title: '商品分类',
      dataIndex: 'category',
      key: 'category',
      width: 120,
      render: (category) => <Tag>{category || '未分类'}</Tag>,
    },
    {
      title: '当前库存',
      dataIndex: 'stock',
      key: 'stock',
      width: 130,
      // 排序下推后端：只发字段名，SQL 里按白名单换算成列，
      // 对全部数据生效（原先的写法只排当前页）
      sorter: true,
      sortOrder: sortOrderOf(sorter, 'stock'),
      render: (stock) => {
        return (
          <span className={Number(stock) < 10 ? 'inventory-stock-danger' : ''}>
            {Number(stock || 0)}
          </span>
        )
      },
    },
    {
      title: '库存状态',
      dataIndex: 'stock',
      key: 'stockStatus',
      width: 130,
      render: (stock) => getStockStatusTag(Number(stock || 0)),
    },
    {
      title: '商品状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status) => (
        <Tag color={status === 'onSale' ? 'green' : 'default'}>
          {status === 'onSale' ? '已上架' : '已下架'}
        </Tag>
      ),
    },
    {
      title: '更新时间',
      key: 'updatedAt',
      width: 180,
      render: (_, record) =>
        formatDateTime(record.updatedAt || record.updateTime),
    },
    {
      title: '操作',
      key: 'action',
      width: 210,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            onClick={() => handleAdjustStock(record)}
          >
            调整库存
          </Button>

          <Button
            type="link"
            size="small"
            icon={<HistoryOutlined />}
            onClick={() => handleViewRecords(record)}
          >
            查看记录
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div className="inventory-page">
      <Row className="inventory-statistics" gutter={[20, 20]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="inventory-stat-card">
            <Statistic
              title="库存商品"
              value={inventoryStatistics.totalProducts}
              suffix="种"
              prefix={<InboxOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="inventory-stat-card">
            <Statistic
              title="库存总量"
              value={inventoryStatistics.totalStock}
              suffix="件"
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="inventory-stat-card">
            <Statistic
              title="低库存商品"
              value={inventoryStatistics.lowStockCount}
              suffix="种"
              prefix={<WarningOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="inventory-stat-card">
            <Statistic
              title="售罄商品"
              value={inventoryStatistics.outOfStockCount}
              suffix="种"
              prefix={<AlertOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card className="inventory-filter-card">
        <Form
          form={form}
          layout="inline"
          initialValues={{
            keyword: '',
            stockStatus: 'all',
          }}
          onFinish={handleSearch}
        >
          <Form.Item name="keyword">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索商品名称或编号"
              className="inventory-search-input"
            />
          </Form.Item>

          <Form.Item name="stockStatus">
            <Select
              options={stockStatusOptions}
              className="inventory-status-select"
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

          <Form.Item className="inventory-filter-add">
            <Button
              type="primary"
              danger
              icon={<WarningOutlined />}
              onClick={() => navigate('/merchant/inventory/low-stock')}
            >
              查看库存预警
            </Button>
          </Form.Item>
        </Form>
      </Card>

      <Card
        className="inventory-table-card"
        title="商品库存列表"
        extra={<span>共 {total} 个商品</span>}
      >
        <Table
          columns={columns}
          dataSource={products}
          loading={loading}
          rowKey="id"
          onChange={(pagination, filters, nextSorter) => {
            // 排序键变了就回第一页，否则「另一个排序下的第 3 页」会被误读成没生效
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
            showTotal: (count) => `共 ${count} 条库存数据`,
          }}
          scroll={{
            x: 1350,
          }}
        />
      </Card>
    </div>
  )
}

export default InventoryList

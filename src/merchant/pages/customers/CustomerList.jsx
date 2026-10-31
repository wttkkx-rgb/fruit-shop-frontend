import { useEffect, useState } from 'react'
import {
  CrownOutlined,
  DollarOutlined,
  SearchOutlined,
  TeamOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons'
import {
  App as AntdApp,
  Avatar,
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
import { isImageAddress } from '../../utils/imageAddress'

import { getCustomerPage } from '../../api/customerApi'
import { formatDateTime } from '../../utils/dateTime'
import {
  sortOrderOf,
  sorterChanged,
  toSortParams,
} from '../../utils/tableSort'
import './CustomerList.css'

const PAGE_SIZE = 8

const EMPTY_STATISTICS = {
  total: 0,
  vipCount: 0,
  repeatCustomerCount: 0,
  totalSpent: 0,
}

const memberLevelOptions = [
  {
    label: '全部会员等级',
    value: 'all',
  },
  {
    label: 'VIP 客户',
    value: 'vip',
  },
  {
    label: '黄金会员',
    value: 'gold',
  },
  {
    label: '白银会员',
    value: 'silver',
  },
  {
    label: '普通客户',
    value: 'normal',
  },
]

const customerStatusOptions = [
  {
    label: '全部客户状态',
    value: 'all',
  },
  {
    label: '正常',
    value: 'active',
  },
  {
    label: '停用',
    value: 'inactive',
  },
]

const memberLevelConfig = {
  vip: {
    text: 'VIP 客户',
    color: 'gold',
  },
  gold: {
    text: '黄金会员',
    color: 'orange',
  },
  silver: {
    text: '白银会员',
    color: 'blue',
  },
  normal: {
    text: '普通客户',
    color: 'default',
  },
}

const customerStatusConfig = {
  active: {
    text: '正常',
    color: 'green',
  },
  inactive: {
    text: '停用',
    color: 'default',
  },
}

function getMemberLevelTag(level) {
  const config = memberLevelConfig[level] || {
    text: '未知等级',
    color: 'default',
  }

  return <Tag color={config.color}>{config.text}</Tag>
}

function getCustomerStatusTag(status) {
  const config = customerStatusConfig[status] || {
    text: '未知状态',
    color: 'default',
  }

  return <Tag color={config.color}>{config.text}</Tag>
}

function CustomerList() {
  const [form] = Form.useForm()
  const { message: messageApi } = AntdApp.useApp()
  const navigate = useNavigate()

  const [customerList, setCustomerList] = useState([])
  const [total, setTotal] = useState(0)
  const [statistics, setStatistics] = useState(EMPTY_STATISTICS)
  const [page, setPage] = useState(1)
  // 列头排序状态：交给后端做全量排序，前端只保留字段名与方向
  const [sorter, setSorter] = useState(null)
  const [loading, setLoading] = useState(true)

  const [filters, setFilters] = useState({
    keyword: '',
    memberLevel: 'all',
    status: 'all',
  })

  useEffect(() => {
    let cancelled = false

    async function loadCustomerList() {
      try {
        setLoading(true)

        const result = await getCustomerPage({
          ...filters,
          ...toSortParams(sorter),
          page,
          pageSize: PAGE_SIZE,
        })

        if (!cancelled) {
          setCustomerList(result.rows)
          setTotal(result.total)
          setStatistics(result.statistics)
        }
      } catch (error) {
        console.error('加载客户列表失败：', error)

        if (!cancelled) {
          messageApi.error(
            error?.message || '客户数据加载失败',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadCustomerList()

    return () => {
      cancelled = true
    }
  }, [filters, page, sorter, messageApi])

  // 关键字、会员等级、客户状态的筛选与卡片统计全部由后端按同一条件聚合，
  // 前端不再对「已分页的一页数据」二次过滤 —— 那样过滤结果必然残缺。

  const handleSearch = (values) => {
    setPage(1)
    setFilters({
      keyword: values.keyword || '',
      memberLevel: values.memberLevel || 'all',
      status: values.status || 'all',
    })
  }

  const handleReset = () => {
    form.resetFields()
    setPage(1)

    setFilters({
      keyword: '',
      memberLevel: 'all',
      status: 'all',
    })
  }

  const handleViewDetail = (customer) => {
    navigate(`/merchant/customers/${customer.id}`)
  }

  const columns = [
    {
      title: '客户信息',
      key: 'customer',
      width: 170,
      fixed: 'left',
      render: (_, customer) => {
        // avatar 存的是 dicebear 的外链（实测要 6 秒以上才回，走代理直接失败），
        // 所以 src 和姓名首字同时给：图能加载就显示图，超时或失败时 antd
        // 会自己回退到 children。只给 src 不给 children 的话，加载不出来就是一片空圆。
        const hasAvatar = isImageAddress(customer.avatar)

        return (
          <div className="customer-profile">
            <Avatar
              size={46}
              className="customer-avatar"
              src={hasAvatar ? customer.avatar : undefined}
            >
              {customer.name?.slice(0, 1) || '客'}
            </Avatar>

            <div className="customer-profile-content">
              <span className="customer-name">{customer.name}</span>

              <span className="customer-phone">{customer.phone}</span>
            </div>
          </div>
        )
      },
    },
    {
      title: '所在城市',
      dataIndex: 'city',
      key: 'city',
      width: 95,
    },
    {
      title: '会员等级',
      dataIndex: 'memberLevel',
      key: 'memberLevel',
      width: 95,
      render: (level) => getMemberLevelTag(level),
    },
    {
      title: '客户标签',
      dataIndex: 'tags',
      key: 'tags',
      width: 140,
      render: (tags = []) => (
        <Space size={[4, 6]} wrap>
          {tags.length > 0 ? (
            tags.map((tag) => <Tag key={tag}>{tag}</Tag>)
          ) : (
            <span className="customer-empty-text">暂无标签</span>
          )}
        </Space>
      ),
    },
    {
      title: '订单数量',
      dataIndex: 'orderCount',
      key: 'orderCount',
      width: 95,
      // 排序下推后端（订单数量是 orders 的聚合值，SQL 里 join 子查询算）
      sorter: true,
      sortOrder: sortOrderOf(sorter, 'orderCount'),
      render: (orderCount) => `${orderCount || 0} 笔`,
    },
    {
      title: '累计消费',
      dataIndex: 'totalSpent',
      key: 'totalSpent',
      width: 95,
      sorter: true,
      sortOrder: sortOrderOf(sorter, 'totalSpent'),
      render: (totalSpent) => (
        <strong className="customer-total-spent">
          ¥{Number(totalSpent || 0).toFixed(2)}
        </strong>
      ),
    },
    {
      title: '最近下单',
      dataIndex: 'lastOrderAt',
      key: 'lastOrderAt',
      width: 150,
      render: (value) => formatDateTime(value),
    },
    {
      title: '客户状态',
      dataIndex: 'status',
      key: 'status',
      width: 95,
      render: (status) => getCustomerStatusTag(status),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_, customer) => (
        <Button
          type="link"
          size="small"
          onClick={() => handleViewDetail(customer)}
        >
          查看详情
        </Button>
      ),
    },
  ]

  return (
    <div className="customer-page">
      <Row gutter={[20, 20]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="customer-stat-card">
            <Statistic
              title="全部客户"
              value={statistics.total}
              suffix="人"
              prefix={<TeamOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="customer-stat-card">
            <Statistic
              title="VIP 客户"
              value={statistics.vipCount}
              suffix="人"
              prefix={<CrownOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="customer-stat-card">
            <Statistic
              title="复购客户"
              value={statistics.repeatCustomerCount}
              suffix="人"
              prefix={<UserSwitchOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="customer-stat-card">
            <Statistic
              title="累计消费"
              value={statistics.totalSpent}
              precision={2}
              prefix={<DollarOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card className="customer-filter-card">
        <Form
          form={form}
          layout="inline"
          initialValues={{
            keyword: '',
            memberLevel: 'all',
            status: 'all',
          }}
          onFinish={handleSearch}
        >
          <Form.Item name="keyword">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索客户、手机号、城市或标签"
              className="customer-search-input"
            />
          </Form.Item>

          <Form.Item name="memberLevel">
            <Select
              options={memberLevelOptions}
              className="customer-filter-select"
            />
          </Form.Item>

          <Form.Item name="status">
            <Select
              options={customerStatusOptions}
              className="customer-filter-select"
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
        className="customer-table-card"
        title="客户列表"
        extra={<span>共 {total} 位客户</span>}
      >
        <Table
          columns={columns}
          dataSource={customerList}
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
            showTotal: (count) => `共 ${count} 位客户`,
          }}
          scroll={{ x: 1030 }}
        />
      </Card>
    </div>
  )
}

export default CustomerList

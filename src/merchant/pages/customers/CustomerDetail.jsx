import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeftOutlined,
  CrownOutlined,
  DollarOutlined,
  EditOutlined,
  HeartOutlined,
  ShoppingOutlined,
  TagsOutlined,
} from '@ant-design/icons'
import {
  Avatar,
  Button,
  Card,
  Col,
  Descriptions,
  Result,
  Row,
  Skeleton,
  Space,
  Statistic,
  Tag,
} from 'antd'
import { useNavigate, useParams } from 'react-router'

import { getCustomerById } from '../../api/customerApi'
import './CustomerList.css'
import './CustomerDetail.css'
import { formatDateTime } from '../../utils/dateTime'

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

function CustomerDetail() {
  const navigate = useNavigate()
  const { id } = useParams()

  const [customer, setCustomer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadCustomerDetail() {
      try {
        setLoading(true)
        setLoadError(false)

        const customerDetail = await getCustomerById(id)

        if (!cancelled) {
          setCustomer(customerDetail)
        }
      } catch (error) {
        console.error('加载客户详情失败：', error)

        if (!cancelled) {
          setLoadError(true)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadCustomerDetail()

    return () => {
      cancelled = true
    }
  }, [id])

  const statistics = useMemo(() => {
    if (!customer) {
      return {
        orderCount: 0,
        totalSpent: 0,
        averageOrderAmount: 0,
        preferenceCount: 0,
      }
    }

    const orderCount = Number(customer.orderCount || 0)
    const totalSpent = Number(customer.totalSpent || 0)

    return {
      orderCount,
      totalSpent,
      averageOrderAmount: orderCount === 0 ? 0 : totalSpent / orderCount,
      preferenceCount: (customer.preferredCategories || []).length,
    }
  }, [customer])

  if (loading) {
    return (
      <div className="customer-page">
        <Card className="customer-detail-card">
          <Skeleton active avatar paragraph={{ rows: 10 }} />
        </Card>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="customer-page">
        <Card className="customer-detail-card">
          <Result
            status="error"
            title="客户详情加载失败"
            subTitle="请稍后重试，或者返回客户管理页面。"
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/customers')}
              >
                返回客户管理
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="customer-page">
        <Card className="customer-detail-card">
          <Result
            status="404"
            title="没有找到该客户"
            subTitle={`客户 ID ${id} 不存在，或者客户已经被移除。`}
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/customers')}
              >
                返回客户管理
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  // 头像只信任站内上传与本地数据 URL：第三方生成头像服务（如 dicebear）
  // 需要外网、离线时整站破图，配色也不受品牌约束——一律回退姓名首字
  const hasAvatarAddress =
    typeof customer.avatar === 'string' &&
    (customer.avatar.startsWith('/api/uploads') ||
      customer.avatar.startsWith('/uploads') ||
      customer.avatar.startsWith('data:') ||
      customer.avatar.startsWith('blob:'))

  const basicInformation = [
    {
      key: 'name',
      label: '客户姓名',
      children: customer.name,
    },
    {
      key: 'phone',
      label: '联系电话',
      children: customer.phone,
    },
    {
      key: 'city',
      label: '所在城市',
      children: customer.city || '暂未填写',
    },
    {
      key: 'memberLevel',
      label: '会员等级',
      children: getMemberLevelTag(customer.memberLevel),
    },
    {
      key: 'status',
      label: '客户状态',
      children: getCustomerStatusTag(customer.status),
    },
    {
      key: 'registeredAt',
      label: '注册时间',
      children: formatDateTime(customer.registeredAt),
    },
    {
      key: 'lastOrderAt',
      label: '最近下单',
      children: formatDateTime(customer.lastOrderAt),
    },
  ]

  const behaviorInformation = [
    {
      key: 'orderCount',
      label: '累计订单',
      children: `${statistics.orderCount} 笔`,
    },
    {
      key: 'totalSpent',
      label: '累计消费',
      children: (
        <strong className="customer-detail-amount">
          ¥{statistics.totalSpent.toFixed(2)}
        </strong>
      ),
    },
    {
      key: 'averageOrderAmount',
      label: '平均客单价',
      children: `¥${statistics.averageOrderAmount.toFixed(2)}`,
    },
    {
      key: 'preferredCategoryCount',
      label: '偏好分类数量',
      children: `${statistics.preferenceCount} 个`,
    },
  ]

  return (
    <div className="customer-page">
      <header className="customer-page-header">
        <Space wrap>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/merchant/customers')}
          >
            返回客户管理
          </Button>

          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={() =>
              navigate(`/merchant/customers/${customer.id}/preferences`)
            }
          >
            编辑客户资料
          </Button>
        </Space>
      </header>

      <div className="customer-detail-content">
        <Card className="customer-detail-card">
          <div className="customer-detail-profile">
            <Avatar
              size={88}
              className="customer-detail-avatar"
              src={hasAvatarAddress ? customer.avatar : undefined}
            >
              {/* avatar 字段若是非图片内容（如外链文本），一律回退姓名首字：
                  把长 URL 塞进圆形头像只会被裁成一个纯色块 */}
              {!hasAvatarAddress &&
                (customer.name?.slice(0, 1) || '客')}
            </Avatar>

            <div className="customer-detail-profile-content">
              <div className="customer-detail-name-row">
                <h2>{customer.name}</h2>

                {getMemberLevelTag(customer.memberLevel)}

                {getCustomerStatusTag(customer.status)}
              </div>

              <p>
                {customer.phone}
                {customer.city ? ` · ${customer.city}` : ''}
              </p>

              <div className="customer-detail-tags">
                {(customer.tags || []).length > 0 ? (
                  customer.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)
                ) : (
                  <span className="customer-detail-empty">暂无客户标签</span>
                )}
              </div>
            </div>
          </div>
        </Card>

        <Row gutter={[20, 20]}>
          <Col xs={24} sm={12} xl={6}>
            <Card className="customer-detail-stat-card">
              <Statistic
                title="累计订单"
                value={statistics.orderCount}
                suffix="笔"
                prefix={<ShoppingOutlined />}
              />
            </Card>
          </Col>

          <Col xs={24} sm={12} xl={6}>
            <Card className="customer-detail-stat-card">
              <Statistic
                title="累计消费"
                value={statistics.totalSpent}
                precision={2}
                prefix={<DollarOutlined />}
              />
            </Card>
          </Col>

          <Col xs={24} sm={12} xl={6}>
            <Card className="customer-detail-stat-card">
              <Statistic
                title="平均客单价"
                value={statistics.averageOrderAmount}
                precision={2}
                prefix={<CrownOutlined />}
              />
            </Card>
          </Col>

          <Col xs={24} sm={12} xl={6}>
            <Card className="customer-detail-stat-card">
              <Statistic
                title="偏好分类"
                value={statistics.preferenceCount}
                suffix="个"
                prefix={<HeartOutlined />}
              />
            </Card>
          </Col>
        </Row>

        <Card className="customer-detail-card" title="基础信息">
          <Descriptions
            bordered
            column={{
              xs: 1,
              sm: 2,
              lg: 3,
            }}
            items={basicInformation}
          />
        </Card>

        <Card className="customer-detail-card" title="消费行为">
          <Descriptions
            bordered
            column={{
              xs: 1,
              sm: 2,
              lg: 4,
            }}
            items={behaviorInformation}
          />
        </Card>

        <Row gutter={[24, 24]}>
          <Col xs={24} lg={12}>
            <Card
              className="customer-detail-card"
              title={
                <Space>
                  <TagsOutlined />
                  客户标签
                </Space>
              }
            >
              <div className="customer-detail-tag-list">
                {(customer.tags || []).length > 0 ? (
                  customer.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)
                ) : (
                  <span className="customer-detail-empty">暂无客户标签</span>
                )}
              </div>
            </Card>
          </Col>

          <Col xs={24} lg={12}>
            <Card
              className="customer-detail-card"
              title={
                <Space>
                  <HeartOutlined />
                  购买偏好
                </Space>
              }
            >
              <div className="customer-detail-preferences">
                {(customer.preferredCategories || []).length > 0 ? (
                  customer.preferredCategories.map((category) => (
                    <Tag color="blue" key={category}>
                      {category}
                    </Tag>
                  ))
                ) : (
                  <span className="customer-detail-empty">暂无购买偏好</span>
                )}
              </div>
            </Card>
          </Col>
        </Row>

        <Card className="customer-detail-card" title="客户备注">
          <p className="customer-detail-remark">
            {customer.remark || '暂未填写客户备注。'}
          </p>
        </Card>
      </div>
    </div>
  )
}

export default CustomerDetail

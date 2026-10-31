import { useEffect, useState } from 'react'
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  ShoppingOutlined,
} from '@ant-design/icons'
import {
  App as AntdApp,
  Alert,
  Avatar,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Form,
  Input,
  Result,
  Row,
  Select,
  Skeleton,
  Space,
  Table,
  Tag,
  Timeline,
} from 'antd'
import { useNavigate, useParams } from 'react-router'
import { formatDateTime } from '../../utils/dateTime'

import {
  getShippingById,
  shipOrder,
} from '../../api/shippingApi'
import './ShippingList.css'
import './ShippingDetail.css'

const shippingCompanyOptions = [
  {
    label: '顺丰速运',
    value: '顺丰速运',
  },
  {
    label: '京东物流',
    value: '京东物流',
  },
  {
    label: '中通快递',
    value: '中通快递',
  },
  {
    label: '圆通速递',
    value: '圆通速递',
  },
  {
    label: '申通快递',
    value: '申通快递',
  },
  {
    label: '韵达快递',
    value: '韵达快递',
  },
  {
    label: '极兔速递',
    value: '极兔速递',
  },
]

function isImageAddress(image) {
  if (typeof image !== 'string') {
    return false
  }

  return (
    image.startsWith('http') ||
    image.startsWith('data:') ||
    image.startsWith('blob:')
  )
}

function getOrderStatusTag(status) {
  if (status === 'pendingShipment') {
    return <Tag color="orange">待发货</Tag>
  }

  if (status === 'shipped') {
    return <Tag color="blue">已发货</Tag>
  }

  return <Tag>非发货订单</Tag>
}

function ShippingDetail() {
  const [form] = Form.useForm()
  const { message: messageApi } = AntdApp.useApp()

  const navigate = useNavigate()
  const { id } = useParams()

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadOrder() {
      try {
        setLoading(true)
        setLoadError(false)

        const orderDetail = await getShippingById(id)

        if (!cancelled) {
          setOrder(orderDetail)
        }
      } catch (error) {
        console.error('加载发货详情失败：', error)

        if (!cancelled) {
          setLoadError(true)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadOrder()

    return () => {
      cancelled = true
    }
  }, [id])

  const handleShipment = async (values) => {
    try {
      setSubmitting(true)

      const updatedOrder = await shipOrder(order.id, values)

      if (!updatedOrder) {
        messageApi.error('发货失败，没有找到该订单')
        return
      }

      setOrder(updatedOrder)
      messageApi.success('订单发货成功')
    } catch (error) {
      console.error('确认发货失败：', error)
      // request.js 已把后端的 msg 放进 error.message（如「物流单号 xxx 已被订单 … 使用」），
      // 直接写死兜底文案会把这句唯一有用的信息丢掉，用户只能看到「请稍后重试」。
      messageApi.error(error?.message || '发货失败，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="shipping-page">
        <Card className="shipping-detail-card">
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="shipping-page">
        <Card className="shipping-detail-card">
          <Result
            status="error"
            title="发货详情加载失败"
            subTitle="请稍后重试，或者返回发货管理。"
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/shipping')}
              >
                返回发货管理
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="shipping-page">
        <Card className="shipping-detail-card">
          <Result
            status="404"
            title="没有找到该订单"
            subTitle={`订单 ID ${id} 不存在，无法处理发货。`}
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/shipping')}
              >
                返回发货管理
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  const isShippingOrder =
    order.orderStatus === 'pendingShipment' || order.orderStatus === 'shipped'

  if (!isShippingOrder) {
    return (
      <div className="shipping-page">
        <Card className="shipping-detail-card">
          <Result
            status="warning"
            title="该订单暂时不能发货"
            subTitle="只有待发货或已发货订单可以进入发货详情。"
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/shipping')}
              >
                返回发货管理
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  const productQuantity = (order.products || []).reduce((total, product) => {
    return total + Number(product.quantity || 0)
  }, 0)

  const orderInformation = [
    {
      key: 'orderNo',
      label: '订单编号',
      children: order.orderNo,
    },
    {
      key: 'status',
      label: '发货状态',
      children: getOrderStatusTag(order.orderStatus),
    },
    {
      key: 'createdAt',
      label: '下单时间',
      children: formatDateTime(order.createdAt),
    },
    {
      key: 'customerName',
      label: '收货人',
      children: order.customerName,
    },
    {
      key: 'customerPhone',
      label: '联系电话',
      children: order.customerPhone,
    },
    {
      key: 'receiverAddress',
      label: '收货地址',
      children: order.receiverAddress,
    },
  ]

  const productColumns = [
    {
      title: '商品信息',
      key: 'product',
      width: 300,
      render: (_, product) => {
        const hasImageAddress = isImageAddress(product.image)

        return (
          <div className="shipping-detail-product">
            <Avatar
              shape="square"
              size={54}
              className="shipping-detail-product-image"
              src={hasImageAddress ? product.image : undefined}
            >
              {!hasImageAddress && (product.image || '商品')}
            </Avatar>

            <div className="shipping-detail-product-content">
              <span className="shipping-detail-product-name">
                {product.name}
              </span>

              <span className="shipping-detail-product-spec">
                {product.spec || '暂未设置规格'}
              </span>
            </div>
          </div>
        )
      },
    },
    {
      title: '单价',
      dataIndex: 'price',
      key: 'price',
      width: 130,
      render: (price) => `¥${Number(price || 0).toFixed(2)}`,
    },
    {
      title: '数量',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 110,
      render: (quantity) => `${quantity} 件`,
    },
    {
      title: '小计',
      key: 'subtotal',
      width: 140,
      render: (_, product) => (
        <strong className="shipping-detail-subtotal">
          ¥
          {(
            Number(product.price || 0) * Number(product.quantity || 0)
          ).toFixed(2)}
        </strong>
      ),
    },
  ]

  const shippingInformation = [
    {
      key: 'shippingCompany',
      label: '物流公司',
      children: order.shippingCompany || '暂未记录',
    },
    {
      key: 'trackingNo',
      label: '物流单号',
      children: order.trackingNo || '暂未记录',
    },
    {
      key: 'shippedAt',
      label: '发货时间',
      children: formatDateTime(order.shippedAt),
    },
    {
      key: 'shippingRemark',
      label: '发货备注',
      children: order.shippingRemark || '无',
    },
  ]

  const logisticsItems = (order.logisticsTimeline || []).map((item) => ({
    color: 'blue',
    children: (
      <div className="shipping-logistics-item">
        <strong>{item.title}</strong>
        <span>{item.description}</span>
        <time>{item.time}</time>
      </div>
    ),
  }))

  return (
    <div className="shipping-page">
      <header className="shipping-page-header">
        <Space wrap>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/merchant/shipping')}
          >
            返回发货管理
          </Button>

          <Button onClick={() => navigate(`/merchant/orders/${order.id}`)}>
            查看订单详情
          </Button>
        </Space>
      </header>

      <div className="shipping-detail-content">
        <Card
          className="shipping-detail-card"
          title="订单与收货信息"
          extra={getOrderStatusTag(order.orderStatus)}
        >
          <Descriptions
            bordered
            column={{
              xs: 1,
              sm: 2,
              lg: 3,
            }}
            items={orderInformation}
          />
        </Card>

        <Card
          className="shipping-detail-card"
          title="商品信息"
          extra={<span>共 {productQuantity} 件商品</span>}
        >
          <Table
            columns={productColumns}
            dataSource={order.products}
            rowKey={(product) => `${product.id}-${product.spec || 'default'}`}
            pagination={false}
            scroll={{ x: 700 }}
          />
        </Card>

        {order.orderStatus === 'pendingShipment' ? (
          <Card className="shipping-detail-card" title="填写物流信息">
            <Alert
              type="info"
              showIcon
              message="确认发货后，订单状态将变更为已发货"
              className="shipping-detail-alert"
            />

            <Form form={form} layout="vertical" onFinish={handleShipment}>
              <Row gutter={24}>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="物流公司"
                    name="shippingCompany"
                    rules={[
                      {
                        required: true,
                        message: '请选择物流公司',
                      },
                    ]}
                  >
                    <Select
                      allowClear
                      showSearch
                      options={shippingCompanyOptions}
                      placeholder="请选择物流公司"
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} md={12}>
                  <Form.Item
                    label="物流单号"
                    name="trackingNo"
                    rules={[
                      {
                        required: true,
                        message: '请输入物流单号',
                      },
                      {
                        min: 6,
                        message: '物流单号不能少于 6 个字符',
                      },
                      {
                        max: 40,
                        message: '物流单号不能超过 40 个字符',
                      },
                    ]}
                  >
                    <Input
                      allowClear
                      maxLength={40}
                      placeholder="请输入物流单号"
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                label="发货备注"
                name="shippingRemark"
                rules={[
                  {
                    max: 200,
                    message: '发货备注不能超过 200 个字符',
                  },
                ]}
              >
                <Input.TextArea
                  rows={4}
                  maxLength={200}
                  showCount
                  placeholder="可填写包装、配送或其他发货说明"
                />
              </Form.Item>

              <div className="shipping-detail-actions">
                <Space wrap>
                  <Button onClick={() => navigate('/merchant/shipping')}>
                    取消
                  </Button>

                  <Button
                    type="primary"
                    htmlType="submit"
                    icon={<ShoppingOutlined />}
                    loading={submitting}
                  >
                    确认发货
                  </Button>
                </Space>
              </div>
            </Form>
          </Card>
        ) : (
          <>
            <Card
              className="shipping-detail-card"
              title="物流信息"
              extra={
                <Tag icon={<CheckCircleOutlined />} color="success">
                  已发货
                </Tag>
              }
            >
              <Descriptions
                bordered
                column={{
                  xs: 1,
                  sm: 2,
                }}
                items={shippingInformation}
              />
            </Card>

            <Card className="shipping-detail-card" title="物流进度">
              {logisticsItems.length > 0 ? (
                <Timeline items={logisticsItems} />
              ) : (
                <Empty description="暂时没有物流进度" />
              )}
            </Card>
          </>
        )}
      </div>
    </div>
  )
}

export default ShippingDetail

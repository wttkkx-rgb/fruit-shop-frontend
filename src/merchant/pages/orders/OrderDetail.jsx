import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeftOutlined,
  PrinterOutlined,
  TruckOutlined,
} from '@ant-design/icons'
import {
  App as AntdApp,
  Avatar,
  Button,
  Card,
  Descriptions,
  Result,
  Skeleton,
  Space,
  Table,
  Tag,
} from 'antd'
import { useNavigate, useParams } from 'react-router'

import { getOrderById } from '../../api/orderApi'
import './OrderList.css'
import './OrderDetail.css'
import { isImageAddress } from '../../utils/imageAddress'
import { formatDateTime } from '../../utils/dateTime'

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

function OrderDetail() {
  const navigate = useNavigate()
  const { id } = useParams()

  const { message: messageApi } = AntdApp.useApp()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadOrder() {
      try {
        setLoading(true)
        setLoadError(false)

        const orderDetail = await getOrderById(id)

        if (!cancelled) {
          setOrder(orderDetail)
        }
      } catch (error) {
        console.error('加载订单详情失败：', error)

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

  const productStatistics = useMemo(() => {
    if (!order) {
      return {
        productQuantity: 0,
        productAmount: 0,
      }
    }

    return order.products.reduce(
      (result, product) => {
        const quantity = Number(product.quantity || 0)
        const price = Number(product.price || 0)

        return {
          productQuantity: result.productQuantity + quantity,
          productAmount: result.productAmount + price * quantity,
        }
      },
      {
        productQuantity: 0,
        productAmount: 0,
      }
    )
  }, [order])

  if (loading) {
    return (
      <div className="order-page">
        <Card className="order-detail-card">
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="order-page">
        <Card className="order-detail-card">
          <Result
            status="error"
            title="订单详情加载失败"
            subTitle="请稍后重试，或者返回订单列表。"
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/orders')}
              >
                返回订单列表
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="order-page">
        <Card className="order-detail-card">
          <Result
            status="404"
            title="没有找到该订单"
            subTitle={`订单 ID ${id} 不存在，或者订单已经被移除。`}
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/orders')}
              >
                返回订单列表
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  const shippingFee = Number(order.shippingFee || 0)
  const discountAmount = Number(order.discountAmount || 0)

  const orderInformation = [
    {
      key: 'orderNo',
      label: '订单编号',
      children: order.orderNo,
    },
    {
      key: 'orderStatus',
      label: '订单状态',
      children: getOrderStatusTag(order.orderStatus),
    },
    {
      key: 'paymentStatus',
      label: '支付状态',
      children: getPaymentStatusTag(order.paymentStatus),
    },
    {
      key: 'createdAt',
      label: '下单时间',
      children: formatDateTime(order.createdAt),
    },
    {
      key: 'productQuantity',
      label: '商品数量',
      children: `${productStatistics.productQuantity} 件`,
    },
    {
      key: 'totalAmount',
      label: '订单实付',
      children: (
        <strong className="order-detail-total">
          ¥{Number(order.totalAmount || 0).toFixed(2)}
        </strong>
      ),
    },
  ]

  const receiverInformation = [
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
      span: 2,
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
          <div className="order-detail-product">
            <Avatar
              shape="square"
              size={56}
              className="order-detail-product-image"
              src={hasImageAddress ? product.image : undefined}
            >
              {!hasImageAddress && (product.image || '商品')}
            </Avatar>

            <div className="order-detail-product-content">
              <span className="order-detail-product-name">{product.name}</span>

              <span className="order-detail-product-spec">
                {product.spec || '暂未设置规格'}
              </span>
            </div>
          </div>
        )
      },
    },
    {
      title: '商品单价',
      dataIndex: 'price',
      key: 'price',
      width: 130,
      render: (price) => `¥${Number(price || 0).toFixed(2)}`,
    },
    {
      title: '购买数量',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 120,
      render: (quantity) => `${quantity} 件`,
    },
    {
      title: '商品小计',
      key: 'subtotal',
      width: 140,
      render: (_, product) => (
        <strong className="order-detail-subtotal">
          ¥
          {(
            Number(product.price || 0) * Number(product.quantity || 0)
          ).toFixed(2)}
        </strong>
      ),
    },
  ]

  const handleShipment = () => {
    messageApi.info('发货操作将在发货管理模块中完成')
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="order-page">
      <header className="order-page-header">
        <Space wrap>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/merchant/orders')}
          >
            返回订单列表
          </Button>

          <Button icon={<PrinterOutlined />} onClick={handlePrint}>
            打印订单
          </Button>

          {order.orderStatus === 'pendingShipment' && (
            <Button
              type="primary"
              icon={<TruckOutlined />}
              onClick={handleShipment}
            >
              去发货
            </Button>
          )}
        </Space>
      </header>

      <div className="order-detail-content">
        <Card
          className="order-detail-card"
          title="订单信息"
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

        <Card className="order-detail-card" title="收货信息">
          <Descriptions
            bordered
            column={{
              xs: 1,
              sm: 2,
            }}
            items={receiverInformation}
          />
        </Card>

        <Card
          className="order-detail-card"
          title="商品信息"
          extra={<span>共 {productStatistics.productQuantity} 件商品</span>}
        >
          <Table
            columns={productColumns}
            dataSource={order.products}
            rowKey={(product) => `${product.id}-${product.spec || 'default'}`}
            pagination={false}
            scroll={{ x: 700 }}
          />
        </Card>

        <Card className="order-detail-card" title="金额明细">
          <div className="order-amount-summary">
            <div className="order-amount-row">
              <span>商品金额</span>
              <span>¥{productStatistics.productAmount.toFixed(2)}</span>
            </div>

            <div className="order-amount-row">
              <span>运费</span>
              <span>¥{shippingFee.toFixed(2)}</span>
            </div>

            <div className="order-amount-row">
              <span>优惠金额</span>
              <span>-¥{discountAmount.toFixed(2)}</span>
            </div>

            <div className="order-amount-row order-amount-final">
              <span>订单实付</span>

              <strong>¥{Number(order.totalAmount || 0).toFixed(2)}</strong>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

export default OrderDetail

import { useEffect, useState } from 'react'
import {
  AimOutlined,
  ArrowLeftOutlined,
  MinusOutlined,
  PlusOutlined,
  SaveOutlined,
} from '@ant-design/icons'
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Result,
  Segmented,
  Skeleton,
  Space,
  Tag,
} from 'antd'
import { useNavigate, useParams } from 'react-router'

import { getProductById } from '../../api/productApi'
import { adjustStock } from '../../api/inventoryApi'
import ProductImage from '../../components/ProductImage'
import { formatDateTime } from '../../utils/dateTime'
import './InventoryList.css'
import './InventoryEdit.css'

const adjustmentOptions = [
  {
    label: '增加库存',
    value: 'increase',
    icon: <PlusOutlined />,
  },
  {
    label: '减少库存',
    value: 'decrease',
    icon: <MinusOutlined />,
  },
  {
    label: '直接设置',
    value: 'set',
    icon: <AimOutlined />,
  },
]

function calculateNextStock(currentStock, adjustmentType, quantity) {
  const numberQuantity = Number(quantity || 0)

  if (adjustmentType === 'increase') {
    return currentStock + numberQuantity
  }

  if (adjustmentType === 'decrease') {
    return currentStock - numberQuantity
  }

  if (adjustmentType === 'set') {
    return numberQuantity
  }

  return currentStock
}

function getStockStatus(stock) {
  if (stock === 0) {
    return { text: '已售罄', color: 'red' }
  }

  if (stock < 10) {
    return { text: '库存偏低', color: 'orange' }
  }

  return { text: '库存充足', color: 'green' }
}

function InventoryEdit() {
  const [form] = Form.useForm()
  // 提示条用根级 App 提供的实例，页面被 navigate 卸载后仍能显示
  const { message: messageApi } = AntdApp.useApp()

  const navigate = useNavigate()
  const { id } = useParams()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadProduct() {
      try {
        setLoading(true)
        setLoadError(false)

        const productDetail = await getProductById(id)

        if (!cancelled) {
          setProduct(productDetail)
        }
      } catch (error) {
        console.error('加载商品信息失败：', error)

        if (!cancelled) {
          setLoadError(true)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadProduct()

    return () => {
      cancelled = true
    }
  }, [id])

  const adjustmentType =
    Form.useWatch('adjustmentType', form) || 'increase'

  const quantity = Number(Form.useWatch('quantity', form) || 0)

  const currentStock = Number(product?.stock || 0)

  const nextStock = calculateNextStock(
    currentStock,
    adjustmentType,
    quantity,
  )

  const isInvalidStock = nextStock < 0

  const handleFinish = async (values) => {
    const calculatedStock = calculateNextStock(
      currentStock,
      values.adjustmentType,
      values.quantity,
    )

    if (calculatedStock < 0) {
      messageApi.error('调整后的库存不能小于 0')
      return
    }

    try {
      setSubmitting(true)

      // 操作人和时间由后端生成，前端只提交调整方式和原因
      await adjustStock(product.id, {
        adjustmentType: values.adjustmentType,
        quantity: Number(values.quantity),
        reason: values.reason,
      })

      messageApi.success('库存调整成功')

      window.setTimeout(() => {
        navigate('/merchant/inventory')
      }, 500)
    } catch (error) {
      console.error('库存调整失败：', error)
      messageApi.error(
        error.message || '库存调整失败，请稍后重试',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="inventory-edit-page">
        <Card className="inventory-edit-skeleton">
          <Skeleton active avatar paragraph={{ rows: 8 }} />
        </Card>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="inventory-edit-page">
        <Card className="inventory-edit-result-card">
          <Result
            status="error"
            title="商品信息加载失败"
            subTitle="请稍后重试，或者返回库存列表。"
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/inventory')}
              >
                返回库存列表
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="inventory-edit-page">
        <Card className="inventory-edit-result-card">
          <Result
            status="404"
            title="没有找到该商品"
            subTitle={`商品编号 ${id} 不存在，无法调整库存。`}
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/inventory')}
              >
                返回库存列表
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  const productStatus =
    product.status === 'onSale' ? (
      <Tag color="green">已上架</Tag>
    ) : (
      <Tag>已下架</Tag>
    )

  const stockStatus = getStockStatus(currentStock)

  const changeText =
    adjustmentType === 'set'
      ? quantity
      : adjustmentType === 'increase'
        ? `+${quantity}`
        : `-${quantity}`

  return (
    <div className="inventory-edit-page">
      <header className="inventory-edit-header">
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/merchant/inventory')}
          className="inventory-edit-back"
        >
          返回库存列表
        </Button>
      </header>

      <div className="inventory-edit-layout">
        <Card className="inventory-product-card" bordered={false}>
          <div className="inventory-product-main">
            <ProductImage
              src={product.image}
              size={88}
              className="inventory-product-image"
              fallback="商品"
            />

            <div className="inventory-product-info">
              <div className="inventory-product-name-row">
                <h2 className="inventory-product-name">
                  {product.name}
                </h2>

                {productStatus}
              </div>

              <div className="inventory-product-meta">
                <span>编号：{product.id}</span>
                <span>分类：{product.category || '暂未分类'}</span>
              </div>
            </div>
          </div>

          <div className="inventory-product-stats">
            <div className="inventory-product-stat">
              <span>当前库存</span>

              <strong>
                {currentStock}
              </strong>
            </div>

            <div className="inventory-product-stat">
              <span>库存状态</span>

              <Tag color={stockStatus.color}>
                {stockStatus.text}
              </Tag>
            </div>

            <div className="inventory-product-stat">
              <span>更新时间</span>

              <strong className="inventory-product-stat-time">
                {formatDateTime(
                  product.updatedAt || product.updateTime,
                )}
              </strong>
            </div>
          </div>
        </Card>

        <Card className="inventory-adjust-card" bordered={false}>
          <Form
            form={form}
            layout="vertical"
            initialValues={{
              adjustmentType: 'increase',
              quantity: 1,
              reason: '',
            }}
            onFinish={handleFinish}
          >
            <Form.Item
              label="调整方式"
              name="adjustmentType"
              rules={[
                {
                  required: true,
                  message: '请选择库存调整方式',
                },
              ]}
            >
              <Segmented
                block
                size="large"
                options={adjustmentOptions}
              />
            </Form.Item>

            <Form.Item
              label={
                adjustmentType === 'set'
                  ? '设置后的库存'
                  : '调整数量'
              }
              name="quantity"
              rules={[
                {
                  required: true,
                  message: '请输入库存数量',
                },
                {
                  validator(_, value) {
                    if (
                      value === undefined ||
                      value === null
                    ) {
                      return Promise.reject(
                        new Error('请输入库存数量'),
                      )
                    }

                    if (
                      adjustmentType === 'set' &&
                      Number(value) >= 0
                    ) {
                      return Promise.resolve()
                    }

                    if (
                      adjustmentType !== 'set' &&
                      Number(value) > 0
                    ) {
                      return Promise.resolve()
                    }

                    return Promise.reject(
                      new Error(
                        adjustmentType === 'set'
                          ? '库存不能小于 0'
                          : '调整数量必须大于 0',
                      ),
                    )
                  },
                },
              ]}
            >
              <InputNumber
                size="large"
                min={adjustmentType === 'set' ? 0 : 1}
                precision={0}
                placeholder="请输入数量"
                className="inventory-adjust-input"
              />
            </Form.Item>

            <div
              className={[
                'inventory-flow',
                `inventory-flow-${adjustmentType}`,
                isInvalidStock ? 'inventory-flow-error' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <div className="inventory-flow-block">
                <span className="inventory-flow-label">
                  当前库存
                </span>

                <strong>{currentStock}</strong>
              </div>

              <span className="inventory-flow-arrow">→</span>

              <div className="inventory-flow-block">
                <span className="inventory-flow-label">
                  {adjustmentType === 'set'
                    ? '目标库存'
                    : '调整数量'}
                </span>

                <strong>{changeText}</strong>
              </div>

              <span className="inventory-flow-arrow">→</span>

              <div className="inventory-flow-block inventory-flow-result">
                <span className="inventory-flow-label">
                  调整后库存
                </span>

                <strong>{nextStock}</strong>
              </div>
            </div>

            {isInvalidStock && (
              <Alert
                type="error"
                showIcon
                message="库存数量不足"
                description={`当前库存只有 ${currentStock}，不能减少 ${quantity}。`}
                className="inventory-adjust-alert"
              />
            )}

            <Form.Item
              label="调整原因"
              name="reason"
              rules={[
                {
                  required: true,
                  message: '请填写库存调整原因',
                },
                {
                  max: 100,
                  message: '调整原因不能超过 100 个字符',
                },
              ]}
            >
              <Input.TextArea
                rows={4}
                maxLength={100}
                showCount
                placeholder="例如：采购入库、订单取消、盘点修正、商品损耗"
              />
            </Form.Item>

            <div className="inventory-edit-actions">
              <Space wrap>
                <Button
                  size="large"
                  onClick={() => navigate('/merchant/inventory')}
                >
                  取消
                </Button>

                <Button
                  size="large"
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  disabled={isInvalidStock}
                  loading={submitting}
                >
                  保存库存调整
                </Button>
              </Space>
            </div>
          </Form>
        </Card>
      </div>
    </div>
  )
}

export default InventoryEdit

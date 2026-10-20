import { useEffect, useState } from 'react'
import { ArrowLeftOutlined, SaveOutlined } from '@ant-design/icons'
import {
  App as AntdApp,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Radio,
  Result,
  Row,
  Select,
  Skeleton,
  Space,
} from 'antd'
import { useNavigate, useParams } from 'react-router'

import {
  getProductById,
  updateProduct,
} from '../../api/productApi'
import './ProductList.css'
import './ProductAdd.css'

const categoryOptions = [
  { label: '苹果', value: '苹果' },
  { label: '葡萄', value: '葡萄' },
  { label: '蓝莓', value: '蓝莓' },
  { label: '橙子', value: '橙子' },
  { label: '草莓', value: '草莓' },
  { label: '芒果', value: '芒果' },
  { label: '其他水果', value: '其他水果' },
]

function ProductEdit() {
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

        if (cancelled) {
          return
        }

        if (!productDetail) {
          setProduct(null)
          return
        }

        setProduct(productDetail)

        form.setFieldsValue({
          name: productDetail.name,
          category: productDetail.category,
          subtitle: productDetail.subtitle,
          price: productDetail.price,
          originalPrice: productDetail.originalPrice,
          stock: productDetail.stock,
          description: productDetail.description,
          status: productDetail.status,
        })
      } catch (error) {
        console.error('加载商品详情失败：', error)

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
  }, [form, id])

  const handleFinish = async (values) => {
    try {
      setSubmitting(true)

      await updateProduct(id, {
        name: values.name,
        category: values.category,
        subtitle: values.subtitle,
        image: product?.image || '',
        price: values.price,
        originalPrice: values.originalPrice,
        stock: values.stock,
        description: values.description,
        status: values.status,
      })

      messageApi.success('商品修改成功')

      setTimeout(() => {
        navigate('/merchant/products')
      }, 500)
    } catch (error) {
      console.error('保存商品失败：', error)
      messageApi.error(
        error.message || '商品修改失败，请稍后重试',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="product-page">
        <Card className="product-form-card">
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="product-page">
        <Card className="product-form-card">
          <Result
            status="error"
            title="商品详情加载失败"
            subTitle="请稍后重试，或者返回商品列表。"
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/products')}
              >
                返回商品列表
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="product-page">
        <Card className="product-form-card">
          <Result
            status="404"
            title="没有找到该商品"
            subTitle={`商品编号 ${id} 不存在，无法进行编辑。`}
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/products')}
              >
                返回商品列表
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  return (
    <div className="product-page">
      <header className="product-page-header">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/merchant/products')}
        >
          返回商品列表
        </Button>
      </header>

      <div className="product-add-content">
        <Form
          form={form}
          layout="vertical"
          className="product-form"
          scrollToFirstError
          onFinish={handleFinish}
        >
          <Card className="product-form-card" title="基本信息">
            <Row gutter={24}>
              <Col xs={24} lg={12}>
                <Form.Item
                  label="商品名称"
                  name="name"
                  rules={[
                    {
                      required: true,
                      message: '请输入商品名称',
                    },
                    {
                      max: 50,
                      message: '商品名称不能超过 50 个字符',
                    },
                  ]}
                >
                  <Input
                    allowClear
                    maxLength={50}
                    placeholder="请输入商品名称"
                    showCount
                  />
                </Form.Item>
              </Col>

              <Col xs={24} lg={12}>
                <Form.Item
                  label="商品分类"
                  name="category"
                  rules={[
                    {
                      required: true,
                      message: '请选择商品分类',
                    },
                  ]}
                >
                  <Select
                    allowClear
                    options={categoryOptions}
                    placeholder="请选择商品分类"
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="商品副标题"
              name="subtitle"
              rules={[
                {
                  max: 80,
                  message: '商品副标题不能超过 80 个字符',
                },
              ]}
            >
              <Input
                allowClear
                maxLength={80}
                placeholder="例如：现摘现发，脆甜多汁"
                showCount
              />
            </Form.Item>
          </Card>

          <Card className="product-form-card" title="销售与库存">
            <Row gutter={24}>
              <Col xs={24} md={12}>
                <Form.Item
                  label="销售价格（元/斤）"
                  name="price"
                  rules={[
                    {
                      required: true,
                      message: '请输入销售价格',
                    },
                  ]}
                >
                  <InputNumber
                    min={0.01}
                    precision={2}
                    prefix="¥"
                    placeholder="请输入销售价格"
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label="商品原价（元/斤）"
                  name="originalPrice"
                  rules={[
                    {
                      required: true,
                      message: '请输入商品原价',
                    },
                  ]}
                >
                  <InputNumber
                    min={0.01}
                    precision={2}
                    prefix="¥"
                    placeholder="请输入商品原价"
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={24}>
              <Col xs={24} md={12}>
                <Form.Item
                  label="库存数量（斤）"
                  name="stock"
                  rules={[
                    {
                      required: true,
                      message: '请输入库存数量',
                    },
                  ]}
                >
                  <InputNumber
                    min={0}
                    precision={0}
                    placeholder="请输入库存数量"
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </Col>

            </Row>
          </Card>

          <Card className="product-form-card" title="商品介绍">
            <Form.Item
              label="商品介绍"
              name="description"
              rules={[
                {
                  required: true,
                  message: '请输入商品介绍',
                },
                {
                  max: 500,
                  message: '商品介绍不能超过 500 个字符',
                },
              ]}
            >
              <Input.TextArea
                maxLength={500}
                placeholder="请输入商品介绍"
                rows={5}
                showCount
              />
            </Form.Item>
          </Card>

          <Card className="product-form-card" title="上架设置">
            <Form.Item
              label="商品状态"
              name="status"
              rules={[
                {
                  required: true,
                  message: '请选择商品状态',
                },
              ]}
            >
              <Radio.Group>
                <Radio value="onSale">已上架</Radio>
                <Radio value="offSale">已下架</Radio>
              </Radio.Group>
            </Form.Item>
          </Card>

          <div className="product-form-actions">
            <Space wrap>
              <Button onClick={() => navigate('/merchant/products')}>
                取消
              </Button>

              <Button
                type="primary"
                htmlType="submit"
                icon={<SaveOutlined />}
                loading={submitting}
              >
                保存修改
              </Button>
            </Space>
          </div>
        </Form>
      </div>
    </div>
  )
}

export default ProductEdit

import { useRef } from 'react'
import {
  ArrowLeftOutlined,
  PlusOutlined,
  SaveOutlined,
} from '@ant-design/icons'
import {
  App as AntdApp,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Radio,
  Row,
  Select,
  Space,
  Upload,
} from 'antd'
import { useNavigate } from 'react-router'
import {
  addProduct,
  uploadProductImage,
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

function getUploadFileList(event) {
  if (Array.isArray(event)) {
    return event
  }

  return event?.fileList
}

function ProductAdd() {
  const [form] = Form.useForm()
  const { message: messageApi } = AntdApp.useApp()
  const navigate = useNavigate()
  const submitActionRef = useRef('back')

  const handleSubmit = (action) => {
    submitActionRef.current = action
    form.submit()
  }

  const handleFinish = async (values) => {
    try {
      let image = values.images?.[0]?.thumbUrl || '🍎'
      const uploadFile = values.images?.[0]?.originFileObj

      if (uploadFile) {
        // 上传失败就必须让整个保存失败。原来这里 catch 住异常后回落到 thumbUrl，
        // 而 thumbUrl 是浏览器给的 blob: 临时地址 —— 存进 product.image 之后，
        // 刷新页面就是一张破图，且库里的值再也无法还原成真实图片。
        const uploadedUrl = await uploadProductImage(uploadFile)

        if (!uploadedUrl) {
          throw new Error('图片上传失败，请重试')
        }

        image = uploadedUrl
      }

      const product = {
        name: values.name,
        category: values.category,
        subtitle: values.subtitle,
        image,
        price: values.price,
        originalPrice: values.originalPrice,
        stock: values.stock,
        origin: values.origin,
        shippingPlace: values.shippingPlace,
        shelfLife: values.shelfLife,
        storageMethod: values.storageMethod,
        description: values.description,
        status: values.status,
      }

      await addProduct(product)

      messageApi.success('商品信息保存成功')

      if (submitActionRef.current === 'continue') {
        form.resetFields()

        form.setFieldsValue({
          stock: 0,
          status: 'onSale',
        })

        return
      }

      navigate('/merchant/products')
    } catch (error) {
      console.error('保存商品失败：', error)
      messageApi.error(
        error.message || '商品信息保存失败，请稍后重试',
      )
    }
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
          className="product-form"
          layout="vertical"
          initialValues={{
            stock: 0,
            status: 'onSale',
          }}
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
                    placeholder="例如：红富士苹果"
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

            <Form.Item
              label="商品图片"
              name="images"
              valuePropName="fileList"
              getValueFromEvent={getUploadFileList}
              rules={[
                {
                  required: true,
                  message: '请上传商品图片',
                },
              ]}
            >
              <Upload
                accept="image/*"
                beforeUpload={() => false}
                listType="picture-card"
                maxCount={1}
              >
                <button className="product-upload-button" type="button">
                  <PlusOutlined />
                  <span>上传图片</span>
                </button>
              </Upload>
            </Form.Item>
          </Card>

          <Card className="product-form-card" title="销售与库存">
            <Row gutter={24}>
              <Col xs={24} md={12} lg={8}>
                <Form.Item
                  label="销售价格"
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
                    placeholder="0.00"
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12} lg={8}>
                <Form.Item
                  label="商品原价"
                  name="originalPrice"
                  dependencies={['price']}
                  rules={[
                    {
                      required: true,
                      message: '请输入商品原价',
                    },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        const price = getFieldValue('price')

                        if (
                          value === undefined ||
                          price === undefined ||
                          value >= price
                        ) {
                          return Promise.resolve()
                        }

                        return Promise.reject(
                          new Error('商品原价不能低于销售价格')
                        )
                      },
                    }),
                  ]}
                >
                  <InputNumber
                    min={0.01}
                    precision={2}
                    prefix="¥"
                    placeholder="0.00"
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12} lg={8}>
                <Form.Item
                  label="库存数量"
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
                    placeholder="请输入库存"
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </Col>
            </Row>

          </Card>

          <Card className="product-form-card" title="商品属性">
            <Row gutter={24}>
              <Col xs={24} md={12}>
                <Form.Item label="商品产地" name="origin">
                  <Input allowClear placeholder="例如：山东烟台" />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item label="发货地点" name="shippingPlace">
                  <Input allowClear placeholder="例如：山东省烟台市" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={24}>
              <Col xs={24} md={12}>
                <Form.Item label="保质期" name="shelfLife">
                  <Input allowClear placeholder="例如：常温 7 天" />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item label="保存方式" name="storageMethod">
                  <Input allowClear placeholder="例如：阴凉处保存或冷藏" />
                </Form.Item>
              </Col>
            </Row>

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
                placeholder="请输入商品特点、口感、包装和适用场景"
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
                <Radio value="onSale">立即上架</Radio>
                <Radio value="offSale">暂不上架</Radio>
              </Radio.Group>
            </Form.Item>
          </Card>

          <div className="product-form-actions">
            <Space wrap>
              <Button onClick={() => navigate('/merchant/products')}>
                取消
              </Button>

              <Button onClick={() => handleSubmit('continue')}>
                保存并继续新增
              </Button>

              <Button
                type="primary"
                icon={<SaveOutlined />}
                onClick={() => handleSubmit('back')}
              >
                保存商品
              </Button>
            </Space>
          </div>
        </Form>
      </div>
    </div>
  )
}

export default ProductAdd

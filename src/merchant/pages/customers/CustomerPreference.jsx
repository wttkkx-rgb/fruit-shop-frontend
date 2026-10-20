import { useEffect, useState } from 'react'
import {
  ArrowLeftOutlined,
  SaveOutlined,
  TagsOutlined,
} from '@ant-design/icons'
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Col,
  Form,
  Input,
  Result,
  Row,
  Select,
  Skeleton,
  Space,
} from 'antd'
import { useNavigate, useParams } from 'react-router'

import {
  getCustomerById,
  updateCustomerProfile,
} from '../../api/customerApi'
import './CustomerList.css'
import './CustomerPreference.css'

const memberLevelOptions = [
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
    label: '正常',
    value: 'active',
  },
  {
    label: '停用',
    value: 'inactive',
  },
]

const preferredCategoryOptions = [
  {
    label: '苹果',
    value: '苹果',
  },
  {
    label: '葡萄',
    value: '葡萄',
  },
  {
    label: '蓝莓',
    value: '蓝莓',
  },
  {
    label: '柑橘',
    value: '柑橘',
  },
  {
    label: '草莓',
    value: '草莓',
  },
  {
    label: '芒果',
    value: '芒果',
  },
  {
    label: '西瓜',
    value: '西瓜',
  },
  {
    label: '桃子',
    value: '桃子',
  },
  {
    label: '梨',
    value: '梨',
  },
  {
    label: '礼盒',
    value: '礼盒',
  },
]

function normalizeStringList(list) {
  if (!Array.isArray(list)) {
    return []
  }

  return [
    ...new Set(
      list
        .map((item) => String(item || '').trim())
        .filter(Boolean)
    ),
  ]
}

function CustomerPreference() {
  const [form] = Form.useForm()
  // 提示条用根级 App 提供的实例，页面被 navigate 卸载后仍能显示
  const { message: messageApi } = AntdApp.useApp()

  const navigate = useNavigate()
  const { id } = useParams()

  const [customer, setCustomer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadCustomer() {
      try {
        setLoading(true)
        setLoadError(false)

        const customerDetail = await getCustomerById(id)

        if (cancelled) {
          return
        }

        setCustomer(customerDetail)

        if (customerDetail) {
          form.setFieldsValue({
            memberLevel: customerDetail.memberLevel,
            status: customerDetail.status,
            tags: customerDetail.tags || [],
            preferredCategories: customerDetail.preferredCategories || [],
            remark: customerDetail.remark || '',
          })
        }
      } catch (error) {
        console.error('加载客户资料失败：', error)

        if (!cancelled) {
          setLoadError(true)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadCustomer()

    return () => {
      cancelled = true
    }
  }, [form, id])

  const handleSave = async (values) => {
    try {
      setSubmitting(true)

      const updatedCustomer = await updateCustomerProfile(id, {
        memberLevel: values.memberLevel,
        status: values.status,
        tags: normalizeStringList(values.tags),
        preferredCategories: normalizeStringList(values.preferredCategories),
        remark: values.remark?.trim() || '',
      })

      if (!updatedCustomer) {
        messageApi.error('保存失败，没有找到该客户')
        return
      }

      setCustomer(updatedCustomer)
      messageApi.success('客户资料保存成功')

      navigate(`/merchant/customers/${updatedCustomer.id}`)
    } catch (error) {
      console.error('保存客户资料失败：', error)
      messageApi.error(
        error?.message || '保存失败，请稍后重试',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = () => {
    navigate(`/merchant/customers/${id}`)
  }

  if (loading) {
    return (
      <div className="customer-page">
        <Card className="customer-preference-card">
          <Skeleton active avatar paragraph={{ rows: 10 }} />
        </Card>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="customer-page">
        <Card className="customer-preference-card">
          <Result
            status="error"
            title="客户资料加载失败"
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
        <Card className="customer-preference-card">
          <Result
            status="404"
            title="没有找到该客户"
            subTitle={`客户 ID ${id} 不存在，无法编辑资料。`}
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

  return (
    <div className="customer-page">
      <header className="customer-page-header">
        <Button icon={<ArrowLeftOutlined />} onClick={handleCancel}>
          返回客户详情
        </Button>
      </header>

      <div className="customer-preference-content">
        <Card
          className="customer-preference-card"
          title="会员与客户状态"
        >
          <Alert
            type="info"
            showIcon
            message="客户等级和标签目前由商家手动维护，连接后端后可根据消费数据自动计算。"
            className="customer-preference-alert"
          />

          <Form form={form} layout="vertical" onFinish={handleSave}>
            <Row gutter={24}>
              <Col xs={24} md={12}>
                <Form.Item
                  label="会员等级"
                  name="memberLevel"
                  rules={[
                    {
                      required: true,
                      message: '请选择会员等级',
                    },
                  ]}
                >
                  <Select
                    options={memberLevelOptions}
                    placeholder="请选择会员等级"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label="客户状态"
                  name="status"
                  rules={[
                    {
                      required: true,
                      message: '请选择客户状态',
                    },
                  ]}
                >
                  <Select
                    options={customerStatusOptions}
                    placeholder="请选择客户状态"
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="客户标签"
              name="tags"
              extra="可以选择已有标签，也可以输入新标签后按回车添加。"
              rules={[
                {
                  validator: (_, value) => {
                    const tags = normalizeStringList(value)

                    if (tags.length > 10) {
                      return Promise.reject(
                        new Error('客户标签最多添加 10 个')
                      )
                    }

                    const hasLongTag = tags.some((tag) => tag.length > 12)

                    if (hasLongTag) {
                      return Promise.reject(
                        new Error('单个客户标签不能超过 12 个字符')
                      )
                    }

                    return Promise.resolve()
                  },
                },
              ]}
            >
              <Select
                mode="tags"
                tokenSeparators={[',', '，']}
                maxTagCount="responsive"
                placeholder="例如：高复购、高客单价、售后客户"
                suffixIcon={<TagsOutlined />}
                options={[
                  {
                    label: '高复购',
                    value: '高复购',
                  },
                  {
                    label: '新客户',
                    value: '新客户',
                  },
                  {
                    label: '高消费',
                    value: '高消费',
                  },
                  {
                    label: '核心客户',
                    value: '核心客户',
                  },
                  {
                    label: '精品水果',
                    value: '精品水果',
                  },
                  {
                    label: '售后客户',
                    value: '售后客户',
                  },
                  {
                    label: '价格敏感',
                    value: '价格敏感',
                  },
                ]}
              />
            </Form.Item>

            <Form.Item
              label="购买偏好"
              name="preferredCategories"
              extra="用于商品推荐、营销活动和 AI 客户分析。"
              rules={[
                {
                  validator: (_, value) => {
                    const categories = normalizeStringList(value)

                    if (categories.length > 8) {
                      return Promise.reject(
                        new Error('购买偏好最多选择 8 个分类')
                      )
                    }

                    return Promise.resolve()
                  },
                },
              ]}
            >
              <Select
                mode="tags"
                allowClear
                tokenSeparators={[',', '，']}
                maxTagCount="responsive"
                options={preferredCategoryOptions}
                placeholder="请选择或输入客户偏好的商品分类"
              />
            </Form.Item>

            <Form.Item
              label="客户备注"
              name="remark"
              rules={[
                {
                  max: 500,
                  message: '客户备注不能超过 500 个字符',
                },
              ]}
            >
              <Input.TextArea
                rows={6}
                maxLength={500}
                showCount
                placeholder="填写客户购买习惯、服务注意事项或其他信息"
              />
            </Form.Item>

            <div className="customer-preference-actions">
              <Space wrap>
                <Button onClick={handleCancel}>取消</Button>

                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  loading={submitting}
                >
                  保存客户资料
                </Button>
              </Space>
            </div>
          </Form>
        </Card>
      </div>
    </div>
  )
}

export default CustomerPreference

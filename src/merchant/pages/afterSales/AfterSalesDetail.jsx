import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  FileDoneOutlined,
  SyncOutlined,
} from '@ant-design/icons'
import {
  App as AntdApp,
  Avatar,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Form,
  Image,
  Input,
  Modal,
  Result,
  Row,
  Skeleton,
  Space,
  Tag,
  Timeline,
} from 'antd'
import { useNavigate, useParams } from 'react-router'

import {
  getAfterSalesById,
  updateAfterSalesStatus,
} from '../../api/afterSalesApi'
import './AfterSalesList.css'
import './AfterSalesDetail.css'
import { isImageAddress } from '../../utils/imageAddress'
import { formatDateTime } from '../../utils/dateTime'

const typeConfig = {
  refundOnly: {
    text: '仅退款',
    color: 'blue',
  },
  returnRefund: {
    text: '退货退款',
    color: 'purple',
  },
  replacement: {
    text: '换货补发',
    color: 'cyan',
  },
}

const statusConfig = {
  pending: {
    text: '待处理',
    color: 'orange',
  },
  processing: {
    text: '处理中',
    color: 'processing',
  },
  approved: {
    text: '已通过',
    color: 'blue',
  },
  completed: {
    text: '已完成',
    color: 'green',
  },
  rejected: {
    text: '已拒绝',
    color: 'red',
  },
}

const actionConfig = {
  processing: {
    title: '开始处理',
    description: '确认开始处理这笔售后申请。',
    status: 'processing',
    buttonText: '开始处理',
    buttonType: 'primary',
    icon: <SyncOutlined />,
    remarkRequired: false,
  },
  approved: {
    title: '同意售后申请',
    description: '确认同意客户的售后申请。',
    status: 'approved',
    buttonText: '同意申请',
    buttonType: 'primary',
    icon: <CheckCircleOutlined />,
    remarkRequired: false,
  },
  rejected: {
    title: '拒绝售后申请',
    description: '拒绝申请时需要填写明确的拒绝原因。',
    status: 'rejected',
    buttonText: '拒绝申请',
    buttonType: 'primary',
    danger: true,
    icon: <CloseCircleOutlined />,
    remarkRequired: true,
  },
  completed: {
    title: '完成售后处理',
    description: '确认退款、退货或补发等处理已经完成。',
    status: 'completed',
    buttonText: '标记完成',
    buttonType: 'primary',
    icon: <FileDoneOutlined />,
    remarkRequired: false,
  },
}

function getTypeTag(type) {
  const config = typeConfig[type] || {
    text: '未知类型',
    color: 'default',
  }

  return <Tag color={config.color}>{config.text}</Tag>
}

function getStatusTag(status) {
  const config = statusConfig[status] || {
    text: '未知状态',
    color: 'default',
  }

  return <Tag color={config.color}>{config.text}</Tag>
}

function getAvailableActions(status) {
  if (status === 'pending') {
    return ['processing', 'approved', 'rejected']
  }

  if (status === 'processing') {
    return ['approved', 'rejected']
  }

  if (status === 'approved') {
    return ['completed']
  }

  return []
}

function AfterSalesDetail() {
  const navigate = useNavigate()
  const { id } = useParams()

  const [actionForm] = Form.useForm()
  const { message: messageApi } = AntdApp.useApp()

  const [afterSalesItem, setAfterSalesItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [currentAction, setCurrentAction] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function loadAfterSalesDetail() {
      try {
        setLoading(true)
        setLoadError(false)

        const detail = await getAfterSalesById(id)

        if (!cancelled) {
          setAfterSalesItem(detail)
        }
      } catch (error) {
        console.error('加载售后详情失败：', error)

        if (!cancelled) {
          setLoadError(true)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadAfterSalesDetail()

    return () => {
      cancelled = true
    }
  }, [id])

  const availableActions = useMemo(() => {
    if (!afterSalesItem) {
      return []
    }

    return getAvailableActions(afterSalesItem.status)
  }, [afterSalesItem])

  const openActionModal = (actionName) => {
    const nextAction = actionConfig[actionName]

    if (!nextAction) {
      return
    }

    setCurrentAction(nextAction)

    actionForm.resetFields()

    actionForm.setFieldsValue({
      merchantRemark: '',
    })
  }

  const closeActionModal = () => {
    if (submitting) {
      return
    }

    setCurrentAction(null)
    actionForm.resetFields()
  }

  const handleConfirmAction = async () => {
    if (!currentAction || !afterSalesItem) {
      return
    }

    try {
      const values = await actionForm.validateFields()

      setSubmitting(true)

      const updatedItem = await updateAfterSalesStatus(afterSalesItem.id, {
        status: currentAction.status,
        actionTitle: currentAction.title,
        merchantRemark: values.merchantRemark || '',
      })

      if (!updatedItem) {
        messageApi.error('处理失败，没有找到该售后申请')
        return
      }

      setAfterSalesItem(updatedItem)
      setCurrentAction(null)
      actionForm.resetFields()

      messageApi.success(`${currentAction.title}成功`)
    } catch (error) {
      if (error?.errorFields) {
        return
      }

      console.error('处理售后申请失败：', error)
      messageApi.error(
        error?.message || '售后处理失败，请稍后重试',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="after-sales-page">
        <Card className="after-sales-detail-card">
          <Skeleton active paragraph={{ rows: 10 }} />
        </Card>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="after-sales-page">
        <Card className="after-sales-detail-card">
          <Result
            status="error"
            title="售后详情加载失败"
            subTitle="请稍后重试，或者返回售后管理页面。"
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/after-sales')}
              >
                返回售后管理
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  if (!afterSalesItem) {
    return (
      <div className="after-sales-page">
        <Card className="after-sales-detail-card">
          <Result
            status="404"
            title="没有找到该售后申请"
            subTitle={`售后申请 ID ${id} 不存在，或者已经被移除。`}
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/after-sales')}
              >
                返回售后管理
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  const product = afterSalesItem.product || {}
  const hasProductImage = isImageAddress(product.image)

  const basicInformation = [
    {
      key: 'afterSalesNo',
      label: '售后编号',
      children: afterSalesItem.afterSalesNo,
    },
    {
      key: 'orderNo',
      label: '关联订单',
      children: (
        <Button
          type="link"
          className="after-sales-order-link"
          onClick={() => navigate(`/merchant/orders/${afterSalesItem.orderId}`)}
        >
          {afterSalesItem.orderNo}
        </Button>
      ),
    },
    {
      key: 'type',
      label: '售后类型',
      children: getTypeTag(afterSalesItem.afterSalesType),
    },
    {
      key: 'status',
      label: '处理状态',
      children: getStatusTag(afterSalesItem.status),
    },
    {
      key: 'createdAt',
      label: '申请时间',
      children: formatDateTime(afterSalesItem.createdAt),
    },
    {
      key: 'updatedAt',
      label: '更新时间',
      children: formatDateTime(afterSalesItem.updatedAt),
    },
  ]

  const customerInformation = [
    {
      key: 'customerName',
      label: '客户姓名',
      children: afterSalesItem.customerName,
    },
    {
      key: 'customerPhone',
      label: '联系电话',
      children: afterSalesItem.customerPhone,
    },
  ]

  const requestInformation = [
    {
      key: 'reason',
      label: '申请原因',
      children: afterSalesItem.reason,
      span: 2,
    },
    {
      key: 'refundAmount',
      label: '申请退款金额',
      children: (
        <strong className="after-sales-detail-amount">
          ¥{Number(afterSalesItem.refundAmount || 0).toFixed(2)}
        </strong>
      ),
    },
    {
      key: 'merchantRemark',
      label: '商家处理备注',
      children: afterSalesItem.merchantRemark || '暂未填写',
    },
  ]

  const processingTimeline = [
    {
      color: 'blue',
      children: (
        <div className="after-sales-timeline-item">
          <strong>客户提交售后申请</strong>
          <span>{afterSalesItem.reason}</span>
          <time>{afterSalesItem.createdAt}</time>
        </div>
      ),
    },
    ...(afterSalesItem.processingTimeline || []).map((item) => ({
      color:
        item.status === 'rejected'
          ? 'red'
          : item.status === 'completed'
            ? 'green'
            : 'blue',
      children: (
        <div className="after-sales-timeline-item">
          <strong>{item.title}</strong>

          {item.remark && <span>{item.remark}</span>}

          <time>
            {item.operator} · {item.time}
          </time>
        </div>
      ),
    })),
  ]

  return (
    <div className="after-sales-page">
      <header className="after-sales-page-header">
        <Space wrap>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/merchant/after-sales')}
          >
            返回售后管理
          </Button>

          {availableActions.map((actionName) => {
            const action = actionConfig[actionName]

            return (
              <Button
                key={actionName}
                type={action.buttonType}
                danger={action.danger}
                icon={action.icon}
                onClick={() => openActionModal(actionName)}
              >
                {action.buttonText}
              </Button>
            )
          })}
        </Space>
      </header>

      <div className="after-sales-detail-content">
        <Card
          className="after-sales-detail-card"
          title="售后申请信息"
          extra={getStatusTag(afterSalesItem.status)}
        >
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

        <Row gutter={[24, 24]}>
          <Col xs={24} lg={12}>
            <Card className="after-sales-detail-card" title="客户信息">
              <Descriptions
                bordered
                column={1}
                items={customerInformation}
              />
            </Card>
          </Col>

          <Col xs={24} lg={12}>
            <Card className="after-sales-detail-card" title="商品信息">
              <div className="after-sales-detail-product">
                <Avatar
                  shape="square"
                  size={72}
                  className="after-sales-detail-product-image"
                  src={hasProductImage ? product.image : undefined}
                >
                  {!hasProductImage && (product.image || '商品')}
                </Avatar>

                <div className="after-sales-detail-product-content">
                  <strong>{product.name || '未知商品'}</strong>

                  <span>规格：{product.spec || '暂未设置'}</span>

                  <span>数量：{product.quantity || 0} 件</span>

                  <span>单价：¥{Number(product.price || 0).toFixed(2)}</span>
                </div>
              </div>
            </Card>
          </Col>
        </Row>

        <Card className="after-sales-detail-card" title="申请说明">
          <Descriptions
            bordered
            column={{
              xs: 1,
              sm: 2,
            }}
            items={requestInformation}
          />
        </Card>

        <Card className="after-sales-detail-card" title="客户凭证">
          {afterSalesItem.evidenceImages?.length > 0 ? (
            <Image.PreviewGroup>
              <div className="after-sales-evidence-list">
                {afterSalesItem.evidenceImages.map((image, index) => (
                  <Image
                    key={`${image}-${index}`}
                    width={120}
                    height={120}
                    src={image}
                    className="after-sales-evidence-image"
                    fallback=""
                  />
                ))}
              </div>
            </Image.PreviewGroup>
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="客户未上传图片凭证"
            />
          )}
        </Card>

        <Card className="after-sales-detail-card" title="处理记录">
          <Timeline items={processingTimeline} />
        </Card>
      </div>

      <Modal
        open={Boolean(currentAction)}
        title={currentAction?.title}
        okText="确认"
        cancelText="取消"
        confirmLoading={submitting}
        okButtonProps={{
          danger: currentAction?.danger,
        }}
        mask={{ closable: !submitting }}
        closable={!submitting}
        onOk={handleConfirmAction}
        onCancel={closeActionModal}
      >
        <p className="after-sales-action-description">
          {currentAction?.description}
        </p>

        <Form form={actionForm} layout="vertical">
          <Form.Item
            label="处理备注"
            name="merchantRemark"
            rules={[
              {
                required: currentAction?.remarkRequired || false,
                message: '请填写处理备注',
              },
              {
                max: 300,
                message: '处理备注不能超过 300 个字符',
              },
            ]}
          >
            <Input.TextArea
              rows={5}
              maxLength={300}
              showCount
              placeholder={
                currentAction?.remarkRequired
                  ? '请填写具体处理原因'
                  : '可填写退款、退货、补发或其他处理说明'
              }
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default AfterSalesDetail

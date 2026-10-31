import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  EyeOutlined,
  HistoryOutlined,
  MessageOutlined,
  RobotOutlined,
  SearchOutlined,
  SendOutlined,
  UserOutlined,
} from '@ant-design/icons'
import {
  App as AntdApp,
  Avatar,
  Button,
  Card,
  Col,
  Drawer,
  Input,
  Popconfirm,
  Row,
  Space,
  Statistic,
  Table,
  Tag,
} from 'antd'
import { useNavigate } from 'react-router'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import {
  activateAISession,
  deleteAISession,
  getAISessionById,
  getAISessionList,
} from '../../api/aiAssistantApi'
import { formatDateTime } from '../../utils/dateTime'
import './AIAssistant.css'
import './AIHistory.css'

function getUserMessageCount(session) {
  return (session.messages || []).filter(
    (item) => item.role === 'user',
  ).length
}

function getAssistantMessageCount(session) {
  return (session.messages || []).filter(
    (item) => item.role === 'assistant',
  ).length
}

function getLastMessage(session) {
  const messages = session.messages || []

  return messages[messages.length - 1] || null
}

function getMessagePreview(session) {
  const lastMessage = getLastMessage(session)
  const content = String(lastMessage?.content || '')
    .replace(/\s+/g, ' ')
    .trim()

  if (!content) {
    return '暂无会话内容'
  }

  return content.length > 55
    ? `${content.slice(0, 55)}…`
    : content
}

function AIHistory() {
  const navigate = useNavigate()
  const { message: messageApi } = AntdApp.useApp()

  const [sessionList, setSessionList] = useState([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [previewSession, setPreviewSession] =
    useState(null)
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function loadSessionList() {
      try {
        setLoading(true)

        const sessions = await getAISessionList()

        if (!cancelled) {
          setSessionList(sessions)
        }
      } catch (error) {
        console.error('加载 AI 历史记录失败：', error)

        if (!cancelled) {
          messageApi.error('AI 历史记录加载失败')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadSessionList()

    return () => {
      cancelled = true
    }
  }, [messageApi])

  const filteredSessionList = useMemo(() => {
    const normalizedKeyword = keyword
      .trim()
      .toLowerCase()

    if (!normalizedKeyword) {
      return sessionList
    }

    return sessionList.filter((session) => {
      const title = String(
        session.title || '',
      ).toLowerCase()

      const messageContent = (session.messages || [])
        .map((item) => item.content)
        .join(' ')
        .toLowerCase()

      return (
        title.includes(normalizedKeyword) ||
        messageContent.includes(normalizedKeyword)
      )
    })
  }, [keyword, sessionList])

  const statistics = useMemo(() => {
    const questionCount = sessionList.reduce(
      (total, session) =>
        total + getUserMessageCount(session),
      0,
    )

    const replyCount = sessionList.reduce(
      (total, session) =>
        total + getAssistantMessageCount(session),
      0,
    )

    const messageCount = sessionList.reduce(
      (total, session) =>
        total + (session.messages || []).length,
      0,
    )

    return {
      sessionCount: sessionList.length,
      questionCount,
      replyCount,
      messageCount,
    }
  }, [sessionList])

  const handleViewSession = async (session) => {
    try {
      const detail = await getAISessionById(session.id)

      if (!detail) {
        messageApi.error('没有找到该会话')
        return
      }

      setPreviewSession(detail)
    } catch (error) {
      console.error('读取 AI 会话失败：', error)
      messageApi.error(error?.message || '会话读取失败')
    }
  }

  const handleContinueSession = async (session) => {
    try {
      const activatedSession = await activateAISession(
        session.id,
      )

      if (!activatedSession) {
        messageApi.error('没有找到该会话')
        return
      }

      navigate('/merchant/ai-assistant')
    } catch (error) {
      console.error('恢复 AI 会话失败：', error)
      messageApi.error(error?.message || '恢复会话失败')
    }
  }

  const handleDeleteSession = async (session) => {
    try {
      setDeletingId(session.id)

      const nextSessions = await deleteAISession(
        session.id,
      )

      setSessionList(nextSessions)

      if (previewSession?.id === session.id) {
        setPreviewSession(null)
      }

      messageApi.success('历史会话已删除')
    } catch (error) {
      console.error('删除 AI 会话失败：', error)
      messageApi.error(error?.message || '删除会话失败')
    } finally {
      setDeletingId(null)
    }
  }

  const columns = [
    {
      title: '会话标题',
      dataIndex: 'title',
      key: 'title',
      width: 200,
      fixed: 'left',
      render: (title) => (
        <div className="ai-history-title">
          <Avatar
            size={36}
            icon={<RobotOutlined />}
            className="ai-history-avatar"
          />

          <strong>{title || '未命名会话'}</strong>
        </div>
      ),
    },
    {
      title: '最近内容',
      key: 'preview',
      width: 220,
      render: (_, session) => (
        <span className="ai-history-preview">
          {getMessagePreview(session)}
        </span>
      ),
    },
    {
      title: '提问次数',
      key: 'questionCount',
      width: 90,
      render: (_, session) => (
        <Tag color="blue">
          {getUserMessageCount(session)} 次
        </Tag>
      ),
    },
    {
      title: '消息数量',
      key: 'messageCount',
      width: 90,
      render: (_, session) =>
        `${(session.messages || []).length} 条`,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 150,
      render: (value) => formatDateTime(value),
    },
    {
      title: '最近更新',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: 150,
      render: (value) => formatDateTime(value),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right',
      render: (_, session) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleViewSession(session)}
          >
            查看
          </Button>

          <Button
            type="link"
            size="small"
            icon={<SendOutlined />}
            onClick={() =>
              handleContinueSession(session)
            }
          >
            继续对话
          </Button>

          <Popconfirm
            title="确认删除该会话？"
            description="删除后无法恢复。"
            okText="确认删除"
            cancelText="取消"
            okButtonProps={{
              danger: true,
            }}
            onConfirm={() =>
              handleDeleteSession(session)
            }
          >
            <Button
              type="link"
              danger
              size="small"
              icon={<DeleteOutlined />}
              loading={deletingId === session.id}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div className="ai-assistant-page">
      <header className="ai-assistant-page-header">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() =>
            navigate('/merchant/ai-assistant')
          }
        >
          返回 AI 助手
        </Button>
      </header>

      <Row gutter={[20, 20]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="ai-history-stat-card">
            <Statistic
              title="历史会话"
              value={statistics.sessionCount}
              suffix="个"
              prefix={<HistoryOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="ai-history-stat-card">
            <Statistic
              title="商家提问"
              value={statistics.questionCount}
              suffix="次"
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="ai-history-stat-card">
            <Statistic
              title="AI 回复"
              value={statistics.replyCount}
              suffix="次"
              prefix={<RobotOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="ai-history-stat-card">
            <Statistic
              title="全部消息"
              value={statistics.messageCount}
              suffix="条"
              prefix={<MessageOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card className="ai-history-filter-card">
        <Input
          allowClear
          value={keyword}
          prefix={<SearchOutlined />}
          placeholder="搜索会话标题或聊天内容"
          className="ai-history-search-input"
          onChange={(event) =>
            setKeyword(event.target.value)
          }
        />
      </Card>

      <Card
        className="ai-history-table-card"
        title="历史会话列表"
        extra={
          <span>
            共 {filteredSessionList.length} 个会话
          </span>
        }
      >
        <Table
          columns={columns}
          dataSource={filteredSessionList}
          loading={loading}
          rowKey="id"
          pagination={{
            pageSize: 8,
            showSizeChanger: false,
            showTotal: (total) => `共 ${total} 个会话`,
          }}
          scroll={{ x: 1050 }}
        />
      </Card>

      <Drawer
        open={Boolean(previewSession)}
        width={620}
        title={previewSession?.title || '会话详情'}
        onClose={() => setPreviewSession(null)}
        extra={
          previewSession && (
            <Button
              type="primary"
              icon={<SendOutlined />}
              onClick={() =>
                handleContinueSession(previewSession)
              }
            >
              继续对话
            </Button>
          )
        }
      >
        <div className="ai-history-drawer-meta">
          <span>
            创建时间：{previewSession?.createdAt}
          </span>

          <span>
            最近更新：{previewSession?.updatedAt}
          </span>
        </div>

        <div className="ai-history-message-list">
          {(previewSession?.messages || []).map(
            (item) => {
              const isAssistant =
                item.role === 'assistant'

              return (
                <div
                  key={item.id}
                  className={[
                    'ai-message-row',
                    isAssistant
                      ? 'ai-message-assistant'
                      : 'ai-message-user',
                  ].join(' ')}
                >
                  <Avatar
                    className="ai-message-avatar"
                    icon={
                      isAssistant ? (
                        <RobotOutlined />
                      ) : (
                        <UserOutlined />
                      )
                    }
                  />

                  <div className="ai-message-body">
                    <div className="ai-message-meta">
                      <strong>
                        {isAssistant
                          ? 'AI 经营助手'
                          : '商家'}
                      </strong>

                      <time>{formatDateTime(item.createdAt)}</time>
                    </div>

                    <div className="ai-message-bubble">
                      {isAssistant ? (
                        <div className="ai-message-markdown">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                          >
                            {item.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <div className="ai-message-text">
                          {item.content}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            },
          )}
        </div>
      </Drawer>
    </div>
  )
}

export default AIHistory

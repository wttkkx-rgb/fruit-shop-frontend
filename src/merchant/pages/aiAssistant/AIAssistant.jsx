import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  ClearOutlined,
  CopyOutlined,
  DeleteOutlined,
  HistoryOutlined,
  PlusOutlined,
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
  Empty,
  Input,
  Modal,
  Popconfirm,
  Row,
  Space,
  Table,
  Tag,
} from 'antd'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import {
  activateAISession,
  clearAIConversation,
  createAISession,
  deleteAISession,
  getAIConversation,
  getAISessionList,
  getAISuggestedPrompts,
  sendAIMessageStream,
} from '../../api/aiAssistantApi'
import {
  cancelAiAction,
  confirmAiAction,
} from '../../api/aiActionApi'
import './AIAssistant.css'

/**
 * 生成本地时间字符串，格式与后端返回的 createdAt 保持一致
 * （`yyyy-MM-ddTHH:mm:ss`，Jackson 对 LocalDateTime 的默认序列化格式）。
 *
 * 前端「乐观渲染」的用户消息需要立刻显示，此时还没有服务端时间戳，
 * 只能本地拼一个；等真实响应回来后整条消息会被替换掉。
 */
function formatLocalDateTime(date) {
  const pad = (value) => String(value).padStart(2, '0')

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  )
}

function AIAssistant() {
  const { message: messageApi } = AntdApp.useApp()
  const messagesEndRef = useRef(null)
  const messageListRef = useRef(null)
  // 乐观渲染消息的临时 ID 自增序号，避免同一毫秒内连发时 key 冲突
  const pendingSeqRef = useRef(0)
  // 进行中的流式请求控制器：组件卸载时中断，避免对已离开的页面继续 setState
  const streamAbortRef = useRef(null)

  const [suggestedPrompts, setSuggestedPrompts] =
    useState([])

  const [conversation, setConversation] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  // 流式回复是否还没吐出第一个字：为 true 时展示「正在分析经营数据……」，
  // 第一个增量到达后就交给占位气泡实时渲染，两个指示不并存
  const [waitingFirstToken, setWaitingFirstToken] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [creating, setCreating] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historySessions, setHistorySessions] =
    useState([])
  const [historyLoading, setHistoryLoading] =
    useState(false)
  const [historyKeyword, setHistoryKeyword] = useState('')
  const [historyDeletingId, setHistoryDeletingId] =
    useState(null)
  const [confirmingActionId, setConfirmingActionId] = useState(null)
  const [cancellingActionId, setCancellingActionId] = useState(null)

  // 组件卸载时中断进行中的流式请求，避免对已离开的页面继续渲染增量
  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadAssistantData() {
      try {
        setLoading(true)

        const [promptList, conversationMessages] =
          await Promise.all([
            getAISuggestedPrompts(),
            getAIConversation(),
          ])

        if (!cancelled) {
          setSuggestedPrompts(promptList)
          setConversation(conversationMessages)
        }
      } catch (error) {
        console.error('加载 AI 助手数据失败：', error)

        if (!cancelled) {
          messageApi.error('AI 助手数据加载失败')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadAssistantData()

    return () => {
      cancelled = true
    }
  }, [messageApi])

  useEffect(() => {
    // 只滚动消息列表容器，避免整个页面跟着滚到底部；
    // 进入页面或收到新消息时，都定位到最新对话
    const messageList = messageListRef.current

    if (!messageList) {
      return
    }

    const scrollToLatest = () => {
      messageList.scrollTo({
        top: messageList.scrollHeight,
        behavior: sending ? 'smooth' : 'auto',
      })
    }

    // 等布局渲染稳定后再滚动，确保首次进入时能看到最新消息
    const frame = requestAnimationFrame(scrollToLatest)
    const timer = setTimeout(scrollToLatest, 150)

    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    }
  }, [conversation, sending])

  const conversationCount = useMemo(() => {
    return conversation.filter(
      (item) => item.role === 'user',
    ).length
  }, [conversation])

  const handleSendMessage = async (presetContent) => {
    const content = String(
      presetContent ?? inputValue,
    ).trim()

    if (!content || sending) {
      return
    }

    // 乐观渲染：先把商家自己这条消息挂到列表上，让他立刻看到「我发出去的是什么」，
    // 再进入等待 AI 回复的状态。
    //
    // 之所以能这样做，是因为后端 sendMessage 是「三段式」：
    // 第一段短事务就已经把用户消息写库了，模型调用在事务之外进行。
    // 也就是说消息在服务端确实已经存在，前端只是把它提前显示出来，
    // 不存在「显示了但其实没发出去」的假象。
    pendingSeqRef.current += 1
    const pendingId = `pending-${pendingSeqRef.current}`
    const pendingMessage = {
      // 服务端 ID 形如 MSG…，不会与这个临时 ID 冲突
      id: pendingId,
      role: 'user',
      content,
      actionProposalId: null,
      createdAt: formatLocalDateTime(new Date()),
    }
    // AI 回复的占位气泡：增量到达时往里追加，done 后被服务端消息列表整体替换
    const assistantPlaceholderId = `pending-a-${pendingSeqRef.current}`
    const assistantPlaceholder = {
      id: assistantPlaceholderId,
      role: 'assistant',
      content: '',
      actionProposalId: null,
      createdAt: formatLocalDateTime(new Date()),
      streaming: true,
    }

    const abortController = new AbortController()
    streamAbortRef.current = abortController

    try {
      setSending(true)
      setWaitingFirstToken(true)
      setInputValue('')
      setConversation((prev) => [
        ...prev,
        pendingMessage,
        assistantPlaceholder,
      ])

      const { messages } = await sendAIMessageStream(content, {
        signal: abortController.signal,
        onDelta: (delta) => {
          setWaitingFirstToken(false)
          setConversation((prev) =>
            prev.map((item) =>
              item.id === assistantPlaceholderId
                ? { ...item, content: item.content + delta }
                : item,
            ),
          )
        },
      })

      // 用服务端返回的完整列表替换，两条临时消息随之被真实记录取代
      setConversation(messages)
    } catch (error) {
      if (error?.name === 'AbortError') {
        // 组件卸载触发的中断：不需要任何 UI 处理
        return
      }

      console.error('发送 AI 消息失败：', error)
      messageApi.error(
        error?.message || '消息发送失败，请稍后重试',
      )

      // 不能直接把乐观消息撤掉：用户消息在前端还没拿到响应时
      // 就已经在服务端落库了，贸然移除会与真实数据不一致。
      // 正确做法是重新拉一次真实列表来对齐。
      try {
        setConversation(await getAIConversation())
      } catch (syncError) {
        // 连同步都失败（例如后端已不可达）：撤掉乐观消息并把内容放回输入框，
        // 让商家可以直接重发，而不是以为已经发出去了。
        console.error('重新同步 AI 会话失败：', syncError)
        setConversation((prev) =>
          prev.filter(
            (item) =>
              item.id !== pendingId &&
              item.id !== assistantPlaceholderId,
          ),
        )

        if (!presetContent) {
          setInputValue(content)
        }
      }
    } finally {
      streamAbortRef.current = null
      setSending(false)
      setWaitingFirstToken(false)
    }
  }

  const handleClearConversation = async () => {
    try {
      setClearing(true)

      const initialConversation =
        await clearAIConversation()

      setConversation(initialConversation)
      messageApi.success('当前会话已清空')
    } catch (error) {
      console.error('清空 AI 会话失败：', error)
      messageApi.error(error?.message || '清空会话失败')
    } finally {
      setClearing(false)
    }
  }

  const handleCreateConversation = async () => {
    try {
      setCreating(true)

      const newSession = await createAISession()

      setConversation(newSession.messages)
      setInputValue('')

      messageApi.success('已新建 AI 会话')
    } catch (error) {
      console.error('新建 AI 会话失败：', error)
      messageApi.error(error?.message || '新建会话失败')
    } finally {
      setCreating(false)
    }
  }

  const loadHistorySessions = async () => {
    try {
      setHistoryLoading(true)

      const sessions = await getAISessionList()

      setHistorySessions(sessions)
    } catch (error) {
      console.error('加载会话历史失败：', error)
      messageApi.error('会话历史加载失败')
    } finally {
      setHistoryLoading(false)
    }
  }

  const openHistory = async () => {
    setHistoryOpen(true)

    await loadHistorySessions()
  }

  const handleContinueSession = async (session) => {
    try {
      const activatedSession =
        await activateAISession(session.id)

      if (!activatedSession) {
        messageApi.error('没有找到该会话')
        return
      }

      setConversation(activatedSession.messages || [])
      setInputValue('')
      setHistoryOpen(false)
      messageApi.success('已切换到该会话')
    } catch (error) {
      console.error('切换会话失败：', error)
      messageApi.error(error?.message || '切换会话失败')
    }
  }

  const handleDeleteSession = async (session) => {
    try {
      setHistoryDeletingId(session.id)

      await deleteAISession(session.id)

      messageApi.success('历史会话已删除')

      await loadHistorySessions()

      // 同步当前会话消息
      const currentMessages = await getAIConversation()

      setConversation(currentMessages)
    } catch (error) {
      console.error('删除会话失败：', error)
      messageApi.error(error?.message || '删除会话失败')
    } finally {
      setHistoryDeletingId(null)
    }
  }

  const filteredHistorySessions = useMemo(() => {
    const normalizedKeyword = historyKeyword
      .trim()
      .toLowerCase()

    if (!normalizedKeyword) {
      return historySessions
    }

    return historySessions.filter((session) => {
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
  }, [historyKeyword, historySessions])

  const historyColumns = [
    {
      title: '会话标题',
      dataIndex: 'title',
      key: 'title',
      render: (title, session) => {
        const messages = session.messages || []
        const userCount = messages.filter(
          (item) => item.role === 'user',
        ).length

        return (
          <div>
            <div
              style={{
                color: 'var(--color-text-title)',
                fontWeight: 600,
              }}
            >
              {title || '未命名会话'}
            </div>

            <div
              style={{
                marginTop: 4,
                color: 'var(--color-text-faint)',
                fontSize: 12,
              }}
            >
              {messages.length} 条消息 · {userCount} 次提问
              · {session.updatedAt || '—'}
            </div>
          </div>
        )
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 190,
      render: (_, session) => (
        <Space size={0}>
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
              loading={historyDeletingId === session.id}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  const handleCopy = async (content) => {
    try {
      await navigator.clipboard.writeText(content)
      messageApi.success('已复制')
    } catch (error) {
      console.error('复制失败：', error)
      messageApi.error(error?.message || '复制失败')
    }
  }

  const refreshConversation = async () => {
    const messages = await getAIConversation()
    setConversation(messages)
  }

  const handleConfirmAction = async (actionId) => {
    try {
      setConfirmingActionId(actionId)
      await confirmAiAction(actionId)
      messageApi.success('操作已执行')
      await refreshConversation()
    } catch (error) {
      messageApi.error(error.message || '确认失败')
    } finally {
      setConfirmingActionId(null)
    }
  }

  const handleCancelAction = async (actionId) => {
    try {
      setCancellingActionId(actionId)
      await cancelAiAction(actionId)
      messageApi.success('已取消该操作')
      await refreshConversation()
    } catch (error) {
      messageApi.error(error.message || '取消失败')
    } finally {
      setCancellingActionId(null)
    }
  }

  const handleInputKeyDown = (event) => {
    if (event.nativeEvent.isComposing) {
      return
    }

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="ai-assistant-page ai-chat-layout">
      <header className="ai-assistant-page-header">
        <Space wrap className="ai-assistant-header-actions">
          <Tag color="green" icon={<RobotOutlined />}>
            AI 助手在线
          </Tag>

          <Button
            icon={<HistoryOutlined />}
            onClick={openHistory}
          >
            会话历史
          </Button>

          <Button
            type="primary"
            icon={<PlusOutlined />}
            loading={creating}
            onClick={handleCreateConversation}
          >
            新建会话
          </Button>
        </Space>
      </header>

      <Row gutter={[24, 24]} align="stretch">
        <Col xs={24} xl={7}>
          <Card
            className="ai-prompt-card"
            title="推荐提问"
            loading={loading}
          >
            <div className="ai-prompt-list">
              {suggestedPrompts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="ai-prompt-button"
                  disabled={sending}
                  onClick={() =>
                    handleSendMessage(item.prompt)
                  }
                >
                  <strong>{item.title}</strong>
                  <span>{item.prompt}</span>
                </button>
              ))}
            </div>
          </Card>
        </Col>

        <Col xs={24} xl={17}>
          <Card
            className="ai-chat-card"
            title={
              <Space>
                <RobotOutlined />
                AI 经营顾问
              </Space>
            }
            extra={
              <Space>
                <span className="ai-conversation-count">
                  已提问 {conversationCount} 次
                </span>

                <Popconfirm
                  title="确认清空当前会话？"
                  description="清空后将只保留欢迎消息。"
                  okText="确认清空"
                  cancelText="取消"
                  onConfirm={handleClearConversation}
                >
                  <Button
                    size="small"
                    icon={<ClearOutlined />}
                    loading={clearing}
                  >
                    清空会话
                  </Button>
                </Popconfirm>
              </Space>
            }
          >
            <div className="ai-chat-content">
              <div ref={messageListRef} className="ai-message-list">
                {!loading && conversation.length === 0 ? (
                  <Empty description="暂无会话消息" />
                ) : (
                  conversation.map((item) => {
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

                            <time>{item.createdAt}</time>

                            {isAssistant && (
                              <Button
                                type="text"
                                size="small"
                                className="ai-message-copy"
                                icon={<CopyOutlined />}
                                onClick={() => handleCopy(item.content)}
                              >
                                复制
                              </Button>
                            )}
                          </div>

                          <div
                            className={[
                              'ai-message-bubble',
                              isAssistant && item.streaming
                                ? 'ai-message-streaming'
                                : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          >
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

                          {isAssistant &&
                            item.actionProposalId &&
                            item.actionProposalStatus === 'pending' && (
                              <div className="ai-action-card">
                                <div className="ai-action-title">
                                  待确认操作
                                </div>
                                <div className="ai-action-desc">
                                  该操作需要你确认后才会真正执行。
                                </div>
                                <Space>
                                  <Button
                                    type="primary"
                                    size="small"
                                    loading={
                                      confirmingActionId ===
                                      item.actionProposalId
                                    }
                                    onClick={() =>
                                      handleConfirmAction(
                                        item.actionProposalId,
                                      )
                                    }
                                  >
                                    确认执行
                                  </Button>
                                  <Button
                                    size="small"
                                    loading={
                                      cancellingActionId ===
                                      item.actionProposalId
                                    }
                                    onClick={() =>
                                      handleCancelAction(
                                        item.actionProposalId,
                                      )
                                    }
                                  >
                                    取消
                                  </Button>
                                </Space>
                              </div>
                            )}
                        </div>
                      </div>
                    )
                  })
                )}

                {/* 流式模式下首个增量到达后，占位气泡开始实时渲染，
                    这里的「正在分析」指示就不再出现，两者不并存 */}
                {sending && waitingFirstToken && (
                  <div className="ai-message-row ai-message-assistant">
                    <Avatar
                      className="ai-message-avatar"
                      icon={<RobotOutlined />}
                    />

                    <div className="ai-message-body">
                      <div className="ai-message-meta">
                        <strong>AI 经营助手</strong>
                      </div>

                      <div className="ai-message-bubble ai-message-thinking">
                        正在分析经营数据……
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              <div className="ai-chat-input-area">
                <Input.TextArea
                  value={inputValue}
                  rows={4}
                  maxLength={500}
                  showCount
                  disabled={sending}
                  placeholder="例如：请分析当前库存风险，并给出补货建议"
                  onChange={(event) =>
                    setInputValue(event.target.value)
                  }
                  onKeyDown={handleInputKeyDown}
                />

                <div className="ai-chat-input-footer">
                  <span>
                    Enter 发送，Shift + Enter 换行
                  </span>

                  <Button
                    type="primary"
                    icon={<SendOutlined />}
                    loading={sending}
                    disabled={!inputValue.trim()}
                    onClick={() => handleSendMessage()}
                  >
                    发送问题
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <Modal
        open={historyOpen}
        title="会话历史"
        width={760}
        footer={null}
        onCancel={() => setHistoryOpen(false)}
      >
        <Input
          allowClear
          value={historyKeyword}
          prefix={<SearchOutlined />}
          placeholder="搜索会话标题或聊天内容"
          onChange={(event) =>
            setHistoryKeyword(event.target.value)
          }
          style={{ marginBottom: 16 }}
        />

        <Table
          rowKey="id"
          size="middle"
          loading={historyLoading}
          dataSource={filteredHistorySessions}
          columns={historyColumns}
          pagination={false}
          scroll={{ y: 420 }}
          locale={{
            emptyText: '暂无历史会话',
          }}
        />
      </Modal>
    </div>
  )
}

export default AIAssistant

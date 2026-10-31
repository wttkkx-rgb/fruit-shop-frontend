import {
  BellOutlined,
  CheckOutlined,
  LogoutOutlined,
  PlusOutlined,
  SettingOutlined,
  UserOutlined,
} from '@ant-design/icons'
import {
  Avatar,
  Badge,
  Button,
  Dropdown,
  Form,
  Input,
  List,
  message,
  Modal,
  Popover,
  Space,
  Upload,
} from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

import {
  AUTH_USER_CHANGED_EVENT,
  getMerchantUser,
  logoutMerchant,
  updateMerchantUser,
} from '../utils/authStorage'
import { getRoleLabel } from '../utils/roles'
import {
  getEmployeeProfile,
  updateEmployeeProfile,
} from '../api/employeeApi'
import { upload } from '../api/request'
import {
  getNotificationList,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notificationApi'
import { isImageAddress } from '../utils/imageAddress'

// 不同页面地址对应的顶部标题
const pageTitles = {
  '/merchant/dashboard': '数据总览',
  '/merchant/products': '商品管理',
  '/merchant/inventory': '库存管理',
  '/merchant/orders': '订单管理',
  '/merchant/shipping': '发货管理',
  '/merchant/after-sales': '售后管理',
  '/merchant/customers': '客户管理 CRM',
  '/merchant/employees': '员工管理',
  '/merchant/settings': '系统设置',
  '/merchant/ai-assistant': 'AI 经营助手',
}

// 每个菜单栏的作用说明，显示在顶部副标题
const pageDescriptions = {
  '/merchant/dashboard':
    '欢迎进入 AI 水果店商家后台，这里将展示店铺的经营数据。',
  '/merchant/products':
    '管理水果商品的价格、库存、图片和商品介绍。',
  '/merchant/inventory':
    '查看全部商品库存，及时处理低库存和售罄商品。',
  '/merchant/orders':
    '查看并处理客户订单、支付状态和发货进度。',
  '/merchant/shipping':
    '集中处理待发货订单，并查看已发货订单的物流进度。',
  '/merchant/after-sales':
    '查看并处理客户退款、退货和换货申请。',
  '/merchant/customers':
    '查看客户消费、会员等级、复购情况和偏好标签。',
  '/merchant/employees':
    '管理员工账号、职位和登录状态。',
  '/merchant/settings':
    '切换 AI 大模型供应商、密钥与参数，保存后立即生效。',
  '/merchant/ai-assistant':
    '根据商品、库存、订单和客户数据获取经营分析与建议。',
}

function getPageTitle(pathname) {
  const matchedPage = Object.entries(pageTitles).find(([path]) => {
    return pathname === path || pathname.startsWith(`${path}/`)
  })

  return matchedPage?.[1] || '商家后台'
}

function getPageDescription(pathname) {
  const matchedPage = Object.entries(pageDescriptions).find(
    ([path]) =>
      pathname === path || pathname.startsWith(`${path}/`),
  )

  return matchedPage?.[1] || 'AI 水果店商家管理系统'
}

function MerchantHeader() {
  const location = useLocation()
  const navigate = useNavigate()
  const [user, setUser] = useState(() => getMerchantUser())
  const [settingsForm] = Form.useForm()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsSaving, setSettingsSaving] =
    useState(false)
  const [avatarFileList, setAvatarFileList] = useState([])
  const [avatarUrl, setAvatarUrl] = useState('')

  const [notifications, setNotifications] = useState([])

  // 别处（员工管理页改自己的名字、改自己资料）更新了登录用户信息时，
  // 重新读一遍 localStorage。不然右上角会一直显示登录那一刻的旧名字。
  useEffect(() => {
    const syncUser = () => setUser(getMerchantUser())

    window.addEventListener(AUTH_USER_CHANGED_EVENT, syncUser)

    return () =>
      window.removeEventListener(
        AUTH_USER_CHANGED_EVENT,
        syncUser,
      )
  }, [])

  // 挂载时向服务端要一次自己的最新资料。
  // localStorage 里那份是「登录那一刻」的快照：改过名字、或管理员改了你的资料，
  // 不重新登录它就永远不会变。这里静默刷新一次，失败也不打扰用户。
  useEffect(() => {
    const currentUser = getMerchantUser()

    if (!currentUser?.id) {
      return undefined
    }

    let cancelled = false

    getEmployeeProfile(currentUser.id)
      .then((profile) => {
        if (cancelled || !profile) {
          return
        }

        const patch = {}

        if (profile.name && profile.name !== currentUser.name) {
          patch.name = profile.name
        }

        // 后端 avatar 可能为 null，只有真的不同才写，避免无谓的事件广播
        if (
          profile.avatar !== undefined &&
          profile.avatar !== currentUser.avatar
        ) {
          patch.avatar = profile.avatar || ''
        }

        if (Object.keys(patch).length > 0) {
          updateMerchantUser(patch)
        }
      })
      .catch((error) => {
        console.warn('刷新登录用户资料失败：', error)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadNotifications() {
      try {
        const data = await getNotificationList(20)

        if (!cancelled) {
          setNotifications(data.items || [])
        }
      } catch (error) {
        console.error('加载通知失败：', error)
      }
    }

    loadNotifications()

    return () => {
      cancelled = true
    }
  }, [])

  const currentTitle = getPageTitle(location.pathname)

  const unreadCount = useMemo(() => {
    return notifications.filter((notification) => !notification.read).length
  }, [notifications])

  const handleReadNotification = async (notificationId) => {
    try {
      await markNotificationRead(notificationId)

      setNotifications((currentNotifications) =>
        currentNotifications.map((notification) => {
          if (notification.id !== notificationId) {
            return notification
          }

          return {
            ...notification,
            read: true,
          }
        }),
      )
    } catch (error) {
      console.error('标记通知已读失败：', error)
      message.error(
        error?.message || '操作失败，请稍后重试',
      )
    }
  }

  const handleReadAll = async () => {
    try {
      await markAllNotificationsRead()

      setNotifications((currentNotifications) =>
        currentNotifications.map((notification) => ({
          ...notification,
          read: true,
        })),
      )

      message.success('全部消息已标记为已读')
    } catch (error) {
      console.error('标记全部通知已读失败：', error)
      message.error(
        error?.message || '操作失败，请稍后重试',
      )
    }
  }

  const handleLogout = () => {
    Modal.confirm({
      title: '确认退出登录吗？',
      content: '退出后需要重新输入账号和密码。',
      okText: '退出登录',
      cancelText: '取消',
      okButtonProps: {
        danger: true,
      },
      onOk: () => {
        logoutMerchant()
        message.success('已退出登录')
        navigate('/login', {
          replace: true,
        })
      },
    })
  }

  const handleOpenSettings = () => {
    if (!user) {
      return
    }

    settingsForm.resetFields()
    settingsForm.setFieldsValue({
      name: user.name || '',
      newPassword: '',
      confirmPassword: '',
    })
    setAvatarUrl(user.avatar || '')
    setAvatarFileList([])

    setSettingsOpen(true)
  }

  const handleSaveSettings = async () => {
    try {
      const values = await settingsForm.validateFields()

      if (!user?.id) {
        message.error('无法获取当前用户信息')
        return
      }

      setSettingsSaving(true)

      let avatar = avatarUrl || ''
      const avatarFile = avatarFileList?.[0]?.originFileObj

      if (avatarFile) {
        try {
          avatar = await upload('/upload', avatarFile)
        } catch (error) {
          console.error('头像上传失败：', error)
          message.error(
            error?.message || '头像上传失败，请稍后重试',
          )
          return
        }
      }

      await updateEmployeeProfile(user.id, {
        name: values.name.trim(),
        avatar,
        newPassword: values.newPassword || '',
      })

      const updatedUser = updateMerchantUser({
        name: values.name.trim(),
        avatar,
      })

      setUser(updatedUser)
      setAvatarFileList([])
      setSettingsOpen(false)
      settingsForm.resetFields()

      message.success('用户信息已保存')
    } catch (error) {
      if (error?.errorFields) {
        return
      }

      console.error('保存用户信息失败：', error)
      message.error(
        error.message || '保存失败，请稍后重试',
      )
    } finally {
      setSettingsSaving(false)
    }
  }

  const userMenuItems = [
    {
      key: 'user',
      icon: <UserOutlined />,
      label: (
        <div>
          <div>{user.name}</div>
          <div className="merchant-dropdown-role">
            {/* role 是角色码（admin/employee），展示走 roleLabel；
                旧登录态没有 roleLabel，用 getRoleLabel 兜底 */}
            {user.roleLabel || getRoleLabel(user.role)}
          </div>
        </div>
      ),
      disabled: true,
    },
    {
      type: 'divider',
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '用户设置',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      danger: true,
    },
  ]

  const notificationContent = (
    <div className="merchant-notification-panel">
      <div className="merchant-notification-header">
        <strong>消息通知</strong>

        <Button
          type="link"
          size="small"
          icon={<CheckOutlined />}
          disabled={unreadCount === 0}
          onClick={handleReadAll}
        >
          全部已读
        </Button>
      </div>

      <List
        className="merchant-notification-list"
        size="small"
        dataSource={notifications}
        locale={{
          emptyText: '暂无消息',
        }}
        renderItem={(notification) => (
          <List.Item
            className={
              notification.read
                ? 'merchant-notification-item'
                : 'merchant-notification-item merchant-notification-unread'
            }
            actions={
              notification.read
                ? []
                : [
                    <Button
                      key="read"
                      type="link"
                      size="small"
                      onClick={() =>
                        handleReadNotification(notification.id)
                      }
                    >
                      已读
                    </Button>,
                  ]
            }
          >
            <List.Item.Meta
              title={
                <Space size={6}>
                  <span>{notification.title}</span>

                  {!notification.read && <Badge status="processing" />}
                </Space>
              }
              description={
                <div>
                  <div>{notification.content}</div>

                  <div className="merchant-notification-time">
                    {notification.timeText ||
                      notification.time ||
                      notification.createdAt ||
                      ''}
                  </div>
                </div>
              }
            />
          </List.Item>
        )}
      />
    </div>
  )

  return (
    <header className="merchant-header">
      <div className="merchant-header-info">
        <h2 className="merchant-header-title">{currentTitle}</h2>

        <p className="merchant-header-subtitle">
          {getPageDescription(location.pathname)}
        </p>
      </div>

      <div className="merchant-header-actions">
        <Popover
          placement="bottomRight"
          trigger="click"
          content={notificationContent}
        >
          <Badge count={unreadCount} size="small">
            <Button
              type="text"
              shape="circle"
              icon={<BellOutlined />}
              aria-label="查看通知"
            />
          </Badge>
        </Popover>

        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          menu={{
            items: userMenuItems,
            onClick: ({ key }) => {
              if (key === 'settings') {
                handleOpenSettings()
              }

              if (key === 'logout') {
                handleLogout()
              }
            },
          }}
        >
          <button
            type="button"
            className="merchant-user merchant-user-button"
          >
            <Avatar
              src={
                isImageAddress(user?.avatar)
                  ? user.avatar
                  : undefined
              }
              icon={
                !isImageAddress(user?.avatar) ? (
                  <UserOutlined />
                ) : undefined
              }
            />

            <div className="merchant-user-info">
              <div className="merchant-user-name">
                {user?.name}
              </div>

              <div className="merchant-user-role">
                {user
                  ? user.roleLabel || getRoleLabel(user.role)
                  : ''}
              </div>
            </div>
          </button>
        </Dropdown>
      </div>

      <Modal
        open={settingsOpen}
        title="用户设置"
        okText="保存"
        cancelText="取消"
        confirmLoading={settingsSaving}
        onOk={handleSaveSettings}
        onCancel={() => setSettingsOpen(false)}
      >
        <Form form={settingsForm} layout="vertical">
          <Form.Item
            label="姓名"
            name="name"
            rules={[
              {
                required: true,
                message: '请输入姓名',
              },
              {
                max: 20,
                message: '姓名不能超过 20 个字符',
              },
            ]}
          >
            <Input allowClear placeholder="请输入姓名" />
          </Form.Item>

          <div className="merchant-avatar-picker">
            <Avatar
              size={72}
              src={
                isImageAddress(avatarUrl)
                  ? avatarUrl
                  : undefined
              }
              icon={
                !isImageAddress(avatarUrl) ? (
                  <UserOutlined />
                ) : undefined
              }
              style={{ flexShrink: 0 }}
            />

            <div>
              <Upload
                accept="image/*"
                maxCount={1}
                listType="picture-circle"
                fileList={avatarFileList}
                beforeUpload={() => false}
                onChange={({ fileList }) =>
                  setAvatarFileList(fileList.slice(-1))
                }
              >
                {avatarFileList.length >= 1 ? null : (
                  <div>
                    <PlusOutlined />
                    <div style={{ marginTop: 8 }}>
                      上传头像
                    </div>
                  </div>
                )}
              </Upload>

              <div className="merchant-avatar-picker-tip">
                选择图片后点击保存，将上传到 OSS
              </div>
            </div>
          </div>

          <Form.Item
            label="新密码"
            name="newPassword"
            extra="不修改密码请留空"
            rules={[
              {
                min: 6,
                message: '密码至少需要 6 位',
              },
            ]}
          >
            <Input.Password
              allowClear
              placeholder="请输入新密码"
              autoComplete="new-password"
            />
          </Form.Item>

          <Form.Item
            label="确认新密码"
            name="confirmPassword"
            dependencies={['newPassword']}
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value) {
                  const newPassword =
                    getFieldValue('newPassword')

                  if (!newPassword) {
                    return Promise.resolve()
                  }

                  if (value && value === newPassword) {
                    return Promise.resolve()
                  }

                  return Promise.reject(
                    new Error('两次输入的密码不一致'),
                  )
                },
              }),
            ]}
          >
            <Input.Password
              allowClear
              placeholder="请再次输入新密码"
              autoComplete="new-password"
            />
          </Form.Item>
        </Form>
      </Modal>
    </header>
  )
}

export default MerchantHeader

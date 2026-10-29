import {
  IdcardOutlined,
  LockOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { Button, Card, Form, Input, Modal, Typography, message } from 'antd'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'

import { registerUser } from '../../api/authApi'
import { changeOwnPassword } from '../../api/employeeApi'
import LogoMark from '../../components/LogoMark'
import {
  getMerchantAuth,
  isMerchantLoggedIn,
  loginMerchant,
  logoutMerchant,
} from '../../utils/authStorage'
import './Login.css'

const { Paragraph, Title } = Typography

// 登录 / 注册共用一张卡片，靠 mode 切换表单 —— 不再用 Tabs，
// 顶部也就没有「登录 / 注册」两个标签了。
const LOGIN_MODE = 'login'
const REGISTER_MODE = 'register'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()

  const [mode, setMode] = useState(LOGIN_MODE)
  const [loggingIn, setLoggingIn] = useState(false)
  const [registering, setRegistering] = useState(false)

  const [loginForm] = Form.useForm()
  const [registerForm] = Form.useForm()
  const [changeForm] = Form.useForm()

  const [changingPassword, setChangingPassword] = useState(false)
  // 非 null 表示「这把密码是管理员重置的，必须先改掉」，
  // 值就是当次登录返回的用户，用来拿到 id。
  //
  // 初始值从 localStorage 里捞：令牌是持久化的，刷新页面后状态会丢，
  // 光靠 setState 的话按一下 F5 就看不到改密框了。
  const [forcedChangeUser, setForcedChangeUser] = useState(() => {
    const storedUser = getMerchantAuth()?.user

    return storedUser?.mustChangePassword ? storedUser : null
  })

  if (isMerchantLoggedIn()) {
    return <Navigate to="/merchant/dashboard" replace />
  }

  const targetPath = location.state?.from || '/merchant/dashboard'

  const handleLogin = async (values) => {
    setLoggingIn(true)

    try {
      const result = await loginMerchant(values)

      if (!result.success) {
        message.error(result.message)
        return
      }

      // 管理员重置过密码的账号：先拦住改密，改完再重新登录。
      // 不进主页面，避免用户带着临时密码在里面到处点。
      if (result.mustChangePassword) {
        setForcedChangeUser(result.user)
        return
      }

      message.success('登录成功')

      navigate(targetPath, {
        replace: true,
      })
    } catch (error) {
      message.error(
        error.message || '登录失败，请稍后重试',
      )
    } finally {
      setLoggingIn(false)
    }
  }

  const handleRegister = async (values) => {
    const account = {
      username: String(values.username || '').trim(),
      password: String(values.password || ''),
    }

    setRegistering(true)

    let registered = false

    try {
      await registerUser({
        ...account,
        name: values.name,
      })

      registered = true
    } catch (error) {
      message.error(
        error.message || '注册失败，请稍后重试',
      )
    } finally {
      setRegistering(false)
    }

    if (!registered) {
      return
    }

    registerForm.resetFields()
    message.success('注册成功，正在为你登录…')

    // 注册成功后直接登录，省掉用户再手输一次账号密码。
    // 后端注册与登录是两条独立链路，所以这一步失败不能当作注册失败处理 ——
    // 账号已经建好了，退回到登录表单并回填账号即可。
    try {
      const result = await loginMerchant(account)

      if (result.success) {
        navigate(targetPath, {
          replace: true,
        })

        return
      }

      message.warning(
        result.message || '自动登录失败，请手动登录',
      )
    } catch (error) {
      message.warning(
        error.message || '自动登录失败，请手动登录',
      )
    }

    loginForm.setFieldsValue({
      username: account.username,
      password: '',
    })

    setMode(LOGIN_MODE)
  }

  const handleForcedChange = async (values) => {
    if (!forcedChangeUser) {
      return
    }

    setChangingPassword(true)

    try {
      await changeOwnPassword(
        forcedChangeUser.id,
        values.newPassword,
      )

      // 改完立刻作废本地令牌：旧 JWT 里仍然带着 mustChangePassword=true，
      // 不清掉的话刷新页面又会被拦一次。
      logoutMerchant()
      setForcedChangeUser(null)
      changeForm.resetFields()
      loginForm.setFieldsValue({
        username: forcedChangeUser.username,
        password: '',
      })

      message.success('密码已修改，请用新密码重新登录')
    } catch (error) {
      message.error(
        error.message || '密码修改失败，请重试',
      )
    } finally {
      setChangingPassword(false)
    }
  }

  const loginPane = (
    <Form
      form={loginForm}
      layout="vertical"
      size="large"
      onFinish={handleLogin}
    >
      <Form.Item
        label="登录账号"
        name="username"
        rules={[
          {
            required: true,
            message: '请输入登录账号',
          },
        ]}
      >
        <Input
          prefix={<UserOutlined />}
          placeholder="请输入登录账号"
          autoComplete="username"
        />
      </Form.Item>

      <Form.Item
        label="登录密码"
        name="password"
        rules={[
          {
            required: true,
            message: '请输入登录密码',
          },
        ]}
      >
        <Input.Password
          prefix={<LockOutlined />}
          placeholder="请输入登录密码"
          autoComplete="current-password"
        />
      </Form.Item>

      <Button
        type="primary"
        htmlType="submit"
        block
        loading={loggingIn}
        className="merchant-login-button"
      >
        登录
      </Button>

      <div className="merchant-login-switch">
        <span className="merchant-login-switch-text">
          还没有账号？
        </span>

        <Button
          type="link"
          className="merchant-login-switch-link"
          onClick={() => setMode(REGISTER_MODE)}
        >
          注册新账号
        </Button>
      </div>
    </Form>
  )

  const registerPane = (
    <Form
      form={registerForm}
      layout="vertical"
      size="large"
      onFinish={handleRegister}
    >
      <Form.Item
        label="登录账号"
        name="username"
        rules={[
          {
            required: true,
            message: '请输入登录账号',
          },
          {
            pattern: /^[A-Za-z0-9_-]{3,50}$/,
            message: '账号需为 3~50 位字母、数字、下划线或连字符',
          },
        ]}
      >
        <Input
          prefix={<UserOutlined />}
          placeholder="3~50 位字母、数字、下划线或连字符"
          autoComplete="username"
        />
      </Form.Item>

      <Form.Item
        label="姓名 / 昵称"
        name="name"
        rules={[
          {
            required: true,
            message: '请填写姓名或昵称',
          },
          {
            max: 50,
            message: '姓名或昵称不能超过 50 个字符',
          },
        ]}
      >
        <Input
          prefix={<IdcardOutlined />}
          placeholder="用于在系统内展示"
          autoComplete="name"
        />
      </Form.Item>

      <Form.Item
        label="登录密码"
        name="password"
        rules={[
          {
            required: true,
            message: '请输入登录密码',
          },
          {
            min: 6,
            max: 64,
            message: '密码长度需为 6~64 位',
          },
        ]}
      >
        <Input.Password
          prefix={<LockOutlined />}
          placeholder="6~64 位"
          autoComplete="new-password"
        />
      </Form.Item>

      <Form.Item
        label="确认密码"
        name="confirmPassword"
        dependencies={['password']}
        rules={[
          {
            required: true,
            message: '请再次输入登录密码',
          },
          // 两次输入一致性只在前端校验：密码已经过哈希，后端无法也不需要回显比对
          ({ getFieldValue }) => ({
            validator(_, value) {
              if (!value || getFieldValue('password') === value) {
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
          prefix={<LockOutlined />}
          placeholder="请再次输入登录密码"
          autoComplete="new-password"
        />
      </Form.Item>

      <Button
        type="primary"
        htmlType="submit"
        block
        loading={registering}
        className="merchant-login-button"
      >
        注册并登录
      </Button>

      <div className="merchant-login-switch">
        <span className="merchant-login-switch-text">
          已经有账号？
        </span>

        <Button
          type="link"
          className="merchant-login-switch-link"
          onClick={() => setMode(LOGIN_MODE)}
        >
          返回登录
        </Button>
      </div>

      <Paragraph className="merchant-register-hint">
        注册即创建「员工」账号，可查看经营看板、商品、订单等模块；
        员工管理仅管理员可用。
      </Paragraph>
    </Form>
  )

  return (
    <>
      <div className="merchant-login-page">
        <Card className="merchant-login-card">
        <div className="merchant-login-header">
          <div className="merchant-login-icon">
            <LogoMark className="merchant-logo-mark" />
          </div>

          <Title level={2} className="merchant-login-title">
            AI 水果店
          </Title>

          <Paragraph className="merchant-login-description">
            商家后台管理系统
          </Paragraph>
        </div>

        {mode === LOGIN_MODE ? loginPane : registerPane}

        <div className="merchant-login-demo">
          <div>
            使用后端 user 表中的账号密码登录
          </div>

          <div>
            种子账号形如 <code>fruit_user_01</code>，密码形如{' '}
            <code>Fruit@012026</code>
          </div>

          <div>
            请先在数据库中执行 02_seed_data.sql 初始化用户
          </div>
        </div>
        </Card>
      </div>

      {/*
        强制改密框：closable / mask.closable / keyboard 全部关掉，
        点遮罩、按 Esc、点右上角都关不掉 —— 否则「强制」两个字没有意义。
        footer 直接用 null，把提交按钮放进表单里：
        只靠 cancelButtonProps 隐藏「取消」的话按钮还留在 DOM 里，
        既有被键盘 Tab 到的可能，也让「关不掉」这件事没法被测试证明。
        antd v6 里 maskClosable 已废弃，改走 mask={{ closable: false }}。
      */}
      <Modal
        open={Boolean(forcedChangeUser)}
        title="请先修改登录密码"
        closable={false}
        mask={{ closable: false }}
        keyboard={false}
        footer={null}
      >
        <Paragraph>
          你的密码刚被管理员重置，需要先改成自己的密码才能继续使用。
        </Paragraph>

        <Form
          form={changeForm}
          layout="vertical"
          onFinish={handleForcedChange}
        >
          <Form.Item
            label="新密码"
            name="newPassword"
            rules={[
              {
                required: true,
                message: '请输入新密码',
              },
              {
                min: 6,
                max: 64,
                message: '密码长度需为 6~64 位',
              },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="6~64 位，不要再用临时密码"
              autoComplete="new-password"
            />
          </Form.Item>

          <Form.Item
            label="确认新密码"
            name="confirmPassword"
            dependencies={['newPassword']}
            rules={[
              {
                required: true,
                message: '请再次输入新密码',
              },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (
                    !value ||
                    getFieldValue('newPassword') === value
                  ) {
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
              prefix={<LockOutlined />}
              placeholder="请再次输入新密码"
              autoComplete="new-password"
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            block
            loading={changingPassword}
            className="merchant-login-button"
          >
            修改并重新登录
          </Button>
        </Form>
      </Modal>
    </>
  )
}

export default Login

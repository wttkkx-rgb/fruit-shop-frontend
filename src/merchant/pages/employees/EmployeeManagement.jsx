import { useEffect, useMemo, useState } from 'react'
import { formatDateTime } from '../../utils/dateTime'
import {
  DeleteOutlined,
  EditOutlined,
  KeyOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  StopOutlined,
  TeamOutlined,
  UserAddOutlined,
  UserOutlined,
} from '@ant-design/icons'
import {
  App as AntdApp,
  Avatar,
  Button,
  Card,
  Col,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd'

import {
  createEmployee,
  deleteEmployee,
  getEmployeePage,
  getEmployeeStatistics,
  resetEmployeePassword,
  updateEmployee,
  updateEmployeeStatus,
} from '../../api/employeeApi'
import {
  ROLE_EMPLOYEE,
  ROLE_OPTIONS,
  ROLE_STYLES,
} from '../../utils/roles'
import {
  getMerchantUser,
  updateMerchantUser,
} from '../../utils/authStorage'
import './EmployeeManagement.css'

// 角色码与后端 RoleUtils 一致：只有 admin / employee 两种。
// 旧版这里是 manager/warehouse/customerService/operation 四套英文 code，
// 而库里存的是中文岗位名，两边匹配不上 —— 结果「职位」列全部落到
// 「未知职位」默认分支，角色筛选也永远筛不出结果。
const roleOptions = ROLE_OPTIONS

const roleConfig = ROLE_STYLES

const avatarColors = Object.fromEntries(
  Object.entries(ROLE_STYLES).map(([code, style]) => [
    code,
    style.avatarColor,
  ]),
)

function getTodayDate() {
  const currentDate = new Date()

  const localDate = new Date(
    currentDate.getTime() -
      currentDate.getTimezoneOffset() * 60 * 1000,
  )

  return localDate.toISOString().slice(0, 10)
}

function EmployeeManagement() {
  const [filterForm] = Form.useForm()
  const [employeeForm] = Form.useForm()

  const { message: messageApi } = AntdApp.useApp()

  const [modal, modalContextHolder] = Modal.useModal()

  const [employeeList, setEmployeeList] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  // 后端 PageHelper 分页：total 为员工总数，page/pageSize 由表格翻页驱动
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)

  // 顶部四张卡片走全库统计，与分页、当前页都没有关系
  const [statistics, setStatistics] = useState({
    total: 0,
    activeCount: 0,
    inactiveCount: 0,
    adminCount: 0,
  })

  const [employeeModalOpen, setEmployeeModalOpen] =
    useState(false)

  const [editingEmployee, setEditingEmployee] =
    useState(null)

  const [filters, setFilters] = useState({
    keyword: '',
    role: 'all',
    status: 'all',
  })

  const loadEmployeeList = async (
    targetPage = page,
    targetPageSize = pageSize,
  ) => {
    try {
      setLoading(true)

      // 列表与统计分开取：统计接口挂了不该让整张表变空
      const [listResult, statsResult] = await Promise.allSettled([
        getEmployeePage({
          page: targetPage,
          pageSize: targetPageSize,
        }),
        getEmployeeStatistics(),
      ])

      if (listResult.status === 'rejected') {
        throw listResult.reason
      }

      setEmployeeList(listResult.value.rows)
      setTotal(listResult.value.total)

      if (statsResult.status === 'fulfilled') {
        setStatistics(statsResult.value)
      }
    } catch (error) {
      console.error('加载员工列表失败：', error)

      messageApi.error('员工数据加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEmployeeList(page, pageSize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize])

  // 角色与状态的筛选仍在本地进行：后端 /merchant 接口未开放这两个参数，
  // 分页已由服务端完成，这里的过滤只作用于当前页数据。
  const filteredEmployeeList = useMemo(() => {
    const keyword = filters.keyword.trim().toLowerCase()

    return employeeList.filter((employee) => {
      const name = String(employee.name || '').toLowerCase()

      const username = String(
        employee.username || '',
      ).toLowerCase()

      const matchesKeyword =
        !keyword ||
        name.includes(keyword) ||
        username.includes(keyword)

      const matchesRole =
        filters.role === 'all' ||
        employee.role === filters.role

      const matchesStatus =
        filters.status === 'all' ||
        employee.status === filters.status

      return (
        matchesKeyword &&
        matchesRole &&
        matchesStatus
      )
    })
  }, [employeeList, filters])

  const handleSearch = (values) => {
    setFilters({
      keyword: values.keyword || '',
      role: values.role || 'all',
      status: values.status || 'all',
    })
  }

  const handleReset = () => {
    filterForm.resetFields()

    setFilters({
      keyword: '',
      role: 'all',
      status: 'all',
    })
  }

  const handleOpenCreate = () => {
    setEditingEmployee(null)

    employeeForm.resetFields()

    employeeForm.setFieldsValue({
      // 新增账号默认是员工，需要管理员身份要显式选
      role: ROLE_EMPLOYEE,
      status: 'active',
      hireDate: getTodayDate(),
    })

    setEmployeeModalOpen(true)
  }

  const handleOpenEdit = (employee) => {
    setEditingEmployee(employee)

    employeeForm.resetFields()

    employeeForm.setFieldsValue({
      name: employee.name,
      username: employee.username,
      role: employee.role,
      status: employee.status,
      hireDate: employee.hireDate,
    })

    setEmployeeModalOpen(true)
  }

  const handleCloseModal = () => {
    setEmployeeModalOpen(false)
    setEditingEmployee(null)
    employeeForm.resetFields()
  }

  const handleSaveEmployee = async () => {
    try {
      const values =
        await employeeForm.validateFields()

      setSubmitting(true)

      if (editingEmployee) {
        await updateEmployee(
          editingEmployee.id,
          values,
        )

        // 改的是自己时，同步本地那份登录用户信息 —— 右上角 Header
        // 读的是 localStorage，不跟着更新就会出现「表格里改名了、
        // 右上角还是旧名字，非得刷新页面」。
        // 只同步姓名和登录账号：角色变更要重新登录才能拿到新令牌，
        // 提前改缓存会让界面显示的权限和后端实际鉴权对不上。
        const currentUser = getMerchantUser()

        if (currentUser?.id === editingEmployee.id) {
          updateMerchantUser({
            name: values.name?.trim(),
            username: values.username,
          })
        }

        messageApi.success('员工信息修改成功')
      } else {
        await createEmployee(values)

        messageApi.success('员工添加成功')
      }

      handleCloseModal()

      await loadEmployeeList(page, pageSize)
    } catch (error) {
      if (error?.errorFields) {
        return
      }

      console.error('保存员工失败：', error)

      messageApi.error(
        error.message || '员工信息保存失败',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async (
    employee,
    checked,
  ) => {
    const status = checked ? 'active' : 'inactive'

    try {
      await updateEmployeeStatus(
        employee.id,
        status,
      )

      setEmployeeList((currentList) =>
        currentList.map((currentEmployee) => {
          if (currentEmployee.id !== employee.id) {
            return currentEmployee
          }

          return {
            ...currentEmployee,
            status,
          }
        }),
      )

      messageApi.success(
        checked
          ? '员工账号已启用'
          : '员工账号已停用',
      )
    } catch (error) {
      console.error('修改员工状态失败：', error)

      messageApi.error(
        error.message || '账号状态修改失败',
      )
    }
  }

  const handleResetPassword = (employee) => {
    modal.confirm({
      title: '重置员工密码',
      content: `确定要重置 ${employee.name} 的登录密码吗？`,
      okText: '确认重置',
      cancelText: '取消',

      onOk: async () => {
        try {
          const result =
            await resetEmployeePassword(employee.id)

          modal.success({
            title: '密码重置成功',
            content: (
              <div className="employee-password-result">
                <span>员工：{employee.name}</span>

                <span>
                  临时密码：
                  <Typography.Text
                    strong
                    copyable={{
                      text: result.temporaryPassword,
                    }}
                  >
                    {result.temporaryPassword}
                  </Typography.Text>
                </span>

                <span>
                  这串密码只显示这一次，关掉弹窗就再也查不到了。
                  员工首次登录时会被要求先改成自己的密码。
                </span>
              </div>
            ),
          })
        } catch (error) {
          console.error('重置密码失败：', error)

          messageApi.error(
            error.message || '密码重置失败',
          )
        }
      },
    })
  }

  const handleDelete = (employee) => {
    modal.confirm({
      title: '删除员工',
      content: `确定要删除员工“${employee.name}”吗？删除后无法恢复。`,
      okText: '确认删除',
      cancelText: '取消',
      okButtonProps: {
        danger: true,
      },

      onOk: async () => {
        try {
          await deleteEmployee(employee.id)

          setEmployeeList((currentList) =>
            currentList.filter(
              (currentEmployee) =>
                currentEmployee.id !== employee.id,
            ),
          )

          messageApi.success('员工已删除')
        } catch (error) {
          console.error('删除员工失败：', error)

          messageApi.error(
            error.message || '员工删除失败',
          )
        }
      },
    })
  }

  const columns = [
    {
      title: '员工信息',
      key: 'employee',
      width: 180,
      fixed: 'left',

      render: (_, employee) => (
        <div className="employee-profile">
          <Avatar
            size={44}
            className="employee-avatar"
            style={{
              backgroundColor:
                avatarColors[employee.role] ||
                'var(--color-text-body)',
            }}
          >
            {employee.name?.slice(0, 1) || '员'}
          </Avatar>

          <div className="employee-profile-content">
            <strong>{employee.name}</strong>
            <span>{employee.id}</span>
          </div>
        </div>
      ),
    },
    {
      title: '账号状态',
      dataIndex: 'status',
      key: 'status',
      width: 105,

      render: (status, employee) => (
        <Switch
          checked={status === 'active'}
          checkedChildren="启用"
          unCheckedChildren="停用"
          onChange={(checked) =>
            handleStatusChange(employee, checked)
          }
        />
      ),
    },
    {
      title: '登录账号',
      dataIndex: 'username',
      key: 'username',
      width: 125,
    },
    {
      title: '职位',
      dataIndex: 'role',
      key: 'role',
      width: 95,

      render: (role) => {
        const config = roleConfig[role] || {
          text: '未知职位',
          color: 'default',
        }

        return (
          <Tag color={config.color}>{config.text}</Tag>
        )
      },
    },
    {
      title: '入职日期',
      dataIndex: 'hireDate',
      key: 'hireDate',
      width: 105,
    },
    {
      title: '最近登录',
      dataIndex: 'lastLoginAt',
      key: 'lastLoginAt',
      width: 150,

      render: (lastLoginAt) =>
        formatDateTime(lastLoginAt),
    },
    {
      title: '操作',
      key: 'action',
      width: 235,
      fixed: 'right',

      render: (_, employee) => (
        <Space size={0}>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() =>
              handleOpenEdit(employee)
            }
          >
            编辑
          </Button>

          <Button
            type="link"
            size="small"
            icon={<KeyOutlined />}
            onClick={() =>
              handleResetPassword(employee)
            }
          >
            重置密码
          </Button>

          <Button
            danger
            type="link"
            size="small"
            icon={<DeleteOutlined />}
            onClick={() =>
              handleDelete(employee)
            }
          >
            删除
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div className="employee-page">
      {modalContextHolder}

      <header className="employee-page-header">
        <Button
          type="primary"
          icon={<UserAddOutlined />}
          onClick={handleOpenCreate}
        >
          新增员工
        </Button>
      </header>

      <Row gutter={[20, 20]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="employee-stat-card">
            <div className="employee-stat-body">
              <div className="employee-stat-icon employee-stat-icon-total">
                <TeamOutlined />
              </div>

              <Statistic
                title="员工总数"
                value={statistics.total}
                suffix="人"
              />
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="employee-stat-card">
            <div className="employee-stat-body">
              <div className="employee-stat-icon employee-stat-icon-active">
                <UserOutlined />
              </div>

              <Statistic
                title="正常账号"
                value={statistics.activeCount}
                suffix="人"
              />
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="employee-stat-card">
            <div className="employee-stat-body">
              <div className="employee-stat-icon employee-stat-icon-inactive">
                <StopOutlined />
              </div>

              <Statistic
                title="停用账号"
                value={statistics.inactiveCount}
                suffix="人"
              />
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card className="employee-stat-card">
            <div className="employee-stat-body">
              <div className="employee-stat-icon employee-stat-icon-manager">
                <SafetyCertificateOutlined />
              </div>

              <Statistic
                title="管理员数量"
                value={statistics.adminCount}
                suffix="人"
              />
            </div>
          </Card>
        </Col>
      </Row>

      <Card className="employee-filter-card">
        <Form
          form={filterForm}
          layout="inline"
          initialValues={{
            keyword: '',
            role: 'all',
            status: 'all',
          }}
          onFinish={handleSearch}
        >
          <Form.Item name="keyword">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索姓名、账号或手机号"
              className="employee-search-input"
            />
          </Form.Item>

          <Form.Item name="role">
            <Select
              className="employee-filter-select"
              options={[
                {
                  label: '全部职位',
                  value: 'all',
                },
                ...roleOptions,
              ]}
            />
          </Form.Item>

          <Form.Item name="status">
            <Select
              className="employee-filter-select"
              options={[
                {
                  label: '全部状态',
                  value: 'all',
                },
                {
                  label: '正常',
                  value: 'active',
                },
                {
                  label: '停用',
                  value: 'inactive',
                },
              ]}
            />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button
                type="primary"
                htmlType="submit"
              >
                查询
              </Button>

              <Button onClick={handleReset}>
                重置
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Card className="employee-table-card">
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={filteredEmployeeList}
          scroll={{
            x: 995,
          }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: false,
            showTotal: (count) =>
              `共 ${count} 名员工`,
            onChange: (nextPage, nextPageSize) => {
              setPage(nextPage)
              setPageSize(nextPageSize)
            },
          }}
        />
      </Card>

      <Modal
        forceRender
        title={
          editingEmployee
            ? '编辑员工'
            : '新增员工'
        }
        open={employeeModalOpen}
        width={720}
        okText={
          editingEmployee
            ? '保存修改'
            : '确认添加'
        }
        cancelText="取消"
        confirmLoading={submitting}
        destroyOnHidden
        onOk={handleSaveEmployee}
        onCancel={handleCloseModal}
      >
        <Form
          form={employeeForm}
          layout="vertical"
          className="employee-form"
        >
          <Row gutter={20}>
            <Col xs={24} md={12}>
              <Form.Item
                label="员工姓名"
                name="name"
                rules={[
                  {
                    required: true,
                    message: '请输入员工姓名',
                  },
                  {
                    max: 20,
                    message:
                      '姓名不能超过 20 个字符',
                  },
                ]}
              >
                <Input
                  allowClear
                  placeholder="请输入员工真实姓名"
                />
              </Form.Item>
            </Col>

          </Row>

          <Row gutter={20}>
            <Col xs={24} md={12}>
              <Form.Item
                label="登录账号"
                name="username"
                rules={[
                  {
                    required: true,
                    message: '请输入登录账号',
                  },
                  {
                    pattern:
                      /^[a-zA-Z][a-zA-Z0-9_]{3,19}$/,
                    message:
                      '账号需以字母开头，由 4-20 位字母、数字或下划线组成',
                  },
                ]}
              >
                <Input
                  allowClear
                  placeholder="例如：li_warehouse"
                />
              </Form.Item>
            </Col>

            {!editingEmployee && (
              <Col xs={24} md={12}>
                <Form.Item
                  label="初始密码"
                  name="password"
                  rules={[
                    {
                      required: true,
                      message: '请输入初始密码',
                    },
                    {
                      min: 6,
                      message:
                        '密码至少需要 6 位',
                    },
                  ]}
                >
                  <Input.Password placeholder="请输入员工初始密码" />
                </Form.Item>
              </Col>
            )}
          </Row>

          <Row gutter={20}>
            <Col xs={24} md={12}>
              <Form.Item
                label="员工职位"
                name="role"
                rules={[
                  {
                    required: true,
                    message: '请选择员工职位',
                  },
                ]}
              >
                <Select
                  options={roleOptions}
                  placeholder="请选择员工职位"
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                label="入职日期"
                name="hireDate"
                rules={[
                  {
                    required: true,
                    message: '请选择入职日期',
                  },
                ]}
              >
                <Input type="date" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="账号状态"
            name="status"
            rules={[
              {
                required: true,
                message: '请选择账号状态',
              },
            ]}
          >
            <Select
              options={[
                {
                  label: '正常启用',
                  value: 'active',
                },
                {
                  label: '暂停使用',
                  value: 'inactive',
                },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default EmployeeManagement

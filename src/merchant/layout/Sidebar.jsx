import {
  BarChartOutlined,
  BoxPlotOutlined,
  CarOutlined,
  CustomerServiceOutlined,
  ProductOutlined,
  RobotOutlined,
  SettingOutlined,
  ShoppingCartOutlined,
  TeamOutlined,
  UsergroupAddOutlined,
} from '@ant-design/icons'
import { Menu } from 'antd'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

import LogoMark from '../components/LogoMark'
import { isMerchantAdmin } from '../utils/authStorage'

/** 折叠状态存本地：刷新页面、切换路由都保持用户上次的选择。 */
const COLLAPSE_STORAGE_KEY = 'merchant_sidebar_collapsed'

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_STORAGE_KEY) === '1'
  } catch {
    // 隐私模式下 localStorage 可能抛异常，当作展开处理
    return false
  }
}

// 左侧菜单配置
const menuItems = [
  {
    key: '/merchant/dashboard',
    icon: <BarChartOutlined />,
    label: '数据总览',
  },
  {
    key: '/merchant/products',
    icon: <ProductOutlined />,
    label: '商品管理',
  },
  {
    key: '/merchant/inventory',
    icon: <BoxPlotOutlined />,
    label: '库存管理',
  },
  {
    key: '/merchant/orders',
    icon: <ShoppingCartOutlined />,
    label: '订单管理',
  },
  {
    key: '/merchant/shipping',
    icon: <CarOutlined />,
    label: '发货管理',
  },
  {
    key: '/merchant/after-sales',
    icon: <CustomerServiceOutlined />,
    label: '售后管理',
  },
  {
    key: '/merchant/customers',
    icon: <TeamOutlined />,
    label: '客户管理 CRM',
  },
  {
    key: '/merchant/employees',
    icon: <UsergroupAddOutlined />,
    label: '员工管理',
    ownerOnly: true,
  },
  {
    key: '/merchant/settings',
    icon: <SettingOutlined />,
    label: '系统设置',
    ownerOnly: true,
  },
  {
    key: '/merchant/ai-assistant',
    icon: <RobotOutlined />,
    label: 'AI 经营助手',
  },
]

function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(readCollapsed)

  const toggleCollapsed = () => {
    const next = !collapsed
    setCollapsed(next)

    try {
      localStorage.setItem(COLLAPSE_STORAGE_KEY, next ? '1' : '0')
    } catch {
      // 存不进去也不影响本次交互，只是刷新后回到展开态
    }
  }

  const visibleMenuItems = menuItems
    .filter((item) => {
      if (!item.ownerOnly) {
        return true
      }

      return isMerchantAdmin()
    })
    .map(({ ownerOnly: _ownerOnly, ...item }) => item)

  const handleMenuClick = ({ key }) => {
    navigate(key)
  }

  return (
    <aside
      className={
        collapsed
          ? 'merchant-sidebar merchant-sidebar--collapsed'
          : 'merchant-sidebar'
      }
    >
      <div className="merchant-logo">
        {/* Logo 本身就是折叠开关：点击图标收起 / 展开侧栏。
            比另起一个按钮更省地方，折叠后这里也是唯一还露着的元素。 */}
        <button
          type="button"
          className="merchant-logo-btn"
          onClick={toggleCollapsed}
          aria-label={collapsed ? '展开侧边栏' : '收起侧边栏'}
          title={collapsed ? '展开侧边栏' : '收起侧边栏'}
        >
          <LogoMark className="merchant-logo-mark" />
        </button>

        <div className="merchant-logo-text">
          <div className="merchant-logo-title">
            AI 水果店
          </div>

          <div className="merchant-logo-subtitle">
            商家后台
          </div>
        </div>
      </div>

      {/* inlineCollapsed 是 antd Menu 的折叠模式：只留图标，鼠标悬停弹出名称。
          折叠态下外层 aside 的宽度也要跟着变，否则图标会被挤到左边。 */}
      <Menu
        mode="inline"
        theme="dark"
        inlineCollapsed={collapsed}
        items={visibleMenuItems}
        selectedKeys={[location.pathname]}
        onClick={handleMenuClick}
        className="merchant-menu"
      />
    </aside>
  )
}

export default Sidebar

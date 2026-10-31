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
import { useLocation, useNavigate } from 'react-router'

import LogoMark from '../components/LogoMark'
import { isMerchantAdmin } from '../utils/authStorage'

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
    <aside className="merchant-sidebar">
      <div className="merchant-logo">
        <LogoMark className="merchant-logo-mark" />

        <div>
          <div className="merchant-logo-title">
            AI 水果店
          </div>

          <div className="merchant-logo-subtitle">
            商家后台
          </div>
        </div>
      </div>

      <Menu
        mode="inline"
        theme="dark"
        items={visibleMenuItems}
        selectedKeys={[location.pathname]}
        onClick={handleMenuClick}
        className="merchant-menu"
      />
    </aside>
  )
}

export default Sidebar

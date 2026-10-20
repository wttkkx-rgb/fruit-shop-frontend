import { Navigate } from 'react-router'

import { isMerchantAdmin } from '../utils/authStorage'

/**
 * 仅管理员可进入的路由。
 *
 * 这里拦住的是「界面」，不是「数据」：真正的越权防护在
 * AdminCheckInterceptor（后端根据已验签 JWT 里的 role 判定）。
 * 前端守卫的作用是不让员工点进一个注定报错的页面。
 */
function AdminRoute({ children }) {
  if (!isMerchantAdmin()) {
    return (
      <Navigate
        to="/merchant/dashboard"
        replace
      />
    )
  }

  return children
}

export default AdminRoute

import { Navigate, Route, Routes } from 'react-router'

import MerchantLayout from '../layout/MerchantLayout'
import AfterSalesDetail from '../pages/afterSales/AfterSalesDetail'
import AfterSalesList from '../pages/afterSales/AfterSalesList'
import AIAssistant from '../pages/aiAssistant/AIAssistant'
import AIHistory from '../pages/aiAssistant/AIHistory'
import CustomerDetail from '../pages/customers/CustomerDetail'
import CustomerList from '../pages/customers/CustomerList'
import CustomerPreference from '../pages/customers/CustomerPreference'
import Dashboard from '../pages/dashboard/Dashboard'
import EmployeeManagement from '../pages/employees/EmployeeManagement'
import Settings from '../pages/settings/Settings'
import InventoryEdit from '../pages/inventory/InventoryEdit'
import InventoryList from '../pages/inventory/InventoryList'
import LowStock from '../pages/inventory/LowStock'
import StockRecords from '../pages/inventory/StockRecords'
import Login from '../pages/login/Login'
import OrderDetail from '../pages/orders/OrderDetail'
import OrderList from '../pages/orders/OrderList'
import ProductAdd from '../pages/products/ProductAdd'
import ProductDetail from '../pages/products/ProductDetail'
import ProductEdit from '../pages/products/ProductEdit'
import ProductList from '../pages/products/ProductList'
import ShippingDetail from '../pages/shipping/ShippingDetail'
import ShippingList from '../pages/shipping/ShippingList'
import { isMerchantLoggedIn } from '../utils/authStorage'
import AdminRoute from './AdminRoute'
import ProtectedRoute from './ProtectedRoute'

function HomeRedirect() {
  return (
    <Navigate
      to={
        isMerchantLoggedIn()
          ? '/merchant/dashboard'
          : '/login'
      }
      replace
    />
  )
}

function MerchantRoutes() {
  return (
    <Routes>
      {/* 网站根地址 */}
      <Route path="/" element={<HomeRedirect />} />

      {/* 登录页面 */}
      <Route path="/login" element={<Login />} />

      {/* 受登录保护的商家后台 */}
      <Route
        path="/merchant"
        element={
          <ProtectedRoute>
            <MerchantLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />

        <Route path="dashboard" element={<Dashboard />} />

        <Route path="products" element={<ProductList />} />
        <Route path="products/add" element={<ProductAdd />} />
        <Route path="products/:id/edit" element={<ProductEdit />} />
        <Route path="products/:id" element={<ProductDetail />} />

        <Route path="inventory" element={<InventoryList />} />
        <Route path="inventory/low-stock" element={<LowStock />} />
        <Route path="inventory/:id/edit" element={<InventoryEdit />} />
        <Route path="inventory/:id/records" element={<StockRecords />} />

        <Route path="orders" element={<OrderList />} />
        <Route path="orders/:id" element={<OrderDetail />} />

        <Route path="shipping" element={<ShippingList />} />
        <Route path="shipping/:id" element={<ShippingDetail />} />

        <Route path="after-sales" element={<AfterSalesList />} />
        <Route
          path="after-sales/:id"
          element={<AfterSalesDetail />}
        />

        <Route path="customers" element={<CustomerList />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route
          path="customers/:id/preferences"
          element={<CustomerPreference />}
        />

        <Route
          path="employees"
          element={
            <AdminRoute>
              <EmployeeManagement />
            </AdminRoute>
          }
        />

        <Route
          path="settings"
          element={
            <AdminRoute>
              <Settings />
            </AdminRoute>
          }
        />

        <Route path="ai-assistant" element={<AIAssistant />} />
        <Route
          path="ai-assistant/history"
          element={<AIHistory />}
        />
      </Route>

      {/* 找不到地址 */}
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  )
}

export default MerchantRoutes

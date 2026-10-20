import { Outlet } from 'react-router'

import './MerchantLayout.css'
import Sidebar from './Sidebar'
import MerchantHeader from './Header'

function MerchantLayout() {
  return (
    <div className="merchant-layout">
      <Sidebar />

      <div className="merchant-main">
        <MerchantHeader />

        <main className="merchant-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default MerchantLayout

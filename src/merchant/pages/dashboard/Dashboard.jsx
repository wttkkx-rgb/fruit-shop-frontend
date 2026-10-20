import './Dashboard.css'

import StatCards from './components/StatCards'
import SalesChart from './components/SalesChart'
import OrderChart from './components/OrderChart'
import ProductRanking from './components/ProductRanking'
import StockWarning from './components/StockWarning'
import RecentOrders from './components/RecentOrders'
import AIInsights from './components/AIInsights'

function Dashboard() {
  return (
    <div className="dashboard-page">
      <StatCards />

      <section className="dashboard-chart-section">
        <div className="sales-chart-area">
          <SalesChart />
        </div>

        <div className="order-chart-area">
          <OrderChart />
        </div>
      </section>

      <section className="dashboard-analysis-section">
        <div className="product-ranking-area">
          <ProductRanking />
        </div>

        <div className="stock-warning-area">
          <StockWarning />
        </div>
      </section>

      <section className="dashboard-orders-section">
        <RecentOrders />
      </section>

      <section className="dashboard-ai-section">
        <AIInsights />
      </section>
    </div>
  )
}

export default Dashboard

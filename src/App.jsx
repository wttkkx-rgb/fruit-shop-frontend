import { ConfigProvider } from 'antd'

import MerchantRoutes from './merchant/routes/MerchantRoutes'
import { appTheme } from './merchant/styles/theme'
import './merchant/styles/variables.css'
import './merchant/styles/global.css'

function App() {
  return (
    <ConfigProvider theme={appTheme}>
      <MerchantRoutes />
    </ConfigProvider>
  )
}

export default App

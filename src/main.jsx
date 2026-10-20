import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App as AntdApp } from 'antd'

import App from './App.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* component={false}：不额外插 DOM 节点，只把 message/notification/modal
        的容器挂在根部，页面被卸载时提示条不会被一起带走 */}
    <AntdApp component={false}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AntdApp>
  </StrictMode>
)

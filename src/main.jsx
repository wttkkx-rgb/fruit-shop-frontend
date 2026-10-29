import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App as AntdApp } from 'antd'

import App from './App.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/*
      component 必须是一个合法的组件名（"div"），不能是 false：
      antd v6 默认开启 cssVar，`<App component={false}>` 会持续打
      「When using cssVar, ensure component is assigned a valid React component string」。

      用 display:contents 抹掉这个 div 的盒子 —— 它不出现在布局里，
      子节点的排布与没有这个包裹层时完全一致。message/notification/modal
      的容器仍然挂在根部，页面卸载时提示条不会被带走。
    */}
    <AntdApp component="div" style={{ display: 'contents' }}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AntdApp>
  </StrictMode>
)

# 水果店商家管理系统 · 前端

AI 水果店商家管理系统的商家端页面：商品、库存、订单、发货、售后、客户、员工，以及一个能自然语言操作的 AI 助手。

## 技术栈

| 类别 | 选型 |
| --- | --- |
| 框架 | React 19 + Vite 8（rolldown） |
| UI | Ant Design 6.5 |
| 路由 | react-router 8 |
| 图表 | ECharts 6 |
| Markdown | react-markdown + remark-gfm（AI 回复渲染用） |
| Lint | oxlint |

## 跑起来

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 产物在 dist/
```

后端默认在 `8080`。开发态走 `vite.config.js` 里的代理；生产态用 nginx 把 `/api/` 反代到 `8080` 并剥掉 `/api` 前缀。

```bash
cp .env.example .env    # 需要改后端地址时才用
```

## 目录结构

```
src/
├── main.jsx              入口，antd App 容器挂在最外层
├── merchant/
│   ├── api/              每个业务模块一个文件，统一走 utils/request.js
│   ├── pages/            10 个页面模块：dashboard / products / inventory /
│   │                     orders / shipping / afterSales / customers /
│   │                     employees / aiAssistant / login
│   ├── layout/           侧边栏 + 顶栏（通知、头像）
│   └── utils/            request.js、imageAddress.js
└── database/mysql/       建表 + 种子数据脚本
```

## 约定

**接口层**
- 后端统一返回 `{ code, msg, data }`，`code !== 1` 抛错；`msg === 'NOT_LOGIN'` 清本地鉴权并跳登录。
- 鉴权头是 `token`，不是 `Authorization`，本地存 `localStorage['merchant_auth']`。
- 错误提示统一 `error?.message || '兜底文案'`，不吞异常。

**提示条**
- `main.jsx` 里用 `<AntdApp component={false}>` 包住整个应用，各页面用 `AntdApp.useApp()` 取 `message`。
- 不要用 `message.useMessage()` 在页面内挂 `contextHolder` —— 组件卸载时提示条会被一起带走，「保存成功后跳转」这种场景会看不见提示。

**图片地址**
- 一律走 `utils/imageAddress.js` 判断。它认 `/` 开头的站内相对路径，因为后端的本地兜底上传返回的是 `/api/uploads/...`，漏掉这条会把地址当文本塞进头像里。

**角色**
- 管理员判定每次从 `user.role` 现算，不读 localStorage 里缓存的 `accountType`。
- 管理员重置密码后，员工登录会被弹一个关不掉的改密框。这时 `isMerchantLoggedIn()`
  刻意返回 `false` —— 待改密的会话不算已登录，刷新页面也绕不过去。

**列表排序**
- 列头排序一律走 `utils/tableSort.js`，把 antd 的 sorter 翻成后端的
  `sortField` / `sortOrder`。字段名必须和后端 `SortSpec` 白名单里的键一致。
- 不要在列上写 `sorter: (a, b) => ...`：那只排当前页的几条，翻页就失效。

## 已知未做

- 员工列表的关键字 / 职位 / 状态筛选仍是「当前页内」的客户端过滤，
  后端 `/merchant` 只接 `name` 一个条件。搜不在当前页的人搜不到。
- 搜索关键字里的 `%` 和 `_` 会被当成 LIKE 通配符。

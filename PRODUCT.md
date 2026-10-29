# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

既有代码库：React 19 + Vite 8 + Ant Design 6（前端 `Website/`），Spring Boot 4 + MyBatis + MySQL（后端 `fruit-shop-backend/`）。本文件在代码库成形后补写，栈为既有事实而非选择。

## Users

- **主要用户**：水果店的店主与管理员（角色 admin），在店内或办公室的桌面浏览器上完成日常经营决策。
- **次要用户**：店铺员工（角色 employee：运营、仓管、客服、采购、财务等），按权限查看与处理各自模块。
- 均为中文用户，桌面端为主，最小支持 1440 桌面与移动浏览器可打开（未做移动端专门设计）。

## Product Purpose

AI 水果店商家管理系统：让一家水果店在单一后台完成商品、库存、订单、发货、售后、客户（CRM）与员工管理，并由 AI 经营助手基于店铺真实数据回答经营问题、生成待确认的写操作提案。成功 = 商家能不写 SQL 就看清经营状况并完成日常操作。

## Positioning

**先提案、后执行**的 AI 经营助手：模型对库存、价格、订单、售后的任何写操作都只生成 `pending` 提案，由商家人工确认后才真正落库——这是 neighboring 通用后台无法照抄的机制。

## Operating Context

- 单商家演示环境：全库只有 `MERCHANT0001` 一个商家，多商家隔离仅保留字段。
- 部署形态：nginx 托管前端 + 反代 `/api` 到 Spring Boot（8080）；本地开发走 Vite 5173 代理。
- 数据来源：MySQL `ai_fruit_store`，种子数据由 `Website/database/mysql/02_seed_data.sql` 生成（账号形如 `fruit_user_01`，密码形如 `Fruit@012026`）。
- AI 依赖外部大模型（DeepSeek / 阿里百炼，OpenAI 兼容协议），未配置 Key 时自动降级为本地规则分析。

## Capabilities and Constraints

- 九大模块：数据总览、商品、库存（含低库存预警/库存流水）、订单、发货、售后、客户 CRM、员工管理（仅管理员）、AI 经营助手（含会话历史）。
- 鉴权：JWT（请求头 `token`），角色 admin / employee，员工管理仅 admin 可见。
- AI 聊天为 SSE 流式（`POST /merchant/ai-assistant/chat/stream`，事件 delta/done/error）；同步接口保留为兜底。
- 业务失败返回 HTTP 200 + `code` 字段（`code=1` 成功），前端 `request.js` 依赖该契约——改动属破坏性架构决策。
- 通知链路目前只接库存预警一条。

## Brand Commitments

- 名称「AI 水果店」，品牌标识为手绘 LogoMark（绿色圆角方章 + 柑果叶片，`src/merchant/components/LogoMark.jsx`）。
- 品牌绿（#1F7A45 系）为唯一主色；视觉世界观命名为「果园清早」，详见 DESIGN.md。

## Evidence on Hand

- 《AI水果店商家管理系统接口文档 V1.0》（项目根目录 md + pdf）。
- 种子数据：9 个模块的真实演示数据（商品 23、订单 25、售后 20 等），图片为 emoji 占位图。
- 后端 263 个自动化测试；浏览器实拍截图（登录、总览、商品、订单、售后、AI 助手页）。

## Product Principles

1. **数据真实**：AI 回答和提案必须基于店铺真实数据，工具直查数据库。
2. **先确认后执行**：模型永远不能直接改业务表。
3. **单商家演示诚实化**：不假装多租户，演示限制写在明处。
4. **中文优先**：界面、术语、提交信息、文档全部中文。

## Accessibility & Inclusion

- 文本对比度按 WCAG AA（≥4.5:1）校准，色板标注了实测值（见 variables.css 注释）。
- 尊重 `prefers-reduced-motion`；键盘焦点有可见环（`:focus-visible`）。

---
name: AI 水果店商家后台
description: 水果店经营管理系统——绿调暖中性、数据密度优先的运营界面
colors:
  primary: "#1F7A45"
  primary-dark: "#1D6E3F"
  primary-deeper: "#175A35"
  primary-bg: "#E7F3EA"
  primary-wash: "#F2F9F4"
  ink: "#1C2B22"
  body-text: "#3F5548"
  secondary-text: "#5F7166"
  faint-text: "#64766C"
  page-bg: "#F3F6F2"
  card-bg: "#FFFFFF"
  soft-bg: "#F6F8F5"
  subtle-bg: "#FAFBF9"
  border: "#E3EAE4"
  border-strong: "#D3DED6"
  divider: "#EBF0EB"
  sidebar-bg: "#16302B"
  sidebar-bg-deep: "#0A1815"
  sidebar-glow-teal: "rgba(45, 160, 140, 0.35)"
  sidebar-text: "#B8C7BE"
  sidebar-text-dim: "#8FA096"
  sidebar-selected: "#1F7A45"
  success: "#157E45"
  warning: "#9C6607"
  danger: "#BE3B2B"
  info: "#2C6E9E"
  warning-bg: "#F8EFDC"
  danger-bg: "#FAEEEA"
  info-bg: "#E9F1F7"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'HarmonyOS Sans SC', 'MiSans', 'Microsoft YaHei UI', 'Microsoft YaHei', sans-serif"
    fontSize: "30px"
    fontWeight: 650
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'HarmonyOS Sans SC', 'MiSans', 'Microsoft YaHei UI', 'Microsoft YaHei', sans-serif"
    fontSize: "21px"
    fontWeight: 650
    letterSpacing: "-0.01em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'HarmonyOS Sans SC', 'MiSans', 'Microsoft YaHei UI', 'Microsoft YaHei', sans-serif"
    fontSize: "17px"
    fontWeight: 650
    letterSpacing: "-0.01em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'HarmonyOS Sans SC', 'MiSans', 'Microsoft YaHei UI', 'Microsoft YaHei', sans-serif"
    fontSize: "14px"
    fontWeight: 400
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'HarmonyOS Sans SC', 'MiSans', 'Microsoft YaHei UI', 'Microsoft YaHei', sans-serif"
    fontSize: "13px"
    fontWeight: 600
  caption:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'HarmonyOS Sans SC', 'MiSans', 'Microsoft YaHei UI', 'Microsoft YaHei', sans-serif"
    fontSize: "12px"
    fontWeight: 400
  stat:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'HarmonyOS Sans SC', 'MiSans', 'Microsoft YaHei UI', 'Microsoft YaHei', sans-serif"
    fontSize: "24px"
    fontWeight: 650
    letterSpacing: "-0.01em"
  statLg:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'HarmonyOS Sans SC', 'MiSans', 'Microsoft YaHei UI', 'Microsoft YaHei', sans-serif"
    fontSize: "26px"
    fontWeight: 650
    letterSpacing: "-0.01em"
  mono:
    fontFamily: "ui-monospace, 'Cascadia Code', Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  logo: "9px"
  bubble: "14px"
  bubble-tail: "4px"
  pill: "999px"
spacing:
  page: "24px"
  section: "24px"
  inline: "16px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
  button-primary-hover:
    backgroundColor: "{colors.primary-dark}"
  card:
    backgroundColor: "{colors.card-bg}"
    rounded: "{rounded.lg}"
  table-header:
    backgroundColor: "{colors.subtle-bg}"
    textColor: "{colors.body-text}"
  menu-item-selected:
    backgroundColor: "{colors.primary-bg}"
    textColor: "{colors.primary-deeper}"
---

# Design System: AI 水果店商家后台

## Overview

**Creative North Star: "果园清早"**

一套为「早晨清点果园」的商家设计的运营界面：纸面一样安静的绿调底色，墨绿的字，品牌绿只出现在「行动」和「状态」上。数据密度优先——表格是第一主角，装饰被压缩到只剩阴影的层次和一处处绿色细节。所有中性色都带一点绿相（hue ≈ 140 的暖灰），让整站和品牌绿同属一个色族，而不是灰色加一个绿按钮。

对比度是硬规则：正文与占位文本 ≥4.5:1（每个色值都在 `variables.css` 注释里标了实测值）。动效克制到只有一次编排——路由切换时内容轻抬入场（260ms，指数缓出），图表自带动画一律关闭。

**Key Characteristics:**
- 墨绿深色侧栏 × 纸面浅色内容区：整站第一眼的明暗对比
- 绿调暖中性色阶（不是 Tailwind 默认灰）
- 等宽数字（tabular-nums）贯穿所有表格与统计
- 分层软影（带偏移），零偏移光晕被禁止
- 浏览器原生表面（选区/光标/滚动条/焦点环）全部取自色板

## Colors

绿主色 + 绿调暖中性阶，语义色全部为「文本安全档」（白底 ≥4.5:1）。

### Primary
- **果园绿** (#1F7A45)：唯一品牌色。主按钮、选中菜单、链接、AI 助手头像、图表主线。白底 5.35:1，白字在其上同值。
- **深果园绿** (#1D6E3F) / **墨果园绿** (#175A35)：hover 与 active 递进；菜单选中文字用 #175A35。
- **浅绿章** (#E7F3EA) / **绿洗** (#F2F9F4)：选中态底、图标气泡底；行 hover、更浅的容器。

### Neutral
- **墨绿黑** (#1C2B22)：标题（14.81:1）。
- **深叶灰** (#3F5548)：正文（8.06:1）；也是 AI 聊天里「商家一侧」的气泡与头像色。
- **苔灰** (#5F7166)：副标题、说明文字（5.20:1）。
- **雾灰** (#64766C)：时间戳等次级元信息（4.83:1，占位文本同值）。
- **纸面** (#F3F6F2)：页面底色；**卡白** (#FFFFFF)：卡片；**浅底** (#F6F8F5) / **极浅底** (#FAFBF9)：卡内分区与表头。
- **叶脉线** (#E3EAE4) / **强叶脉** (#D3DED6)：边框两级；**分隔线** (#EBF0EB)：行分隔。

### Semantic
- **成功绿** (#157E45)、**琥珀** (#9C6607)、**砖红** (#BE3B2B)、**湖蓝** (#2C6E9E)：全部按文本档校准；配套浅底 `*-bg`（warning-bg #F8EFDC、danger-bg #FAEEEA、info-bg #E9F1F7）用于状态标签底色。

### Named Rules
**一绿原则。** 品牌绿只授予「行动」与「店铺的大脑」（AI 助手）；数据、警示、状态各用各的语义色，品牌色永不做警示色。
**禁用默认灰。** Tailwind/AntD 默认灰（#1d2939、#98a2b3、#f5f7fa 一族）一律不得回流，新增中性色必须出自 variables.css 的色阶。

## Typography

**Body Font:** 系统 UI 栈 + 中文优先回退（PingFang SC / HarmonyOS Sans SC / MiSans / Microsoft YaHei UI）
**Label/Mono Font:** ui-monospace（仅登录页演示账号、code 芯片）

**Character:** 不加载任何 webfont——中文界面下系统字体就是最稳的质感；层级靠字重 650/600/500 与 21→17→14→13→12 的紧凑阶梯，标题统一 -0.01em 收字距。

### Hierarchy
- **Headline** (650, 21px)：页面主标题（page-title）。
- **Title** (650, 17px)：顶栏页题、卡片题。
- **Body** (400, 14px)：正文与表格；数字一律 `font-variant-numeric: tabular-nums`。
- **Label** (600, 13px)：表头、统计卡题（12px 用于时间戳与元信息）。

### Named Rules
**等宽法则。** 金额、数量、时间出现在表格或统计卡里必须等宽，列宽不随内容抖动。

## Layout

左侧 236px 固定侧栏 + 右侧自适应主区。主区：64px 顶栏（页题 + 副题 + 通知/用户），下方 24px 内边距的内容区。内容区 = 统计卡行（AntD 栅格，xs24/sm12/md8/xl4）+ 卡片分区（flex 2:1，≤900px 转纵排）。表格密度由 AntD 组件令牌控制：单元格 13px×12px。多列表格的宽度预算：内容区约 1034px，固定列宽总和不得超过它。

## Elevation & Depth

分层软影系统，绿黑基调（rgba(21,38,28,…)），全部带偏移——零偏移的彩色光晕在这里被视为装饰缺陷。三级：

### Shadow Vocabulary
- **rest** (`0 1px 2px rgba(21,38,28,.05), 0 1px 3px rgba(21,38,28,.06)`)：卡片静默态。
- **hover** (`0 2px 4px rgba(21,38,28,.05), 0 10px 28px -6px rgba(21,38,28,.10)`)：卡片悬停 / 统计卡上浮 2px。
- **overlay** (`0 2px 6px rgba(21,38,28,.06), 0 20px 48px -12px rgba(21,38,28,.16)`)：Modal / Dropdown / Popover / 登录卡。

### Named Rules
**阴影即状态。** 阴影只随状态出现（hover、浮层），不作为静态装饰；统计卡的上浮配影子，列表行 hover 只换底色不加影。

## Shapes

圆角三级：控件 8px、卡片/弹层 12px、小元素（Tag、code 芯片）6px。边框一律 1px 叶脉线，card 内再用 divider 分区。品牌章是唯一的异形：34px 圆角方章（9px 半径）内的柑果图形，出现于侧栏与登录页。

## Components

### Buttons
- **Shape:** 8px 圆角，字重 500。
- **Primary:** 果园绿底白字，带 1px 偏移投影（`0 1px 2px rgba(21,38,28,.12)`）；hover 深绿。
- **Default / Link:** 无投影（defaultShadow: none）；表格内操作用 link 按钮（品牌绿文字）。
- **Danger link:** 砖红文字，用于删除类操作。

### Cards
- **Corner:** 12px；**Border:** 1px 叶脉线；**Shadow:** rest，hover 升至 hover 档。
- **统计卡:** 图标气泡（40px 浅绿章）在上，题 13px，数字 24px/650 等宽。

### Tables
- **表头:** 极浅底 #FAFBF9、13px/600 深叶灰、无竖分隔线。
- **行:** 分隔线用 divider，hover 绿洗 #F4F9F5；单元格 13×12。
- **列宽纪律:** 固定列宽总和 ≤ 容器（1034px）；时间列显示 `YYYY-MM-DD HH:mm:ss`（formatDateTime），等宽数字。

### Tags
- 6px 圆角、字重 500；状态标签 = 语义浅底 + 语义深字（如 warning-bg 上琥珀字）。

### Inputs
- 8px 圆角、叶脉线边框；聚焦 = 3px 品牌绿柔环（controlOutline）；光标 `caret-color` 品牌绿。

### Navigation
- **深色玻璃侧栏**（「墨绿夜幕 × 玻璃拟态」）：236px 宽，底色为深青绿渐变
  （#16302B → #0A1815），叠加两处品牌色光斑（左上品牌绿、右下青绿）——
  光斑是玻璃态 blur 的「可折射物」。菜单行 40px、10px 边距、8px 圆角；
  普通项 #B8C7BE，hover 白色 7% 洗底；
  **选中项 = 玻璃态**：白色 10% 半透明底 + backdrop-filter blur(14px) + 白色 16% 细描边，
  深底上轻盈通透，不与内容区争夺视觉权重。
- 品牌章在深底上带 1px 白色微描边；标题白字、副题雾灰。
- 顶栏保持纸白：页题 17px/650 + 12px 雾灰副题（每页一段固定说明文案）。

### AI 聊天（签名组件）
- 助手侧：品牌绿头像 + 白卡气泡（Markdown 渲染）；商家侧：深叶灰头像 + 深叶灰气泡白字——品牌绿只属于助手。
- 待确认操作卡：浅绿章底 + 果园绿标题 + 主绿「确认执行」按钮；流式输出时气泡尾部有 1s 闪烁光标。

## Do's and Don'ts

### Do:
- **Do** 新增颜色前先查 `variables.css`；没有合适的令牌就加令牌，不写裸 hex。
- **Do** 时间显示统一走 `formatDateTime`（`utils/dateTime.js`），等宽、带空格不带 T。
- **Do** 表格列宽改动后用「1440 视口 + 溢出检测」验证：无横向滚动、无单元格换行。

### Don't:
- **Don't** 使用 Tailwind/AntD 默认灰色值，或任何不在色板里的中性灰。
- **Don't** 用品牌绿表达警告/危险，或在品牌绿上放低于 4.5:1 的白字。
- **Don't** 添加零偏移彩色光晕、渐变文字、左侧彩色粗边条等装饰性套路。
- **Don't** 给图表开自带动画（ECharts `animation: false` 是既定配置）。

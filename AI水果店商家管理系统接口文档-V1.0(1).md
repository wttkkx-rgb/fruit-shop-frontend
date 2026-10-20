
# AI 水果店商家管理系统接口文档 V1.0

> 文档日期：2026-08-01  
> 适用项目：AI 水果店商家网页端  
> 后端开发工具：IntelliJ IDEA  
> 后端技术方向：Java 17 + Spring Boot 3.x + MyBatis / MyBatis-Plus + MySQL  
> 前端技术栈：React 19 + Vite 8 + React Router 8 + Ant Design 6 + ECharts 6

## 文档说明

当前 Website 源码中的商品、库存、订单、售后、客户和 AI 会话主要使用 mock 数据与浏览器 `localStorage`。本文档是根据当前真实页面、表单字段、状态值和数据结构整理的 **前后端联调约定**，不是已经上线的后端接口清单。

接口路径、请求字段和返回字段应由前后端共同按本文档实现。后端不应直接照搬浏览器存储逻辑；涉及操作人、时间、状态流转和业务校验的字段，应由后端生成或校验。

---

## 0. 公共约定

### 0.1 基础信息

| 项目 | 约定 |
| --- | --- |
| 基础路径 | `/api` |
| 请求编码 | UTF-8 |
| 默认请求格式 | `application/json` |
| 文件上传格式 | `multipart/form-data` |
| 时间格式 | `YYYY-MM-DD HH:mm:ss` |
| 日期格式 | `YYYY-MM-DD` |
| 金额类型 | `number`，单位为人民币元 |
| 主键类型 | `string` |
| 成功响应码 | `code = 1` |
| 失败响应码 | `code = 0` |
| 分页默认值 | `page = 1`，`pageSize = 10` |

### 0.2 身份认证

除登录接口外，所有接口均需在请求头中携带 JWT：

```http
token: 登录接口返回的 JWT
```

未登录、令牌无效或令牌过期时，固定返回：

```json
{
  "code": 0,
  "msg": "NOT_LOGIN",
  "data": null
}
```

前端收到 `msg = "NOT_LOGIN"` 后，应清除本地登录信息并跳转到 `/login`。

### 0.3 公共响应格式

参数说明：

| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| code | number | 必须 | 1 成功，0 失败 |
| msg | string | 非必须 | 成功提示或错误信息 |
| data | object / array / string / null | 非必须 | 业务数据 |

成功样例：

```json
{
  "code": 1,
  "msg": "success",
  "data": {}
}
```

失败样例：

```json
{
  "code": 0,
  "msg": "商品不存在",
  "data": null
}
```

### 0.4 分页响应格式

分页列表统一使用：

```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "total": 25,
    "rows": []
  }
}
```

| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| data.total | number | 必须 | 满足条件的总记录数 |
| data.rows | object[] | 必须 | 当前页数据 |

### 0.5 通用状态枚举

#### 商品状态

| 值 | 含义 |
| --- | --- |
| onSale | 已上架 |
| offSale | 已下架 |

#### 库存状态

| 值 | 判断条件 | 含义 |
| --- | --- | --- |
| normal | stock >= 10 | 库存充足 |
| low | 0 < stock < 10 | 库存偏低 |
| out | stock = 0 | 已售罄 |

> 当前商品列表页面的“售罄”筛选值使用了 `empty`，库存模块使用了 `out`。接口统一使用 `out`，前端应在 `productApi.js` 中映射，或把商品筛选值统一改成 `out`。

#### 订单状态

| 值 | 含义 |
| --- | --- |
| pendingPayment | 待付款 |
| pendingShipment | 待发货 |
| shipped | 已发货 |
| completed | 已完成 |
| afterSale | 售后处理中 |
| cancelled | 已取消 |

#### 支付状态

| 值 | 含义 |
| --- | --- |
| unpaid | 未支付 |
| paid | 已支付 |
| refunded | 已退款 |

#### 售后类型

| 值 | 含义 |
| --- | --- |
| refundOnly | 仅退款 |
| returnRefund | 退货退款 |
| replacement | 换货补发 |

#### 售后状态

| 值 | 含义 |
| --- | --- |
| pending | 待处理 |
| processing | 处理中 |
| approved | 已通过 |
| completed | 已完成 |
| rejected | 已拒绝 |

#### 客户会员等级

| 值 | 含义 |
| --- | --- |
| vip | VIP 客户 |
| gold | 黄金会员 |
| silver | 白银会员 |
| normal | 普通客户 |

#### 客户状态

| 值 | 含义 |
| --- | --- |
| active | 正常 |
| inactive | 停用 |

#### AI 消息角色

| 值 | 含义 |
| --- | --- |
| user | 商家发送的消息 |
| assistant | AI 回复 |

---

## 1. 公共数据模型

### 1.1 商品对象 Product

| 字段名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 商品 ID |
| name | string | 必须 | 商品名称，最多 50 个字符 |
| category | string | 必须 | 商品分类 |
| subtitle | string | 非必须 | 商品副标题，最多 80 个字符 |
| image | string | 必须 | 商品图片访问地址；演示数据可能为 emoji |
| price | number | 必须 | 销售价格，最小 0.01 |
| originalPrice | number | 非必须 | 商品原价，不得低于销售价格 |
| stock | number | 必须 | 当前库存，非负整数 |
| spec | string | 必须 | 商品规格 |
| unit | string | 必须 | 件、盒、箱、斤、千克等 |
| origin | string | 非必须 | 商品产地 |
| shippingPlace | string | 非必须 | 发货地点 |
| shelfLife | string | 非必须 | 保质期 |
| storageMethod | string | 非必须 | 保存方式 |
| description | string | 必须 | 商品介绍，最多 500 个字符 |
| status | string | 必须 | `onSale` 或 `offSale` |
| sales | number | 非必须 | 累计销量 |
| createdAt | string | 非必须 | 创建时间 |
| updateTime | string | 非必须 | 更新时间；保留该命名以兼容当前商品表格 |

### 1.2 库存变动记录 StockRecord

| 字段名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 记录 ID |
| productId | string | 必须 | 商品 ID |
| productName | string | 必须 | 商品名称 |
| adjustmentType | string | 必须 | `increase`、`decrease`、`set` |
| adjustmentLabel | string | 必须 | 增加库存、减少库存、直接设置 |
| quantity | number | 必须 | 调整数量 |
| beforeStock | number | 必须 | 调整前库存 |
| afterStock | number | 必须 | 调整后库存 |
| unit | string | 必须 | 库存单位 |
| reason | string | 必须 | 调整原因，最多 100 个字符 |
| operator | string | 必须 | 操作人，由后端根据登录用户生成 |
| createdAt | string | 必须 | 变动时间 |

### 1.3 订单商品 OrderProduct

| 字段名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 商品 ID |
| name | string | 必须 | 商品名称 |
| image | string | 非必须 | 商品图片 |
| spec | string | 非必须 | 商品规格 |
| quantity | number | 必须 | 购买数量 |
| price | number | 必须 | 下单时商品单价 |

### 1.4 订单对象 Order

| 字段名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 订单 ID |
| orderNo | string | 必须 | 订单编号 |
| customerName | string | 必须 | 收货人姓名 |
| customerPhone | string | 必须 | 联系电话 |
| products | OrderProduct[] | 必须 | 商品列表 |
| totalAmount | number | 必须 | 订单实付金额 |
| shippingFee | number | 非必须 | 运费，默认 0 |
| discountAmount | number | 非必须 | 优惠金额，默认 0 |
| orderStatus | string | 必须 | 订单状态 |
| paymentStatus | string | 必须 | 支付状态 |
| receiverAddress | string | 必须 | 收货地址 |
| createdAt | string | 必须 | 下单时间 |
| shippingCompany | string | 非必须 | 物流公司 |
| trackingNo | string | 非必须 | 物流单号 |
| shippingRemark | string | 非必须 | 发货备注 |
| shippedAt | string | 非必须 | 发货时间 |
| logisticsTimeline | object[] | 非必须 | 物流时间线 |

`logisticsTimeline` 项：

| 字段名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 时间线 ID |
| title | string | 必须 | 节点标题 |
| description | string | 非必须 | 节点说明 |
| time | string | 必须 | 节点时间 |

### 1.5 售后对象 AfterSales

| 字段名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 售后 ID |
| afterSalesNo | string | 必须 | 售后编号 |
| orderId | string | 必须 | 关联订单 ID |
| orderNo | string | 必须 | 关联订单编号 |
| customerName | string | 必须 | 客户姓名 |
| customerPhone | string | 必须 | 联系电话 |
| product | OrderProduct | 必须 | 售后商品 |
| afterSalesType | string | 必须 | 售后类型 |
| reason | string | 必须 | 申请原因 |
| refundAmount | number | 必须 | 申请退款金额 |
| status | string | 必须 | 售后状态 |
| evidenceImages | string[] | 非必须 | 客户凭证图片 |
| merchantRemark | string | 非必须 | 商家处理备注 |
| processingTimeline | object[] | 非必须 | 处理时间线 |
| createdAt | string | 必须 | 申请时间 |
| updatedAt | string | 必须 | 更新时间 |

`processingTimeline` 项：

| 字段名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 时间线 ID |
| status | string | 必须 | 处理后的状态 |
| title | string | 必须 | 操作标题 |
| remark | string | 非必须 | 商家备注 |
| operator | string | 必须 | 操作人 |
| time | string | 必须 | 操作时间 |

### 1.6 客户对象 Customer

| 字段名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 客户 ID |
| name | string | 必须 | 客户姓名 |
| phone | string | 必须 | 手机号；列表可脱敏，详情按权限返回 |
| avatar | string | 非必须 | 头像地址或姓名首字 |
| city | string | 非必须 | 所在城市 |
| memberLevel | string | 必须 | 会员等级 |
| status | string | 必须 | 客户状态 |
| orderCount | number | 必须 | 累计订单数 |
| totalSpent | number | 必须 | 累计消费金额 |
| lastOrderAt | string | 非必须 | 最近下单时间 |
| registeredAt | string | 必须 | 注册时间 |
| tags | string[] | 非必须 | 客户标签，最多 10 个 |
| preferredCategories | string[] | 非必须 | 购买偏好，最多 8 个 |
| remark | string | 非必须 | 客户备注，最多 500 个字符 |
| updatedAt | string | 非必须 | 更新时间 |

### 1.7 AI 消息 AIMessage

| 字段名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 消息 ID |
| role | string | 必须 | `user` 或 `assistant` |
| content | string | 必须 | 消息内容 |
| createdAt | string | 必须 | 发送时间 |

### 1.8 AI 会话 AISession

| 字段名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 会话 ID |
| title | string | 必须 | 会话标题；首次提问后可自动生成 |
| messages | AIMessage[] | 必须 | 会话消息 |
| createdAt | string | 必须 | 创建时间 |
| updatedAt | string | 必须 | 最近更新时间 |

### 1.9 通知对象 Notification

| 字段名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 通知 ID |
| title | string | 必须 | 通知标题 |
| content | string | 必须 | 通知内容 |
| type | string | 非必须 | `stock`、`order`、`afterSales` 等 |
| targetId | string | 非必须 | 关联业务 ID |
| targetPath | string | 非必须 | 前端跳转路径 |
| read | boolean | 必须 | 是否已读 |
| createdAt | string | 必须 | 创建时间 |
| timeText | string | 非必须 | “刚刚”“10 分钟前”等展示文本 |

---

## 2. 接口总览

| 模块 | 请求方式 | 请求路径 | 说明 |
| --- | --- | --- | --- |
| 登录 | POST | `/login` | 商家登录 |
| 登录 | GET | `/merchant/profile` | 当前商家信息 |
| 数据总览 | GET | `/merchant/dashboard` | 获取总览全部数据 |
| 商品 | GET | `/merchant/products` | 商品分页列表 |
| 商品 | GET | `/merchant/products/{id}` | 商品详情 |
| 商品 | POST | `/merchant/products` | 新增商品 |
| 商品 | PUT | `/merchant/products/{id}` | 修改商品 |
| 商品 | PATCH | `/merchant/products/{id}/status` | 修改上下架状态 |
| 商品 | DELETE | `/merchant/products/{id}` | 删除商品 |
| 上传 | POST | `/upload` | 上传商品图片 |
| 库存 | GET | `/merchant/inventory` | 库存列表 |
| 库存 | GET | `/merchant/inventory/low-stock` | 库存预警列表 |
| 库存 | POST | `/merchant/inventory/{productId}/adjustments` | 调整库存 |
| 库存 | GET | `/merchant/inventory/{productId}/records` | 库存变动记录 |
| 订单 | GET | `/merchant/orders` | 订单列表 |
| 订单 | GET | `/merchant/orders/{id}` | 订单详情 |
| 发货 | GET | `/merchant/shipping` | 发货订单列表 |
| 发货 | GET | `/merchant/shipping/{id}` | 发货详情 |
| 发货 | POST | `/merchant/shipping/{id}` | 确认发货 |
| 售后 | GET | `/merchant/after-sales` | 售后列表 |
| 售后 | GET | `/merchant/after-sales/{id}` | 售后详情 |
| 售后 | PATCH | `/merchant/after-sales/{id}/status` | 处理售后 |
| 客户 | GET | `/merchant/customers` | 客户列表 |
| 客户 | GET | `/merchant/customers/{id}` | 客户详情 |
| 客户 | PUT | `/merchant/customers/{id}/profile` | 修改资料与偏好 |
| 通知 | GET | `/merchant/notifications` | 通知列表 |
| 通知 | PATCH | `/merchant/notifications/{id}/read` | 单条已读 |
| 通知 | PATCH | `/merchant/notifications/read-all` | 全部已读 |
| AI | GET | `/merchant/ai-assistant/overview` | AI 页面概览 |
| AI | GET | `/merchant/ai-assistant/prompts` | 推荐提问 |
| AI | GET | `/merchant/ai-sessions/active/messages` | 当前会话消息 |
| AI | POST | `/merchant/ai-sessions` | 新建会话 |
| AI | GET | `/merchant/ai-sessions` | 历史会话列表 |
| AI | GET | `/merchant/ai-sessions/{id}` | 会话详情 |
| AI | PUT | `/merchant/ai-sessions/{id}/active` | 激活会话 |
| AI | POST | `/merchant/ai-sessions/active/messages` | 发送消息 |
| AI | DELETE | `/merchant/ai-sessions/active/messages` | 清空当前会话 |
| AI | DELETE | `/merchant/ai-sessions/{id}` | 删除会话 |

---

## 3. 登录与商家信息

### 3.1 商家登录

#### 3.1.1 基本信息

> 请求路径：`/login`
>
> 请求方式：`POST`
>
> 接口描述：校验商家账号密码，登录成功后返回 JWT 和商家信息。


#### 3.1.2 请求参数

参数格式：application/json


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| username | string | 必须 | 登录账号 |
| password | string | 必须 | 登录密码 |



请求数据样例：


```json
{
  "username": "admin",
  "password": "123456"
}
```



#### 3.1.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：登录令牌和当前商家信息。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiJ9.example",
    "user": {
      "id": "1",
      "username": "admin",
      "name": "老板",
      "role": "管理员"
    }
  }
}
```



#### 3.1.4 备注说明

前端应保存 `token` 和 `user`。真实环境不得继续使用源码中的演示账号校验逻辑。

### 3.2 获取当前商家信息

#### 3.2.1 基本信息

> 请求路径：`/merchant/profile`
>
> 请求方式：`GET`
>
> 接口描述：根据请求头中的 JWT 获取当前登录商家信息。


#### 3.2.2 请求参数

参数格式：无


无


#### 3.2.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：当前商家对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1",
    "username": "admin",
    "name": "老板",
    "role": "管理员"
  }
}
```



## 4. 数据总览

### 4.1 获取数据总览

#### 4.1.1 基本信息

> 请求路径：`/merchant/dashboard`
>
> 请求方式：`GET`
>
> 接口描述：一次性返回数据总览页面需要的统计卡片、销售趋势、订单状态、热销排行、库存预警、最新订单和 AI 建议。


#### 4.1.2 请求参数

参数格式：queryString


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| begin | string | 非必须 | 统计开始日期，格式 YYYY-MM-DD；默认最近 7 天 |
| end | string | 非必须 | 统计结束日期，格式 YYYY-MM-DD；默认当天 |



请求数据样例：


```json
/merchant/dashboard?begin=2026-07-26&end=2026-08-01
```



#### 4.1.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：总览聚合对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "statistics": {
      "todaySales": 3860,
      "todayOrderCount": 42,
      "pendingShipmentCount": 8,
      "afterSalesCount": 3,
      "lowStockCount": 5,
      "newCustomerCount": 12
    },
    "salesTrend": [
      {
        "date": "2026-07-26",
        "label": "周日",
        "salesAmount": 1280,
        "orderCount": 18
      }
    ],
    "orderStatusDistribution": [
      {
        "status": "pendingPayment",
        "name": "待付款",
        "count": 6
      },
      {
        "status": "pendingShipment",
        "name": "待发货",
        "count": 8
      }
    ],
    "hotProducts": [
      {
        "rank": 1,
        "productId": "1",
        "name": "红富士苹果",
        "sales": 86,
        "revenue": 3354
      }
    ],
    "stockWarnings": [
      {
        "productId": "3",
        "name": "云南蓝莓",
        "currentStock": 3,
        "warningStock": 10,
        "stockStatus": "low"
      }
    ],
    "recentOrders": [
      {
        "id": "1",
        "orderNo": "ORD202607220001",
        "customerName": "张先生",
        "productSummary": "红富士苹果",
        "totalAmount": 78,
        "orderStatus": "pendingShipment",
        "createdAt": "2026-07-22 10:20:00"
      }
    ],
    "aiInsights": [
      "今日销售额较昨日增长 12.5%，整体经营情况良好。",
      "低库存商品需要及时补货。"
    ]
  }
}
```



#### 4.1.4 备注说明

该接口应由后端根据订单、商品、库存、售后和客户数据实时聚合。当前 Dashboard 组件中的静态数据不能作为正式数据源。


## 5. 商品管理

### 5.1 商品列表查询

#### 5.1.1 基本信息

> 请求路径：`/merchant/products`
>
> 请求方式：`GET`
>
> 接口描述：商品列表的条件分页查询。


#### 5.1.2 请求参数

参数格式：queryString


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| keyword | string | 非必须 | 按商品名称模糊搜索 |
| status | string | 非必须 | `onSale` 或 `offSale` |
| stockStatus | string | 非必须 | `normal`、`low`、`out` |
| page | number | 非必须 | 页码，默认 1 |
| pageSize | number | 非必须 | 每页记录数，默认 10 |



请求数据样例：


```json
/merchant/products?keyword=苹果&status=onSale&stockStatus=normal&page=1&pageSize=10
```



#### 5.1.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：`data.total` 为总数，`data.rows` 为 Product 数组。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "total": 1,
    "rows": [
      {
        "id": "1",
        "image": "https://example.com/products/apple.jpg",
        "name": "红富士苹果",
        "category": "苹果",
        "price": 39,
        "stock": 61,
        "status": "onSale",
        "description": "果肉清脆，香甜多汁，5斤家庭装。",
        "updateTime": "2026-08-01 10:30:00"
      }
    ]
  }
}
```


### 5.2 根据 ID 查询商品

#### 5.2.1 基本信息

> 请求路径：`/merchant/products/{id}`
>
> 请求方式：`GET`
>
> 接口描述：查询商品完整详情。


#### 5.2.2 请求参数

参数格式：路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 商品 ID |



请求数据样例：


```json
/merchant/products/1
```



#### 5.2.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：Product 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1",
    "name": "红富士苹果",
    "category": "苹果",
    "subtitle": "现摘现发，脆甜多汁",
    "image": "https://example.com/products/apple.jpg",
    "price": 39,
    "originalPrice": 49,
    "stock": 61,
    "spec": "5斤家庭装",
    "unit": "件",
    "origin": "山东烟台",
    "shippingPlace": "山东省烟台市",
    "shelfLife": "常温 7 天",
    "storageMethod": "阴凉处保存或冷藏",
    "description": "果肉清脆，香甜多汁。",
    "status": "onSale",
    "sales": 86,
    "createdAt": "2026-07-01 09:00:00",
    "updateTime": "2026-08-01 10:30:00"
  }
}
```


### 5.3 新增商品

#### 5.3.1 基本信息

> 请求路径：`/merchant/products`
>
> 请求方式：`POST`
>
> 接口描述：新增商品。


#### 5.3.2 请求参数

参数格式：application/json


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| name | string | 必须 | 商品名称，最多 50 个字符 |
| category | string | 必须 | 商品分类 |
| subtitle | string | 非必须 | 商品副标题，最多 80 个字符 |
| image | string | 必须 | 先通过上传接口获得图片 URL |
| price | number | 必须 | 销售价格，最小 0.01 |
| originalPrice | number | 非必须 | 原价，不得低于销售价格 |
| stock | number | 必须 | 非负整数 |
| spec | string | 必须 | 商品规格 |
| unit | string | 必须 | 库存单位 |
| origin | string | 非必须 | 商品产地 |
| shippingPlace | string | 非必须 | 发货地点 |
| shelfLife | string | 非必须 | 保质期 |
| storageMethod | string | 非必须 | 保存方式 |
| description | string | 必须 | 商品介绍，最多 500 个字符 |
| status | string | 必须 | `onSale` 或 `offSale` |



请求数据样例：


```json
{
  "name": "红富士苹果",
  "category": "苹果",
  "subtitle": "现摘现发，脆甜多汁",
  "image": "https://example.com/products/apple.jpg",
  "price": 39,
  "originalPrice": 49,
  "stock": 61,
  "spec": "5斤家庭装",
  "unit": "件",
  "origin": "山东烟台",
  "shippingPlace": "山东省烟台市",
  "shelfLife": "常温 7 天",
  "storageMethod": "阴凉处保存或冷藏",
  "description": "果肉清脆，香甜多汁。",
  "status": "onSale"
}
```



#### 5.3.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：新增后的 Product 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1001",
    "name": "红富士苹果",
    "status": "onSale",
    "createdAt": "2026-08-01 10:30:00",
    "updateTime": "2026-08-01 10:30:00"
  }
}
```



#### 5.3.4 备注说明

商品 ID、销量、创建时间和更新时间由后端生成。前端表单中的 `images` 是 Ant Design Upload 的临时 fileList，不应原样发送给后端。

### 5.4 修改商品

#### 5.4.1 基本信息

> 请求路径：`/merchant/products/{id}`
>
> 请求方式：`PUT`
>
> 接口描述：修改商品完整信息。


#### 5.4.2 请求参数

参数格式：application/json + 路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 路径中的商品 ID |
| name | string | 必须 | 商品名称，最多 50 个字符 |
| category | string | 必须 | 商品分类 |
| subtitle | string | 非必须 | 商品副标题，最多 80 个字符 |
| image | string | 必须 | 先通过上传接口获得图片 URL |
| price | number | 必须 | 销售价格，最小 0.01 |
| originalPrice | number | 非必须 | 原价，不得低于销售价格 |
| stock | number | 必须 | 非负整数 |
| spec | string | 必须 | 商品规格 |
| unit | string | 必须 | 库存单位 |
| origin | string | 非必须 | 商品产地 |
| shippingPlace | string | 非必须 | 发货地点 |
| shelfLife | string | 非必须 | 保质期 |
| storageMethod | string | 非必须 | 保存方式 |
| description | string | 必须 | 商品介绍，最多 500 个字符 |
| status | string | 必须 | `onSale` 或 `offSale` |



请求数据样例：


```json
{
  "name": "红富士苹果",
  "category": "苹果",
  "subtitle": "现摘现发，脆甜多汁",
  "image": "https://example.com/products/apple.jpg",
  "price": 39,
  "originalPrice": 49,
  "stock": 61,
  "spec": "5斤家庭装",
  "unit": "件",
  "origin": "山东烟台",
  "shippingPlace": "山东省烟台市",
  "shelfLife": "常温 7 天",
  "storageMethod": "阴凉处保存或冷藏",
  "description": "果肉清脆，香甜多汁。",
  "status": "onSale"
}
```



#### 5.4.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：修改后的 Product 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1",
    "name": "红富士苹果",
    "price": 35.9,
    "status": "onSale",
    "updateTime": "2026-08-01 11:00:00"
  }
}
```



#### 5.4.4 备注说明

当前 `ProductEdit.jsx` 仍从初始 mock 读取并只输出控制台。联调时必须改为先调用商品详情接口，再调用本接口保存。

### 5.5 修改商品上下架状态

#### 5.5.1 基本信息

> 请求路径：`/merchant/products/{id}/status`
>
> 请求方式：`PATCH`
>
> 接口描述：明确设置商品为上架或下架，不使用前端“自动取反”作为后端业务规则。


#### 5.5.2 请求参数

参数格式：application/json + 路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 商品 ID |
| status | string | 必须 | `onSale` 或 `offSale` |



请求数据样例：


```json
{
  "status": "offSale"
}
```



#### 5.5.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：修改后的 Product 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1",
    "status": "offSale",
    "updateTime": "2026-08-01 11:10:00"
  }
}
```


### 5.6 删除商品

#### 5.6.1 基本信息

> 请求路径：`/merchant/products/{id}`
>
> 请求方式：`DELETE`
>
> 接口描述：根据 ID 删除商品。


#### 5.6.2 请求参数

参数格式：路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 商品 ID |



请求数据样例：


```json
/merchant/products/1
```



#### 5.6.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：无。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": null
}
```



#### 5.6.4 备注说明

若商品已被未完成订单引用，建议后端拒绝物理删除，改为下架或软删除。

### 5.7 上传商品图片

#### 5.7.1 基本信息

> 请求路径：`/upload`
>
> 请求方式：`POST`
>
> 接口描述：上传商品图片并返回可访问 URL。


#### 5.7.2 请求参数

参数格式：multipart/form-data


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| image | file | 必须 | 图片文件 |



#### 5.7.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：上传后的图片 URL 字符串。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": "https://example.com/uploads/2026/08/apple.jpg"
}
```



#### 5.7.4 备注说明

建议限制文件类型、文件大小，并由后端生成唯一文件名。


## 6. 库存管理

### 6.1 库存列表查询

#### 6.1.1 基本信息

> 请求路径：`/merchant/inventory`
>
> 请求方式：`GET`
>
> 接口描述：查询库存管理页面商品列表和库存统计。


#### 6.1.2 请求参数

参数格式：queryString


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| keyword | string | 非必须 | 按商品名称或商品 ID 搜索 |
| stockStatus | string | 非必须 | `normal`、`low`、`out` |
| page | number | 非必须 | 页码，默认 1 |
| pageSize | number | 非必须 | 每页记录数，默认 10 |



请求数据样例：


```json
/merchant/inventory?keyword=苹果&stockStatus=low&page=1&pageSize=10
```



#### 6.1.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：库存统计和 Product 分页列表。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "statistics": {
      "totalProducts": 4,
      "totalStock": 114,
      "lowStockCount": 1,
      "outOfStockCount": 1
    },
    "total": 1,
    "rows": [
      {
        "id": "3",
        "name": "云南蓝莓",
        "category": "蓝莓",
        "spec": "4盒装",
        "stock": 3,
        "unit": "件",
        "status": "onSale",
        "updateTime": "2026-07-20 18:20:00"
      }
    ]
  }
}
```


### 6.2 低库存预警列表

#### 6.2.1 基本信息

> 请求路径：`/merchant/inventory/low-stock`
>
> 请求方式：`GET`
>
> 接口描述：查询库存低于 10 或库存为 0 的商品。


#### 6.2.2 请求参数

参数格式：queryString


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| keyword | string | 非必须 | 按商品名称或商品 ID 搜索 |
| warningStatus | string | 非必须 | `low` 或 `out` |
| page | number | 非必须 | 页码，默认 1 |
| pageSize | number | 非必须 | 每页记录数，默认 10 |



请求数据样例：


```json
/merchant/inventory/low-stock?warningStatus=low&page=1&pageSize=10
```



#### 6.2.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：预警统计和 Product 分页列表。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "statistics": {
      "totalWarningCount": 2,
      "lowStockCount": 1,
      "outOfStockCount": 1
    },
    "total": 2,
    "rows": [
      {
        "id": "3",
        "name": "云南蓝莓",
        "stock": 3,
        "unit": "件",
        "stockStatus": "low",
        "status": "onSale"
      }
    ]
  }
}
```



#### 6.2.4 备注说明

V1.0 按当前页面逻辑使用固定预警阈值 10。后续若支持每个商品独立阈值，可增加 `warningStock` 字段。

### 6.3 调整库存

#### 6.3.1 基本信息

> 请求路径：`/merchant/inventory/{productId}/adjustments`
>
> 请求方式：`POST`
>
> 接口描述：增加、减少或直接设置商品库存，并自动生成库存变动记录。


#### 6.3.2 请求参数

参数格式：application/json + 路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| productId | string | 必须 | 商品 ID |
| adjustmentType | string | 必须 | `increase`、`decrease`、`set` |
| quantity | number | 必须 | 整数；increase/decrease 必须大于 0，set 可为 0 |
| reason | string | 必须 | 调整原因，最多 100 个字符 |



请求数据样例：


```json
{
  "adjustmentType": "increase",
  "quantity": 20,
  "reason": "采购入库"
}
```



#### 6.3.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：更新后的商品与库存记录。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "product": {
      "id": "3",
      "name": "云南蓝莓",
      "stock": 23,
      "unit": "件",
      "updateTime": "2026-08-01 11:30:00"
    },
    "record": {
      "id": "SR202608010001",
      "productId": "3",
      "productName": "云南蓝莓",
      "adjustmentType": "increase",
      "adjustmentLabel": "增加库存",
      "quantity": 20,
      "beforeStock": 3,
      "afterStock": 23,
      "unit": "件",
      "reason": "采购入库",
      "operator": "管理员",
      "createdAt": "2026-08-01 11:30:00"
    }
  }
}
```



#### 6.3.4 备注说明

库存调整和记录写入必须放在同一数据库事务中。减少库存后不得小于 0。操作人和时间由后端生成。

### 6.4 库存变动记录查询

#### 6.4.1 基本信息

> 请求路径：`/merchant/inventory/{productId}/records`
>
> 请求方式：`GET`
>
> 接口描述：分页查询指定商品的库存变动记录。


#### 6.4.2 请求参数

参数格式：queryString + 路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| productId | string | 必须 | 商品 ID |
| page | number | 非必须 | 页码，默认 1 |
| pageSize | number | 非必须 | 每页记录数，默认 10 |



请求数据样例：


```json
/merchant/inventory/3/records?page=1&pageSize=10
```



#### 6.4.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：`data.product` 为商品摘要，`data.total` 和 `data.rows` 为记录分页数据。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "product": {
      "id": "3",
      "name": "云南蓝莓",
      "category": "蓝莓",
      "stock": 23,
      "unit": "件"
    },
    "total": 1,
    "rows": [
      {
        "id": "SR202608010001",
        "productId": "3",
        "adjustmentType": "increase",
        "adjustmentLabel": "增加库存",
        "quantity": 20,
        "beforeStock": 3,
        "afterStock": 23,
        "unit": "件",
        "reason": "采购入库",
        "operator": "管理员",
        "createdAt": "2026-08-01 11:30:00"
      }
    ]
  }
}
```



## 7. 订单管理

### 7.1 订单列表查询

#### 7.1.1 基本信息

> 请求路径：`/merchant/orders`
>
> 请求方式：`GET`
>
> 接口描述：订单列表的条件分页查询。


#### 7.1.2 请求参数

参数格式：queryString


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| keyword | string | 非必须 | 搜索订单号、客户姓名或手机号 |
| orderStatus | string | 非必须 | 订单状态 |
| paymentStatus | string | 非必须 | 支付状态 |
| page | number | 非必须 | 页码，默认 1 |
| pageSize | number | 非必须 | 每页记录数，默认 10 |



请求数据样例：


```json
/merchant/orders?keyword=张先生&orderStatus=pendingShipment&paymentStatus=paid&page=1&pageSize=10
```



#### 7.1.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：订单统计和 Order 分页列表。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "statistics": {
      "totalCount": 6,
      "pendingShipmentCount": 1,
      "shippedCount": 1,
      "completedCount": 1
    },
    "total": 1,
    "rows": [
      {
        "id": "1",
        "orderNo": "ORD202607220001",
        "customerName": "张先生",
        "customerPhone": "138****1024",
        "products": [
          {
            "id": "1",
            "name": "红富士苹果",
            "image": "https://example.com/apple.jpg",
            "spec": "5斤家庭装",
            "quantity": 2,
            "price": 39
          }
        ],
        "totalAmount": 78,
        "orderStatus": "pendingShipment",
        "paymentStatus": "paid",
        "receiverAddress": "北京市朝阳区望京街道",
        "createdAt": "2026-07-22 10:20:00"
      }
    ]
  }
}
```


### 7.2 根据 ID 查询订单

#### 7.2.1 基本信息

> 请求路径：`/merchant/orders/{id}`
>
> 请求方式：`GET`
>
> 接口描述：查询订单商品、收货信息、金额和物流详情。


#### 7.2.2 请求参数

参数格式：路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 订单 ID |



请求数据样例：


```json
/merchant/orders/1
```



#### 7.2.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：Order 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1",
    "orderNo": "ORD202607220001",
    "customerName": "张先生",
    "customerPhone": "138****1024",
    "products": [
      {
        "id": "1",
        "name": "红富士苹果",
        "image": "https://example.com/apple.jpg",
        "spec": "5斤家庭装",
        "quantity": 2,
        "price": 39
      }
    ],
    "totalAmount": 78,
    "shippingFee": 0,
    "discountAmount": 0,
    "orderStatus": "pendingShipment",
    "paymentStatus": "paid",
    "receiverAddress": "北京市朝阳区望京街道",
    "createdAt": "2026-07-22 10:20:00",
    "logisticsTimeline": []
  }
}
```



## 8. 发货管理

### 8.1 发货订单列表查询

#### 8.1.1 基本信息

> 请求路径：`/merchant/shipping`
>
> 请求方式：`GET`
>
> 接口描述：查询待发货和已发货订单，并返回发货统计。


#### 8.1.2 请求参数

参数格式：queryString


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| keyword | string | 非必须 | 搜索订单号、客户姓名或手机号 |
| shippingStatus | string | 非必须 | `pendingShipment` 或 `shipped` |
| page | number | 非必须 | 页码，默认 1 |
| pageSize | number | 非必须 | 每页记录数，默认 10 |



请求数据样例：


```json
/merchant/shipping?shippingStatus=pendingShipment&page=1&pageSize=10
```



#### 8.1.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：发货统计和 Order 分页列表。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "statistics": {
      "totalCount": 2,
      "pendingShipmentCount": 1,
      "shippedCount": 1,
      "completionRate": 50
    },
    "total": 1,
    "rows": [
      {
        "id": "1",
        "orderNo": "ORD202607220001",
        "customerName": "张先生",
        "customerPhone": "138****1024",
        "products": [
          {
            "id": "1",
            "name": "红富士苹果",
            "spec": "5斤家庭装",
            "quantity": 2,
            "price": 39
          }
        ],
        "receiverAddress": "北京市朝阳区望京街道",
        "totalAmount": 78,
        "orderStatus": "pendingShipment",
        "createdAt": "2026-07-22 10:20:00"
      }
    ]
  }
}
```


### 8.2 发货详情查询

#### 8.2.1 基本信息

> 请求路径：`/merchant/shipping/{id}`
>
> 请求方式：`GET`
>
> 接口描述：查询发货页面需要的订单、商品、收货和物流信息。


#### 8.2.2 请求参数

参数格式：路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 订单 ID |



请求数据样例：


```json
/merchant/shipping/1
```



#### 8.2.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：Order 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1",
    "orderNo": "ORD202607220001",
    "orderStatus": "pendingShipment",
    "customerName": "张先生",
    "customerPhone": "138****1024",
    "receiverAddress": "北京市朝阳区望京街道",
    "products": [
      {
        "id": "1",
        "name": "红富士苹果",
        "spec": "5斤家庭装",
        "quantity": 2,
        "price": 39
      }
    ],
    "totalAmount": 78,
    "createdAt": "2026-07-22 10:20:00",
    "shippingCompany": null,
    "trackingNo": null,
    "shippingRemark": "",
    "shippedAt": null,
    "logisticsTimeline": []
  }
}
```


### 8.3 确认发货

#### 8.3.1 基本信息

> 请求路径：`/merchant/shipping/{id}`
>
> 请求方式：`POST`
>
> 接口描述：填写物流信息并将订单状态从待发货变更为已发货。


#### 8.3.2 请求参数

参数格式：application/json + 路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 订单 ID |
| shippingCompany | string | 必须 | 物流公司 |
| trackingNo | string | 必须 | 物流单号，6 至 40 个字符 |
| shippingRemark | string | 非必须 | 发货备注，最多 200 个字符 |



请求数据样例：


```json
{
  "shippingCompany": "顺丰速运",
  "trackingNo": "SF1234567890",
  "shippingRemark": "水果已加固包装"
}
```



#### 8.3.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：更新后的 Order 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1",
    "orderNo": "ORD202607220001",
    "orderStatus": "shipped",
    "shippingCompany": "顺丰速运",
    "trackingNo": "SF1234567890",
    "shippingRemark": "水果已加固包装",
    "shippedAt": "2026-08-01 12:00:00",
    "logisticsTimeline": [
      {
        "id": "LT202608010001",
        "title": "商家已发货",
        "description": "顺丰速运，运单号：SF1234567890",
        "time": "2026-08-01 12:00:00"
      }
    ]
  }
}
```



#### 8.3.4 备注说明

仅 `pendingShipment` 状态的订单允许发货。后端必须防止重复发货。


## 9. 售后管理

### 9.1 售后列表查询

#### 9.1.1 基本信息

> 请求路径：`/merchant/after-sales`
>
> 请求方式：`GET`
>
> 接口描述：售后申请的条件分页查询。


#### 9.1.2 请求参数

参数格式：queryString


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| keyword | string | 非必须 | 搜索售后编号、订单编号、客户或商品 |
| afterSalesType | string | 非必须 | 售后类型 |
| status | string | 非必须 | 售后状态 |
| page | number | 非必须 | 页码，默认 1 |
| pageSize | number | 非必须 | 每页记录数，默认 10 |



请求数据样例：


```json
/merchant/after-sales?afterSalesType=refundOnly&status=pending&page=1&pageSize=10
```



#### 9.1.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：售后统计和 AfterSales 分页列表。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "statistics": {
      "total": 5,
      "pendingCount": 1,
      "processingCount": 2,
      "completedCount": 1
    },
    "total": 1,
    "rows": [
      {
        "id": "1",
        "afterSalesNo": "AS202607220001",
        "orderId": "1",
        "orderNo": "ORD202607220001",
        "customerName": "张先生",
        "customerPhone": "138****1024",
        "product": {
          "id": "1",
          "name": "红富士苹果",
          "spec": "5斤家庭装",
          "quantity": 1,
          "price": 39
        },
        "afterSalesType": "refundOnly",
        "refundAmount": 15,
        "status": "pending",
        "createdAt": "2026-07-22 11:20:00"
      }
    ]
  }
}
```


### 9.2 根据 ID 查询售后详情

#### 9.2.1 基本信息

> 请求路径：`/merchant/after-sales/{id}`
>
> 请求方式：`GET`
>
> 接口描述：查询售后申请、关联商品、凭证和处理时间线。


#### 9.2.2 请求参数

参数格式：路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 售后 ID |



请求数据样例：


```json
/merchant/after-sales/1
```



#### 9.2.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：AfterSales 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1",
    "afterSalesNo": "AS202607220001",
    "orderId": "1",
    "orderNo": "ORD202607220001",
    "customerName": "张先生",
    "customerPhone": "138****1024",
    "product": {
      "id": "1",
      "name": "红富士苹果",
      "image": "https://example.com/apple.jpg",
      "spec": "5斤家庭装",
      "quantity": 1,
      "price": 39
    },
    "afterSalesType": "refundOnly",
    "reason": "部分苹果表面有磕碰，希望申请部分退款。",
    "refundAmount": 15,
    "status": "pending",
    "evidenceImages": [],
    "merchantRemark": "",
    "processingTimeline": [],
    "createdAt": "2026-07-22 11:20:00",
    "updatedAt": "2026-07-22 11:20:00"
  }
}
```


### 9.3 处理售后申请

#### 9.3.1 基本信息

> 请求路径：`/merchant/after-sales/{id}/status`
>
> 请求方式：`PATCH`
>
> 接口描述：执行开始处理、同意、拒绝或标记完成操作。


#### 9.3.2 请求参数

参数格式：application/json + 路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 售后 ID |
| status | string | 必须 | `processing`、`approved`、`rejected`、`completed` |
| merchantRemark | string | 非必须 | 商家处理备注；拒绝时必须填写 |



请求数据样例：


```json
{
  "status": "rejected",
  "merchantRemark": "订单尚未支付，无需发起退款。"
}
```



#### 9.3.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：更新后的 AfterSales 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1",
    "status": "rejected",
    "merchantRemark": "订单尚未支付，无需发起退款。",
    "updatedAt": "2026-08-01 12:20:00",
    "processingTimeline": [
      {
        "id": "AST202608010001",
        "status": "rejected",
        "title": "拒绝售后申请",
        "remark": "订单尚未支付，无需发起退款。",
        "operator": "管理员",
        "time": "2026-08-01 12:20:00"
      }
    ]
  }
}
```



#### 9.3.4 备注说明

后端必须校验状态流转：

- `pending` → `processing` / `approved` / `rejected`
- `processing` → `approved` / `rejected`
- `approved` → `completed`
- `completed`、`rejected` 不允许再次变更

`title`、`operator`、`time` 由后端生成，前端不应提交 `actionTitle`。


## 10. 客户管理

### 10.1 客户列表查询

#### 10.1.1 基本信息

> 请求路径：`/merchant/customers`
>
> 请求方式：`GET`
>
> 接口描述：客户列表的条件分页查询。


#### 10.1.2 请求参数

参数格式：queryString


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| keyword | string | 非必须 | 搜索姓名、手机号、城市或标签 |
| memberLevel | string | 非必须 | 会员等级 |
| status | string | 非必须 | `active` 或 `inactive` |
| page | number | 非必须 | 页码，默认 1 |
| pageSize | number | 非必须 | 每页记录数，默认 10 |



请求数据样例：


```json
/merchant/customers?keyword=北京&memberLevel=vip&status=active&page=1&pageSize=10
```



#### 10.1.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：客户统计和 Customer 分页列表。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "statistics": {
      "totalCustomerCount": 6,
      "vipCount": 2,
      "repeatCustomerCount": 5,
      "totalSpent": 2345
    },
    "total": 1,
    "rows": [
      {
        "id": "1",
        "name": "张先生",
        "phone": "138****1024",
        "avatar": "张",
        "city": "北京市",
        "memberLevel": "vip",
        "status": "active",
        "orderCount": 5,
        "totalSpent": 468,
        "lastOrderAt": "2026-07-22 10:20:00",
        "registeredAt": "2026-04-12 09:30:00",
        "tags": ["高复购", "偏爱苹果"],
        "preferredCategories": ["苹果", "柑橘"],
        "remark": "购买频率较高。"
      }
    ]
  }
}
```


### 10.2 根据 ID 查询客户详情

#### 10.2.1 基本信息

> 请求路径：`/merchant/customers/{id}`
>
> 请求方式：`GET`
>
> 接口描述：查询客户基础信息、消费数据、标签、偏好和备注。


#### 10.2.2 请求参数

参数格式：路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 客户 ID |



请求数据样例：


```json
/merchant/customers/1
```



#### 10.2.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：Customer 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1",
    "name": "张先生",
    "phone": "138****1024",
    "avatar": "张",
    "city": "北京市",
    "memberLevel": "vip",
    "status": "active",
    "orderCount": 5,
    "totalSpent": 468,
    "lastOrderAt": "2026-07-22 10:20:00",
    "registeredAt": "2026-04-12 09:30:00",
    "tags": ["高复购", "偏爱苹果"],
    "preferredCategories": ["苹果", "柑橘"],
    "remark": "购买频率较高，对家庭装水果接受度较好。"
  }
}
```


### 10.3 修改客户资料与偏好

#### 10.3.1 基本信息

> 请求路径：`/merchant/customers/{id}/profile`
>
> 请求方式：`PUT`
>
> 接口描述：修改客户会员等级、状态、标签、购买偏好和商家备注。


#### 10.3.2 请求参数

参数格式：application/json + 路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 客户 ID |
| memberLevel | string | 必须 | `vip`、`gold`、`silver`、`normal` |
| status | string | 必须 | `active` 或 `inactive` |
| tags | string[] | 非必须 | 最多 10 个；单个最多 12 个字符 |
| preferredCategories | string[] | 非必须 | 最多 8 个 |
| remark | string | 非必须 | 最多 500 个字符 |



请求数据样例：


```json
{
  "memberLevel": "vip",
  "status": "active",
  "tags": ["高复购", "偏爱苹果"],
  "preferredCategories": ["苹果", "柑橘"],
  "remark": "购买频率较高，对家庭装水果接受度较好。"
}
```



#### 10.3.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：更新后的 Customer 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1",
    "memberLevel": "vip",
    "status": "active",
    "tags": ["高复购", "偏爱苹果"],
    "preferredCategories": ["苹果", "柑橘"],
    "remark": "购买频率较高，对家庭装水果接受度较好。",
    "updatedAt": "2026-08-01 12:40:00"
  }
}
```



#### 10.3.4 备注说明

后端应再次执行去空值、去重和数量限制，不能只依赖前端校验。订单数、累计消费和最近下单时间应由订单数据计算，不允许本接口直接修改。


## 11. 通知管理

### 11.1 通知列表查询

#### 11.1.1 基本信息

> 请求路径：`/merchant/notifications`
>
> 请求方式：`GET`
>
> 接口描述：获取顶部消息通知和未读数量。


#### 11.1.2 请求参数

参数格式：queryString


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| read | boolean | 非必须 | 是否已读；不传表示全部 |
| limit | number | 非必须 | 返回数量，默认 20 |



请求数据样例：


```json
/merchant/notifications?read=false&limit=20
```



#### 11.1.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：未读数量和 Notification 数组。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "unreadCount": 3,
    "items": [
      {
        "id": "1",
        "title": "库存预警",
        "content": "商品“云南蓝莓”当前库存仅剩 3 件，请及时补货。",
        "type": "stock",
        "targetId": "3",
        "targetPath": "/merchant/inventory/3/edit",
        "read": false,
        "createdAt": "2026-08-01 12:50:00",
        "timeText": "刚刚"
      }
    ]
  }
}
```



#### 11.1.4 备注说明

当前 Header 中的三条通知只保存在组件内存中，刷新即丢失。接入本接口后应由后端持久化已读状态。

### 11.2 单条通知标记已读

#### 11.2.1 基本信息

> 请求路径：`/merchant/notifications/{id}/read`
>
> 请求方式：`PATCH`
>
> 接口描述：将指定通知标记为已读。


#### 11.2.2 请求参数

参数格式：路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 通知 ID |



请求数据样例：


```json
/merchant/notifications/1/read
```



#### 11.2.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：修改后的 Notification 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "1",
    "read": true
  }
}
```


### 11.3 全部通知标记已读

#### 11.3.1 基本信息

> 请求路径：`/merchant/notifications/read-all`
>
> 请求方式：`PATCH`
>
> 接口描述：将当前商家的全部未读通知标记为已读。


#### 11.3.2 请求参数

参数格式：无


无


#### 11.3.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：最新未读数量。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "unreadCount": 0
  }
}
```



## 12. AI 经营助手

### 12.1 获取 AI 页面经营概览

#### 12.1.1 基本信息

> 请求路径：`/merchant/ai-assistant/overview`
>
> 请求方式：`GET`
>
> 接口描述：获取 AI 经营助手顶部的经营数据概览。


#### 12.1.2 请求参数

参数格式：无


无


#### 12.1.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：经营概览对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "todaySales": 3986.5,
    "todayOrderCount": 42,
    "lowStockCount": 3,
    "pendingShipmentCount": 5
  }
}
```



#### 12.1.4 备注说明

正式环境应实时读取订单和库存数据，不能继续返回静态 mock。

### 12.2 获取 AI 推荐提问

#### 12.2.1 基本信息

> 请求路径：`/merchant/ai-assistant/prompts`
>
> 请求方式：`GET`
>
> 接口描述：获取 AI 页面展示的推荐问题。


#### 12.2.2 请求参数

参数格式：无


无


#### 12.2.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：推荐提问数组。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": "sales",
      "title": "分析今日销售",
      "prompt": "请帮我分析今天的销售情况，并给出改进建议。"
    },
    {
      "id": "inventory",
      "title": "分析库存风险",
      "prompt": "请分析当前库存情况，哪些商品需要及时补货？"
    }
  ]
}
```


### 12.3 获取当前会话消息

#### 12.3.1 基本信息

> 请求路径：`/merchant/ai-sessions/active/messages`
>
> 请求方式：`GET`
>
> 接口描述：获取当前激活会话的全部消息。


#### 12.3.2 请求参数

参数格式：无


无


#### 12.3.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：AIMessage 数组。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": "assistant-1",
      "role": "assistant",
      "content": "你好，我是你的 AI 经营助手。",
      "createdAt": "2026-08-01 13:00:00"
    }
  ]
}
```


### 12.4 新建 AI 会话

#### 12.4.1 基本信息

> 请求路径：`/merchant/ai-sessions`
>
> 请求方式：`POST`
>
> 接口描述：新建会话并自动设为当前激活会话。


#### 12.4.2 请求参数

参数格式：application/json


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| title | string | 非必须 | 初始标题，默认“新会话” |



请求数据样例：


```json
{
  "title": "新会话"
}
```



#### 12.4.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：新建后的 AISession 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "session-1722517200",
    "title": "新会话",
    "messages": [
      {
        "id": "assistant-1722517200",
        "role": "assistant",
        "content": "你好，我是你的 AI 经营助手。",
        "createdAt": "2026-08-01 13:00:00"
      }
    ],
    "createdAt": "2026-08-01 13:00:00",
    "updatedAt": "2026-08-01 13:00:00"
  }
}
```


### 12.5 AI 历史会话列表

#### 12.5.1 基本信息

> 请求路径：`/merchant/ai-sessions`
>
> 请求方式：`GET`
>
> 接口描述：按最近更新时间倒序获取历史会话。


#### 12.5.2 请求参数

参数格式：queryString


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| keyword | string | 非必须 | 搜索会话标题或消息内容 |



请求数据样例：


```json
/merchant/ai-sessions?keyword=库存
```



#### 12.5.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：AISession 数组。V1.0 返回完整 messages，以兼容当前历史页的提问数、回复数和内容搜索。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": "session-1",
      "title": "分析库存风险",
      "messages": [
        {
          "id": "user-1",
          "role": "user",
          "content": "哪些商品需要补货？",
          "createdAt": "2026-08-01 13:05:00"
        },
        {
          "id": "assistant-2",
          "role": "assistant",
          "content": "云南蓝莓库存偏低，建议及时补货。",
          "createdAt": "2026-08-01 13:05:02"
        }
      ],
      "createdAt": "2026-08-01 13:05:00",
      "updatedAt": "2026-08-01 13:05:02"
    }
  ]
}
```



#### 12.5.4 备注说明

会话数量较大后，建议升级为分页摘要接口，并单独返回 `questionCount`、`messageCount` 和 `lastMessage`。

### 12.6 根据 ID 查询 AI 会话

#### 12.6.1 基本信息

> 请求路径：`/merchant/ai-sessions/{id}`
>
> 请求方式：`GET`
>
> 接口描述：查询指定会话的完整消息。


#### 12.6.2 请求参数

参数格式：路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 会话 ID |



请求数据样例：


```json
/merchant/ai-sessions/session-1
```



#### 12.6.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：AISession 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "session-1",
    "title": "分析库存风险",
    "messages": [],
    "createdAt": "2026-08-01 13:05:00",
    "updatedAt": "2026-08-01 13:05:02"
  }
}
```


### 12.7 激活 AI 会话

#### 12.7.1 基本信息

> 请求路径：`/merchant/ai-sessions/{id}/active`
>
> 请求方式：`PUT`
>
> 接口描述：将指定历史会话设为当前会话。


#### 12.7.2 请求参数

参数格式：路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 会话 ID |



请求数据样例：


```json
/merchant/ai-sessions/session-1/active
```



#### 12.7.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：激活后的 AISession 对象。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "id": "session-1",
    "title": "分析库存风险",
    "messages": [],
    "createdAt": "2026-08-01 13:05:00",
    "updatedAt": "2026-08-01 13:05:02"
  }
}
```


### 12.8 发送 AI 消息

#### 12.8.1 基本信息

> 请求路径：`/merchant/ai-sessions/active/messages`
>
> 请求方式：`POST`
>
> 接口描述：向当前激活会话发送商家问题，并返回更新后的完整消息列表。


#### 12.8.2 请求参数

参数格式：application/json


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| content | string | 必须 | 消息内容，去除首尾空格后不能为空 |



请求数据样例：


```json
{
  "content": "请分析当前库存情况，哪些商品需要及时补货？"
}
```



#### 12.8.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：更新后的 AIMessage 数组。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": "user-1",
      "role": "user",
      "content": "请分析当前库存情况，哪些商品需要及时补货？",
      "createdAt": "2026-08-01 13:10:00"
    },
    {
      "id": "assistant-2",
      "role": "assistant",
      "content": "云南蓝莓库存偏低，建议优先补货。",
      "createdAt": "2026-08-01 13:10:02"
    }
  ]
}
```



#### 12.8.4 备注说明

后端应负责：

- 保存用户消息；
- 读取当前商家的商品、库存、订单、客户和售后数据；
- 调用真实 AI 模型；
- 保存 AI 回复；
- 首次提问时自动生成不超过 18 个字符的会话标题。

V1.0 按当前页面交互返回完整消息数组，暂不要求流式输出。

### 12.9 清空当前 AI 会话

#### 12.9.1 基本信息

> 请求路径：`/merchant/ai-sessions/active/messages`
>
> 请求方式：`DELETE`
>
> 接口描述：清空当前会话并保留一条欢迎消息，同时把标题重置为“新会话”。


#### 12.9.2 请求参数

参数格式：无


无


#### 12.9.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：重置后的 AIMessage 数组。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": "assistant-new",
      "role": "assistant",
      "content": "你好，我是你的 AI 经营助手。",
      "createdAt": "2026-08-01 13:15:00"
    }
  ]
}
```


### 12.10 删除 AI 会话

#### 12.10.1 基本信息

> 请求路径：`/merchant/ai-sessions/{id}`
>
> 请求方式：`DELETE`
>
> 接口描述：删除指定历史会话。


#### 12.10.2 请求参数

参数格式：路径参数


参数说明：


| 参数名 | 类型 | 是否必须 | 备注 |
| --- | --- | --- | --- |
| id | string | 必须 | 会话 ID |



请求数据样例：


```json
/merchant/ai-sessions/session-1
```



#### 12.10.3 响应数据

参数格式：`application/json`


公共响应结构见 [0.3 公共响应格式](#03-公共响应格式)。


`data` 说明：删除后的 AISession 数组，以兼容当前前端直接刷新历史列表。



响应数据样例：


```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": "session-2",
      "title": "新会话",
      "messages": [],
      "createdAt": "2026-08-01 13:20:00",
      "updatedAt": "2026-08-01 13:20:00"
    }
  ]
}
```



#### 12.10.4 备注说明

若删除的是当前会话，后端应自动激活剩余列表中的第一个会话；若删除后没有会话，应自动创建一个新会话。


---

## 13. 前端文件与接口对应关系

| 当前文件 | 联调后职责 |
| --- | --- |
| `src/merchant/api/request.js` | 封装 Base URL、`token` 请求头、公共错误处理和 `NOT_LOGIN` 跳转 |
| `src/merchant/utils/authStorage.js` | 仅保存 token 和用户信息；登录校验改由 `/login` 完成 |
| `src/merchant/api/dashboardApi.js` | 调用 `/merchant/dashboard` |
| `src/merchant/api/productApi.js` | 商品列表、详情、新增、编辑、状态和删除 |
| `src/merchant/utils/productStorage.js` | 联调后不再作为正式数据源；库存逻辑迁入 API 层 |
| `src/merchant/api/inventoryApi.js` | 库存列表、预警、调整和记录 |
| `src/merchant/api/orderApi.js` | 订单列表和订单详情 |
| 建议新增 `shippingApi.js` | 发货列表、详情和确认发货 |
| `src/merchant/api/afterSalesApi.js` | 售后列表、详情和状态处理 |
| `src/merchant/api/customerApi.js` | 客户列表、详情和资料修改 |
| `src/merchant/api/aiAssistantApi.js` | AI 概览、推荐提问和会话接口 |
| 建议新增 `notificationApi.js` | 顶部通知列表和已读状态 |

## 14. 当前源码联调前必须处理的问题

1. **商品编辑未真正保存**  
   `ProductEdit.jsx` 仍读取 `mock/productData.js`，提交后只输出控制台。必须改成商品详情接口 + 修改商品接口。

2. **商品图片字段不同**  
   新增商品表单使用 `images` fileList；后端接口使用单个 `image` URL。前端应先上传图片，再提交 URL。

3. **库存售罄状态值不一致**  
   商品筛选使用 `empty`，库存模块使用 `out`。接口统一使用 `out`。

4. **商品更新时间字段存在两种命名**  
   当前商品表格主要读取 `updateTime`，部分代码写入 `updatedAt`。V1.0 商品接口保留 `updateTime`，避免列表显示为空。

5. **Dashboard 仍是静态组件数据**  
   需要改为从 `dashboardApi.js` 获取聚合数据。

6. **通知刷新后丢失**  
   Header 通知目前只存在 React 内存中，需要接入通知接口。

7. **订单、售后、客户和 AI 仍从 localStorage 初始化**  
   联调完成后，API 文件内不得继续把 mock/localStorage 当正式数据源。

8. **操作人和业务时间不能由前端伪造**  
   库存操作人、售后处理人、发货时间、状态更新时间等必须由后端根据 JWT 和服务器时间生成。

## 15. 建议联调顺序

1. `/login`、`request.js` 和全局 token 处理。
2. 商品列表、详情、新增、编辑、上下架和删除。
3. 库存列表、调整库存和库存记录。
4. 订单列表、订单详情和确认发货。
5. 售后列表、详情和状态流转。
6. 客户列表、详情和资料修改。
7. Dashboard 聚合接口。
8. 通知接口。
9. AI 会话和真实模型接口。

## 16. Java / Spring Boot 实现建议

### 16.1 推荐技术栈

| 类型 | 推荐方案 |
| --- | --- |
| 开发工具 | IntelliJ IDEA |
| Java 版本 | Java 17 或以上 |
| Web 框架 | Spring Boot 3.x |
| 数据访问 | MyBatis 或 MyBatis-Plus |
| 数据库 | MySQL 8.x |
| 参数校验 | Spring Validation（`jakarta.validation`） |
| 身份认证 | JWT + Spring MVC 拦截器，或 Spring Security |
| 接口文档 | SpringDoc OpenAPI / Swagger |
| 文件存储 | 本地文件、阿里云 OSS 或其他对象存储 |

### 16.2 项目分层建议

```text
com.fruitshop
├── controller      接收请求并返回统一 Result
├── service         业务逻辑和事务处理
├── mapper          MyBatis 数据访问接口
├── pojo
│   ├── entity      数据库实体类
│   ├── dto         请求参数对象
│   └── vo          响应数据对象
├── common          Result、分页结果和公共常量
├── config          Web、跨域、Swagger 等配置
├── interceptor     JWT 登录校验
├── exception       全局异常处理
└── utils           JWT、文件上传等工具类
```

### 16.3 开发约定

- Controller 使用 `@RestController`，接口基础路径统一以 `/api` 开头。
- GET 查询参数使用 `@RequestParam`，路径参数使用 `@PathVariable`，JSON 请求体使用 `@RequestBody`。
- DTO 使用 `@Valid`、`@NotBlank`、`@NotNull`、`@Min` 等注解校验参数。
- 分页参数必须校验：`page >= 1`，`1 <= pageSize <= 100`。
- 所有接口统一返回 `Result<T>`，成功时 `code = 1`，失败时 `code = 0`。
- 使用 `@RestControllerAdvice` 统一处理参数错误、业务异常和系统异常。
- JWT 校验放在 `HandlerInterceptor` 或 Spring Security 过滤器中，登录接口除外。
- 从 JWT 中解析商家 ID，商品、库存、订单、售后、客户和 AI 会话必须按商家 ID 隔离。
- 库存调整、确认发货和售后状态流转使用 `@Transactional` 保证事务一致性。
- 金额字段 Java 建议使用 `BigDecimal`，MySQL 建议使用 `DECIMAL`，不要使用 `double` 或 `float`。
- 时间字段 Java 建议使用 `LocalDateTime`，日期字段使用 `LocalDate`。
- 删除商品建议使用逻辑删除，MyBatis-Plus 可使用 `@TableLogic`。
- 后端统一生成 ID、创建时间、更新时间、操作人和业务状态，前端不得伪造。
- 手机号、地址等敏感信息应根据接口使用场景进行脱敏。
- 文件上传接口使用 `MultipartFile` 接收文件，数据库只保存上传后的访问地址。
- 建议通过 SpringDoc OpenAPI 生成 Swagger 页面，便于前后端联调。

### 16.4 统一响应对象示例

```java
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Result<T> {
    private Integer code;
    private String msg;
    private T data;

    public static <T> Result<T> success(T data) {
        return new Result<>(1, "success", data);
    }

    public static <T> Result<T> error(String msg) {
        return new Result<>(0, msg, null);
    }
}
```

### 16.5 分页结果对象示例

```java
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PageResult<T> {
    private Long total;
    private List<T> rows;
}
```

---

**文档结束**

# AI 水果店数据库脚本

依据：

- `AI水果店商家管理系统接口文档-V1.0(1).md`
- 当前 `D:\app\Website` 页面、mock 数据和状态值

适用数据库：MySQL 8.0+  
数据库名：`ai_fruit_store`  
字符集：`utf8mb4`

本目录只包含数据库 SQL，不包含任何后端工程或后端代码。

## 文件

1. `00_create_database.sql`：创建数据库。
2. `01_schema.sql`：创建 17 张表、外键、索引和约束。
3. `02_seed_data.sql`：插入与 Website/接口文档匹配的模拟数据。
4. `03_common_queries.sql`：登录验证、页面查询和业务事务 SQL。
5. `04_ai_action_proposal.sql`：AI 写操作提案表（幂等，可重复执行）。
   ⚠️ 该文件没有 `USE` 语句，执行时要带库名：`mysql ... -D ai_fruit_store < 04_....sql`。
6. `05_add_root_user.sql`：补一个超管账号 `root`（幂等）。
7. `06_role_normalize.sql`：把 `user.role` 的六种中文岗位收敛为 `admin` / `employee`（幂等）。
8. `07_add_user_profile_columns.sql`：给 `user` 补 `avatar` / `gender` / `hire_date` 三列（幂等）。
9. `simple_product.sql`：商品表精简版，独立演示用。

> `simple_employee.sql` **已废弃**（原本定义明文密码的 `employee` 表）。
> 登录与员工管理统一使用 `user` 表，文件内已写明迁移方式。

## 执行顺序

全新建库（按序执行 1→4，其余按需）：

```sql
SOURCE 00_create_database.sql;
SOURCE 01_schema.sql;
SOURCE 02_seed_data.sql;
SOURCE 04_ai_action_proposal.sql;   -- 或 mysql -D ai_fruit_store < 04_....sql
```

已有库升级（迁移脚本，都幂等，可重复执行）：

```sql
SOURCE 05_add_root_user.sql;
SOURCE 06_role_normalize.sql;
SOURCE 07_add_user_profile_columns.sql;
```

`03_common_queries.sql` 是按模块整理的 SQL 示例，使用 MySQL 会话变量，可按需要单独执行。

### 为什么 07 是必需的，而不是「可选优化」

`EmpMapper.xml` 的 `list` / `insert` / `update` 一直在引用 `avatar`、`gender`、
`hire_date` 三列，而 `user` 表曾经没有这三列（它们只存在于遗留的 `employee` 表）。
引用只出现在 XML 的 SQL 文本里，编译期和单元测试都发现不了（`Emp.java` 的 POJO
是有这些字段的），只有真实请求打进来才炸：

- `POST /merchant` → `Unknown column 'avatar' in 'field list'`（加员工必失败）
- `PUT /merchant` 带 `hireDate` → `Unknown column 'hire_date' in 'field list'`
- `GET /merchant?gender=xxx` → `Unknown column 'gender' in 'where clause'`

不带筛选条件的 `GET /merchant` 不报错（`<if>` 不成立时 SQL 里不出现这些列），
所以历史表现是「列表能看、加人必失败」。2026-09-22 执行 07 后修复。

## user 表登录原则

- 不使用前端硬编码账号。
- 用户输入账号、密码后查询 `user` 表。
- SQL 使用每个用户独立的 `password_salt` 计算摘要并验证：
  `password_hash = SHA2(CONCAT(password_salt, 明文密码), 256)`。
- 明文密码只在当次校验中参与计算，数据库仅保存盐值与摘要。
- 正式环境建议将摘要方案升级为 BCrypt 或 Argon2；数据库仍只保存密码哈希，不保存明文。
- 种子脚本生成的是模拟用户，不指定任何项目默认登录账号。
- **后端已于 2026-09-19 完成对齐**：`EmpMapper` / `EmpServiceImpl` 不再使用
  `employee` 表与明文比对，统一走 `user` 表加盐摘要校验。

## 模拟数据数量

| 表 | 条数 |
| --- | ---: |
| `user` | 20 |
| `product` | 25 |
| `stock_record` | 30 |
| `customer` | 25 |
| `customer_tag` | 30 |
| `customer_preference` | 30 |
| `orders` | 25 |
| `order_product` | 30 |
| `shipping` | 20 |
| `logistics_timeline` | 30 |
| `after_sales` | 20 |
| `after_sales_timeline` | 30 |
| `ai_prompt` | 20 |
| `ai_session` | 20 |
| `ai_message` | 30 |
| `notification` | 25 |

合计 410 条模拟记录，每张表均为 20–30 条。

## 接口状态值

- 商品：`onSale`、`offSale`
- 库存筛选：`normal`、`low`、`out`
- 库存调整：`increase`、`decrease`、`set`
- 订单：`pendingPayment`、`pendingShipment`、`shipped`、`completed`、`afterSale`、`cancelled`
- 支付：`unpaid`、`paid`、`refunded`
- 售后类型：`refundOnly`、`returnRefund`、`replacement`
- 售后状态：`pending`、`processing`、`approved`、`completed`、`rejected`
- 客户等级：`vip`、`gold`、`silver`、`normal`
- 客户状态：`active`、`inactive`
- AI 消息：`user`、`assistant`

接口统一使用库存售罄值 `out`。当前前端商品筛选仍使用 `empty`，联调时需要映射为 `out`。


## 密码存储（2026-10-26 起）

- 新写入的密码（注册 / 新增员工 / 改密 / 管理员重置）一律为 **BCrypt**：
  `password_hash` 存 60 位 `$2…` 哈希（自带随机盐），`password_salt` 置空串（列 NOT NULL，仅占位）。
- 存量的 `SHA2(salt + 明文, 256)` 账号**无需刷库**：登录校验通过时由后端
  （`EmpServiceImpl.login`）当场重写为 BCrypt 并清空盐值，每个账号登录一次即完成迁移。
- 两种摘要靠 `password_hash` 是否以 `$2` 开头区分，不需要额外的算法标识列。
  `password_hash CHAR(64)` 恰好容纳 60 位 BCrypt 哈希，**无表结构变更**。


## AI 大模型运行时配置（2026-10-30 起）

- `ai_model_config`（迁移 09）：单行表（id 恒为 1），保存管理员在「系统设置」页
  配置的供应商地址 / 密钥 / 模型名 / 参数。保存即热切换，无需重启后端。
- 读取优先级：表有记录 → 以表为准；无记录 → 回退环境变量
  （`LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL` 等）。
- `api_key` 为空串表示未配置密钥，AI 助手自动降级为本地规则分析。

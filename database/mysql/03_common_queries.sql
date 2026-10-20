-- AI 水果店：常用查询与事务 SQL
-- 说明：本文件是按接口模块整理的 SQL 模板，不应整文件直接作为初始化脚本执行。
-- 所有写操作均带 NULL/FALSE 执行开关，替换参数后再单独执行对应段落。

USE ai_fruit_store;
SET NAMES utf8mb4;

-- 模拟数据的商家上下文。正式使用时必须从已认证用户/JWT 中取得，不能信任前端提交。
SET @merchant_id = 'MERCHANT0001';
SET @current_user_id = 'USR0001';

-- ============================================================================
-- 1. 登录与当前用户
-- ============================================================================

-- 1.1 POST /api/login：直接校验 user 表。
-- 把两个 NULL 换成用户实际输入；不要在前端保存或硬编码密码。
SET @login_username = NULL;
SET @login_password = NULL;

SELECT
  u.id,
  u.merchant_id AS merchantId,
  u.username,
  u.name,
  u.role
FROM `user` u
WHERE u.username = @login_username
  AND u.status = 'active'
  AND u.password_hash = SHA2(CONCAT(u.password_salt, @login_password), 256)
LIMIT 1;

-- 登录查询有结果后，使用返回的 id 更新最后登录时间。
SET @authenticated_user_id = NULL;
UPDATE `user`
SET last_login_at = CURRENT_TIMESTAMP
WHERE id = @authenticated_user_id
  AND status = 'active';

-- 1.2 GET /api/merchant/profile。
SELECT
  id,
  username,
  name,
  role
FROM `user`
WHERE id = @current_user_id
  AND merchant_id = @merchant_id
  AND status = 'active'
LIMIT 1;

-- ============================================================================
-- 2. GET /api/merchant/dashboard
-- ============================================================================

SET @begin_date = '2026-07-01';
SET @end_date = '2026-08-02';

-- 2.1 核心经营指标。
SELECT
  COALESCE(SUM(
    CASE
      WHEN payment_status = 'paid' AND order_status <> 'cancelled'
        THEN total_amount
      ELSE 0
    END
  ), 0) AS salesAmount,
  SUM(order_status <> 'cancelled') AS orderCount,
  ROUND(
    COALESCE(
      SUM(CASE WHEN payment_status = 'paid' AND order_status <> 'cancelled' THEN total_amount ELSE 0 END)
      / NULLIF(SUM(payment_status = 'paid' AND order_status <> 'cancelled'), 0),
      0
    ),
    2
  ) AS averageOrderValue,
  COUNT(DISTINCT CASE WHEN order_status <> 'cancelled' THEN customer_id END) AS payingCustomerCount,
  SUM(order_status = 'pendingShipment') AS pendingShipmentCount,
  SUM(order_status = 'afterSale') AS afterSalesOrderCount
FROM orders
WHERE merchant_id = @merchant_id
  AND created_at >= @begin_date
  AND created_at < DATE_ADD(@end_date, INTERVAL 1 DAY);

-- 2.2 每日销售趋势。
SELECT
  DATE(created_at) AS statDate,
  ROUND(SUM(CASE WHEN payment_status = 'paid' AND order_status <> 'cancelled' THEN total_amount ELSE 0 END), 2) AS salesAmount,
  SUM(order_status <> 'cancelled') AS orderCount
FROM orders
WHERE merchant_id = @merchant_id
  AND created_at >= @begin_date
  AND created_at < DATE_ADD(@end_date, INTERVAL 1 DAY)
GROUP BY DATE(created_at)
ORDER BY statDate;

-- 2.3 订单状态分布。
SELECT
  order_status AS orderStatus,
  COUNT(*) AS orderCount,
  ROUND(SUM(total_amount), 2) AS totalAmount
FROM orders
WHERE merchant_id = @merchant_id
  AND created_at >= @begin_date
  AND created_at < DATE_ADD(@end_date, INTERVAL 1 DAY)
GROUP BY order_status
ORDER BY orderCount DESC;

-- 2.4 热销商品 TOP 10。
SELECT
  p.id,
  p.name,
  p.image,
  SUM(op.quantity) AS salesQuantity,
  ROUND(SUM(op.subtotal), 2) AS salesAmount
FROM order_product op
JOIN orders o
  ON o.id = op.order_id
  AND o.merchant_id = op.merchant_id
LEFT JOIN product p
  ON p.id = op.product_id
  AND p.merchant_id = op.merchant_id
WHERE op.merchant_id = @merchant_id
  AND o.payment_status = 'paid'
  AND o.order_status <> 'cancelled'
  AND o.created_at >= @begin_date
  AND o.created_at < DATE_ADD(@end_date, INTERVAL 1 DAY)
GROUP BY p.id, p.name, p.image
ORDER BY salesQuantity DESC, salesAmount DESC
LIMIT 10;

-- 2.5 库存与售后风险摘要。
SELECT
  SUM(deleted = FALSE AND stock = 0) AS outOfStockCount,
  SUM(deleted = FALSE AND stock BETWEEN 1 AND 9) AS lowStockCount,
  SUM(deleted = FALSE AND status = 'offSale') AS offSaleCount
FROM product
WHERE merchant_id = @merchant_id;

SELECT
  SUM(status = 'pending') AS pendingCount,
  SUM(status = 'processing') AS processingCount,
  SUM(status = 'approved') AS approvedCount
FROM after_sales
WHERE merchant_id = @merchant_id
  AND created_at >= @begin_date
  AND created_at < DATE_ADD(@end_date, INTERVAL 1 DAY);

-- ============================================================================
-- 3. 商品管理
-- ============================================================================

-- 3.1 GET /api/merchant/products。
-- stockStatus 只能为 normal、low、out；当前前端的 empty 联调时应映射为 out。
SET @product_keyword = '';
SET @product_status = NULL;
SET @stock_status = NULL;

SELECT
  p.id,
  p.name,
  p.category,
  p.subtitle,
  p.image,
  p.price,
  p.original_price AS originalPrice,
  p.stock,
  CASE
    WHEN p.stock = 0 THEN 'out'
    WHEN p.stock < 10 THEN 'low'
    ELSE 'normal'
  END AS stockStatus,
  p.origin,
  p.shipping_place AS shippingPlace,
  p.shelf_life AS shelfLife,
  p.storage_method AS storageMethod,
  p.description,
  p.status,
  p.sales,
  p.created_at AS createdAt,
  p.update_time AS updateTime,
  COUNT(*) OVER () AS total
FROM product p
WHERE p.merchant_id = @merchant_id
  AND p.deleted = FALSE
  AND (
    @product_keyword = ''
    OR p.name LIKE CONCAT('%', @product_keyword, '%')
    OR p.category LIKE CONCAT('%', @product_keyword, '%')
    OR p.sku LIKE CONCAT('%', @product_keyword, '%')
  )
  AND (@product_status IS NULL OR p.status = @product_status)
  AND (
    @stock_status IS NULL
    OR (@stock_status = 'out' AND p.stock = 0)
    OR (@stock_status = 'low' AND p.stock BETWEEN 1 AND 9)
    OR (@stock_status = 'normal' AND p.stock >= 10)
  )
ORDER BY p.update_time DESC, p.id
LIMIT 10 OFFSET 0;

-- 3.2 GET /api/merchant/products/{id}。
SET @product_id = 'PRD0001';
SELECT
  id,
  name,
  category,
  subtitle,
  image,
  price,
  original_price AS originalPrice,
  stock,
  origin,
  shipping_place AS shippingPlace,
  shelf_life AS shelfLife,
  storage_method AS storageMethod,
  description,
  status,
  sales,
  created_at AS createdAt,
  update_time AS updateTime
FROM product
WHERE id = @product_id
  AND merchant_id = @merchant_id
  AND deleted = FALSE
LIMIT 1;

-- 3.3 POST /api/merchant/products。将开关改为 TRUE 并替换字段后执行。
SET @execute_product_create = FALSE;
SET @new_product_id = REPLACE(UUID(), '-', '');
INSERT INTO product (
  id, merchant_id, sku, name, category, subtitle, image,
  price, original_price, stock, origin, shipping_place,
  shelf_life, storage_method, description, status, sales
)
SELECT
  @new_product_id,
  @merchant_id,
  CONCAT('SKU-', DATE_FORMAT(CURRENT_TIMESTAMP, '%Y%m%d%H%i%s')),
  '请替换商品名称',
  '请替换分类',
  '请替换副标题',
  '请替换图片地址',
  1.00,
  1.00,
  0,
  '请替换产地',
  '请替换发货地',
  '请替换保质期',
  '请替换保存方式',
  '请替换商品介绍',
  'offSale',
  0
WHERE @execute_product_create = TRUE;

-- 3.4 PUT /api/merchant/products/{id}。
SET @product_to_update = NULL;
UPDATE product
SET
  name = COALESCE(NULLIF(@new_product_name, ''), name),
  category = COALESCE(NULLIF(@new_product_category, ''), category),
  price = COALESCE(@new_product_price, price),
  original_price = COALESCE(@new_original_price, original_price),
  description = COALESCE(NULLIF(@new_product_description, ''), description),
  update_time = CURRENT_TIMESTAMP
WHERE id = @product_to_update
  AND merchant_id = @merchant_id
  AND deleted = FALSE;

-- 3.5 PATCH /api/merchant/products/{id}/status：显式设置状态，不做盲目 toggle。
SET @product_to_change_status = NULL;
SET @new_product_status = NULL;
UPDATE product
SET
  status = @new_product_status,
  update_time = CURRENT_TIMESTAMP
WHERE id = @product_to_change_status
  AND merchant_id = @merchant_id
  AND deleted = FALSE
  AND @new_product_status IN ('onSale', 'offSale');

-- 3.6 DELETE /api/merchant/products/{id}：逻辑删除；有未结束订单时拒绝。
SET @product_to_delete = NULL;
UPDATE product p
SET
  deleted = TRUE,
  status = 'offSale',
  update_time = CURRENT_TIMESTAMP
WHERE p.id = @product_to_delete
  AND p.merchant_id = @merchant_id
  AND p.deleted = FALSE
  AND NOT EXISTS (
    SELECT 1
    FROM order_product op
    JOIN orders o ON o.id = op.order_id
    WHERE op.product_id = @product_to_delete
      AND op.merchant_id = @merchant_id
      AND o.order_status IN ('pendingPayment', 'pendingShipment', 'shipped', 'afterSale')
  );

-- ============================================================================
-- 4. 库存管理
-- ============================================================================

-- 4.1 GET /api/merchant/inventory 与 low-stock。
SET @inventory_keyword = '';
SET @inventory_stock_status = NULL;

SELECT
  id AS productId,
  name AS productName,
  image,
  category,
  stock,
  CASE
    WHEN stock = 0 THEN 'out'
    WHEN stock < 10 THEN 'low'
    ELSE 'normal'
  END AS stockStatus,
  update_time AS updateTime,
  COUNT(*) OVER () AS total
FROM product
WHERE merchant_id = @merchant_id
  AND deleted = FALSE
  AND (@inventory_keyword = '' OR name LIKE CONCAT('%', @inventory_keyword, '%'))
  AND (
    @inventory_stock_status IS NULL
    OR (@inventory_stock_status = 'out' AND stock = 0)
    OR (@inventory_stock_status = 'low' AND stock BETWEEN 1 AND 9)
    OR (@inventory_stock_status = 'normal' AND stock >= 10)
  )
ORDER BY stock, update_time DESC
LIMIT 10 OFFSET 0;

-- 4.2 GET /api/merchant/inventory/{productId}/records。
SET @inventory_product_id = 'PRD0001';
SELECT
  id,
  product_id AS productId,
  product_name AS productName,
  adjustment_type AS adjustmentType,
  adjustment_label AS adjustmentLabel,
  quantity,
  before_stock AS beforeStock,
  after_stock AS afterStock,
  reason,
  operator,
  created_at AS createdAt,
  COUNT(*) OVER () AS total
FROM stock_record
WHERE merchant_id = @merchant_id
  AND product_id = @inventory_product_id
ORDER BY created_at DESC
LIMIT 10 OFFSET 0;

-- 4.3 POST /api/merchant/inventory/{productId}/adjustments。
-- increase/decrease 的 quantity 表示变动量；set 的 quantity 表示目标库存。
SET @adjust_product_id = NULL;
SET @adjustment_type = NULL;
SET @adjustment_quantity = NULL;
SET @adjustment_reason = NULL;
SET @new_stock_record_id = REPLACE(UUID(), '-', '');
SET @before_stock = NULL;
SET @product_name_snapshot = NULL;

START TRANSACTION;

SELECT stock, name
INTO @before_stock, @product_name_snapshot
FROM product
WHERE id = @adjust_product_id
  AND merchant_id = @merchant_id
  AND deleted = FALSE
FOR UPDATE;

SET @after_stock = CASE @adjustment_type
  WHEN 'increase' THEN @before_stock + @adjustment_quantity
  WHEN 'decrease' THEN @before_stock - @adjustment_quantity
  WHEN 'set' THEN @adjustment_quantity
  ELSE NULL
END;

UPDATE product
SET
  stock = @after_stock,
  status = CASE WHEN @after_stock = 0 THEN 'offSale' ELSE status END,
  update_time = CURRENT_TIMESTAMP
WHERE id = @adjust_product_id
  AND merchant_id = @merchant_id
  AND @adjustment_type IN ('increase', 'decrease', 'set')
  AND @adjustment_quantity >= 0
  AND @after_stock >= 0;

SET @stock_updated = ROW_COUNT();

INSERT INTO stock_record (
  id, merchant_id, product_id, product_name, adjustment_type,
  adjustment_label, quantity, before_stock, after_stock,
  reason, operator_user_id, operator, created_at
)
SELECT
  @new_stock_record_id,
  @merchant_id,
  @adjust_product_id,
  @product_name_snapshot,
  @adjustment_type,
  CASE @adjustment_type
    WHEN 'increase' THEN '采购入库'
    WHEN 'decrease' THEN '库存扣减'
    ELSE '库存盘点'
  END,
  @adjustment_quantity,
  @before_stock,
  @after_stock,
  @adjustment_reason,
  @current_user_id,
  u.name,
  CURRENT_TIMESTAMP
FROM `user` u
WHERE u.id = @current_user_id
  AND u.merchant_id = @merchant_id
  AND @stock_updated = 1;

COMMIT;

SELECT
  CASE
    WHEN @stock_updated = 1 THEN '库存调整成功'
    ELSE '库存调整失败：商品不存在、类型错误或库存不能为负数'
  END AS result;

-- ============================================================================
-- 5. 订单与发货
-- ============================================================================

-- 5.1 GET /api/merchant/orders。
SET @order_keyword = '';
SET @order_status = NULL;
SET @payment_status = NULL;

SELECT
  o.id,
  o.order_no AS orderNo,
  o.customer_name AS customerName,
  o.customer_phone AS customerPhone,
  (
    SELECT COALESCE(
      JSON_ARRAYAGG(JSON_OBJECT(
        'id', op.product_id,
        'name', op.name,
        'image', op.image,
        'spec', op.spec,
        'quantity', op.quantity,
        'price', op.price
      )),
      JSON_ARRAY()
    )
    FROM order_product op
    WHERE op.order_id = o.id
      AND op.merchant_id = o.merchant_id
  ) AS products,
  o.total_amount AS totalAmount,
  o.order_status AS orderStatus,
  o.payment_status AS paymentStatus,
  o.receiver_address AS receiverAddress,
  o.created_at AS createdAt,
  COUNT(*) OVER () AS total
FROM orders o
WHERE o.merchant_id = @merchant_id
  AND (
    @order_keyword = ''
    OR o.order_no LIKE CONCAT('%', @order_keyword, '%')
    OR o.customer_name LIKE CONCAT('%', @order_keyword, '%')
    OR o.customer_phone LIKE CONCAT('%', @order_keyword, '%')
  )
  AND (@order_status IS NULL OR o.order_status = @order_status)
  AND (@payment_status IS NULL OR o.payment_status = @payment_status)
ORDER BY o.created_at DESC
LIMIT 10 OFFSET 0;

-- 5.2 GET /api/merchant/orders/{id}。
SET @order_id = 'ORD0001';
SELECT
  o.id,
  o.order_no AS orderNo,
  o.customer_name AS customerName,
  o.customer_phone AS customerPhone,
  o.goods_amount AS goodsAmount,
  o.shipping_fee AS shippingFee,
  o.discount_amount AS discountAmount,
  o.total_amount AS totalAmount,
  o.order_status AS orderStatus,
  o.payment_status AS paymentStatus,
  o.receiver_address AS receiverAddress,
  o.created_at AS createdAt,
  sh.shipping_company AS shippingCompany,
  sh.tracking_no AS trackingNo,
  sh.shipping_remark AS shippingRemark,
  sh.shipped_at AS shippedAt
FROM orders o
LEFT JOIN shipping sh
  ON sh.order_id = o.id
  AND sh.merchant_id = o.merchant_id
WHERE o.id = @order_id
  AND o.merchant_id = @merchant_id
LIMIT 1;

SELECT
  product_id AS id,
  name,
  image,
  spec,
  quantity,
  price,
  subtotal
FROM order_product
WHERE order_id = @order_id
  AND merchant_id = @merchant_id
ORDER BY id;

-- 5.3 GET /api/merchant/shipping：待发货与已发货都可通过参数筛选。
SET @shipping_status = NULL;
SELECT
  o.id,
  o.order_no AS orderNo,
  o.customer_name AS customerName,
  o.customer_phone AS customerPhone,
  o.receiver_address AS receiverAddress,
  o.total_amount AS totalAmount,
  o.order_status AS shippingStatus,
  sh.shipping_company AS shippingCompany,
  sh.tracking_no AS trackingNo,
  sh.shipping_remark AS shippingRemark,
  sh.shipped_at AS shippedAt,
  COUNT(*) OVER () AS total
FROM orders o
LEFT JOIN shipping sh
  ON sh.order_id = o.id
  AND sh.merchant_id = o.merchant_id
WHERE o.merchant_id = @merchant_id
  AND o.payment_status = 'paid'
  AND o.order_status IN ('pendingShipment', 'shipped', 'completed', 'afterSale')
  AND (@shipping_status IS NULL OR o.order_status = @shipping_status)
ORDER BY o.created_at DESC
LIMIT 10 OFFSET 0;

-- 5.4 POST /api/merchant/shipping/{id}：确认发货事务。
SET @order_to_ship = NULL;
SET @new_shipping_id = REPLACE(UUID(), '-', '');
SET @shipping_company = NULL;
SET @tracking_no = NULL;
SET @shipping_remark = '';
SET @locked_order_status = NULL;

START TRANSACTION;

SELECT order_status
INTO @locked_order_status
FROM orders
WHERE id = @order_to_ship
  AND merchant_id = @merchant_id
FOR UPDATE;

INSERT INTO shipping (
  id, merchant_id, order_id, shipping_company, tracking_no,
  shipping_remark, shipped_at
)
SELECT
  @new_shipping_id,
  @merchant_id,
  @order_to_ship,
  @shipping_company,
  @tracking_no,
  COALESCE(@shipping_remark, ''),
  CURRENT_TIMESTAMP
WHERE @locked_order_status = 'pendingShipment'
  AND NULLIF(TRIM(@shipping_company), '') IS NOT NULL
  AND CHAR_LENGTH(TRIM(@tracking_no)) BETWEEN 6 AND 40
  AND NOT EXISTS (
    SELECT 1 FROM shipping WHERE order_id = @order_to_ship
  );

SET @shipping_inserted = ROW_COUNT();

UPDATE orders
SET
  order_status = 'shipped',
  update_time = CURRENT_TIMESTAMP
WHERE id = @order_to_ship
  AND merchant_id = @merchant_id
  AND @shipping_inserted = 1;

INSERT INTO logistics_timeline (
  id, merchant_id, shipping_id, title, description, event_time
)
SELECT
  REPLACE(UUID(), '-', ''),
  @merchant_id,
  @new_shipping_id,
  '商家已发货',
  CONCAT('包裹已交给', @shipping_company, '，运单号：', @tracking_no),
  CURRENT_TIMESTAMP
WHERE @shipping_inserted = 1;

COMMIT;

-- 5.5 GET /api/merchant/shipping/{id}：路径参数是订单 ID。
SET @shipping_order_id = 'ORD0001';
SELECT
  lt.id,
  lt.title,
  lt.description,
  lt.event_time AS time
FROM shipping sh
JOIN logistics_timeline lt
  ON lt.shipping_id = sh.id
  AND lt.merchant_id = sh.merchant_id
WHERE sh.order_id = @shipping_order_id
  AND sh.merchant_id = @merchant_id
ORDER BY lt.event_time;

-- ============================================================================
-- 6. 售后管理
-- ============================================================================

-- 6.1 GET /api/merchant/after-sales。
SET @after_sales_type = NULL;
SET @after_sales_status = NULL;
SET @after_sales_keyword = '';

SELECT
  a.id,
  a.after_sales_no AS afterSalesNo,
  o.order_no AS orderNo,
  o.customer_name AS customerName,
  o.customer_phone AS customerPhone,
  JSON_OBJECT(
    'id', op.product_id,
    'name', op.name,
    'image', op.image,
    'spec', op.spec,
    'quantity', op.quantity,
    'price', op.price
  ) AS product,
  a.after_sales_type AS afterSalesType,
  a.reason,
  a.refund_amount AS refundAmount,
  a.status,
  a.evidence_images AS evidenceImages,
  a.merchant_remark AS merchantRemark,
  a.created_at AS createdAt,
  a.update_time AS updatedAt,
  COUNT(*) OVER () AS total
FROM after_sales a
JOIN orders o
  ON o.id = a.order_id
  AND o.merchant_id = a.merchant_id
LEFT JOIN order_product op
  ON op.id = a.order_product_id
  AND op.merchant_id = a.merchant_id
WHERE a.merchant_id = @merchant_id
  AND (@after_sales_type IS NULL OR a.after_sales_type = @after_sales_type)
  AND (@after_sales_status IS NULL OR a.status = @after_sales_status)
  AND (
    @after_sales_keyword = ''
    OR a.after_sales_no LIKE CONCAT('%', @after_sales_keyword, '%')
    OR o.order_no LIKE CONCAT('%', @after_sales_keyword, '%')
    OR o.customer_name LIKE CONCAT('%', @after_sales_keyword, '%')
  )
ORDER BY a.created_at DESC
LIMIT 10 OFFSET 0;

-- 6.2 GET /api/merchant/after-sales/{id} 的处理时间线。
SET @after_sales_id = 'AS202608020001';
SELECT
  id,
  status,
  title,
  remark,
  operator,
  event_time AS time
FROM after_sales_timeline
WHERE after_sales_id = @after_sales_id
  AND merchant_id = @merchant_id
ORDER BY event_time;

-- 6.3 PATCH /api/merchant/after-sales/{id}/status。
-- 合法流转：pending -> processing/approved/rejected；processing -> approved/rejected；approved -> completed。
SET @after_sales_to_update = NULL;
SET @new_after_sales_status = NULL;
SET @merchant_remark = NULL;
SET @old_after_sales_status = NULL;
SET @related_order_id = NULL;
SET @refund_amount = NULL;
SET @after_sales_type_snapshot = NULL;
SET @operator_name = NULL;

START TRANSACTION;

SELECT status, order_id, refund_amount, after_sales_type
INTO @old_after_sales_status, @related_order_id, @refund_amount, @after_sales_type_snapshot
FROM after_sales
WHERE id = @after_sales_to_update
  AND merchant_id = @merchant_id
FOR UPDATE;

SELECT name
INTO @operator_name
FROM `user`
WHERE id = @current_user_id
  AND merchant_id = @merchant_id
  AND status = 'active';

SET @transition_allowed = (
  (@old_after_sales_status = 'pending' AND @new_after_sales_status IN ('processing', 'approved', 'rejected'))
  OR (@old_after_sales_status = 'processing' AND @new_after_sales_status IN ('approved', 'rejected'))
  OR (@old_after_sales_status = 'approved' AND @new_after_sales_status = 'completed')
);

SET @transition_allowed = @transition_allowed
  AND (
    @new_after_sales_status <> 'rejected'
    OR NULLIF(TRIM(@merchant_remark), '') IS NOT NULL
  );

UPDATE after_sales
SET
  status = @new_after_sales_status,
  merchant_remark = COALESCE(@merchant_remark, ''),
  update_time = CURRENT_TIMESTAMP
WHERE id = @after_sales_to_update
  AND merchant_id = @merchant_id
  AND @transition_allowed = TRUE;

SET @after_sales_updated = ROW_COUNT();

INSERT INTO after_sales_timeline (
  id, merchant_id, after_sales_id, status, title, remark,
  operator_user_id, operator, event_time
)
SELECT
  REPLACE(UUID(), '-', ''),
  @merchant_id,
  @after_sales_to_update,
  @new_after_sales_status,
  CASE @new_after_sales_status
    WHEN 'processing' THEN '开始处理售后申请'
    WHEN 'approved' THEN '同意售后申请'
    WHEN 'rejected' THEN '拒绝售后申请'
    ELSE '售后处理完成'
  END,
  COALESCE(@merchant_remark, ''),
  @current_user_id,
  @operator_name,
  CURRENT_TIMESTAMP
WHERE @after_sales_updated = 1;

UPDATE orders
SET
  payment_status = CASE
    WHEN @new_after_sales_status = 'completed'
      AND @after_sales_type_snapshot <> 'replacement'
      AND @refund_amount > 0
      THEN 'refunded'
    ELSE payment_status
  END,
  update_time = CURRENT_TIMESTAMP
WHERE id = @related_order_id
  AND merchant_id = @merchant_id
  AND @after_sales_updated = 1;

COMMIT;

SELECT
  CASE
    WHEN @after_sales_updated = 1 THEN '售后状态修改成功'
    ELSE '状态流转不合法、拒绝原因为空或售后单不存在'
  END AS result;

-- ============================================================================
-- 7. 客户管理
-- ============================================================================

-- 7.1 GET /api/merchant/customers；统计字段从订单实时聚合，不允许由编辑接口写入。
SET @customer_keyword = '';
SET @member_level = NULL;
SET @customer_status = NULL;

SELECT
  c.id,
  c.name,
  c.phone,
  c.avatar,
  c.city,
  c.member_level AS memberLevel,
  c.status,
  COALESCE(os.orderCount, 0) AS orderCount,
  COALESCE(os.totalSpent, 0) AS totalSpent,
  os.lastOrderAt,
  c.registered_at AS registeredAt,
  (
    SELECT COALESCE(JSON_ARRAYAGG(ct.tag_name), JSON_ARRAY())
    FROM customer_tag ct
    WHERE ct.customer_id = c.id
      AND ct.merchant_id = c.merchant_id
  ) AS tags,
  (
    SELECT COALESCE(JSON_ARRAYAGG(cp.category), JSON_ARRAY())
    FROM customer_preference cp
    WHERE cp.customer_id = c.id
      AND cp.merchant_id = c.merchant_id
  ) AS preferredCategories,
  c.remark,
  COUNT(*) OVER () AS total
FROM customer c
LEFT JOIN (
  SELECT
    customer_id,
    COUNT(*) AS orderCount,
    ROUND(SUM(CASE WHEN payment_status IN ('paid', 'refunded') THEN total_amount ELSE 0 END), 2) AS totalSpent,
    MAX(created_at) AS lastOrderAt
  FROM orders
  WHERE merchant_id = @merchant_id
    AND order_status <> 'cancelled'
  GROUP BY customer_id
) os
  ON os.customer_id = c.id
WHERE c.merchant_id = @merchant_id
  AND (
    @customer_keyword = ''
    OR c.name LIKE CONCAT('%', @customer_keyword, '%')
    OR c.phone LIKE CONCAT('%', @customer_keyword, '%')
    OR c.city LIKE CONCAT('%', @customer_keyword, '%')
  )
  AND (@member_level IS NULL OR c.member_level = @member_level)
  AND (@customer_status IS NULL OR c.status = @customer_status)
ORDER BY COALESCE(os.totalSpent, 0) DESC, c.registered_at DESC
LIMIT 10 OFFSET 0;

-- 7.2 PUT /api/merchant/customers/{id}/profile。
-- JSON 示例仅用于展示参数形态；customer_id 为 NULL 时整段不会改数据。
SET @customer_to_update = NULL;
SET @customer_name = NULL;
SET @customer_city = NULL;
SET @customer_member_level = NULL;
SET @customer_status_value = NULL;
SET @customer_remark = NULL;
SET @customer_tags_json = JSON_ARRAY('高复购', '偏爱苹果');
SET @customer_preferences_json = JSON_ARRAY('苹果', '柑橘');

START TRANSACTION;

UPDATE customer
SET
  name = COALESCE(NULLIF(@customer_name, ''), name),
  city = COALESCE(NULLIF(@customer_city, ''), city),
  member_level = COALESCE(@customer_member_level, member_level),
  status = COALESCE(@customer_status_value, status),
  remark = COALESCE(@customer_remark, remark),
  update_time = CURRENT_TIMESTAMP
WHERE id = @customer_to_update
  AND merchant_id = @merchant_id
  AND (@customer_member_level IS NULL OR @customer_member_level IN ('vip', 'gold', 'silver', 'normal'))
  AND (@customer_status_value IS NULL OR @customer_status_value IN ('active', 'inactive'));

SET @customer_updated = ROW_COUNT();

DELETE FROM customer_tag
WHERE customer_id = @customer_to_update
  AND merchant_id = @merchant_id
  AND @customer_updated = 1;

INSERT INTO customer_tag (id, merchant_id, customer_id, tag_name)
SELECT
  REPLACE(UUID(), '-', ''),
  @merchant_id,
  @customer_to_update,
  tags.tag_name
FROM JSON_TABLE(
  @customer_tags_json,
  '$[*]' COLUMNS(tag_name VARCHAR(12) PATH '$')
) tags
WHERE @customer_updated = 1;

DELETE FROM customer_preference
WHERE customer_id = @customer_to_update
  AND merchant_id = @merchant_id
  AND @customer_updated = 1;

INSERT INTO customer_preference (
  id, merchant_id, customer_id, category, sort_order
)
SELECT
  REPLACE(UUID(), '-', ''),
  @merchant_id,
  @customer_to_update,
  preferences.category,
  preferences.sort_order
FROM JSON_TABLE(
  @customer_preferences_json,
  '$[*]' COLUMNS(
    sort_order FOR ORDINALITY,
    category VARCHAR(50) PATH '$'
  )
) preferences
WHERE @customer_updated = 1;

COMMIT;

-- ============================================================================
-- 8. 通知
-- ============================================================================

-- 8.1 GET /api/merchant/notifications。
SET @notification_read = NULL;
SELECT
  id,
  title,
  content,
  type,
  target_id AS targetId,
  target_path AS targetPath,
  read_flag AS `read`,
  created_at AS createdAt,
  CASE
    WHEN TIMESTAMPDIFF(MINUTE, created_at, CURRENT_TIMESTAMP) < 60
      THEN CONCAT(GREATEST(TIMESTAMPDIFF(MINUTE, created_at, CURRENT_TIMESTAMP), 1), '分钟前')
    WHEN TIMESTAMPDIFF(HOUR, created_at, CURRENT_TIMESTAMP) < 24
      THEN CONCAT(TIMESTAMPDIFF(HOUR, created_at, CURRENT_TIMESTAMP), '小时前')
    ELSE DATE_FORMAT(created_at, '%m-%d %H:%i')
  END AS timeText
FROM notification
WHERE merchant_id = @merchant_id
  AND (user_id IS NULL OR user_id = @current_user_id)
  AND (@notification_read IS NULL OR read_flag = @notification_read)
ORDER BY created_at DESC
LIMIT 20;

SELECT COUNT(*) AS unreadCount
FROM notification
WHERE merchant_id = @merchant_id
  AND (user_id IS NULL OR user_id = @current_user_id)
  AND read_flag = FALSE;

-- 8.2 PATCH /api/merchant/notifications/{id}/read。
SET @notification_to_read = NULL;
UPDATE notification
SET
  read_flag = TRUE,
  read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
WHERE id = @notification_to_read
  AND merchant_id = @merchant_id
  AND (user_id IS NULL OR user_id = @current_user_id);

-- 8.3 PATCH /api/merchant/notifications/read-all。
SET @execute_read_all = FALSE;
UPDATE notification
SET
  read_flag = TRUE,
  read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
WHERE merchant_id = @merchant_id
  AND (user_id IS NULL OR user_id = @current_user_id)
  AND read_flag = FALSE
  AND @execute_read_all = TRUE;

-- ============================================================================
-- 9. AI 经营助手与多会话
-- ============================================================================

-- 9.1 GET /api/merchant/ai-assistant/prompts。
SELECT
  id,
  title,
  prompt
FROM ai_prompt
WHERE enabled = TRUE
  AND (merchant_id IS NULL OR merchant_id = @merchant_id)
ORDER BY sort_order, id;

-- 9.2 GET /api/merchant/ai-sessions/active/messages。
SELECT
  s.id AS sessionId,
  s.title,
  m.id,
  m.role,
  m.content,
  m.created_at AS createdAt
FROM `user` u
JOIN ai_session s
  ON s.id = u.active_ai_session_id
  AND s.merchant_id = u.merchant_id
LEFT JOIN ai_message m
  ON m.session_id = s.id
  AND m.merchant_id = s.merchant_id
WHERE u.id = @current_user_id
  AND u.merchant_id = @merchant_id
ORDER BY m.created_at, m.id;

-- 9.3 GET /api/merchant/ai-sessions：标题与消息内容搜索。
SET @ai_history_keyword = '';
SELECT
  s.id,
  s.title,
  s.created_at AS createdAt,
  s.update_time AS updatedAt,
  COUNT(m.id) AS messageCount,
  MAX(m.created_at) AS lastMessageAt,
  COUNT(*) OVER () AS total
FROM ai_session s
LEFT JOIN ai_message m
  ON m.session_id = s.id
  AND m.merchant_id = s.merchant_id
WHERE s.merchant_id = @merchant_id
  AND (
    @ai_history_keyword = ''
    OR s.title LIKE CONCAT('%', @ai_history_keyword, '%')
    OR EXISTS (
      SELECT 1
      FROM ai_message searched_message
      WHERE searched_message.session_id = s.id
        AND searched_message.merchant_id = s.merchant_id
        AND searched_message.content LIKE CONCAT('%', @ai_history_keyword, '%')
    )
  )
GROUP BY s.id, s.title, s.created_at, s.update_time
ORDER BY s.update_time DESC
LIMIT 10 OFFSET 0;

-- 9.4 POST /api/merchant/ai-sessions：新建后自动激活。
SET @execute_create_ai_session = FALSE;
SET @new_ai_session_id = IF(@execute_create_ai_session, REPLACE(UUID(), '-', ''), NULL);

START TRANSACTION;

INSERT INTO ai_session (
  id, merchant_id, created_by_user_id, title
)
SELECT
  @new_ai_session_id,
  @merchant_id,
  @current_user_id,
  '新会话'
WHERE @execute_create_ai_session = TRUE
  AND EXISTS (
    SELECT 1 FROM `user`
    WHERE id = @current_user_id
      AND merchant_id = @merchant_id
      AND status = 'active'
  );

SET @ai_session_created = ROW_COUNT();

INSERT INTO ai_message (
  id, merchant_id, session_id, role, content
)
SELECT
  REPLACE(UUID(), '-', ''),
  @merchant_id,
  @new_ai_session_id,
  'assistant',
  '您好，我是 AI 经营助手。您可以询问销售、订单、库存、客户或售后情况。'
WHERE @ai_session_created = 1;

UPDATE `user`
SET active_ai_session_id = @new_ai_session_id
WHERE id = @current_user_id
  AND merchant_id = @merchant_id
  AND @ai_session_created = 1;

COMMIT;

-- 9.5 PUT /api/merchant/ai-sessions/{id}/active。
SET @ai_session_to_activate = NULL;
UPDATE `user` u
SET active_ai_session_id = @ai_session_to_activate
WHERE u.id = @current_user_id
  AND u.merchant_id = @merchant_id
  AND EXISTS (
    SELECT 1
    FROM ai_session s
    WHERE s.id = @ai_session_to_activate
      AND s.merchant_id = @merchant_id
  );

-- 9.6 POST /api/merchant/ai-sessions/active/messages。
-- @assistant_answer 由 AI 服务生成后再写入；SQL 本身不伪造分析结果。
SET @ai_question = NULL;
SET @assistant_answer = NULL;
SET @active_ai_session_id = NULL;

SELECT active_ai_session_id
INTO @active_ai_session_id
FROM `user`
WHERE id = @current_user_id
  AND merchant_id = @merchant_id
  AND status = 'active';

START TRANSACTION;

INSERT INTO ai_message (
  id, merchant_id, session_id, role, content
)
SELECT
  REPLACE(UUID(), '-', ''),
  @merchant_id,
  @active_ai_session_id,
  'user',
  TRIM(@ai_question)
WHERE NULLIF(TRIM(@ai_question), '') IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM ai_session
    WHERE id = @active_ai_session_id
      AND merchant_id = @merchant_id
  );

SET @question_inserted = ROW_COUNT();

INSERT INTO ai_message (
  id, merchant_id, session_id, role, content
)
SELECT
  REPLACE(UUID(), '-', ''),
  @merchant_id,
  @active_ai_session_id,
  'assistant',
  @assistant_answer
WHERE @question_inserted = 1
  AND NULLIF(TRIM(@assistant_answer), '') IS NOT NULL;

UPDATE ai_session
SET
  title = CASE
    WHEN title = '新会话' THEN LEFT(TRIM(@ai_question), 30)
    ELSE title
  END,
  update_time = CURRENT_TIMESTAMP
WHERE id = @active_ai_session_id
  AND merchant_id = @merchant_id
  AND @question_inserted = 1;

COMMIT;

-- 9.7 DELETE /api/merchant/ai-sessions/active/messages：保留欢迎语并重置标题。
SET @execute_clear_active_session = FALSE;
SET @clear_session_id = NULL;
SET @welcome_message_id = NULL;

SELECT active_ai_session_id
INTO @clear_session_id
FROM `user`
WHERE id = @current_user_id
  AND merchant_id = @merchant_id;

SELECT id
INTO @welcome_message_id
FROM ai_message
WHERE session_id = @clear_session_id
  AND merchant_id = @merchant_id
  AND role = 'assistant'
ORDER BY created_at, id
LIMIT 1;

START TRANSACTION;

DELETE FROM ai_message
WHERE session_id = @clear_session_id
  AND merchant_id = @merchant_id
  AND (@welcome_message_id IS NULL OR id <> @welcome_message_id)
  AND @execute_clear_active_session = TRUE;

INSERT INTO ai_message (
  id, merchant_id, session_id, role, content
)
SELECT
  REPLACE(UUID(), '-', ''),
  @merchant_id,
  @clear_session_id,
  'assistant',
  '您好，我是 AI 经营助手。您可以询问销售、订单、库存、客户或售后情况。'
WHERE @execute_clear_active_session = TRUE
  AND @welcome_message_id IS NULL
  AND EXISTS (
    SELECT 1 FROM ai_session
    WHERE id = @clear_session_id
      AND merchant_id = @merchant_id
  );

UPDATE ai_session
SET
  title = '新会话',
  update_time = CURRENT_TIMESTAMP
WHERE id = @clear_session_id
  AND merchant_id = @merchant_id
  AND @execute_clear_active_session = TRUE;

COMMIT;

-- 9.8 DELETE /api/merchant/ai-sessions/{id}：删除当前会话后激活第一条剩余会话；没有则新建。
SET @ai_session_to_delete = NULL;
SET @next_ai_session_id = NULL;
SET @active_session_before_delete = NULL;

START TRANSACTION;

SELECT active_ai_session_id
INTO @active_session_before_delete
FROM `user`
WHERE id = @current_user_id
  AND merchant_id = @merchant_id
FOR UPDATE;

DELETE FROM ai_session
WHERE id = @ai_session_to_delete
  AND merchant_id = @merchant_id;

SET @ai_session_deleted = ROW_COUNT();

SELECT id
INTO @next_ai_session_id
FROM ai_session
WHERE merchant_id = @merchant_id
ORDER BY update_time DESC, id
LIMIT 1;

SET @fallback_ai_session_id = IF(
  @ai_session_deleted = 1
    AND @active_session_before_delete = @ai_session_to_delete
    AND @next_ai_session_id IS NULL,
  REPLACE(UUID(), '-', ''),
  NULL
);

INSERT INTO ai_session (
  id, merchant_id, created_by_user_id, title
)
SELECT
  @fallback_ai_session_id,
  @merchant_id,
  @current_user_id,
  '新会话'
WHERE @fallback_ai_session_id IS NOT NULL;

INSERT INTO ai_message (
  id, merchant_id, session_id, role, content
)
SELECT
  REPLACE(UUID(), '-', ''),
  @merchant_id,
  @fallback_ai_session_id,
  'assistant',
  '您好，我是 AI 经营助手。您可以询问销售、订单、库存、客户或售后情况。'
WHERE @fallback_ai_session_id IS NOT NULL;

UPDATE `user`
SET active_ai_session_id = COALESCE(@next_ai_session_id, @fallback_ai_session_id)
WHERE id = @current_user_id
  AND merchant_id = @merchant_id
  AND @ai_session_deleted = 1
  AND @active_session_before_delete = @ai_session_to_delete;

COMMIT;

-- ============================================================================
-- 10. 初始化后完整性核对
-- ============================================================================

-- 10.1 每张表都应为 20～30 条。
SELECT table_name, row_count,
  CASE WHEN row_count BETWEEN 20 AND 30 THEN 'OK' ELSE 'CHECK' END AS result
FROM (
  SELECT 'user' AS table_name, COUNT(*) AS row_count FROM `user`
  UNION ALL SELECT 'product', COUNT(*) FROM product
  UNION ALL SELECT 'stock_record', COUNT(*) FROM stock_record
  UNION ALL SELECT 'customer', COUNT(*) FROM customer
  UNION ALL SELECT 'customer_tag', COUNT(*) FROM customer_tag
  UNION ALL SELECT 'customer_preference', COUNT(*) FROM customer_preference
  UNION ALL SELECT 'orders', COUNT(*) FROM orders
  UNION ALL SELECT 'order_product', COUNT(*) FROM order_product
  UNION ALL SELECT 'shipping', COUNT(*) FROM shipping
  UNION ALL SELECT 'logistics_timeline', COUNT(*) FROM logistics_timeline
  UNION ALL SELECT 'after_sales', COUNT(*) FROM after_sales
  UNION ALL SELECT 'after_sales_timeline', COUNT(*) FROM after_sales_timeline
  UNION ALL SELECT 'ai_prompt', COUNT(*) FROM ai_prompt
  UNION ALL SELECT 'ai_session', COUNT(*) FROM ai_session
  UNION ALL SELECT 'ai_message', COUNT(*) FROM ai_message
  UNION ALL SELECT 'notification', COUNT(*) FROM notification
) counts
ORDER BY table_name;

-- 10.2 检查跨商家引用（每行应为 0）。
SELECT 'stock_record -> product' AS relation_name, COUNT(*) AS invalid_count
FROM stock_record sr
JOIN product p ON p.id = sr.product_id
WHERE sr.merchant_id <> p.merchant_id
UNION ALL
SELECT 'order_product -> orders', COUNT(*)
FROM order_product op
JOIN orders o ON o.id = op.order_id
WHERE op.merchant_id <> o.merchant_id
UNION ALL
SELECT 'after_sales -> orders', COUNT(*)
FROM after_sales a
JOIN orders o ON o.id = a.order_id
WHERE a.merchant_id <> o.merchant_id
UNION ALL
SELECT 'logistics_timeline -> shipping', COUNT(*)
FROM logistics_timeline lt
JOIN shipping s ON s.id = lt.shipping_id
WHERE lt.merchant_id <> s.merchant_id
UNION ALL
SELECT 'ai_message -> ai_session', COUNT(*)
FROM ai_message m
JOIN ai_session s ON s.id = m.session_id
WHERE m.merchant_id <> s.merchant_id;

-- AI 水果店：表结构
-- 与接口文档 V1.0 字段、状态值和商家隔离要求对齐。

USE ai_fruit_store;
SET NAMES utf8mb4;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS notification;
DROP TABLE IF EXISTS ai_action_proposal;
DROP TABLE IF EXISTS ai_message;
DROP TABLE IF EXISTS ai_session;
DROP TABLE IF EXISTS ai_prompt;
DROP TABLE IF EXISTS after_sales_timeline;
DROP TABLE IF EXISTS after_sales;
DROP TABLE IF EXISTS logistics_timeline;
DROP TABLE IF EXISTS shipping;
DROP TABLE IF EXISTS order_product;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS customer_preference;
DROP TABLE IF EXISTS customer_tag;
DROP TABLE IF EXISTS customer;
DROP TABLE IF EXISTS stock_record;
DROP TABLE IF EXISTS product;
DROP TABLE IF EXISTS `user`;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE `user` (
  id VARCHAR(32) NOT NULL COMMENT '用户 ID，对外按 string 返回',
  merchant_id VARCHAR(32) NOT NULL COMMENT '商家隔离键，同一店铺用户共享该值',
  username VARCHAR(50) NOT NULL COMMENT '登录账号',
  password_salt CHAR(32) NOT NULL COMMENT '每个用户独立盐值',
  password_hash CHAR(64) NOT NULL COMMENT '盐值加密码的 SHA-256 摘要；正式环境建议升级 BCrypt/Argon2',
  name VARCHAR(50) NOT NULL COMMENT '用户显示名称',
  avatar VARCHAR(500) NULL COMMENT '头像地址',
  gender ENUM('male', 'female', 'unknown') NOT NULL DEFAULT 'unknown' COMMENT '性别',
  role VARCHAR(30) NOT NULL COMMENT '角色码：admin=管理员，employee=员工；判定入口 RoleUtils',
  hire_date DATE NULL COMMENT '入职日期',
  status ENUM('active', 'disabled') NOT NULL DEFAULT 'active',
  must_change_password TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否必须先改密码：1=管理员重置后尚未修改，0=正常',
  active_ai_session_id VARCHAR(40) NULL COMMENT '当前激活 AI 会话',
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_username (username),
  KEY idx_user_merchant_status (merchant_id, status),
  KEY idx_user_active_ai_session (active_ai_session_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE product (
  id VARCHAR(32) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  sku VARCHAR(40) NOT NULL,
  name VARCHAR(50) NOT NULL,
  category VARCHAR(50) NOT NULL,
  subtitle VARCHAR(80) NULL,
  image MEDIUMTEXT NOT NULL COMMENT '商品图片地址或base64预览图',
  price DECIMAL(10, 2) NOT NULL,
  original_price DECIMAL(10, 2) NULL,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  origin VARCHAR(100) NULL,
  shipping_place VARCHAR(150) NULL,
  shelf_life VARCHAR(100) NULL,
  storage_method VARCHAR(200) NULL,
  description VARCHAR(500) NOT NULL,
  status ENUM('onSale', 'offSale') NOT NULL,
  sales INT UNSIGNED NOT NULL DEFAULT 0,
  deleted BOOLEAN NOT NULL DEFAULT FALSE COMMENT '逻辑删除标记',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_product_merchant_sku (merchant_id, sku),
  KEY idx_product_merchant_name (merchant_id, name),
  KEY idx_product_merchant_category_status (merchant_id, category, status),
  KEY idx_product_merchant_stock (merchant_id, stock),
  KEY idx_product_merchant_deleted (merchant_id, deleted),
  CONSTRAINT chk_product_price CHECK (price >= 0.01),
  CONSTRAINT chk_product_original_price CHECK (original_price IS NULL OR original_price >= price),
  CONSTRAINT chk_product_stock CHECK (stock >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE stock_record (
  id VARCHAR(32) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  product_id VARCHAR(32) NULL,
  product_name VARCHAR(50) NOT NULL COMMENT '保留操作时商品名称快照',
  adjustment_type ENUM('increase', 'decrease', 'set') NOT NULL,
  adjustment_label VARCHAR(20) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  before_stock INT UNSIGNED NOT NULL,
  after_stock INT UNSIGNED NOT NULL,
  reason VARCHAR(100) NOT NULL,
  operator_user_id VARCHAR(32) NULL,
  operator VARCHAR(50) NOT NULL COMMENT '操作人名称快照',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_stock_record_merchant_product_time (merchant_id, product_id, created_at),
  KEY idx_stock_record_operator (operator_user_id),
  CONSTRAINT fk_stock_record_product
    FOREIGN KEY (product_id) REFERENCES product (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_stock_record_user
    FOREIGN KEY (operator_user_id) REFERENCES `user` (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE customer (
  id VARCHAR(32) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  name VARCHAR(50) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  avatar VARCHAR(500) NULL,
  city VARCHAR(100) NULL,
  member_level ENUM('vip', 'gold', 'silver', 'normal') NOT NULL DEFAULT 'normal',
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  registered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  remark VARCHAR(500) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_customer_merchant_phone (merchant_id, phone),
  KEY idx_customer_merchant_name (merchant_id, name),
  KEY idx_customer_merchant_city (merchant_id, city),
  KEY idx_customer_merchant_level_status (merchant_id, member_level, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE customer_tag (
  id VARCHAR(32) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  customer_id VARCHAR(32) NOT NULL,
  tag_name VARCHAR(12) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_customer_tag_customer_name (customer_id, tag_name),
  KEY idx_customer_tag_merchant_name (merchant_id, tag_name),
  CONSTRAINT fk_customer_tag_customer
    FOREIGN KEY (customer_id) REFERENCES customer (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE customer_preference (
  id VARCHAR(32) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  customer_id VARCHAR(32) NOT NULL,
  category VARCHAR(50) NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_customer_preference_customer_category (customer_id, category),
  KEY idx_customer_preference_merchant_category (merchant_id, category),
  CONSTRAINT fk_customer_preference_customer
    FOREIGN KEY (customer_id) REFERENCES customer (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE orders (
  id VARCHAR(32) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  order_no VARCHAR(40) NOT NULL,
  customer_id VARCHAR(32) NULL,
  customer_name VARCHAR(50) NOT NULL COMMENT '收货人姓名快照',
  customer_phone VARCHAR(20) NOT NULL COMMENT '联系电话快照',
  receiver_address VARCHAR(255) NOT NULL,
  goods_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  shipping_fee DECIMAL(10, 2) NOT NULL DEFAULT 0,
  discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0 COMMENT '实付金额',
  order_status ENUM(
    'pendingPayment',
    'pendingShipment',
    'shipped',
    'completed',
    'afterSale',
    'cancelled'
  ) NOT NULL,
  payment_status ENUM('unpaid', 'paid', 'refunded') NOT NULL,
  paid_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_orders_merchant_order_no (merchant_id, order_no),
  KEY idx_orders_merchant_customer (merchant_id, customer_id),
  KEY idx_orders_merchant_status_payment (merchant_id, order_status, payment_status),
  KEY idx_orders_merchant_created (merchant_id, created_at),
  CONSTRAINT fk_orders_customer
    FOREIGN KEY (customer_id) REFERENCES customer (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_orders_amounts CHECK (
    goods_amount >= 0
    AND shipping_fee >= 0
    AND discount_amount >= 0
    AND total_amount >= 0
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE order_product (
  id VARCHAR(32) NOT NULL COMMENT '订单明细 ID',
  merchant_id VARCHAR(32) NOT NULL,
  order_id VARCHAR(32) NOT NULL,
  product_id VARCHAR(32) NULL COMMENT '接口 OrderProduct.id 返回该字段',
  name VARCHAR(50) NOT NULL COMMENT '下单时商品名称快照',
  image VARCHAR(500) NULL,
  spec VARCHAR(100) NULL,
  quantity INT UNSIGNED NOT NULL,
  price DECIMAL(10, 2) NOT NULL COMMENT '下单时单价',
  subtotal DECIMAL(12, 2) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_order_product_merchant_order (merchant_id, order_id),
  KEY idx_order_product_product (product_id),
  CONSTRAINT fk_order_product_order
    FOREIGN KEY (order_id) REFERENCES orders (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_order_product_product
    FOREIGN KEY (product_id) REFERENCES product (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_order_product_quantity CHECK (quantity > 0),
  CONSTRAINT chk_order_product_amount CHECK (price >= 0 AND subtotal >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE shipping (
  id VARCHAR(32) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  order_id VARCHAR(32) NOT NULL,
  shipping_company VARCHAR(80) NOT NULL,
  tracking_no VARCHAR(40) NOT NULL,
  shipping_remark VARCHAR(200) NOT NULL DEFAULT '',
  shipped_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_shipping_order (order_id),
  UNIQUE KEY uk_shipping_merchant_tracking (merchant_id, tracking_no),
  KEY idx_shipping_merchant_shipped (merchant_id, shipped_at),
  CONSTRAINT fk_shipping_order
    FOREIGN KEY (order_id) REFERENCES orders (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_shipping_tracking_length CHECK (CHAR_LENGTH(tracking_no) BETWEEN 6 AND 40)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE logistics_timeline (
  id VARCHAR(32) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  shipping_id VARCHAR(32) NOT NULL,
  title VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  event_time DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_logistics_timeline_shipping_time (shipping_id, event_time),
  KEY idx_logistics_timeline_merchant_time (merchant_id, event_time),
  CONSTRAINT fk_logistics_timeline_shipping
    FOREIGN KEY (shipping_id) REFERENCES shipping (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE after_sales (
  id VARCHAR(32) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  after_sales_no VARCHAR(40) NOT NULL,
  order_id VARCHAR(32) NOT NULL,
  order_product_id VARCHAR(32) NULL,
  customer_id VARCHAR(32) NULL,
  after_sales_type ENUM('refundOnly', 'returnRefund', 'replacement') NOT NULL,
  reason VARCHAR(500) NOT NULL,
  refund_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  status ENUM('pending', 'processing', 'approved', 'completed', 'rejected') NOT NULL,
  evidence_images JSON NULL,
  merchant_remark VARCHAR(500) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_after_sales_merchant_no (merchant_id, after_sales_no),
  KEY idx_after_sales_merchant_order (merchant_id, order_id),
  KEY idx_after_sales_merchant_type_status (merchant_id, after_sales_type, status),
  KEY idx_after_sales_merchant_created (merchant_id, created_at),
  CONSTRAINT fk_after_sales_order
    FOREIGN KEY (order_id) REFERENCES orders (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_after_sales_order_product
    FOREIGN KEY (order_product_id) REFERENCES order_product (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_after_sales_customer
    FOREIGN KEY (customer_id) REFERENCES customer (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_after_sales_refund CHECK (refund_amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE after_sales_timeline (
  id VARCHAR(32) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  after_sales_id VARCHAR(32) NOT NULL,
  status ENUM('pending', 'processing', 'approved', 'completed', 'rejected') NOT NULL,
  title VARCHAR(100) NOT NULL,
  remark VARCHAR(500) NOT NULL DEFAULT '',
  operator_user_id VARCHAR(32) NULL,
  operator VARCHAR(50) NOT NULL,
  event_time DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_after_sales_timeline_sale_time (after_sales_id, event_time),
  KEY idx_after_sales_timeline_operator (operator_user_id),
  CONSTRAINT fk_after_sales_timeline_sale
    FOREIGN KEY (after_sales_id) REFERENCES after_sales (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_after_sales_timeline_user
    FOREIGN KEY (operator_user_id) REFERENCES `user` (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE ai_prompt (
  id VARCHAR(32) NOT NULL,
  merchant_id VARCHAR(32) NULL COMMENT 'NULL 表示系统通用提问',
  title VARCHAR(80) NOT NULL,
  prompt VARCHAR(500) NOT NULL,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_ai_prompt_merchant_enabled_sort (merchant_id, enabled, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE ai_session (
  id VARCHAR(40) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  created_by_user_id VARCHAR(32) NULL,
  title VARCHAR(100) NOT NULL DEFAULT '新会话',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_ai_session_merchant_updated (merchant_id, update_time),
  KEY idx_ai_session_user (created_by_user_id),
  CONSTRAINT fk_ai_session_user
    FOREIGN KEY (created_by_user_id) REFERENCES `user` (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE ai_message (
  id VARCHAR(40) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  session_id VARCHAR(40) NOT NULL,
  role ENUM('user', 'assistant') NOT NULL,
  content TEXT NOT NULL,
  action_proposal_id VARCHAR(40) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_ai_message_session_time (session_id, created_at),
  KEY idx_ai_message_merchant_time (merchant_id, created_at),
  CONSTRAINT fk_ai_message_session
    FOREIGN KEY (session_id) REFERENCES ai_session (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE ai_action_proposal (
  id VARCHAR(40) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  session_id VARCHAR(40) NOT NULL,
  tool_name VARCHAR(50) NOT NULL,
  args_json TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  result TEXT NULL,
  operator VARCHAR(50) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  executed_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_proposal_session (session_id, status),
  KEY idx_proposal_merchant (merchant_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE notification (
  id VARCHAR(32) NOT NULL,
  merchant_id VARCHAR(32) NOT NULL,
  user_id VARCHAR(32) NULL COMMENT 'NULL 表示发给该商家全部用户',
  title VARCHAR(100) NOT NULL,
  content VARCHAR(500) NOT NULL,
  type ENUM('stock', 'order', 'afterSales', 'system') NOT NULL,
  target_id VARCHAR(40) NULL,
  target_path VARCHAR(255) NULL,
  read_flag BOOLEAN NOT NULL DEFAULT FALSE,
  read_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notification_user_read_time (user_id, read_flag, created_at),
  KEY idx_notification_merchant_read_time (merchant_id, read_flag, created_at),
  CONSTRAINT fk_notification_user
    FOREIGN KEY (user_id) REFERENCES `user` (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

ALTER TABLE `user`
  ADD CONSTRAINT fk_user_active_ai_session
  FOREIGN KEY (active_ai_session_id) REFERENCES ai_session (id)
  ON DELETE SET NULL ON UPDATE CASCADE;

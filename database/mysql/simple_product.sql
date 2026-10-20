-- ============================================================================
-- 【已废弃，请勿用于新环境初始化】
--
-- 本文件描述的是早期版本的 product 表（BIGINT 自增主键、无 merchant_id），
-- 与当前的 01_schema.sql 不兼容：
--   * product.id 是 VARCHAR(32)（形如 PRD0001），不是自增数字
--   * 缺少 merchant_id 租户隔离列
--   * 缺少 sku / subtitle / original_price / origin / shipping_place /
--     shelf_life / storage_method / sales / deleted 等列
-- 直接执行本文件后，后端商品接口会因缺列而报错。
--
-- 正确的初始化顺序：
--   00_create_database.sql -> 01_schema.sql -> 02_seed_data.sql
--   （如需增量升级再执行 04_ai_action_proposal.sql）
-- 参考：同目录 README.md
-- ============================================================================

-- AI 水果店：商品与员工简洁版表结构（历史版本）
-- 商品表同时供商品管理页面和库存管理页面使用。
-- 员工岗位只用于显示，不参与页面权限控制。

CREATE DATABASE IF NOT EXISTS ai_fruit_store
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE ai_fruit_store;

-- 商品表：商品管理、库存管理共用
CREATE TABLE IF NOT EXISTS product (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '商品编号',
  image VARCHAR(255) NOT NULL COMMENT '商品图片',
  name VARCHAR(50) NOT NULL COMMENT '商品名称',
  category VARCHAR(30) NOT NULL COMMENT '商品分类',
  price DECIMAL(10, 2) NOT NULL DEFAULT 0.00 COMMENT '商品价格',
  stock INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '库存数量',
  status ENUM('onSale', 'offSale') NOT NULL DEFAULT 'onSale' COMMENT '商品状态',
  description VARCHAR(500) NOT NULL DEFAULT '' COMMENT '商品介绍',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  CONSTRAINT chk_product_price CHECK (price >= 0),
  CONSTRAINT chk_product_stock CHECK (stock >= 0)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci
  COMMENT='商品与库存共用表';

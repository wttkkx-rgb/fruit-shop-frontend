-- AI 水果店：模拟数据
-- 每张业务表插入 20～30 条记录，共 410 条。

USE ai_fruit_store;
SET NAMES utf8mb4;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE notification;
TRUNCATE TABLE ai_message;
TRUNCATE TABLE ai_session;
TRUNCATE TABLE ai_prompt;
TRUNCATE TABLE after_sales_timeline;
TRUNCATE TABLE after_sales;
TRUNCATE TABLE logistics_timeline;
TRUNCATE TABLE shipping;
TRUNCATE TABLE order_product;
TRUNCATE TABLE orders;
TRUNCATE TABLE customer_preference;
TRUNCATE TABLE customer_tag;
TRUNCATE TABLE customer;
TRUNCATE TABLE stock_record;
TRUNCATE TABLE product;
TRUNCATE TABLE `user`;
SET FOREIGN_KEY_CHECKS = 1;

DROP TEMPORARY TABLE IF EXISTS seed_numbers;
CREATE TEMPORARY TABLE seed_numbers (
  n INT UNSIGNED NOT NULL PRIMARY KEY
);

INSERT INTO seed_numbers (n) VALUES
  (1), (2), (3), (4), (5), (6), (7), (8), (9), (10),
  (11), (12), (13), (14), (15), (16), (17), (18), (19), (20),
  (21), (22), (23), (24), (25), (26), (27), (28), (29), (30);

-- 1. 用户：20 条。账号和密码均来自 user 表，不存在前端硬编码账号。
INSERT INTO `user` (
  id,
  merchant_id,
  username,
  password_salt,
  password_hash,
  name,
  role,
  hire_date,
  status,
  last_login_at,
  created_at,
  update_time
)
SELECT
  CONCAT('USR', LPAD(n, 4, '0')),
  'MERCHANT0001',
  CONCAT('fruit_user_', LPAD(n, 2, '0')),
  MD5(CONCAT('fruit-user-salt-', LPAD(n, 2, '0'))),
  SHA2(
    CONCAT(
      MD5(CONCAT('fruit-user-salt-', LPAD(n, 2, '0'))),
      CONCAT('Fruit@', LPAD(n, 2, '0'), '2026')
    ),
    256
  ),
  CASE n
    WHEN 1 THEN '林店长'
    WHEN 2 THEN '周运营'
    WHEN 3 THEN '吴仓管'
    WHEN 4 THEN '郑客服'
    WHEN 5 THEN '王采购'
    WHEN 6 THEN '陈财务'
    WHEN 7 THEN '刘运营'
    WHEN 8 THEN '杨仓管'
    WHEN 9 THEN '赵客服'
    WHEN 10 THEN '黄采购'
    WHEN 11 THEN '孙店员'
    WHEN 12 THEN '胡店员'
    WHEN 13 THEN '朱运营'
    WHEN 14 THEN '高仓管'
    WHEN 15 THEN '何客服'
    WHEN 16 THEN '郭采购'
    WHEN 17 THEN '马店员'
    WHEN 18 THEN '罗店员'
    WHEN 19 THEN '梁运营'
    ELSE '宋店员'
  END,
  -- 角色只分两种（见 06_role_normalize.sql）：管理员 / 员工。
  -- 历史实现按 MOD(n,5) 生成「运营/仓管/客服/采购/店员」六种中文岗位，
  -- 与前端 roleOptions 的英文 code 从未对齐，导致员工表「职位」列全部
  -- 显示「未知职位」，且没有任何代码读它做鉴权。
  CASE WHEN n = 1 THEN 'admin' ELSE 'employee' END,
  -- 入职日期：与注册时间同日（07_add_user_profile_columns.sql 对存量用户也按此规则回填）
  DATE(DATE_SUB('2026-08-01 09:00:00', INTERVAL n DAY)),
  CASE WHEN n = 20 THEN 'disabled' ELSE 'active' END,
  CASE
    WHEN n <= 15 THEN DATE_SUB('2026-08-02 09:30:00', INTERVAL n HOUR)
    ELSE NULL
  END,
  DATE_SUB('2026-08-01 09:00:00', INTERVAL n DAY),
  DATE_SUB('2026-08-02 09:00:00', INTERVAL n HOUR)
FROM seed_numbers
WHERE n <= 20;

-- 2. 商品：25 条。前四条与 Website 当前 mock 商品保持一致。
INSERT INTO product (
  id, merchant_id, sku, name, category, subtitle, image,
  price, original_price, stock, origin, shipping_place,
  shelf_life, storage_method, description, status, sales,
  created_at, update_time
) VALUES
  ('PRD0001', 'MERCHANT0001', 'FRUIT-APPLE-001', '红富士苹果', '苹果', '脆甜多汁家庭装', '🍎', 39.00, 49.00, 61, '山东烟台', '山东省烟台市', '常温15天', '阴凉通风处保存', '果肉清脆，香甜多汁，5斤家庭装。', 'onSale', 326, '2026-06-01 09:10:00', '2026-07-21 10:30:00'),
  ('PRD0002', 'MERCHANT0001', 'FRUIT-GRAPE-001', '阳光玫瑰葡萄', '葡萄', '清甜无籽精品装', '🍇', 69.00, 79.00, 50, '云南宾川', '云南省大理州', '冷藏7天', '0～4℃冷藏保存', '颗粒饱满，清甜无籽，2斤精品装。', 'onSale', 268, '2026-06-03 09:20:00', '2026-07-21 09:45:00'),
  ('PRD0003', 'MERCHANT0001', 'FRUIT-BLUEBERRY-001', '云南蓝莓', '蓝莓', '高原鲜采酸甜适中', '🫐', 59.00, 69.00, 3, '云南澄江', '云南省玉溪市', '冷藏5天', '0～4℃冷藏，开盒后尽快食用', '云南高原蓝莓，新鲜采摘，酸甜适中。', 'onSale', 192, '2026-06-05 10:00:00', '2026-07-20 18:20:00'),
  ('PRD0004', 'MERCHANT0001', 'FRUIT-ORANGE-001', '赣南脐橙', '橙子', '橙香浓郁汁水充足', '🍊', 45.00, 55.00, 0, '江西赣州', '江西省赣州市', '常温20天', '阴凉干燥处保存', '果汁充足，橙香浓郁，适合家庭食用。', 'offSale', 231, '2026-06-08 11:00:00', '2026-07-19 15:10:00'),
  ('PRD0005', 'MERCHANT0001', 'FRUIT-CHERRY-001', '智利车厘子', '车厘子', '大果脆甜进口礼盒', '🍒', 129.00, 159.00, 18, '智利', '上海市进口仓', '冷藏7天', '0～4℃冷藏保存', '精选大果车厘子，果肉紧实，适合送礼。', 'onSale', 145, '2026-06-10 08:30:00', '2026-07-28 12:20:00'),
  ('PRD0006', 'MERCHANT0001', 'FRUIT-MANGO-001', '海南贵妃芒', '芒果', '树上熟浓香多汁', '🥭', 49.00, 59.00, 42, '海南三亚', '海南省三亚市', '常温7天', '常温催熟，成熟后冷藏', '果核薄、果肉细腻，成熟后香气浓郁。', 'onSale', 207, '2026-06-11 08:40:00', '2026-07-29 13:10:00'),
  ('PRD0007', 'MERCHANT0001', 'FRUIT-STRAWBERRY-001', '丹东草莓', '草莓', '红颜奶油草莓', '🍓', 79.00, 89.00, 8, '辽宁丹东', '辽宁省丹东市', '冷藏3天', '0～4℃冷藏，避免挤压', '红颜草莓果香浓郁，入口酸甜。', 'onSale', 176, '2026-06-12 08:50:00', '2026-07-30 10:15:00'),
  ('PRD0008', 'MERCHANT0001', 'FRUIT-PEAR-001', '新疆库尔勒香梨', '梨', '皮薄肉细清甜', '🍐', 36.00, 45.00, 35, '新疆库尔勒', '新疆维吾尔自治区巴州', '常温20天', '阴凉通风处保存', '库尔勒香梨皮薄肉细，口感清甜爽脆。', 'onSale', 184, '2026-06-13 09:00:00', '2026-07-30 11:20:00'),
  ('PRD0009', 'MERCHANT0001', 'FRUIT-DURIAN-001', '泰国金枕榴莲', '榴莲', '自然熟整果配送', '🌰', 168.00, 188.00, 12, '泰国尖竹汶', '广东省广州市进口仓', '常温3天', '通风处保存，开果后冷藏', '金枕榴莲果肉绵密，甜香浓郁。', 'onSale', 98, '2026-06-15 09:10:00', '2026-07-31 09:00:00'),
  ('PRD0010', 'MERCHANT0001', 'FRUIT-PASSION-001', '广西百香果', '百香果', '酸甜浓香多汁', '🟣', 29.00, 36.00, 67, '广西玉林', '广西壮族自治区玉林市', '常温15天', '阴凉通风处保存', '果香浓郁，适合泡水、制作甜品。', 'onSale', 153, '2026-06-17 09:20:00', '2026-07-31 09:30:00'),
  ('PRD0011', 'MERCHANT0001', 'FRUIT-COCONUT-001', '海南椰青', '椰子', '清甜椰汁厚椰肉', '🥥', 56.00, 65.00, 30, '海南文昌', '海南省文昌市', '常温12天', '阴凉处保存，开封后冷藏', '新鲜椰青，椰汁清甜，椰肉细嫩。', 'onSale', 116, '2026-06-18 10:00:00', '2026-07-31 10:10:00'),
  ('PRD0012', 'MERCHANT0001', 'FRUIT-KIWI-001', '陕西徐香猕猴桃', '猕猴桃', '酸甜软糯维C丰富', '🥝', 42.00, 52.00, 54, '陕西周至', '陕西省西安市周至县', '常温15天', '常温催熟，软后冷藏', '徐香猕猴桃果肉翠绿，酸甜均衡。', 'onSale', 139, '2026-06-20 10:20:00', '2026-07-31 11:20:00'),
  ('PRD0013', 'MERCHANT0001', 'FRUIT-MELON-001', '新疆哈密瓜', '甜瓜', '清香脆甜现摘', '🍈', 58.00, 68.00, 22, '新疆哈密', '新疆维吾尔自治区哈密市', '常温10天', '完整常温，切开后冷藏', '果肉厚实，清香脆甜，适合全家分享。', 'onSale', 121, '2026-06-22 08:30:00', '2026-07-31 12:30:00'),
  ('PRD0014', 'MERCHANT0001', 'FRUIT-WATERMELON-001', '山东麒麟西瓜', '西瓜', '薄皮多汁脆甜', '🍉', 49.00, 59.00, 26, '山东潍坊', '山东省潍坊市', '常温7天', '完整常温，切开后冷藏', '麒麟西瓜皮薄汁多，甜度稳定。', 'onSale', 214, '2026-06-23 08:40:00', '2026-07-31 13:40:00'),
  ('PRD0015', 'MERCHANT0001', 'FRUIT-POMELO-001', '福建琯溪蜜柚', '柚子', '果肉饱满酸甜', '🍊', 39.00, 46.00, 39, '福建平和', '福建省漳州市', '常温25天', '阴凉通风处保存', '琯溪蜜柚果肉饱满，清香少籽。', 'onSale', 104, '2026-06-24 08:50:00', '2026-07-31 14:10:00'),
  ('PRD0016', 'MERCHANT0001', 'FRUIT-MANDARIN-001', '广西砂糖橘', '柑橘', '皮薄无核清甜', '🍊', 35.00, 43.00, 6, '广西桂林', '广西壮族自治区桂林市', '常温15天', '阴凉通风处保存', '砂糖橘果皮易剥，清甜多汁。', 'onSale', 239, '2026-06-25 09:00:00', '2026-08-01 08:30:00'),
  ('PRD0017', 'MERCHANT0001', 'FRUIT-AVOCADO-001', '云南牛油果', '牛油果', '细腻绵密营养丰富', '🥑', 52.00, 62.00, 16, '云南普洱', '云南省普洱市', '常温8天', '常温催熟，成熟后冷藏', '国产牛油果口感细腻，适合沙拉和早餐。', 'onSale', 86, '2026-06-26 09:10:00', '2026-08-01 09:20:00'),
  ('PRD0018', 'MERCHANT0001', 'FRUIT-LYCHEE-001', '广东桂味荔枝', '荔枝', '清甜爽口小核', '🔴', 66.00, 79.00, 0, '广东茂名', '广东省茂名市', '冷藏3天', '0～4℃冷藏，尽快食用', '桂味荔枝果肉晶莹，清甜爽口。', 'offSale', 198, '2026-06-27 09:20:00', '2026-08-01 10:30:00'),
  ('PRD0019', 'MERCHANT0001', 'FRUIT-DRAGON-001', '海南红心火龙果', '火龙果', '红心大果香甜', '🐉', 38.00, 48.00, 48, '海南东方', '海南省东方市', '常温10天', '阴凉处保存，成熟后冷藏', '红心火龙果果肉细腻，甜度高。', 'onSale', 167, '2026-06-28 10:00:00', '2026-08-01 11:40:00'),
  ('PRD0020', 'MERCHANT0001', 'FRUIT-PINEAPPLE-001', '台湾凤梨', '凤梨', '无需泡盐水清甜', '🍍', 44.00, 54.00, 33, '台湾屏东', '福建省厦门市中转仓', '常温7天', '阴凉通风处保存', '果眼浅、纤维少，切开即可食用。', 'onSale', 132, '2026-06-29 10:10:00', '2026-08-01 12:50:00'),
  ('PRD0021', 'MERCHANT0001', 'FRUIT-LEMON-001', '四川安岳柠檬', '柠檬', '清香多汁泡水佳品', '🍋', 28.00, 35.00, 72, '四川安岳', '四川省资阳市', '冷藏30天', '密封冷藏保存', '安岳黄柠檬汁水丰富，香气清新。', 'onSale', 111, '2026-07-01 08:30:00', '2026-08-01 13:20:00'),
  ('PRD0022', 'MERCHANT0001', 'FRUIT-PEACH-001', '河北水蜜桃', '桃子', '柔软多汁桃香浓', '🍑', 47.00, 57.00, 9, '河北深州', '河北省衡水市', '常温5天', '常温催熟，成熟后冷藏', '成熟水蜜桃柔软多汁，桃香浓郁。', 'onSale', 94, '2026-07-02 08:40:00', '2026-08-01 14:30:00'),
  ('PRD0023', 'MERCHANT0001', 'FRUIT-APRICOT-001', '新疆小白杏', '杏子', '酸甜软糯时令鲜果', '🟠', 55.00, 65.00, 14, '新疆轮台', '新疆维吾尔自治区巴州', '冷藏5天', '0～4℃冷藏保存', '小白杏果肉细腻，酸甜可口。', 'onSale', 77, '2026-07-03 08:50:00', '2026-08-01 15:10:00'),
  ('PRD0024', 'MERCHANT0001', 'FRUIT-BANANA-001', '进口超甜香蕉', '香蕉', '自然催熟香甜软糯', '🍌', 25.00, 32.00, 83, '菲律宾', '广东省东莞市进口仓', '常温7天', '常温悬挂保存，避免挤压', '香蕉果肉软糯，适合作为早餐水果。', 'onSale', 286, '2026-07-04 09:00:00', '2026-08-01 16:20:00'),
  ('PRD0025', 'MERCHANT0001', 'FRUIT-GIFT-001', '缤纷水果礼盒', '水果礼盒', '六种时令水果组合', '🎁', 158.00, 188.00, 20, '全国优选产区', '上海市分拣中心', '冷藏5天', '收到后拆盒分类冷藏', '苹果、葡萄、蓝莓等六种时令水果组合装。', 'onSale', 63, '2026-07-05 09:10:00', '2026-08-01 17:30:00');

-- 3. 库存变动：30 条。
INSERT INTO stock_record (
  id, merchant_id, product_id, product_name, adjustment_type,
  adjustment_label, quantity, before_stock, after_stock,
  reason, operator_user_id, operator, created_at
)
SELECT
  CONCAT('SR20260802', LPAD(s.n, 4, '0')),
  'MERCHANT0001',
  p.id,
  p.name,
  CASE MOD(s.n, 3)
    WHEN 1 THEN 'increase'
    WHEN 2 THEN 'decrease'
    ELSE 'set'
  END,
  CASE MOD(s.n, 3)
    WHEN 1 THEN '采购入库'
    WHEN 2 THEN '订单出库'
    ELSE '库存盘点'
  END,
  5 + MOD(s.n, 12),
  20 + MOD(s.n * 3, 60),
  CASE MOD(s.n, 3)
    WHEN 1 THEN 20 + MOD(s.n * 3, 60) + 5 + MOD(s.n, 12)
    WHEN 2 THEN 20 + MOD(s.n * 3, 60) - 5 - MOD(s.n, 12)
    ELSE 5 + MOD(s.n, 12)
  END,

  CASE MOD(s.n, 3)
    WHEN 1 THEN '供应商到货验收入库'
    WHEN 2 THEN '订单拣货后扣减库存'
    ELSE '月度盘点校准账面库存'
  END,
  CONCAT('USR', LPAD(MOD(s.n - 1, 20) + 1, 4, '0')),
  u.name,
  DATE_SUB('2026-08-02 10:00:00', INTERVAL s.n HOUR)
FROM seed_numbers s
JOIN product p
  ON p.id = CONCAT('PRD', LPAD(MOD(s.n - 1, 25) + 1, 4, '0'))
JOIN `user` u
  ON u.id = CONCAT('USR', LPAD(MOD(s.n - 1, 20) + 1, 4, '0'))
WHERE s.n <= 30;

-- 4. 客户：25 条。订单次数、累计消费、最近下单时间由订单聚合计算。
INSERT INTO customer (
  id, merchant_id, name, phone, avatar, city, member_level,
  status, registered_at, remark, created_at, update_time
)
SELECT
  CONCAT('CUS', LPAD(n, 4, '0')),
  'MERCHANT0001',
  CASE n
    WHEN 1 THEN '张先生' WHEN 2 THEN '李女士' WHEN 3 THEN '王先生'
    WHEN 4 THEN '赵女士' WHEN 5 THEN '陈先生' WHEN 6 THEN '刘女士'
    WHEN 7 THEN '杨先生' WHEN 8 THEN '黄女士' WHEN 9 THEN '周先生'
    WHEN 10 THEN '吴女士' WHEN 11 THEN '徐先生' WHEN 12 THEN '孙女士'
    WHEN 13 THEN '胡先生' WHEN 14 THEN '朱女士' WHEN 15 THEN '高先生'
    WHEN 16 THEN '林女士' WHEN 17 THEN '何先生' WHEN 18 THEN '郭女士'
    WHEN 19 THEN '马先生' WHEN 20 THEN '罗女士' WHEN 21 THEN '梁先生'
    WHEN 22 THEN '宋女士' WHEN 23 THEN '郑先生' WHEN 24 THEN '谢女士'
    ELSE '韩先生'
  END,
  CONCAT('138', LPAD(10000000 + n, 8, '0')),
  CONCAT('https://api.dicebear.com/9.x/initials/svg?seed=fruit-customer-', n),
  CASE MOD(n - 1, 10)
    WHEN 0 THEN '北京市' WHEN 1 THEN '上海市' WHEN 2 THEN '深圳市'
    WHEN 3 THEN '杭州市' WHEN 4 THEN '南京市' WHEN 5 THEN '成都市'
    WHEN 6 THEN '广州市' WHEN 7 THEN '武汉市' WHEN 8 THEN '西安市'
    ELSE '苏州市'
  END,
  CASE
    WHEN n <= 4 THEN 'vip'
    WHEN n <= 10 THEN 'gold'
    WHEN n <= 17 THEN 'silver'
    ELSE 'normal'
  END,
  CASE WHEN n IN (7, 14, 21) THEN 'inactive' ELSE 'active' END,
  DATE_SUB('2026-08-01 08:00:00', INTERVAL 80 + n * 3 DAY),
  CASE
    WHEN n = 1 THEN '购买频率较高，对家庭装水果接受度较好。'
    WHEN n = 2 THEN '偏好精品水果，对商品品质较为敏感。'
    WHEN n = 3 THEN '新注册客户，可推送首单优惠。'
    WHEN n = 4 THEN '核心客户，复购频率和累计消费金额较高。'
    WHEN n = 5 THEN '近期发生过退款售后，需要关注后续体验。'
    WHEN n = 6 THEN '对葡萄类商品偏好明显，可进行定向推荐。'
    ELSE CONCAT('模拟客户 ', LPAD(n, 2, '0'), '，用于客户管理、筛选与统计展示。')
  END,
  DATE_SUB('2026-08-01 08:00:00', INTERVAL 80 + n * 3 DAY),
  DATE_SUB('2026-08-02 08:00:00', INTERVAL n HOUR)
FROM seed_numbers
WHERE n <= 25;

-- 5. 客户标签：30 条。
INSERT INTO customer_tag (
  id, merchant_id, customer_id, tag_name, created_at
)
SELECT
  CONCAT('CTG', LPAD(n, 4, '0')),
  'MERCHANT0001',
  CONCAT('CUS', LPAD(CASE WHEN n <= 25 THEN n ELSE n - 25 END, 4, '0')),
  CASE n
    WHEN 1 THEN '高复购' WHEN 2 THEN '精品水果' WHEN 3 THEN '新客户'
    WHEN 4 THEN '核心客户' WHEN 5 THEN '售后客户' WHEN 6 THEN '葡萄偏好'
    WHEN 26 THEN '偏爱苹果' WHEN 27 THEN '高客单价' WHEN 28 THEN '柑橘偏好'
    WHEN 29 THEN '高消费' WHEN 30 THEN '蓝莓偏好'
    ELSE CASE MOD(n, 6)
      WHEN 0 THEN '价格敏感' WHEN 1 THEN '家庭装偏好' WHEN 2 THEN '送礼需求'
      WHEN 3 THEN '时令水果' WHEN 4 THEN '活跃客户' ELSE '品质优先'
    END
  END,
  DATE_SUB('2026-08-02 08:00:00', INTERVAL n DAY)
FROM seed_numbers
WHERE n <= 30;

-- 6. 客户偏好：30 条。
INSERT INTO customer_preference (
  id, merchant_id, customer_id, category, sort_order, created_at
)
SELECT
  CONCAT('CPF', LPAD(n, 4, '0')),
  'MERCHANT0001',
  CONCAT('CUS', LPAD(CASE WHEN n <= 25 THEN n ELSE n - 25 END, 4, '0')),
  CASE n
    WHEN 1 THEN '苹果' WHEN 2 THEN '葡萄' WHEN 3 THEN '柑橘'
    WHEN 4 THEN '蓝莓' WHEN 5 THEN '蓝莓' WHEN 6 THEN '葡萄'
    WHEN 26 THEN '柑橘' WHEN 27 THEN '蓝莓' WHEN 28 THEN '苹果'
    WHEN 29 THEN '葡萄' WHEN 30 THEN '水果礼盒'
    ELSE CASE MOD(n, 8)
      WHEN 0 THEN '苹果' WHEN 1 THEN '葡萄' WHEN 2 THEN '蓝莓'
      WHEN 3 THEN '柑橘' WHEN 4 THEN '芒果' WHEN 5 THEN '梨'
      WHEN 6 THEN '水果礼盒' ELSE '草莓'
    END
  END,
  CASE WHEN n <= 25 THEN 1 ELSE 2 END,
  DATE_SUB('2026-08-02 08:00:00', INTERVAL n DAY)
FROM seed_numbers
WHERE n <= 30;

-- 7. 订单：25 条。
INSERT INTO orders (
  id, merchant_id, order_no, customer_id, customer_name,
  customer_phone, receiver_address, goods_amount, shipping_fee,
  discount_amount, total_amount, order_status, payment_status,
  paid_at, created_at, update_time
)
SELECT
  CONCAT('ORD', LPAD(s.n, 4, '0')),
  'MERCHANT0001',
  CONCAT('ORD202608', LPAD(s.n, 4, '0')),
  c.id,
  c.name,
  c.phone,
  CONCAT(c.city, '示范区幸福路', s.n, '号'),
  0.00,
  CASE WHEN MOD(s.n, 4) = 0 THEN 0.00 ELSE 8.00 END,
  CASE WHEN MOD(s.n, 5) = 0 THEN 5.00 ELSE 0.00 END,
  0.00,
  CASE
    WHEN s.n <= 20 AND MOD(s.n, 5) IN (1, 2, 3) THEN 'afterSale'
    WHEN s.n <= 20 AND MOD(s.n, 5) = 4 THEN 'completed'
    WHEN s.n <= 20 THEN 'shipped'
    WHEN s.n = 21 THEN 'pendingPayment'
    WHEN s.n IN (22, 23) THEN 'pendingShipment'
    ELSE 'cancelled'
  END,
  CASE
    WHEN s.n = 21 THEN 'unpaid'
    WHEN s.n IN (24, 25) THEN 'refunded'
    ELSE 'paid'
  END,
  CASE
    WHEN s.n = 21 THEN NULL
    ELSE DATE_ADD(DATE_SUB('2026-08-01 18:00:00', INTERVAL s.n DAY), INTERVAL 10 MINUTE)
  END,
  DATE_SUB('2026-08-01 18:00:00', INTERVAL s.n DAY),
  DATE_SUB('2026-08-02 08:00:00', INTERVAL s.n HOUR)
FROM seed_numbers s
JOIN customer c
  ON c.id = CONCAT('CUS', LPAD(s.n, 4, '0'))
WHERE s.n <= 25;

-- 8. 订单商品：30 条，前 5 个订单各有两种商品。
-- 注意：规格取 product.subtitle —— product 表没有 spec 列（spec 只在 order_product 上），
--       历史实现写的是 p.spec，全新建库跑到这里会直接 ERROR 1054 Unknown column 'p.spec'。
INSERT INTO order_product (
  id, merchant_id, order_id, product_id, name, image,
  spec, quantity, price, subtotal, created_at
)
SELECT
  CONCAT('OPR', LPAD(x.n, 4, '0')),
  'MERCHANT0001',
  o.id,
  p.id,
  p.name,
  p.image,
  p.subtitle,
  x.quantity,
  p.price,
  p.price * x.quantity,
  o.created_at
FROM (
  SELECT
    n,
    CASE WHEN n <= 25 THEN n ELSE n - 25 END AS order_index,
    CASE
      WHEN n <= 25 THEN MOD(n - 1, 25) + 1
      ELSE MOD(n + 4, 25) + 1
    END AS product_index,
    MOD(n, 3) + 1 AS quantity
  FROM seed_numbers
  WHERE n <= 30
) x
JOIN orders o
  ON o.id = CONCAT('ORD', LPAD(x.order_index, 4, '0'))
JOIN product p
  ON p.id = CONCAT('PRD', LPAD(x.product_index, 4, '0'));

UPDATE orders o
JOIN (
  SELECT order_id, SUM(subtotal) AS computed_goods_amount
  FROM order_product
  GROUP BY order_id
) totals
  ON totals.order_id = o.id
SET
  goods_amount = totals.computed_goods_amount,
  total_amount = totals.computed_goods_amount + o.shipping_fee - o.discount_amount;

-- 9. 发货：20 条。
INSERT INTO shipping (
  id, merchant_id, order_id, shipping_company, tracking_no,
  shipping_remark, shipped_at, created_at, update_time
)
SELECT
  CONCAT('SHP', LPAD(s.n, 4, '0')),
  'MERCHANT0001',
  o.id,
  CASE MOD(s.n, 4)
    WHEN 1 THEN '顺丰速运'
    WHEN 2 THEN '京东物流'
    WHEN 3 THEN '中通快递'
    ELSE '圆通速递'
  END,
  CONCAT(
    CASE MOD(s.n, 4)
      WHEN 1 THEN 'SF' WHEN 2 THEN 'JD' WHEN 3 THEN 'ZT' ELSE 'YT'
    END,
    '20260802', LPAD(s.n, 6, '0')
  ),
  CASE WHEN MOD(s.n, 3) = 0 THEN '水果易损，请轻拿轻放并优先配送。' ELSE '' END,
  DATE_ADD(o.created_at, INTERVAL 1 DAY),
  DATE_ADD(o.created_at, INTERVAL 1 DAY),
  DATE_ADD(o.created_at, INTERVAL 1 DAY)
FROM seed_numbers s
JOIN orders o
  ON o.id = CONCAT('ORD', LPAD(s.n, 4, '0'))
WHERE s.n <= 20;

-- 10. 物流轨迹：30 条。
INSERT INTO logistics_timeline (
  id, merchant_id, shipping_id, title, description, event_time, created_at
)
SELECT
  CONCAT('LT20260802', LPAD(x.n, 4, '0')),
  'MERCHANT0001',
  sh.id,
  CASE WHEN x.n <= 20 THEN '商家已发货' ELSE '运输途中' END,
  CASE
    WHEN x.n <= 20 THEN CONCAT('包裹已由', sh.shipping_company, '揽收。')
    ELSE '包裹已到达区域分拨中心，正在转运。'
  END,
  CASE
    WHEN x.n <= 20 THEN sh.shipped_at
    ELSE DATE_ADD(sh.shipped_at, INTERVAL 6 HOUR)
  END,
  CASE
    WHEN x.n <= 20 THEN sh.shipped_at
    ELSE DATE_ADD(sh.shipped_at, INTERVAL 6 HOUR)
  END
FROM (
  SELECT
    n,
    CASE WHEN n <= 20 THEN n ELSE n - 20 END AS shipping_index
  FROM seed_numbers
  WHERE n <= 30
) x
JOIN shipping sh
  ON sh.id = CONCAT('SHP', LPAD(x.shipping_index, 4, '0'));

-- 11. 售后单：20 条。
INSERT INTO after_sales (
  id, merchant_id, after_sales_no, order_id, order_product_id,
  customer_id, after_sales_type, reason, refund_amount, status,
  evidence_images, merchant_remark, created_at, update_time
)
SELECT
  CONCAT('AS20260802', LPAD(s.n, 4, '0')),
  'MERCHANT0001',
  CONCAT('AS202608', LPAD(s.n, 4, '0')),
  o.id,
  op.id,
  o.customer_id,
  CASE MOD(s.n, 3)
    WHEN 1 THEN 'refundOnly'
    WHEN 2 THEN 'returnRefund'
    ELSE 'replacement'
  END,
  CASE MOD(s.n, 5)
    WHEN 1 THEN '水果表面有磕碰，希望申请部分退款。'
    WHEN 2 THEN '收到商品后发现包装破损，需要退货退款。'
    WHEN 3 THEN '配送过程中挤压，希望重新补发一份。'
    WHEN 4 THEN '配送超时，申请取消并退款。'
    ELSE '商品符合描述但客户重复提交了申请。'
  END,
  CASE
    WHEN MOD(s.n, 3) = 0 THEN 0.00
    ELSE LEAST(op.subtotal, 10.00 + s.n * 2.00)
  END,
  CASE MOD(s.n, 5)
    WHEN 1 THEN 'pending'
    WHEN 2 THEN 'processing'
    WHEN 3 THEN 'approved'
    WHEN 4 THEN 'completed'
    ELSE 'rejected'
  END,
  CASE
    WHEN MOD(s.n, 4) = 0 THEN JSON_ARRAY(CONCAT('https://example.com/evidence/', s.n, '-1.jpg'))
    ELSE JSON_ARRAY()
  END,
  CASE MOD(s.n, 5)
    WHEN 1 THEN ''
    WHEN 2 THEN '已联系客户，等待补充处理信息。'
    WHEN 3 THEN '申请已通过，等待仓库或财务处理。'
    WHEN 4 THEN '售后已经处理完成。'
    ELSE '核对后不符合售后受理条件。'
  END,
  DATE_ADD(o.created_at, INTERVAL 2 DAY),
  DATE_ADD(o.created_at, INTERVAL 2 DAY)
FROM seed_numbers s
JOIN orders o
  ON o.id = CONCAT('ORD', LPAD(s.n, 4, '0'))
JOIN order_product op
  ON op.id = CONCAT('OPR', LPAD(s.n, 4, '0'))
WHERE s.n <= 20;

-- 12. 售后处理时间线：30 条。
INSERT INTO after_sales_timeline (
  id, merchant_id, after_sales_id, status, title, remark,
  operator_user_id, operator, event_time, created_at
)
SELECT
  CONCAT('AST', LPAD(x.n, 4, '0')),
  'MERCHANT0001',
  a.id,
  CASE WHEN x.n <= 20 THEN 'pending' ELSE a.status END,
  CASE
    WHEN x.n <= 20 THEN '客户提交售后申请'
    WHEN a.status = 'processing' THEN '商家开始处理'
    WHEN a.status = 'approved' THEN '售后申请已通过'
    WHEN a.status = 'completed' THEN '售后处理完成'
    WHEN a.status = 'rejected' THEN '售后申请已驳回'
    ELSE '商家正在复核'
  END,
  CASE
    WHEN x.n <= 20 THEN '系统已收到申请，等待商家处理。'
    ELSE a.merchant_remark
  END,
  CASE
    WHEN x.n <= 20 THEN NULL
    ELSE CONCAT('USR', LPAD(MOD(x.sale_index - 1, 20) + 1, 4, '0'))
  END,
  CASE
    WHEN x.n <= 20 THEN '客户'
    ELSE u.name
  END,
  CASE
    WHEN x.n <= 20 THEN a.created_at
    ELSE DATE_ADD(a.created_at, INTERVAL 35 MINUTE)
  END,
  CASE
    WHEN x.n <= 20 THEN a.created_at
    ELSE DATE_ADD(a.created_at, INTERVAL 35 MINUTE)
  END
FROM (
  SELECT
    n,
    CASE WHEN n <= 20 THEN n ELSE n - 20 END AS sale_index
  FROM seed_numbers
  WHERE n <= 30
) x
JOIN after_sales a
  ON a.id = CONCAT('AS20260802', LPAD(x.sale_index, 4, '0'))
LEFT JOIN `user` u
  ON u.id = CONCAT('USR', LPAD(MOD(x.sale_index - 1, 20) + 1, 4, '0'));

-- 13. AI 推荐提问：20 条。
INSERT INTO ai_prompt (
  id, merchant_id, title, prompt, sort_order, enabled, created_at, update_time
) VALUES
  ('PROMPT001', NULL, '今日经营概览', '请分析今天的销售额、订单量和客单价表现。', 1, TRUE, '2026-07-01 09:00:00', '2026-08-01 09:00:00'),
  ('PROMPT002', NULL, '热销商品', '最近七天哪些水果销量最好？请给出排序和原因。', 2, TRUE, '2026-07-01 09:00:00', '2026-08-01 09:00:00'),
  ('PROMPT003', NULL, '库存预警', '请找出库存不足或即将售罄的商品，并给出补货建议。', 3, TRUE, '2026-07-01 09:00:00', '2026-08-01 09:00:00'),
  ('PROMPT004', NULL, '订单分析', '请分析当前待发货和售后订单的处理优先级。', 4, TRUE, '2026-07-01 09:00:00', '2026-08-01 09:00:00'),
  ('PROMPT005', NULL, '客户复购', '哪些客户最可能再次购买？应该推荐什么商品？', 5, TRUE, '2026-07-01 09:00:00', '2026-08-01 09:00:00'),
  ('PROMPT006', NULL, '售后复盘', '汇总最近售后原因，并提出降低售后率的建议。', 6, TRUE, '2026-07-01 09:00:00', '2026-08-01 09:00:00'),
  ('PROMPT007', 'MERCHANT0001', '毛利机会', '结合售价与优惠情况，找出可以提升毛利的商品。', 7, TRUE, '2026-07-02 09:00:00', '2026-08-01 09:10:00'),
  ('PROMPT008', 'MERCHANT0001', '滞销诊断', '分析销量较低的商品并给出促销方案。', 8, TRUE, '2026-07-02 09:00:00', '2026-08-01 09:10:00'),
  ('PROMPT009', 'MERCHANT0001', '补货计划', '根据库存与销量估算未来七天的补货数量。', 9, TRUE, '2026-07-02 09:00:00', '2026-08-01 09:10:00'),
  ('PROMPT010', 'MERCHANT0001', '会员运营', '按会员等级给出差异化运营建议。', 10, TRUE, '2026-07-02 09:00:00', '2026-08-01 09:10:00'),
  ('PROMPT011', 'MERCHANT0001', '区域分析', '不同城市客户的购买偏好有什么差异？', 11, TRUE, '2026-07-03 09:00:00', '2026-08-01 09:20:00'),
  ('PROMPT012', 'MERCHANT0001', '品类趋势', '对比苹果、葡萄、蓝莓和柑橘的销售趋势。', 12, TRUE, '2026-07-03 09:00:00', '2026-08-01 09:20:00'),
  ('PROMPT013', 'MERCHANT0001', '取消订单', '分析取消订单的共同特征和可能原因。', 13, TRUE, '2026-07-03 09:00:00', '2026-08-01 09:20:00'),
  ('PROMPT014', 'MERCHANT0001', '物流表现', '哪些物流订单可能存在延迟风险？', 14, TRUE, '2026-07-03 09:00:00', '2026-08-01 09:20:00'),
  ('PROMPT015', 'MERCHANT0001', '定价建议', '参考销量与库存，为重点商品提出定价建议。', 15, TRUE, '2026-07-04 09:00:00', '2026-08-01 09:30:00'),
  ('PROMPT016', 'MERCHANT0001', '活动策划', '为周末设计一场水果组合促销活动。', 16, TRUE, '2026-07-04 09:00:00', '2026-08-01 09:30:00'),
  ('PROMPT017', 'MERCHANT0001', '客户流失', '识别近期不活跃客户并给出召回方案。', 17, TRUE, '2026-07-04 09:00:00', '2026-08-01 09:30:00'),
  ('PROMPT018', 'MERCHANT0001', '采购建议', '结合时令和当前库存给出下一批采购建议。', 18, TRUE, '2026-07-04 09:00:00', '2026-08-01 09:30:00'),
  ('PROMPT019', 'MERCHANT0001', '经营日报', '生成一份适合店长查看的今日经营日报。', 19, TRUE, '2026-07-05 09:00:00', '2026-08-01 09:40:00'),
  ('PROMPT020', 'MERCHANT0001', '明日重点', '根据当前数据列出明天最需要处理的五件事。', 20, TRUE, '2026-07-05 09:00:00', '2026-08-01 09:40:00');

-- 14. AI 会话：20 条，每个员工一条初始会话。
INSERT INTO ai_session (
  id, merchant_id, created_by_user_id, title, created_at, update_time
)
SELECT
  CONCAT('SESSION', LPAD(n, 4, '0')),
  'MERCHANT0001',
  CONCAT('USR', LPAD(n, 4, '0')),
  CASE n
    WHEN 1 THEN '今日经营数据分析'
    WHEN 2 THEN '热销水果与补货建议'
    WHEN 3 THEN '库存预警处理'
    WHEN 4 THEN '售后原因复盘'
    WHEN 5 THEN '会员客户运营'
    ELSE CONCAT('经营分析会话 ', LPAD(n, 2, '0'))
  END,
  DATE_SUB('2026-08-02 08:00:00', INTERVAL n DAY),
  DATE_SUB('2026-08-02 08:00:00', INTERVAL n DAY)
FROM seed_numbers
WHERE n <= 20;

UPDATE `user`
SET active_ai_session_id = CONCAT('SESSION', RIGHT(id, 4));

-- 15. AI 消息：30 条；20 条欢迎语，加 5 组用户提问与 AI 回复。
INSERT INTO ai_message (
  id, merchant_id, session_id, role, content, created_at
)
SELECT
  CONCAT('MSG', LPAD(x.n, 4, '0')),
  'MERCHANT0001',
  ses.id,
  CASE WHEN x.n BETWEEN 21 AND 25 THEN 'user' ELSE 'assistant' END,
  CASE
    WHEN x.n <= 20 THEN '您好，我是 AI 经营助手。您可以询问销售、订单、库存、客户或售后情况。'
    WHEN x.n = 21 THEN '请分析今天的销售额和订单表现。'
    WHEN x.n = 22 THEN '哪些水果需要优先补货？'
    WHEN x.n = 23 THEN '目前有哪些库存风险？'
    WHEN x.n = 24 THEN '最近售后的主要原因是什么？'
    WHEN x.n = 25 THEN '请给高价值客户设计复购方案。'
    WHEN x.n = 26 THEN '今日订单整体稳定。建议重点关注待发货订单、售后中的订单以及高客单价商品表现。'
    WHEN x.n = 27 THEN '云南蓝莓、广西砂糖橘和丹东草莓库存偏低，建议结合近七天销量安排优先补货。'
    WHEN x.n = 28 THEN '当前主要风险是两款售罄商品和三款低库存商品，同时应核对库存盘点记录。'
    WHEN x.n = 29 THEN '售后原因集中在运输磕碰、包装破损和配送超时，建议加强缓冲包装并优化物流承运商。'
    ELSE '可按会员等级、偏好品类和最近下单时间分层触达，向高价值客户推荐精品水果与组合礼盒。'
  END,
  CASE
    WHEN x.n <= 20 THEN ses.created_at
    WHEN x.n BETWEEN 21 AND 25 THEN DATE_ADD(ses.created_at, INTERVAL 5 MINUTE)
    ELSE DATE_ADD(ses.created_at, INTERVAL 6 MINUTE)
  END
FROM (
  SELECT
    n,
    CASE
      WHEN n <= 20 THEN n
      WHEN n <= 25 THEN n - 20
      ELSE n - 25
    END AS session_index
  FROM seed_numbers
  WHERE n <= 30
) x
JOIN ai_session ses
  ON ses.id = CONCAT('SESSION', LPAD(x.session_index, 4, '0'));

UPDATE ai_session ses
JOIN (
  SELECT session_id, MAX(created_at) AS last_message_at
  FROM ai_message
  GROUP BY session_id
) message_time
  ON message_time.session_id = ses.id
SET update_time = message_time.last_message_at;

-- 16. 通知：25 条；user_id 为 NULL 表示该商家的所有登录用户可见。
INSERT INTO notification (
  id, merchant_id, user_id, title, content, type,
  target_id, target_path, read_flag, read_at, created_at
)
SELECT
  CONCAT('NTF', LPAD(n, 4, '0')),
  'MERCHANT0001',
  NULL,
  CASE MOD(n, 4)
    WHEN 1 THEN '商品库存预警'
    WHEN 2 THEN '订单状态提醒'
    WHEN 3 THEN '新的售后申请'
    ELSE '系统经营提醒'
  END,
  CASE MOD(n, 4)
    WHEN 1 THEN CONCAT('商品 PRD', LPAD(MOD(n - 1, 25) + 1, 4, '0'), ' 库存需要关注，请及时核对。')
    WHEN 2 THEN CONCAT('订单 ORD', LPAD(MOD(n - 1, 25) + 1, 4, '0'), ' 状态发生变化，请及时处理。')
    WHEN 3 THEN CONCAT('售后单 AS20260802', LPAD(MOD(n - 1, 20) + 1, 4, '0'), ' 等待商家处理。')
    ELSE '今日经营数据已经更新，可前往数据概览查看。'
  END,
  CASE MOD(n, 4)
    WHEN 1 THEN 'stock'
    WHEN 2 THEN 'order'
    WHEN 3 THEN 'afterSales'
    ELSE 'system'
  END,
  CASE MOD(n, 4)
    WHEN 1 THEN CONCAT('PRD', LPAD(MOD(n - 1, 25) + 1, 4, '0'))
    WHEN 2 THEN CONCAT('ORD', LPAD(MOD(n - 1, 25) + 1, 4, '0'))
    WHEN 3 THEN CONCAT('AS20260802', LPAD(MOD(n - 1, 20) + 1, 4, '0'))
    ELSE NULL
  END,
  CASE MOD(n, 4)
    WHEN 1 THEN CONCAT('/merchant/inventory/PRD', LPAD(MOD(n - 1, 25) + 1, 4, '0'), '/edit')
    WHEN 2 THEN CONCAT('/merchant/orders/ORD', LPAD(MOD(n - 1, 25) + 1, 4, '0'))
    WHEN 3 THEN CONCAT('/merchant/after-sales/AS20260802', LPAD(MOD(n - 1, 20) + 1, 4, '0'))
    ELSE '/merchant/dashboard'
  END,
  CASE WHEN MOD(n, 3) = 0 THEN TRUE ELSE FALSE END,
  CASE
    WHEN MOD(n, 3) = 0
      THEN DATE_ADD(DATE_SUB('2026-08-02 10:00:00', INTERVAL n HOUR), INTERVAL 5 MINUTE)
    ELSE NULL
  END,
  DATE_SUB('2026-08-02 10:00:00', INTERVAL n HOUR)
FROM seed_numbers
WHERE n <= 25;

DROP TEMPORARY TABLE seed_numbers;

-- 执行结果核对：应返回 16 行，每张表数量均在 20～30 之间。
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
UNION ALL SELECT 'notification', COUNT(*) FROM notification;

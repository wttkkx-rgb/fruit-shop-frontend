-- ============================================================================
-- 新增 root 超级管理员账号
-- ============================================================================
--
-- 背景：user 表原本只有 20 个种子用户（fruit_user_01 ~ fruit_user_20），
--       没有便于快速登录的管理员账号，本脚本补一个 root。
--
-- 密码方案与项目一致（见 EmpMapper.getByUsernameAndPassword）：
--   password_hash = SHA2(CONCAT(password_salt, 明文密码), 256)
--   明文密码不落库，只在 INSERT 执行瞬间参与摘要计算。
--
-- ⚠️ 关键：必须用用户变量把盐值固定住！
--   RANDOM_BYTES() 在一条语句里每调用一次就重新求值，
--   若在 VALUES 中写两次 HEX(RANDOM_BYTES(16))，
--   password_salt 与 password_hash 会是基于两个不同盐值算出来的，
--   永远对不上，表现为「插入成功但登录永远失败」。
--
-- 执行方式：
--   mysql -uroot -p1234 -D ai_fruit_store < 05_add_root_user.sql
--
-- 账号：root
-- 密码：123456
-- ============================================================================

USE ai_fruit_store;
SET NAMES utf8mb4;

-- 用变量固定盐值，确保 salt 与 hash 基于同一个值
SET @root_salt = HEX(RANDOM_BYTES(16));

INSERT INTO `user` (
  id,
  merchant_id,
  username,
  password_salt,
  password_hash,
  name,
  role,
  status
)
VALUES (
  'USR0021',
  'MERCHANT0001',
  'root',
  @root_salt,
  SHA2(CONCAT(@root_salt, '123456'), 256),
  '超级管理员',
  -- 角色码只有 admin / employee 两种，判定入口 RoleUtils
  'admin',
  'active'
)
ON DUPLICATE KEY UPDATE
  password_salt = @root_salt,
  password_hash = SHA2(CONCAT(@root_salt, '123456'), 256),
  status = 'active';

-- ---------------------------------------------------------------------------
-- 自校验：matched 必须为 1，salt_len 必须为 32，hash_len 必须为 64
-- 这一步不能省——盐值与摘要不匹配时插入不会报错，只有登录会失败。
-- ---------------------------------------------------------------------------
SELECT
  id,
  username,
  name,
  role,
  status,
  LENGTH(password_salt) AS salt_len,
  LENGTH(password_hash) AS hash_len,
  (password_hash = SHA2(CONCAT(password_salt, '123456'), 256)) AS matched
FROM `user`
WHERE username = 'root';

-- ============================================================================
-- user 表增加 must_change_password：管理员重置密码后强制员工首次登录改密
-- ============================================================================
--
-- 背景：
--   改造前「重置密码」是在前端写死 '123456' 再走 PUT /merchant 提交的：
--
--     const temporaryPassword = '123456'
--     await put('/merchant', { id, password: temporaryPassword })
--
--   两个问题叠在一起：
--     1) 默认密码是公开的常量。任何知道这套约定的人，只要猜到某个账号刚被重置，
--        就能直接登进去 —— 重置密码反而把账号变成了弱口令。
--     2) 重置完没有任何后续动作，员工可能一直用着这个密码。
--
--   本次改造：临时密码改为服务端 SecureRandom 生成（12 位，去掉易混字符），
--   明文只在重置接口的响应里出现一次；同时把本列置 1，员工下次登录会被前端
--   弹出不可关闭的改密框，改完才放行。
--
-- 执行方式：
--   mysql -uroot -p1234 --default-character-set=utf8mb4 -D ai_fruit_store \
--         < 08_add_must_change_password.sql
--
-- 幂等：可重复执行。MySQL 8 没有 ADD COLUMN IF NOT EXISTS（MariaDB 扩展），
--       沿用 07_add_user_profile_columns.sql 的 information_schema + PREPARE 写法，
--       列已存在时执行 DO 0 空操作。
-- 回滚：见文件末尾。
-- ============================================================================

USE ai_fruit_store;
SET NAMES utf8mb4;

SET @ddl_must_change_password := (
    SELECT IF(COUNT(*) = 0,
              'ALTER TABLE `user` ADD COLUMN must_change_password TINYINT(1) NOT NULL DEFAULT 0 COMMENT ''是否必须先改密码：1=管理员重置后尚未修改，0=正常'' AFTER status',
              'DO 0')
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'user'
      AND COLUMN_NAME = 'must_change_password'
);
PREPARE stmt_must_change_password FROM @ddl_must_change_password;
EXECUTE stmt_must_change_password;
DEALLOCATE PREPARE stmt_must_change_password;

-- ---------------------------------------------------------------------------
-- 历史数据：默认 0，不强制任何人改密。
--
-- 显式写 update_time = update_time：该列是 ON UPDATE CURRENT_TIMESTAMP，
-- 不这样写会把全表 update_time 顶成当前时间，干扰 AI 会话的兜底排序。
-- ---------------------------------------------------------------------------
UPDATE `user`
SET must_change_password = 0,
    update_time         = update_time
WHERE must_change_password IS NULL;

-- ---------------------------------------------------------------------------
-- 自校验：
--   col_check  —— 应恰好 1 行，COLUMN_DEFAULT 为 0；
--   pending    —— 应为 0（没有任何人处在待改密状态）；
--   sample     —— 抽查 3 条。
-- ---------------------------------------------------------------------------
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_COMMENT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'user'
  AND COLUMN_NAME = 'must_change_password';

SELECT COUNT(*) AS pending_password_change
FROM `user`
WHERE must_change_password = 1;

SELECT id, username, name, role, status, must_change_password
FROM `user`
ORDER BY id
LIMIT 3;

-- ---------------------------------------------------------------------------
-- 回滚：
--   ALTER TABLE `user` DROP COLUMN must_change_password;
--
-- ⚠️ 单独回滚本脚本会让 EmpMapper.xml 的 insert / update 立刻报
--    Unknown column 'must_change_password' —— 该列名只出现在 SQL 文本里，
--    编译期和单测都发现不了。回滚时必须同步回滚 XML 与 01_schema.sql。
-- ---------------------------------------------------------------------------

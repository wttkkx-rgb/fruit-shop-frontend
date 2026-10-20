-- ============================================================================
-- 补齐 user 表缺失的员工档案列：avatar / gender / hire_date
-- ============================================================================
--
-- 背景（2026-09-22 真实接口探针实测发现）：
--   EmpMapper.xml 里的 list / insert / update 三个语句一直在引用 avatar、gender、
--   hire_date 这三列，而 user 表根本没有这三列 —— 它们只存在于遗留的 employee 表。
--   因为引用只出现在 XML 的 SQL 文本里，编译期和单元测试都发现不了
--   （Emp.java 的 POJO 是有这三个字段的），只有真实请求打进来才炸：
--
--     POST /merchant                → Unknown column 'avatar' in 'field list'
--                                      （管理员「添加员工」/「注册」必然失败）
--     PUT  /merchant（带 hireDate）  → Unknown column 'hire_date' in 'field list'
--     GET  /merchant?gender=xxx     → Unknown column 'gender' in 'where clause'
--
--   而 GET /merchant 不带筛选条件时不报错（<if> 不成立，SQL 里就不出现这些列），
--   所以是「列表能看、加人必失败」的半瘫状态，很容易被当成前端问题。
--
-- 为什么是补列而不是删 SQL：
--   avatar    —— 「用户设置」页面上传头像的落库字段，LoginController 还会把它写进 JWT；
--   hire_date —— 员工列表「入职日期」列的数据源，也是列表筛选条件之一；
--   gender   —— 列表筛选条件，前端新增员工时会显式写 'unknown'。
--   删掉它们等于砍功能，补列成本更低、且与 Emp.java / 前端契约一致。
--
-- 执行方式：
--   mysql -uroot -p1234 --default-character-set=utf8mb4 -D ai_fruit_store \
--         < 07_add_user_profile_columns.sql
--
-- 幂等：可重复执行。MySQL 8 没有 ADD COLUMN IF NOT EXISTS（那是 MariaDB 扩展），
--       因此用 information_schema 判断 + PREPARE 动态执行，列已存在时执行 DO 0 空操作。
-- 回滚：见文件末尾注释。
-- ============================================================================

USE ai_fruit_store;
SET NAMES utf8mb4;

-- 1) avatar
SET @ddl_avatar := (
    SELECT IF(COUNT(*) = 0,
              'ALTER TABLE `user` ADD COLUMN avatar VARCHAR(500) NULL COMMENT ''头像地址'' AFTER name',
              'DO 0')
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'user'
      AND COLUMN_NAME = 'avatar'
);
PREPARE stmt_avatar FROM @ddl_avatar;
EXECUTE stmt_avatar;
DEALLOCATE PREPARE stmt_avatar;

-- 2) gender（NOT NULL + 默认 'unknown'，与前端新增员工时写死的取值一致）
SET @ddl_gender := (
    SELECT IF(COUNT(*) = 0,
              'ALTER TABLE `user` ADD COLUMN gender ENUM(''male'',''female'',''unknown'') NOT NULL DEFAULT ''unknown'' COMMENT ''性别'' AFTER avatar',
              'DO 0')
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'user'
      AND COLUMN_NAME = 'gender'
);
PREPARE stmt_gender FROM @ddl_gender;
EXECUTE stmt_gender;
DEALLOCATE PREPARE stmt_gender;

-- 3) hire_date
SET @ddl_hire_date := (
    SELECT IF(COUNT(*) = 0,
              'ALTER TABLE `user` ADD COLUMN hire_date DATE NULL COMMENT ''入职日期'' AFTER role',
              'DO 0')
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'user'
      AND COLUMN_NAME = 'hire_date'
);
PREPARE stmt_hire_date FROM @ddl_hire_date;
EXECUTE stmt_hire_date;
DEALLOCATE PREPARE stmt_hire_date;

-- ---------------------------------------------------------------------------
-- 回填：历史用户（含 02_seed_data.sql 的 20 条种子 + root）没有入职日期，
--       用注册时间兜底，否则员工列表「入职日期」列全空、按日期筛选也筛不到人。
--
-- 显式写 update_time = update_time：user.update_time 是 ON UPDATE CURRENT_TIMESTAMP，
-- 不这样写的话这条 UPDATE 会把全表 update_time 顶成当前时间 ——
-- AI 会话的 getLatest() 兜底按 update_time 排序，被顶掉会选错会话。
-- ---------------------------------------------------------------------------
UPDATE `user`
SET hire_date   = DATE(created_at),
    update_time = update_time
WHERE hire_date IS NULL;

-- ---------------------------------------------------------------------------
-- 自校验：
--   col_check    —— 应恰好 3 行；
--   missing_dates—— 应为 0；
--   user_sample  —— 抽查 3 条，hire_date 应与 created_at 同一天。
-- ---------------------------------------------------------------------------
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_COMMENT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'user'
  AND COLUMN_NAME IN ('avatar', 'gender', 'hire_date')
ORDER BY COLUMN_NAME;

SELECT COUNT(*) AS users_without_hire_date
FROM `user`
WHERE hire_date IS NULL;

SELECT id, username, name, role, gender, hire_date, DATE(created_at) AS created_date
FROM `user`
ORDER BY id
LIMIT 3;

-- ---------------------------------------------------------------------------
-- 回滚：
--   ALTER TABLE `user`
--     DROP COLUMN avatar,
--     DROP COLUMN gender,
--     DROP COLUMN hire_date;
--
-- ⚠️ 单独回滚本脚本会让 EmpMapper 的 insert / update / 列表筛选立刻恢复
--    「Unknown column」故障，必须同时回滚 EmpMapper.xml 与 01_schema.sql，因此不建议单独回滚。
-- ---------------------------------------------------------------------------

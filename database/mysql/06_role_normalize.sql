-- ============================================================================
-- 角色值收敛：六种中文岗位 → 两种角色码 admin / employee
-- ============================================================================
--
-- 背景：user.role 原本是自由文本，种子数据里生成了「管理员 / 运营 / 仓管 /
--       客服 / 采购 / 店员」六种中文值，而前端 EmployeeManagement 按
--       manager / warehouse / customerService / operation 四套英文 code 去匹配，
--       两边从未对齐 —— 表现为员工表格「职位」列 21 行全部显示「未知职位」，
--       角色筛选永远筛不出结果，而且没有任何一处代码读过这个字段做鉴权。
--
-- 现在权限模型收敛为两种角色：
--   admin    管理员 —— 可进入员工管理，增删改任意员工
--   employee 员工   —— 只能修改自己的姓名 / 头像 / 密码
--
-- 判定入口唯一：后端 com.itwangkai.utils.RoleUtils，前端 utils/roles.js。
-- 前端「角色只用分为管理员和员工」的展示在 roles.js 里映射为中文标签，
-- 库里只存码值，避免把展示文案当业务标识。
--
-- 执行方式：
--   mysql -uroot -p1234 --default-character-set=utf8mb4 -D ai_fruit_store < 06_role_normalize.sql
--
-- 幂等：可重复执行。
-- 回滚：见文件末尾注释。
-- ============================================================================

USE ai_fruit_store;
SET NAMES utf8mb4;

-- 1) 先归位管理员：只认「确实代表负责人」的写法。
--    注意不能在第二步用 NOT IN 反推，否则「运营」这类岗位也会被当成管理员。
UPDATE `user`
SET role = 'admin'
WHERE role IN ('admin', '管理员', 'owner', 'manager', '店长');

-- 2) 其余一律落员工（运营 / 仓管 / 客服 / 采购 / 店员 / 空值 / 任何脏数据）
UPDATE `user`
SET role = 'employee'
WHERE role IS NULL OR role NOT IN ('admin');

-- 3) 列注释同步为角色码语义，防止后来者继续往这里塞岗位名
ALTER TABLE `user`
  MODIFY COLUMN role VARCHAR(30) NOT NULL
  COMMENT '角色码：admin=管理员，employee=员工；判定入口 RoleUtils';

-- ---------------------------------------------------------------------------
-- 自校验：role_counts 应只有 admin / employee 两行；
--         admins 应为 2（USR0001 林店长、USR0021 root）。
-- ---------------------------------------------------------------------------
SELECT role, COUNT(*) AS role_counts FROM `user` GROUP BY role ORDER BY role;

SELECT id, username, name, role, status
FROM `user`
WHERE role = 'admin'
ORDER BY id;

-- ---------------------------------------------------------------------------
-- 回滚说明（仅需人工恢复展示用，业务上不再需要六种岗位）：
--   UPDATE `user` SET role = '管理员' WHERE id IN ('USR0001','USR0021');
--   UPDATE `user` SET role = '运营'   WHERE id IN ('USR0002','USR0007','USR0012','USR0017');
--   UPDATE `user` SET role = '仓管'   WHERE id IN ('USR0003','USR0008','USR0013','USR0018');
--   UPDATE `user` SET role = '客服'   WHERE id IN ('USR0004','USR0009','USR0014','USR0019');
--   UPDATE `user` SET role = '采购'   WHERE id IN ('USR0005','USR0010','USR0015','USR0020');
--   UPDATE `user` SET role = '店员'   WHERE id IN ('USR0006','USR0011','USR0016');
-- ---------------------------------------------------------------------------

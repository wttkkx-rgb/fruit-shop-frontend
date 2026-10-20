-- 04. AI 写操作提案（二级确认）迁移脚本（幂等，可重复执行）

CREATE TABLE IF NOT EXISTS ai_action_proposal (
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

-- ai_message 增加 action_proposal_id（幂等）
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'ai_message'
    AND COLUMN_NAME = 'action_proposal_id'
);
SET @ddl := IF(@col_exists = 0,
  'ALTER TABLE ai_message ADD COLUMN action_proposal_id VARCHAR(40) NULL AFTER content',
  'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

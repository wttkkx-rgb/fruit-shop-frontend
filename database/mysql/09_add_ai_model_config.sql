-- 09: AI 大模型运行时配置（单行表，id 恒为 1）
--
-- 背景：此前大模型只能在 .env / application.properties 里配置，改一次要重启。
-- 本表让管理员在「系统设置」页运行时切换供应商 / 模型 / 密钥，保存即热生效。
--
-- 读取优先级：本表有记录 → 以本表为准；无记录 → 回退环境变量默认值。
-- api_key 存空串表示「未配置密钥」，AI 助手会自动降级为本地规则分析。

CREATE TABLE IF NOT EXISTS `ai_model_config` (
  `id`              TINYINT UNSIGNED NOT NULL COMMENT '单行表，恒为 1',
  `base_url`        VARCHAR(200)     NOT NULL COMMENT 'OpenAI 兼容协议地址，如 https://api.deepseek.com/v1',
  `api_key`         VARCHAR(200)     NOT NULL DEFAULT '' COMMENT '为空串表示未配置，走本地降级',
  `model_name`      VARCHAR(100)     NOT NULL COMMENT '模型名，如 deepseek-flash / qwen-plus',
  `max_tokens`      INT UNSIGNED     NOT NULL DEFAULT 4096 COMMENT '单次回复上限；思考型模型建议不低于 2048',
  `temperature`     DECIMAL(3,2)     NOT NULL DEFAULT 0.30 COMMENT '采样温度 0~2',
  `timeout_seconds` INT UNSIGNED     NOT NULL DEFAULT 60 COMMENT '单次请求超时（秒）',
  `updated_by`      VARCHAR(50)      NULL COMMENT '最后修改人',
  `updated_at`      DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = 'AI 大模型运行时配置（单行，id 恒为 1）';

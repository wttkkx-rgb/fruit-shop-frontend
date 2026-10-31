import { get, post, put } from './request'

// 当前生效的大模型配置（密钥已掩码，含来源与最后修改人）
export async function getAiModelConfig() {
  return get('/merchant/ai-model-config')
}

// 保存并热切换。apiKey 传空串 = 保留原密钥
export async function saveAiModelConfig(config) {
  return put('/merchant/ai-model-config', config)
}

// 用表单当前值测试连接（密钥留空沿用已存密钥），不影响线上对话
export async function testAiModelConnection(probe) {
  return post('/merchant/ai-model-config/test', probe)
}

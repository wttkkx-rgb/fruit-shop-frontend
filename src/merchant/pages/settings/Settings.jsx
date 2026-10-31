import { useEffect, useState } from 'react'
import {
  ApiOutlined,
  ExperimentOutlined,
  SaveOutlined,
} from '@ant-design/icons'
import {
  Alert,
  App as AntdApp,
  AutoComplete,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Select,
  Slider,
  Space,
  Tag,
  Typography,
} from 'antd'

import {
  getAiModelConfig,
  saveAiModelConfig,
  testAiModelConnection,
} from '../../api/settingsApi'
import './Settings.css'

const { Text } = Typography

/**
 * 供应商预设：选一个就带出接口地址和候选模型，避免手抄 URL。
 * 模型名仍可自由输入——预设只是起点，不是限制。
 */
const PROVIDER_PRESETS = {
  deepseek: {
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    models: ['deepseek-flash', 'deepseek-v4-pro'],
    hint: 'deepseek-flash 快而省；deepseek-v4-pro 更强但更慢，且两者都会消耗推理 token',
  },
  bailian: {
    label: '阿里云百炼',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    models: ['qwen-plus', 'qwen-flash', 'qwen3.8-max'],
    hint: 'qwen-flash 响应最快；qwen3.8-max 能力最强、token 开销显著更高',
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o-mini', 'gpt-4o'],
    hint: '官方接口；国内直连需要网络条件，模型名以 OpenAI 文档为准',
  },
  kimi: {
    label: 'Moonshot Kimi',
    baseUrl: 'https://api.moonshot.cn/v1',
    models: ['kimi-k2-turbo-preview', 'moonshot-v1-8k'],
    hint: '长文本见长；模型名以 Moonshot 平台实际列表为准',
  },
  zhipu: {
    label: '智谱 GLM',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    models: ['glm-4.5', 'glm-4-flash'],
    hint: 'glm-4-flash 有免费额度；glm-4.5 能力更强',
  },
  siliconflow: {
    label: '硅基流动',
    baseUrl: 'https://api.siliconflow.cn/v1',
    models: ['deepseek-ai/DeepSeek-V3', 'Qwen/Qwen2.5-72B-Instruct'],
    hint: '聚合平台，一把 Key 调多家开源模型；模型名带组织前缀',
  },
  ollama: {
    label: 'Ollama（本机自部署）',
    baseUrl: 'http://localhost:11434/v1',
    models: ['qwen3:8b', 'llama3.1:8b'],
    hint: '免费无额度限制：先在本机 ollama pull 模型；API Key 随便填一个非空串即可',
  },
  custom: {
    label: '自定义（任意 OpenAI 兼容服务）',
    baseUrl: '',
    models: [],
    hint: '任何兼容 OpenAI Chat Completions 协议的服务都可以接入',
  },
}

function Settings() {
  const { message: messageApi } = AntdApp.useApp()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [meta, setMeta] = useState(null)
  const [provider, setProvider] = useState('deepseek')
  const [modelOptions, setModelOptions] = useState(
    PROVIDER_PRESETS.deepseek.models.map((m) => ({ value: m })),
  )
  const [testResult, setTestResult] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setLoading(true)

        const config = await getAiModelConfig()

        if (cancelled) {
          return
        }

        setMeta(config)

        // 按接口地址反推供应商预设，与当前配置保持一致
        const url = String(config.baseUrl || '')
        const matched = Object.entries(PROVIDER_PRESETS).find(
          ([, preset]) => preset.baseUrl && url.startsWith(preset.baseUrl),
        )
        if (matched) {
          setProvider(matched[0])
          setModelOptions(matched[1].models.map((m) => ({ value: m })))
        }

        form.setFieldsValue({
          baseUrl: config.baseUrl,
          modelName: config.modelName,
          maxTokens: config.maxTokens,
          temperature: Number(config.temperature ?? 0.3),
          timeoutSeconds: config.timeoutSeconds,
        })
      } catch (error) {
        console.error('加载 AI 模型配置失败：', error)
        messageApi.error(error?.message || '加载配置失败')
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [form, messageApi])

  const handleProviderChange = (value) => {
    const preset = PROVIDER_PRESETS[value]

    setProvider(value)
    setModelOptions(preset.models.map((m) => ({ value: m })))

    // 预设的意义就是「带出」这套供应商的地址和推荐模型：
    // 只换提示文案不填表单的话，切换看起来像没生效
    form.setFieldsValue({
      baseUrl: preset.baseUrl,
      modelName: preset.models[0] || '',
    })
  }

  const collectValues = () => {
    const values = form.getFieldsValue()

    return {
      baseUrl: (values.baseUrl || '').trim(),
      // 密码框故意不回填明文：空 = 保留已存密钥（后端语义）
      apiKey: (values.apiKey || '').trim(),
      modelName: (values.modelName || '').trim(),
      maxTokens: values.maxTokens,
      temperature: values.temperature,
      timeoutSeconds: values.timeoutSeconds,
    }
  }

  const handleSave = async () => {
    try {
      await form.validateFields()
    } catch {
      return
    }

    try {
      setSaving(true)

      const saved = await saveAiModelConfig(collectValues())

      setMeta((prev) => ({ ...prev, ...saved, configured: true }))
      form.setFieldValue('apiKey', undefined)
      messageApi.success('已保存并即时生效，下一次 AI 对话将使用新模型')
    } catch (error) {
      console.error('保存 AI 模型配置失败：', error)
      messageApi.error(error?.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    try {
      await form.validateFields()
    } catch {
      return
    }

    try {
      setTesting(true)
      setTestResult(null)

      const result = await testAiModelConnection(collectValues())

      setTestResult(result)
    } catch (error) {
      console.error('测试连接失败：', error)
      setTestResult({ ok: false, message: error?.message || '测试请求失败' })
    } finally {
      setTesting(false)
    }
  }

  const currentPresetHint = PROVIDER_PRESETS[provider]?.hint

  return (
    <div className="settings-page">
      <Card className="settings-card" loading={loading}>
        <div className="settings-card-header">
          <div className="settings-card-title">AI 大模型配置</div>

          <Space size={8} className="settings-card-header-tags">
            {meta?.configured ? (
              <Tag color="green">已配置密钥</Tag>
            ) : (
              <Tag color="orange">未配置密钥 · AI 页走本地分析</Tag>
            )}
            {meta?.modelName && <Tag>{meta.modelName}</Tag>}
            {meta?.updatedBy && (
              <Tag>
                最后修改：{meta.updatedBy}
                {meta.updatedAt ? ` · ${String(meta.updatedAt).replace('T', ' ').slice(0, 16)}` : ''}
              </Tag>
            )}
          </Space>
        </div>

        <Text type="secondary" className="settings-card-subtitle">
          保存后立即生效，无需重启；进行中的对话会继续用旧模型完成
        </Text>

        <Form
          form={form}
          layout="vertical"
          className="settings-form"
          requiredMark={false}
        >
          <Form.Item label="供应商预设">
            <Select
              value={provider}
              onChange={handleProviderChange}
              options={Object.entries(PROVIDER_PRESETS).map(
                ([value, preset]) => ({ value, label: preset.label }),
              )}
            />
            <Text type="secondary" className="settings-hint">
              {currentPresetHint}
            </Text>
          </Form.Item>

          <Form.Item
            label="接口地址（OpenAI 兼容）"
            name="baseUrl"
            rules={[
              { required: true, message: '请填写接口地址' },
              {
                validator: (_, value) =>
                  !value || /^(https?:\/\/)/.test(value)
                    ? Promise.resolve()
                    : Promise.reject(new Error('地址必须以 http:// 或 https:// 开头')),
              },
            ]}
          >
            <Input placeholder="https://api.deepseek.com/v1" allowClear />
          </Form.Item>

          <Form.Item
            label="API Key"
            name="apiKey"
            extra={
              meta?.apiKeyMasked
                ? `当前密钥：${meta.apiKeyMasked}（留空表示保留原密钥）`
                : '尚未配置密钥'
            }
          >
            <Input.Password
              placeholder="留空表示保留当前密钥"
              autoComplete="new-password"
            />
          </Form.Item>

          <Form.Item
            label="模型名"
            name="modelName"
            rules={[{ required: true, message: '请填写模型名' }]}
          >
            <AutoComplete
              options={modelOptions}
              placeholder="deepseek-flash"
              filterOption={(input, option) =>
                (option?.value ?? '')
                  .toLowerCase()
                  .includes(input.toLowerCase())
              }
            />
          </Form.Item>

          <div className="settings-field-row">
            <Form.Item
              label="单次回复上限（max tokens）"
              name="maxTokens"
              rules={[{ required: true, message: '请填写 maxTokens' }]}
              extra="思考型模型（deepseek 系）建议不低于 2048，否则回复会被推理过程吃光"
            >
              <InputNumber min={128} max={32768} step={128} style={{ width: 160 }} />
            </Form.Item>

            <Form.Item
              label="请求超时（秒）"
              name="timeoutSeconds"
              rules={[{ required: true, message: '请填写超时时间' }]}
            >
              <InputNumber min={5} max={300} step={5} style={{ width: 160 }} />
            </Form.Item>
          </div>

          <Form.Item
            label="采样温度"
            name="temperature"
            className="settings-slider-item"
            extra="越高越发散，越低越稳定；经营分析建议 0.2~0.5"
          >
            {/* Slider 必须是 Form.Item 的直接子元素：中间隔一层 div 会拿不到
                value/onChange，滑块变非受控——显示归零、拖动也存不进表单 */}
            <Slider min={0} max={2} step={0.1} marks={{ 0: '0', 0.5: '0.5', 1: '1', 2: '2' }} />
          </Form.Item>

          <Space size={12} className="settings-actions">
            <Button
              type="primary"
              icon={<SaveOutlined />}
              loading={saving}
              onClick={handleSave}
            >
              保存并生效
            </Button>

            <Button
              icon={<ExperimentOutlined />}
              loading={testing}
              onClick={handleTest}
            >
              测试连接
            </Button>
          </Space>

          {testResult && (
            <Alert
              className="settings-test-result"
              type={testResult.ok ? 'success' : 'error'}
              showIcon
              icon={testResult.ok ? <ApiOutlined /> : undefined}
              message={testResult.ok
                ? `连接成功（${testResult.latencyMs} ms）`
                : '连接失败'}
              description={testResult.message}
            />
          )}
        </Form>
      </Card>
    </div>
  )
}

export default Settings

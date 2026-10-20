import { useEffect, useState } from 'react'
import { BulbOutlined, RobotOutlined } from '@ant-design/icons'
import { Button, Card, List } from 'antd'
import { useNavigate } from 'react-router'

import { getDashboardData } from '../../../api/dashboardApi'

function AIInsights() {
  const navigate = useNavigate()
  const [insights, setInsights] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadData() {
      try {
        const data = await getDashboardData()

        if (!cancelled) {
          setInsights(data.aiInsights)
        }
      } catch (error) {
        console.error('加载 AI 经营分析失败：', error)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadData()

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <Card
      className="dashboard-ai-card"
      title={
        <span>
          <RobotOutlined />
          <span className="ai-card-title">AI 经营分析</span>
        </span>
      }
      extra={
        <Button
          type="primary"
          onClick={() => navigate('/merchant/ai-assistant')}
        >
          进入 AI 经营助手
        </Button>
      }
      loading={loading}
    >
      <List
        dataSource={insights}
        locale={{
          emptyText: '暂无经营分析建议',
        }}
        renderItem={(item) => (
          <List.Item>
            <div className="ai-insight-item">
              <BulbOutlined className="ai-insight-icon" />
              <span>{item}</span>
            </div>
          </List.Item>
        )}
      />
    </Card>
  )
}

export default AIInsights

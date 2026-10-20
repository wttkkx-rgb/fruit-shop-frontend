import {
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import { Button, Card, Form, Input, Select } from 'antd'
import { useNavigate } from 'react-router'

function ProductFilters({ onSearch, onReset }) {
  const [form] = Form.useForm()
  const navigate = useNavigate()

  // 点击查询按钮
  const handleSearch = (values) => {
    onSearch(values)
  }

  // 点击重置按钮
  const handleReset = () => {
    form.resetFields()
    onReset()
  }

  return (
    <Card className="product-filter-card">
      <Form
        form={form}
        layout="inline"
        onFinish={handleSearch}
        className="product-filter-form"
      >
        <Form.Item label="商品名称" name="keyword">
          <Input
            allowClear
            placeholder="请输入商品名称"
            prefix={<SearchOutlined />}
          />
        </Form.Item>

        <Form.Item label="商品状态" name="status">
          <Select
            allowClear
            placeholder="请选择商品状态"
            options={[
              {
                label: '已上架',
                value: 'onSale',
              },
              {
                label: '已下架',
                value: 'offSale',
              },
            ]}
          />
        </Form.Item>

        <Form.Item label="库存状态" name="stockStatus">
          <Select
            allowClear
            placeholder="请选择库存状态"
            options={[
              {
                label: '库存充足',
                value: 'normal',
              },
              {
                label: '库存偏低',
                value: 'low',
              },
              {
                label: '已经售罄',
                value: 'empty',
              },
            ]}
          />
        </Form.Item>

        <Form.Item className="product-filter-actions">
          <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
            查询
          </Button>

          <Button icon={<ReloadOutlined />} onClick={handleReset}>
            重置
          </Button>
        </Form.Item>

        <Form.Item className="product-filter-add">
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/merchant/products/add')}
          >
            新增商品
          </Button>
        </Form.Item>
      </Form>
    </Card>
  )
}

export default ProductFilters

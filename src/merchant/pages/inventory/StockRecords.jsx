import { useEffect, useState } from 'react'
import { ArrowLeftOutlined } from '@ant-design/icons'
import {
  Button,
  Card,
  Descriptions,
  Empty,
  Result,
  Skeleton,
  Table,
  Tag,
} from 'antd'
import { useNavigate, useParams } from 'react-router'

import { getProductById } from '../../api/productApi'
import { getStockRecordPage } from '../../api/inventoryApi'
import { formatDateTime } from '../../utils/dateTime'
import './InventoryList.css'
import './StockRecords.css'

const PAGE_SIZE = 8

function getAdjustmentTag(record) {
  if (record.adjustmentType === 'increase') {
    return <Tag color="green">增加库存</Tag>
  }

  if (record.adjustmentType === 'decrease') {
    return <Tag color="orange">减少库存</Tag>
  }

  return <Tag color="blue">直接设置</Tag>
}

function getQuantityText(record) {
  if (record.adjustmentType === 'increase') {
    return `+${record.quantity}`
  }

  if (record.adjustmentType === 'decrease') {
    return `-${record.quantity}`
  }

  return `${record.afterStock}`
}

function StockRecords() {
  const navigate = useNavigate()
  const { id } = useParams()

  const [product, setProduct] = useState(null)
  const [records, setRecords] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [recordsLoading, setRecordsLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  // 换了商品就回到第 1 页。渲染阶段直接调整，避免先按旧页码多发一次请求。
  const [appliedId, setAppliedId] = useState(id)

  if (appliedId !== id) {
    setAppliedId(id)

    if (page !== 1) {
      setPage(1)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function loadProduct() {
      try {
        setLoading(true)
        setLoadError(false)

        const productDetail = await getProductById(id)

        if (!cancelled) {
          setProduct(productDetail)
        }
      } catch (error) {
        console.error('加载商品信息失败：', error)

        if (!cancelled) {
          setLoadError(true)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadProduct()

    return () => {
      cancelled = true
    }
  }, [id])

  // 流水改由后端分页：原来固定 pageSize=1000 拉全量再前端切片，
  // 而后端单页上限 200 条，记录超过 200 条会被静默截断
  useEffect(() => {
    let cancelled = false

    async function loadRecords() {
      try {
        setRecordsLoading(true)

        const recordData = await getStockRecordPage(id, {
          page,
          pageSize: PAGE_SIZE,
        })

        if (!cancelled) {
          setRecords(recordData.rows)
          setTotal(recordData.total)
        }
      } catch (error) {
        console.error('加载库存记录失败：', error)

        if (!cancelled) {
          setLoadError(true)
        }
      } finally {
        if (!cancelled) {
          setRecordsLoading(false)
        }
      }
    }

    loadRecords()

    return () => {
      cancelled = true
    }
  }, [id, page])

  if (loading) {
    return (
      <div className="inventory-page">
        <Card className="stock-record-card">
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="inventory-page">
        <Card className="stock-record-card">
          <Result
            status="error"
            title="库存记录加载失败"
            subTitle="请稍后重试，或者返回库存列表。"
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/inventory')}
              >
                返回库存列表
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="inventory-page">
        <Card className="stock-record-card">
          <Result
            status="404"
            title="没有找到该商品"
            subTitle={`商品编号 ${id} 不存在，无法查看库存记录。`}
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/inventory')}
              >
                返回库存列表
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  const columns = [
    {
      title: '变动时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 150,
      render: (value) => formatDateTime(value),
    },
    {
      title: '调整方式',
      key: 'adjustmentType',
      width: 130,
      render: (_, record) => getAdjustmentTag(record),
    },
    {
      title: '变动数量',
      key: 'quantity',
      width: 130,
      render: (_, record) => (
        <strong
          className={
            record.adjustmentType === 'decrease'
              ? 'stock-record-quantity-decrease'
              : 'stock-record-quantity-increase'
          }
        >
          {getQuantityText(record)}
        </strong>
      ),
    },
    {
      title: '调整前库存',
      dataIndex: 'beforeStock',
      key: 'beforeStock',
      width: 130,
      render: (stock) => `${stock}`,
    },
    {
      title: '调整后库存',
      dataIndex: 'afterStock',
      key: 'afterStock',
      width: 130,
      render: (stock) => `${stock}`,
    },
    {
      title: '调整原因',
      dataIndex: 'reason',
      key: 'reason',
      ellipsis: true,
    },
    {
      title: '操作人',
      dataIndex: 'operator',
      key: 'operator',
      width: 120,
      render: (operator) => operator || '管理员',
    },
  ]

  const productItems = [
    {
      key: 'id',
      label: '商品编号',
      children: product.id,
    },
    {
      key: 'name',
      label: '商品名称',
      children: product.name,
    },
    {
      key: 'category',
      label: '商品分类',
      children: product.category || '暂未分类',
    },
    {
      key: 'stock',
      label: '当前库存',
      children: `${Number(product.stock || 0)}`,
    },
  ]

  return (
    <div className="inventory-page">
      <header className="inventory-page-header">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/merchant/inventory')}
        >
          返回库存列表
        </Button>
      </header>

      <Card className="stock-record-card" title="商品信息">
        <Descriptions
          bordered
          column={{
            xs: 1,
            sm: 2,
            lg: 4,
          }}
          items={productItems}
        />
      </Card>

      <Card
        className="stock-record-card"
        title="库存记录"
        extra={<span>共 {total} 条记录</span>}
      >
        <Table
          columns={columns}
          dataSource={records}
          loading={recordsLoading}
          rowKey="id"
          locale={{
            emptyText: <Empty description="该商品暂时没有库存变动记录" />,
          }}
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            total,
            showSizeChanger: false,
            onChange: setPage,
            showTotal: (count) => `共 ${count} 条记录`,
          }}
          scroll={{ x: 1100 }}
        />
      </Card>
    </div>
  )
}

export default StockRecords

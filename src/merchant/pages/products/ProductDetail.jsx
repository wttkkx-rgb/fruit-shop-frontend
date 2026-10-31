import { useEffect, useState } from 'react'
import { ArrowLeftOutlined } from '@ant-design/icons'
import {
  Button,
  Card,
  Descriptions,
  Result,
  Skeleton,
  Space,
  Tag,
} from 'antd'
import { useNavigate, useParams } from 'react-router'

import { getProductById } from '../../api/productApi'
import ProductImage from '../../components/ProductImage'
import { formatDateTime } from '../../utils/dateTime'
import './ProductList.css'
import './ProductDetail.css'

function getStockTag(stock) {
  if (stock === 0) {
    return <Tag color="red">已售罄</Tag>
  }

  if (stock < 10) {
    return (
      <Tag color="orange">
        库存偏低：{stock}
      </Tag>
    )
  }

  return (
    <Tag color="green">
      库存充足：{stock}
    </Tag>
  )
}

function ProductDetail() {
  const navigate = useNavigate()
  const { id } = useParams()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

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
        console.error('加载商品详情失败：', error)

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

  if (loading) {
    return (
      <div className="product-page">
        <Card className="product-detail-card">
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="product-page">
        <Card className="product-detail-card">
          <Result
            status="error"
            title="商品详情加载失败"
            subTitle="请稍后重试，或者返回商品列表。"
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/products')}
              >
                返回商品列表
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="product-page">
        <Card className="product-detail-card product-detail-empty">
          <Result
            status="404"
            title="没有找到该商品"
            subTitle={`商品编号 ${id} 不存在，或者商品数据已经被移除。`}
            extra={
              <Button
                type="primary"
                onClick={() => navigate('/merchant/products')}
              >
                返回商品列表
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  const isOnSale = product.status === 'onSale'

  const detailItems = [
    {
      key: 'id',
      label: '商品编号',
      children: product.id,
    },
    {
      key: 'category',
      label: '商品分类',
      children: product.category || '暂未分类',
    },
    {
      key: 'status',
      label: '商品状态',
      children: (
        <Tag color={isOnSale ? 'green' : 'default'}>
          {isOnSale ? '已上架' : '已下架'}
        </Tag>
      ),
    },
    {
      key: 'price',
      label: '销售价格',
      children: `¥${Number(product.price).toFixed(2)}`,
    },
    {
      key: 'originalPrice',
      label: '商品原价',
      children:
        product.originalPrice !== undefined
          ? `¥${Number(product.originalPrice).toFixed(2)}`
          : '暂未设置',
    },
    {
      key: 'stock',
      label: '库存状态',
      children: getStockTag(product.stock),
    },
    {
      key: 'sales',
      label: '累计销量',
      children: `${product.sales || 0}`,
    },
    {
      key: 'origin',
      label: '商品产地',
      children: product.origin || '暂未设置',
    },
    {
      key: 'shippingPlace',
      label: '发货地点',
      children: product.shippingPlace || '暂未设置',
    },
    {
      key: 'shelfLife',
      label: '保质期',
      children: product.shelfLife || '暂未设置',
    },
    {
      key: 'storageMethod',
      label: '保存方式',
      children: product.storageMethod || '暂未设置',
    },
    {
      key: 'createdAt',
      label: '创建时间',
      children: formatDateTime(product.createdAt),
    },
    {
      key: 'updatedAt',
      label: '更新时间',
      children: formatDateTime(product.updatedAt || product.updateTime),
    },
  ]

  return (
    <div className="product-page">
      <header className="product-page-header">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/merchant/products')}
        >
          返回商品列表
        </Button>
      </header>

      <Card className="product-detail-card">
        <div className="product-detail-summary">
          <ProductImage
            src={product.image}
            size={120}
            className="product-detail-image"
            fallback="商品"
          />

          <div className="product-detail-main">
            <h2 className="product-detail-name">{product.name}</h2>

            <p className="product-detail-subtitle">
              {product.subtitle || product.description}
            </p>

            <Space size="middle" wrap>
              <span>
                <span className="product-detail-price">
                  ¥{Number(product.price).toFixed(2)}
                </span>

                {product.originalPrice !== undefined && (
                  <span className="product-detail-original-price">
                    ¥{Number(product.originalPrice).toFixed(2)}
                  </span>
                )}
              </span>

              <Tag color={isOnSale ? 'green' : 'default'}>
                {isOnSale ? '已上架' : '已下架'}
              </Tag>

              {getStockTag(product.stock)}
            </Space>
          </div>
        </div>

        <Descriptions
          title="商品信息"
          bordered
          column={{
            xs: 1,
            sm: 1,
            md: 2,
            lg: 3,
          }}
          items={detailItems}
        />

        <Card type="inner" title="商品介绍" style={{ marginTop: 24 }}>
          <p className="product-detail-description">
            {product.description || '暂时没有商品介绍。'}
          </p>
        </Card>
      </Card>
    </div>
  )
}

export default ProductDetail

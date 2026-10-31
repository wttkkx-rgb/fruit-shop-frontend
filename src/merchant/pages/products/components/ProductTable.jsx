import { useEffect, useState } from 'react'
import {
  Button,
  Card,
  message,
  Popconfirm,
  Space,
  Table,
  Tag,
} from 'antd'
import { useNavigate } from 'react-router'

import {
  deleteProduct,
  getProductPage,
  updateProductStatus,
} from '../../../api/productApi'
import ProductImage from '../../../components/ProductImage'
import { formatDateTime } from '../../../utils/dateTime'
import {
  sortOrderOf,
  sorterChanged,
  toSortParams,
} from '../../../utils/tableSort'

const PAGE_SIZE = 5

function ProductViewButton({ productId }) {
  const navigate = useNavigate()

  return (
    <Button
      type="link"
      size="small"
      onClick={() => navigate(`/merchant/products/${productId}`)}
    >
      查看
    </Button>
  )
}

function ProductEditButton({ productId }) {
  const navigate = useNavigate()

  return (
    <Button
      type="link"
      size="small"
      onClick={() => navigate(`/merchant/products/${productId}/edit`)}
    >
      编辑
    </Button>
  )
}

// 商品表格每一列的设置
const createColumns = (handleToggleStatus, handleDelete, sorter) => [
  {
    title: '商品图片',
    dataIndex: 'image',
    key: 'image',
    width: 100,
    render: (image) => (
      <ProductImage
        src={image}
        size={48}
        className="product-table-image"
      />
    ),
  },
  {
    title: '商品名称',
    dataIndex: 'name',
    key: 'name',
    width: 160,
  },

  {
    title: '商品分类',
    dataIndex: 'category',
    key: 'category',
    width: 110,
    render: (category) => <Tag>{category}</Tag>,
  },

  {
    title: '价格',
    dataIndex: 'price',
    key: 'price',
    width: 100,
    render: (price) => `¥${price}`,
  },
  {
    title: '库存',
    dataIndex: 'stock',
    key: 'stock',
    width: 100,
    // 后端 SortSpec 早就登记了 stock（coalesce(stock, 0)），只是前端一直没接，
    // 结果这一列点不动。列头排序走服务端，对全部商品生效而不是只排当前页。
    sorter: true,
    sortOrder: sortOrderOf(sorter, 'stock'),
    render: (stock) => {
      let color = 'green'
      let text = `${stock} 件`

      if (stock === 0) {
        color = 'red'
        text = '已售罄'
      } else if (stock < 10) {
        color = 'orange'
      }

      return <Tag color={color}>{text}</Tag>
    },
  },

  {
    title: '商品状态',
    dataIndex: 'status',
    key: 'status',
    width: 110,
    render: (status) => {
      const isOnSale = status === 'onSale'

      return (
        <Tag color={isOnSale ? 'green' : 'default'}>
          {isOnSale ? '已上架' : '已下架'}
        </Tag>
      )
    },
  },

  {
    title: '商品介绍',
    dataIndex: 'description',
    key: 'description',
    // 原来只有 ellipsis 没有 width，antd 把剩下的空间分给它时只剩 60px，
    // 连表头「商品介绍」自己都被截成「商...」。给足宽度后表头完整，
    // 内容超长由 ellipsis 省略并在鼠标悬停时显示全文。
    width: 150,
    ellipsis: true,
  },
  {
    title: '更新时间',
    dataIndex: 'updateTime',
    key: 'updateTime',
    width: 150,
      render: (value) => formatDateTime(value),
  },
  {
    title: '操作',
    key: 'action',
    width: 190,
    fixed: 'right',
    render: (_, record) => (
      <Space size="small">
        <ProductViewButton productId={record.id} />

        <ProductEditButton productId={record.id} />

        <Button
          type="link"
          size="small"
          onClick={() => handleToggleStatus(record.id)}
        >
          {record.status === 'onSale' ? '下架' : '上架'}
        </Button>

        <Popconfirm
          title="确认删除这个商品吗？"
          description="删除后暂时无法恢复。"
          okText="确认"
          cancelText="取消"
          onConfirm={() => handleDelete(record.id)}
        >
          <Button danger type="link" size="small">
            删除
          </Button>
        </Popconfirm>
      </Space>
    ),
  },
]

function ProductTable({ filters }) {
  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [sorter, setSorter] = useState(null)

  const loadProducts = async () => {
    try {
      setLoading(true)

      const result = await getProductPage({
        ...filters,
        page,
        pageSize: PAGE_SIZE,
        ...toSortParams(sorter),
      })

      setProducts(result.rows)
      setTotal(result.total)
    } catch (error) {
      console.error('加载商品列表失败：', error)
      message.error(
        error?.message || '商品数据加载失败',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProducts()
    // loadProducts 每次渲染都会重建，列进依赖反而每渲染一次就请求一次；
    // 真正决定是否重新拉数据的是下面这三项
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, page, sorter])

  // 筛选条件变了要回到第 1 页。这里在渲染阶段直接调整，而不是放进 useEffect：
  // 否则会先按旧页码发一次请求、再纠正页码发第二次，两个响应还可能竞态覆盖。
  const [appliedFilters, setAppliedFilters] = useState(filters)

  if (appliedFilters !== filters) {
    setAppliedFilters(filters)

    if (page !== 1) {
      setPage(1)
    }
  }

  const handleToggleStatus = async (productId) => {
    try {
      const currentProduct = products.find(
        (product) =>
          String(product.id) === String(productId),
      )

      if (!currentProduct) {
        message.error('没有找到该商品')
        return
      }

      const nextStatus =
        currentProduct.status === 'onSale'
          ? 'offSale'
          : 'onSale'

      const updatedProduct =
        await updateProductStatus(
          productId,
          nextStatus,
        )

      if (!updatedProduct) {
        message.error('没有找到该商品')
        return
      }

      await loadProducts()

      message.success(
        updatedProduct.status === 'onSale'
          ? '商品已上架'
          : '商品已下架',
      )
    } catch (error) {
      console.error('修改商品状态失败：', error)
      message.error(
        error.message || '商品状态修改失败',
      )
    }
  }

  const handleDelete = async (productId) => {
    try {
      await deleteProduct(productId)
      await loadProducts()
      message.success('商品删除成功')
    } catch (error) {
      console.error('删除商品失败：', error)
      message.error(
        error.message || '删除失败，没有找到该商品',
      )
    }
  }

  const columns = createColumns(handleToggleStatus, handleDelete, sorter)

  return (
    <Card
      className="product-table-card"
      title="商品列表"
      extra={<span>共 {total} 个商品</span>}
    >
      <Table
        columns={columns}
        dataSource={products}
        loading={loading}
        rowKey="id"
        onChange={(pagination, tableFilters, nextSorter) => {
          // 换了排序键就回第一页：否则停在「另一个排序下的第 3 页」，
          // 用户会以为排序没生效
          if (sorterChanged(sorter, nextSorter)) {
            setPage(1)
          }

          setSorter(nextSorter)
        }}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total,
          showSizeChanger: false,
          onChange: setPage,
        }}
        scroll={{ x: 1170 }}
      />
    </Card>
  )
}

export default ProductTable

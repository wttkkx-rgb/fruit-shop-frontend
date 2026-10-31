import {
  deleteRequest,
  get,
  patch,
  post,
  put,
  upload,
} from './request'

function normalizeProduct(product) {
  return {
    ...product,
    id: String(product.id),
    updateTime:
      product.updateTime ||
      product.updatedAt ||
      '',
  }
}

/**
 * 商品分页。
 *
 * <p>关键字、上架状态、库存状态与分页全部下推后端。原实现用 pageSize=1000
 * 拉全量再在前端 filter + 切片，而后端单页上限是 200 条 —— 商品超过 200 个时
 * 列表会被静默截断，卡片上「共 N 个商品」却仍是全量总数。
 */
export async function getProductPage(params = {}) {
  const data = await get('/merchant/products', {
    keyword: params.keyword || '',
    status: params.status,
    // 商品筛选使用 empty，接口统一使用 out
    stockStatus:
      params.stockStatus === 'empty'
        ? 'out'
        : params.stockStatus,
    page: params.page || 1,
    pageSize: params.pageSize || 5,
    // 列头排序也要透传：这里曾经是白名单式构造参数，漏了这两个键，
    // 后端 SortSpec 与列头的 sorter 都做好了，请求里却始终没有排序参数
    sortField: params.sortField || '',
    sortOrder: params.sortOrder || '',
  })

  return {
    rows: (Array.isArray(data?.rows) ? data.rows : []).map(
      normalizeProduct,
    ),
    total: Number(data?.total || 0),
  }
}

export async function getProductById(productId) {
  const product = await get(
    `/merchant/products/${productId}`,
  )

  return product ? normalizeProduct(product) : null
}

export async function addProduct(product) {
  const created = await post(
    '/merchant/products',
    product,
  )

  return created ? normalizeProduct(created) : null
}

export async function updateProduct(
  productId,
  productValues,
) {
  const updated = await put(
    `/merchant/products/${productId}`,
    productValues,
  )

  return updated ? normalizeProduct(updated) : null
}

export async function updateProductStatus(
  productId,
  status,
) {
  const updated = await patch(
    `/merchant/products/${productId}/status`,
    { status },
  )

  return updated ? normalizeProduct(updated) : null
}

export async function deleteProduct(productId) {
  await deleteRequest(
    `/merchant/products/${productId}`,
  )

  return true
}

export async function uploadProductImage(file) {
  return upload('/upload', file)
}

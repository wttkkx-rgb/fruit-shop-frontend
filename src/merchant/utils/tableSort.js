/**
 * 列表列头排序 → 后端参数。
 *
 * 原先列头写的是 `sorter: (a, b) => ...`，只在浏览器里对**当前页**排序，
 * 换页就失效 —— 看起来能点，实际排的是 8 条数据。后端加了
 * `sortField` / `sortOrder` 之后，这里负责把 antd 的 sorter 翻成请求参数。
 *
 * 约定：
 *   - 字段名必须和后端 SortSpec 白名单里的键一致（stock / totalAmount / orderCount / totalSpent）
 *   - 方向只发 asc / desc，不发 antd 的 ascend / descend
 *   - 取消排序时两个参数都发空串，后端回落到默认次序
 */

export function toSortParams(sorter) {
  if (!sorter?.field || !sorter?.order) {
    return { sortField: '', sortOrder: '' }
  }

  return {
    sortField: String(sorter.field),
    sortOrder: sorter.order === 'ascend' ? 'asc' : 'desc',
  }
}

/**
 * 给某一列取当前的排序状态，用于 Table 的受控 sortOrder。
 *
 * 不写这个的话，列头高亮会由 antd 内部状态决定，和真实请求参数脱节 ——
 * 会出现「箭头指着一个方向、数据按另一个方向排」。
 */
export function sortOrderOf(sorter, field) {
  if (sorter?.field !== field || !sorter?.order) {
    return null
  }

  return sorter.order
}

/**
 * 排序变化时把页码拉回第一页。
 *
 * 排序键变了还停在原来那一页，用户看到的是「另一个排序下的第 3 页」，
 * 很容易误以为排序没生效。
 */
export function sorterChanged(previous, next) {
  return (
    (previous?.field || '') !== (next?.field || '') ||
    (previous?.order || '') !== (next?.order || '')
  )
}

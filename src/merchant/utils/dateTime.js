/**
 * 时间显示格式化：把后端返回的 ISO 串（2026-07-31T18:00:00）
 * 转成「2026-07-31 18:00:00」——去掉裸露的 T，表格列里不再换行。
 * 空值统一显示「-」，避免出现 undefined / Invalid Date。
 */
export function formatDateTime(value) {
  if (!value) {
    return '-'
  }

  return String(value).replace('T', ' ')
}

/** 纯日期版本：只要年月日，用于生日、入职日期等不关心时刻的列。 */
export function formatDate(value) {
  if (!value) {
    return '-'
  }

  return String(value).split('T')[0]
}

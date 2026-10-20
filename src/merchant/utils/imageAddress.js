/**
 * 图片地址判定：这个字符串该当图片渲染，还是当 emoji / 文案显示。
 *
 * 认三种显式协议：http(s)、data:、blob:，另外还要认「以 / 开头的站内相对路径」。
 *
 * 最后一条是必须的：本地上传兜底返回的是 `/api/uploads/2026/10/xxx.png` 这种
 * 相对地址，漏掉它，图片会被当成 emoji 文本塞进 Avatar 的 children ——
 * 页面上看到的是 `"/api/uploads/2026/10/xxx.png"` 这串字，而不是图。
 * （这段判定原来在 5 个文件里各复制了一份，改的时候容易漏。）
 */
export function isImageAddress(image) {
  if (typeof image !== 'string') {
    return false
  }

  return (
    image.startsWith('/') ||
    image.startsWith('http') ||
    image.startsWith('data:') ||
    image.startsWith('blob:')
  )
}

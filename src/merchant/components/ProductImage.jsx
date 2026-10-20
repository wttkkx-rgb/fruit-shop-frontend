import { Avatar } from 'antd'
import { isImageAddress } from '../utils/imageAddress'

/**
 * 商品图片：地址（http/data/blob）用 <img> 渲染，emoji 等文本直接显示
 */
function ProductImage({
  src,
  size = 48,
  shape = 'square',
  className,
  fallback = '商品',
}) {
  const hasImageAddress = isImageAddress(src)

  return (
    <Avatar
      shape={shape}
      size={size}
      className={className}
      src={hasImageAddress ? src : undefined}
    >
      {!hasImageAddress && (src || fallback)}
    </Avatar>
  )
}

export default ProductImage

// 品牌标识：手绘的「柑果」标记。
// 圆角方章 + 白色果体 + 浅绿叶片与果梗，两段形状讲一个水果的故事，
// 替代此前直接套用的通用 Appstore/Shop 图标——通用图标是「模板感」的来源之一。
function LogoMark({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 34 34"
      role="img"
      aria-label="AI 水果店"
    >
      <rect width="34" height="34" rx="9" fill="#1F7A45" />

      {/* 果体 */}
      <circle cx="16" cy="20" r="7.5" fill="#FFFFFF" />

      {/* 叶片 */}
      <path
        d="M17.5 12.6 C 18.6 8.6, 22.6 7.2, 25.6 7.8
           C 25.2 11.2, 22.6 13.8, 18.9 13.8
           C 18.3 13.8, 17.8 13.4, 17.5 12.6 Z"
        fill="#A7D7B9"
      />

      {/* 果梗 */}
      <path
        d="M15.2 12.6 C 15 11.2, 14.2 10.2, 12.8 9.6"
        stroke="#A7D7B9"
        strokeWidth="1.7"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}

export default LogoMark

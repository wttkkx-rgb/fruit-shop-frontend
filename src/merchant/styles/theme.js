// 全局字体栈：拉丁字形走系统 UI 字体，中文依次回退到各平台的优质黑体。
// 不再引用 Inter——它从未作为 webfont 加载过，写了也只是死代码。
export const fontStack = [
  '-apple-system',
  'BlinkMacSystemFont',
  '"Segoe UI"',
  '"PingFang SC"',
  '"HarmonyOS Sans SC"',
  '"MiSans"',
  '"Microsoft YaHei UI"',
  '"Microsoft YaHei"',
  'sans-serif',
].join(', ')

/** 商家后台 AntD 主题：水果店品牌绿（绿调暖中性色系，见 variables.css） */
export const appTheme = {
  token: {
    colorPrimary: '#1f7a45',
    colorInfo: '#2c6e9e',
    colorSuccess: '#157e45',
    colorWarning: '#9c6607',
    colorError: '#be3b2b',
    colorLink: '#1f7a45',

    // ⚠️ 深主色的浅色阶必须显式给出:AntD 的 Bg/Border 是从主色自动派生的,
    // 主色本身很深时派生出的「浅底」会是中灰绿(Alert/Tag 背景发暗的根因)。
    // 以下取值与 variables.css 的 *-bg / *-bg 变量保持一致。
    colorPrimaryBg: '#e7f3ea',
    colorPrimaryBgHover: '#d3eadc',
    colorPrimaryBorder: '#b7d9c2',
    colorPrimaryBorderHover: '#9ccba9',
    colorSuccessBg: '#e7f3ea',
    colorSuccessBgHover: '#d3eadc',
    colorSuccessBorder: '#b7d9c2',
    colorSuccessBorderHover: '#9ccba9',
    colorWarningBg: '#f8efdc',
    colorWarningBgHover: '#f0e3c4',
    colorWarningBorder: '#e3d3a8',
    colorWarningBorderHover: '#d6c186',
    colorErrorBg: '#faeeea',
    colorErrorBgHover: '#f5dcd4',
    colorErrorBorder: '#f0cabe',
    colorErrorBorderHover: '#e5a99c',
    colorInfoBg: '#e9f1f7',
    colorInfoBgHover: '#d9e7f0',
    colorInfoBorder: '#c2d7e5',
    colorInfoBorderHover: '#a8c5da',

    // 绿调中性阶：文本全部经过对比度校准（白底实测 ≥4.5:1）
    colorTextBase: '#1c2b22',
    colorText: '#1c2b22',
    colorTextSecondary: '#3f5548',
    colorTextTertiary: '#5f7166',
    colorTextQuaternary: '#64766c',
    colorTextPlaceholder: '#64766c',

    colorBgLayout: '#f3f6f2',
    colorBgContainer: '#ffffff',
    colorBgElevated: '#ffffff',
    colorFillSecondary: 'rgba(31, 122, 69, 0.08)',
    colorFillTertiary: 'rgba(28, 43, 34, 0.05)',
    colorFillQuaternary: 'rgba(28, 43, 34, 0.03)',

    colorBorder: '#d3ded6',
    colorBorderSecondary: '#e3eae4',

    borderRadius: 8,
    borderRadiusLG: 12,
    borderRadiusSM: 6,
    fontSize: 14,
    fontFamily: fontStack,
    fontWeightStrong: 600,

    // 分层软影（带偏移），替代默认的零偏移光晕
    boxShadow: '0 1px 2px rgba(21, 38, 28, 0.05), 0 1px 3px rgba(21, 38, 28, 0.06)',
    boxShadowSecondary:
      '0 2px 6px rgba(21, 38, 28, 0.06), 0 20px 48px -12px rgba(21, 38, 28, 0.16)',

    // 控件聚焦环：品牌绿柔环
    controlOutline: 'rgba(31, 122, 69, 0.14)',
    controlOutlineWidth: 3,
  },
  components: {
    Menu: {
      // 侧栏走 AntD 暗色主题（Sidebar.jsx theme="dark"），
      // 令牌与 variables.css 的 --color-sidebar-* 一一对应
      itemHeight: 40,
      itemMarginInline: 10,
      itemMarginBlock: 2,
      itemBorderRadius: 8,
      darkItemBg: 'transparent',
      darkItemColor: '#b8c7be',
      darkItemHoverBg: 'rgba(255, 255, 255, 0.07)',
      // 选中项玻璃态:半透明白底(blur 由 MerchantLayout.css 补充)
      darkItemSelectedBg: 'rgba(255, 255, 255, 0.10)',
      darkItemSelectedColor: '#eaf6ee',
      activeBarBorderWidth: 0,
    },
    Table: {
      headerBg: '#f5f8f5',
      headerColor: '#3f5548',
      headerSplitColor: 'transparent',
      rowHoverBg: '#f4f9f5',
      cellPaddingBlock: 13,
      // 12 的横向内边距：多列表格在 1440 视口下也能放下，
      // 换页、换表不再出现常驻横向滚动条
      cellPaddingInline: 12,
    },
    Button: {
      primaryShadow: '0 1px 2px rgba(21, 38, 28, 0.12)',
      defaultShadow: 'none',
      fontWeight: 500,
    },
    Statistic: {
      contentFontSize: 26,
      titleFontSize: 13,
    },
    Tag: {
      borderRadiusSM: 6,
    },
    Segmented: {
      itemSelectedBg: '#ffffff',
      trackBg: '#eef3ef',
    },
  },
}

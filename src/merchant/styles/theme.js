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
      itemHeight: 40,
      itemMarginInline: 10,
      itemMarginBlock: 2,
      itemBorderRadius: 8,
      itemColor: '#3f5548',
      itemHoverBg: '#f2f9f4',
      itemSelectedBg: '#e7f3ea',
      itemSelectedColor: '#175a35',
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

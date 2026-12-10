import { AppError } from '../../errors.js'

export type ConfigType = 'text' | 'textarea' | 'switch' | 'number' | 'select' | 'json'
export type ConfigValue = string | number | boolean | unknown[] | Record<string, unknown>

export interface ConfigDefinition {
  key: string
  label: string
  group: string
  type: ConfigType
  defaultValue: ConfigValue
  options?: Array<{ label: string; value: string }>
  hint?: string
}

export const CONFIG_DEFINITIONS: ConfigDefinition[] = [
  { key: 'mallName', label: '商城名称', group: '基础配置', type: 'text', defaultValue: '家具商城' },
  { key: 'shareTitle', label: '分享标题', group: '基础配置', type: 'text', defaultValue: '家具商城' },
  { key: 'hotSearchWords', label: '热门搜索词', group: '基础配置', type: 'text', defaultValue: '沙发,床垫,衣柜,餐桌,书桌', hint: '英文逗号分隔' },
  { key: 'shopName', label: '购物车店铺名', group: '基础配置', type: 'text', defaultValue: '家具商城' },
  { key: 'defaultNickname', label: '新用户默认昵称', group: '基础配置', type: 'text', defaultValue: '家具用户' },
  { key: 'defaultReceiverName', label: '默认收货人', group: '基础配置', type: 'text', defaultValue: '家具用户' },
  { key: 'defaultReceiverPhone', label: '默认收货手机号', group: '基础配置', type: 'text', defaultValue: '13800000000' },
  { key: 'orderStatusDict', label: '订单状态文案', group: '基础配置', type: 'json', defaultValue: { CREATED: '待发货', CANCELLED: '已取消', SHIPPED: '已发货', DONE: '已完成' } },

  { key: 'seedCategories', label: '初始化分类', group: '初始化数据', type: 'json', hint: '仅首次初始化使用，不会覆盖已存在数据',
    defaultValue: ['客厅', '卧室', '餐厅', '书房', '儿童房'] },
  { key: 'seedProducts', label: '初始化商品名称', group: '初始化数据', type: 'json', hint: '与分类组合生成演示商品',
    defaultValue: ['沙发', '床垫', '衣柜', '餐桌', '书桌'] },
  { key: 'seedGoodsCount', label: '初始化商品数量', group: '初始化数据', type: 'number', defaultValue: 25 },
  { key: 'seedPriceBase', label: '初始化基础价', group: '初始化数据', type: 'number', defaultValue: 199 },
  { key: 'seedPriceStep', label: '初始化价格递增', group: '初始化数据', type: 'number', defaultValue: 10 },
  { key: 'seedOriginalMarkup', label: '初始化原价加价', group: '初始化数据', type: 'number', defaultValue: 100 },
  { key: 'seedStock', label: '初始化库存', group: '初始化数据', type: 'number', defaultValue: 20 },
  { key: 'seedNameSuffix', label: '初始化商品名后缀', group: '初始化数据', type: 'text', defaultValue: '' },
  { key: 'seedOrigin', label: '初始化产地值', group: '初始化数据', type: 'text', defaultValue: '佛山' },
  { key: 'seedOriginLabel', label: '初始化产地标签', group: '初始化数据', type: 'text', defaultValue: '产地' },
  { key: 'seedCharacteristic', label: '初始化商品卖点', group: '初始化数据', type: 'text', defaultValue: '家具商城种子数据' },
  { key: 'seedPicture', label: '初始化占位图', group: '初始化数据', type: 'text', defaultValue: '/static/placeholder.svg' },

  { key: 'bindSeller', label: '绑定导购', group: '经营开关', type: 'switch', defaultValue: false },
  { key: 'customerServiceType', label: '客服方式', group: '经营开关', type: 'select', defaultValue: 'NONE', options: [
    { label: '不启用', value: 'NONE' }, { label: '企业微信', value: 'QW' }, { label: '小程序客服', value: 'MP' }
  ] },
  { key: 'openIdAutoRegister', label: '微信自动注册', group: '经营开关', type: 'switch', defaultValue: true },
  { key: 'categorySecondPos', label: '二级分类位置', group: '经营开关', type: 'number', defaultValue: 0 },
  { key: 'couponUseMultiple', label: '优惠券可叠加', group: '经营开关', type: 'switch', defaultValue: false },
  { key: 'openNickAvatarUrlPOP', label: '昵称头像弹窗', group: '经营开关', type: 'switch', defaultValue: false },

  { key: 'customerServiceChatUrl', label: '企业微信客服链接', group: '客服与店铺', type: 'text', defaultValue: '' },
  { key: 'customerServiceChatCorpId', label: '企业微信 CorpId', group: '客服与店铺', type: 'text', defaultValue: '' },

  { key: 'homeSections', label: '首页板块', group: '首页运营', type: 'json', hint: '标题、顺序与开关；key 对应数据位',
    defaultValue: [
      { key: 'miaosha', title: '限时秒杀', enabled: true },
      { key: 'recommend', title: '爆品推荐', enabled: true },
      { key: 'kanjia', title: '疯狂砍价', enabled: true },
      { key: 'pingtuan', title: '全民拼团', enabled: true },
      { key: 'more', title: '为你推荐', enabled: true }
    ] },
  { key: 'banners', label: '轮播图', group: '首页运营', type: 'json', hint: 'type 可选 index / category_分类ID',
    defaultValue: [] },
  { key: 'notices', label: '公告', group: '首页运营', type: 'json', defaultValue: [] },
  { key: 'adPositions', label: '广告位', group: '首页运营', type: 'json', hint: 'key 如 indexPop / index-live-pic',
    defaultValue: [] },
  { key: 'goodsDynamic', label: '购买动态', group: '首页运营', type: 'json', defaultValue: [] },
  { key: 'cmsCategories', label: '帮助中心分类', group: '首页运营', type: 'json', defaultValue: [] },

  { key: 'propertyDict', label: '商品属性字典', group: '商品与属性', type: 'json', hint: '新增商品时可选用；已建商品不受影响',
    defaultValue: [
      { name: '尺寸', sort: 1, values: [{ name: '单人位', sort: 1 }, { name: '双人位', sort: 2 }, { name: '三人位', sort: 3 }, { name: '1.5m', sort: 4 }, { name: '1.8m', sort: 5 }] },
      { name: '材质', sort: 2, values: [{ name: '实木', sort: 1 }, { name: '布艺', sort: 2 }, { name: '皮质', sort: 3 }, { name: '金属', sort: 4 }] },
      { name: '颜色', sort: 3, values: [{ name: '原木色', sort: 1 }, { name: '米白', sort: 2 }, { name: '深灰', sort: 3 }, { name: '胡桃木色', sort: 4 }] },
      { name: '风格', sort: 4, values: [{ name: '现代简约', sort: 1 }, { name: '北欧', sort: 2 }, { name: '中式', sort: 3 }, { name: '轻奢', sort: 4 }] }
    ] },
  { key: 'goodsSorts', label: '商品排序项', group: '商品与属性', type: 'json',
    defaultValue: [{ key: 'default', name: '综合' }, { key: 'new', name: '新品' }, { key: 'sales', name: '销量' }, { key: 'price', name: '价格' }] },
  { key: 'recommendSlots', label: '推荐位商品', group: '商品与属性', type: 'json', hint: '各推荐位商品 ID 列表',
    defaultValue: { miaosha: [], recommend: [], kanjia: [], pingtuan: [] } },

  { key: 'historyDayFilters', label: '浏览记录时间筛选', group: '筛选字典', type: 'json',
    defaultValue: ['全部', '一周内', '一月内', '半年内', '一年内'] },
  { key: 'couponTabs', label: '优惠券页签', group: '筛选字典', type: 'json',
    defaultValue: ['可领', '已领', '失效', '口令'] },
  { key: 'historyDayRanges', label: '浏览记录时间范围（天）', group: '筛选字典', type: 'json',
    hint: '与 historyDayFilters 顺序一一对应，0 表示全部', defaultValue: [0, 7, 30, 180, 365] },
  { key: 'assetTabs', label: '资产页签', group: '筛选字典', type: 'json',
    defaultValue: ['资金明细', '提现记录', '押金记录'] },
  { key: 'deliveryTabs', label: '配送统计页签', group: '筛选字典', type: 'json',
    defaultValue: ['本月', '今天', '昨天'] },
  { key: 'deliveryOrderTabs', label: '配送订单页签', group: '筛选字典', type: 'json',
    defaultValue: ['已接单', '服务中', '全部'] },

  { key: 'refundTypes', label: '售后类型', group: '售后字典', type: 'json',
    defaultValue: [
      { name: '我要退款(无需退货)', value: '0', checked: true },
      { name: '我要退货退款', value: '1' },
      { name: '我要换货', value: '2' }
    ] },
  { key: 'refundGoodsStatus', label: '售后货物状态', group: '售后字典', type: 'json',
    defaultValue: [{ name: '未收到货', value: '0', checked: true }, { name: '已收到货', value: '1' }] },
  { key: 'refundReasons', label: '售后原因', group: '售后字典', type: 'json',
    defaultValue: ['不喜欢/不想要', '空包裹', '未按约定时间发货', '快递/物流一直未送达', '货物破损已拒签',
      '退运费', '规格尺寸与商品页面描述不符', '功能/效果不符', '质量问题', '少件/漏发', '包装/商品破损', '发票问题'] },
  { key: 'deliveryMethods', label: '配送方式', group: '售后字典', type: 'json',
    hint: 'value 为 kd 快递 / zq 到店自取',
    defaultValue: [{ label: '快递', value: 'kd' }, { label: '到店自取', value: 'zq' }] },

  { key: 'vipLevels', label: '会员等级', group: '会员与清单', type: 'json', hint: '键为等级数字',
    defaultValue: { 1: { icon: '🥇', name: '黄金会员' }, 2: { icon: '💎', name: '白金会员' },
      3: { icon: '💠', name: '钻石会员' }, 4: { icon: '👑', name: '至尊会员' }, 5: { icon: '🔱', name: '皇冠会员' } } },
  { key: 'vipBenefits', label: '会员权益名称', group: '会员与清单', type: 'json',
    defaultValue: ['购物折扣', '升级赠送', '每月赠送', '专享优惠券'] },
  { key: 'qingdanCategories', label: '清单分类', group: '会员与清单', type: 'json',
    defaultValue: [
      { key: 'todo', type: 'qingdan_todo', name: '待办', icon: '✅', color: '#5B8FF9', gradient: 'linear-gradient(135deg, #6BA3FF 0%, #4F7AE8 100%)', placeholder: '例如：周五前提交周报', desc: '管理每日待办事项' },
      { key: 'shopping', type: 'qingdan_shopping', name: '购物', icon: '🛒', color: '#FF7043', gradient: 'linear-gradient(135deg, #FF9472 0%, #FF5722 100%)', placeholder: '例如：牛奶 / 面包 / 鸡蛋', desc: '购物清单不再遗忘', fields: ['qty'] },
      { key: 'travel', type: 'qingdan_travel', name: '旅行', icon: '✈️', color: '#26C0B8', gradient: 'linear-gradient(135deg, #4DD0C8 0%, #1C9C94 100%)', placeholder: '例如：身份证 / 充电器 / 耳机', desc: '出行物品一键打包' },
      { key: 'movie', type: 'qingdan_movie', name: '观影', icon: '🎬', color: '#9B6BFF', gradient: 'linear-gradient(135deg, #B58BFF 0%, #7E54E0 100%)', placeholder: '例如：星际穿越', desc: '想看 / 看过的影片', fields: ['rating'] },
      { key: 'memo', type: 'qingdan_memo', name: '备忘', icon: '📝', color: '#FFB300', gradient: 'linear-gradient(135deg, #FFCD47 0%, #F5A300 100%)', placeholder: '例如：家人生日 / 灵感记录', desc: '随手记下重要的事' }
    ] },

  { key: 'withdrawRules', label: '提现说明', group: '规则文案', type: 'textarea',
    defaultValue: '每日最多可申请3次提现，如有疑问请联系客服' },
  { key: 'aboutContent', label: '关于我们正文', group: '规则文案', type: 'textarea', defaultValue: '' },
  { key: 'serviceAgreement', label: '用户协议正文', group: '规则文案', type: 'textarea', defaultValue: '' },
  { key: 'privacyPolicy', label: '隐私政策正文', group: '规则文案', type: 'textarea', defaultValue: '' }
]

export const CONFIG_MAP = new Map(CONFIG_DEFINITIONS.map(item => [item.key, item]))

export function serializeConfigValue(def: ConfigDefinition, value: unknown): string {
  if (def.type === 'json') {
    if (value === undefined || value === null || value === '') throw new AppError('E_CONFIG_INVALID', `${def.key} 不能为空`, 400)
    if (typeof value === 'string') {
      try { JSON.parse(value) } catch { throw new AppError('E_CONFIG_INVALID', `${def.key} 必须是合法 JSON`, 400) }
      return value
    }
    return JSON.stringify(value)
  }
  if (def.type === 'switch') return String(value === true || value === 'true')
  if (def.type === 'number') {
    const n = Number(value)
    if (!Number.isFinite(n)) throw new AppError('E_CONFIG_INVALID', `${def.key} 必须是数字`, 400)
    return String(n)
  }
  if (typeof value !== 'string' && value !== undefined && value !== null) throw new AppError('E_CONFIG_INVALID', `${def.key} 必须是文本`, 400)
  return String(value ?? '')
}

export function deserializeConfigValue(def: ConfigDefinition, raw: string): ConfigValue {
  if (def.type === 'json') {
    try {
      const parsed = JSON.parse(raw)
      if (parsed === null || parsed === '') return def.defaultValue
      return parsed
    } catch { return def.defaultValue }
  }
  if (def.type === 'switch') return raw === 'true'
  if (def.type === 'number') return Number(raw)
  return raw
}

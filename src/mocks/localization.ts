/** Mock 数据的服务端本地化。 */
import { clone } from '@/utils/async'
import { Locale, type Clipart, type DesignTemplate, type Product } from '@/types'

interface ProductCopy {
  name: string
  tagline: string
  description: string
  specs: { label: string; value: string }[]
}

const productCopy: Record<string, ProductCopy> = {
  'prod-classic-tee': {
    name: '经典纯棉 T 恤',
    tagline: '每周都会想穿的那一件。',
    description:
      '220gsm 有机棉 T 恤，落肩剪裁，手感柔软。采用水性墨水按需印制，图案与面料融为一体，而不是像贴纸一样浮在表面。',
    specs: [
      { label: '面料', value: '220gsm 有机棉' },
      { label: '版型', value: '中性宽松版' },
      { label: '护理', value: '冷水翻面机洗' },
    ],
  },
  'prod-hoodie': {
    name: '重磅连帽卫衣',
    tagline: '为寒冷而生，为印花而作。',
    description:
      '480gsm 磨毛抓绒卫衣，双层帽兜与箱型剪裁。无论是大胆的背面大图还是低调的胸前小标，都能完美呈现。',
    specs: [
      { label: '面料', value: '480gsm 棉混纺抓绒' },
      { label: '版型', value: '箱型落肩' },
      { label: '细节', value: '双层帽兜、袋鼠口袋' },
    ],
  },
  'prod-tote': {
    name: '日常帆布托特包',
    tagline: '一只带提手的行走广告牌。',
    description:
      '12oz 纯棉帆布托特包，加固提手与宽底设计。装得下电脑、市集战利品，也装得下一次心血来潮的海边出行。',
    specs: [
      { label: '面料', value: '12oz 纯棉帆布' },
      { label: '容量', value: '14 升' },
      { label: '护理', value: '局部清洁或冷水洗涤' },
    ],
  },
  'prod-mug': {
    name: '陶瓷马克杯',
    tagline: '升级你的晨间仪式。',
    description:
      '350ml 炻瓷马克杯，亮面釉色，握感舒适的把手。可进洗碗机和微波炉，因为真实生活没空手洗。',
    specs: [
      { label: '材质', value: '釉面炻瓷' },
      { label: '容量', value: '350ml' },
      { label: '护理', value: '可洗碗机、微波炉使用' },
    ],
  },
  'prod-phone-case': {
    name: '轻薄手机壳',
    tagline: '口袋里的自我表达。',
    description: '纤薄聚碳酸酯外壳，磨砂质感，精准开孔。支持当前 iPhone 与 Samsung 机型。',
    specs: [
      { label: '材质', value: '再生聚碳酸酯' },
      { label: '保护', value: '镜头边缘加高' },
      { label: '重量', value: '28g' },
    ],
  },
  'prod-cap': {
    name: '水洗老爹帽',
    tagline: '非官方制服。',
    description: '水洗棉斜纹棒球帽，软顶六片结构，黄铜调节扣。适合刺绣，轻松做出低调又有型的标志。',
    specs: [
      { label: '面料', value: '水洗棉斜纹' },
      { label: '闭合', value: '黄铜调节扣' },
      { label: '版型', value: '均码，54–60cm' },
    ],
  },
  'prod-cushion': {
    name: '亚麻抱枕',
    tagline: '给沙发添一件柔软的家具。',
    description: '45×45cm 亚麻混纺抱枕，搭配再生纤维填充内芯。隐形拉链，双面印花。',
    specs: [
      { label: '枕套', value: '55% 亚麻，45% 棉' },
      { label: '内芯', value: '再生纤维填充' },
      { label: '护理', value: '枕套可机洗' },
    ],
  },
  'prod-sneaker': {
    name: '帆布板鞋',
    tagline: '走出属于你的路线。',
    description: '经典低帮帆布鞋，硫化橡胶鞋底与缓震鞋垫。鞋面按需定制印花，每一双都独一无二。',
    specs: [
      { label: '鞋面', value: '12oz 纯棉帆布' },
      { label: '鞋底', value: '硫化橡胶' },
      { label: '版型', value: '标准尺码' },
    ],
  },
  'prod-sticker': {
    name: '防水贴纸',
    tagline: '小画布，大能量。',
    description: '户外级模切乙烯基贴纸，覆哑光膜。电脑、水壶、车贴，你去哪它就去哪。',
    specs: [
      { label: '材质', value: '防水乙烯基' },
      { label: '表面', value: '哑光覆膜' },
      { label: '尺寸', value: '最大 10×10cm' },
    ],
  },
  'prod-women-tee': {
    name: '女款宽松 T 恤',
    tagline: '更柔软的垂坠，更利落的印花。',
    description: '160gsm 轻质精梳棉 T 恤，加宽领口与弧形下摆。可宽松穿着，也可扎进裤腰或打结。',
    specs: [
      { label: '面料', value: '160gsm 精梳棉' },
      { label: '版型', value: '宽松弧形下摆' },
      { label: '护理', value: '冷水机洗' },
    ],
  },
  'prod-kids-tee': {
    name: '儿童迷你 T 恤',
    tagline: '小衣服，大个性。',
    description:
      '适合 2–10 岁儿童的 180gsm 有机棉 T 恤。通过 OEKO-TEX 认证墨水印制，经得起游乐场折腾。',
    specs: [
      { label: '面料', value: '180gsm 有机棉' },
      { label: '墨水', value: 'OEKO-TEX 认证' },
      { label: '护理', value: '冷水机洗' },
    ],
  },
  'prod-longsleeve': {
    name: '长袖 T 恤',
    tagline: '叠穿季节，一件搞定。',
    description: '200gsm 中厚长袖，罗纹袖口与平直下摆。一只袖子印花？两只？由你决定。',
    specs: [
      { label: '面料', value: '200gsm 棉质针织' },
      { label: '版型', value: '标准版' },
      { label: '袖口', value: '罗纹' },
    ],
  },
  'prod-premium-tee': {
    name: '高端重磅 T 恤',
    tagline: '一件有分量的 T 恤。',
    description: '300gsm 毛圈棉 T 恤，结构感垂坠与加厚领口。葡萄牙制造，小批量印制。',
    specs: [
      { label: '面料', value: '300gsm 毛圈棉' },
      { label: '产地', value: '葡萄牙制造' },
      { label: '版型', value: '结构感标准版' },
    ],
  },
  'prod-tank': {
    name: '罗纹背心',
    tagline: '夏天最空白的画布。',
    description: '弹力棉罗纹背心，圆领与贴身剪裁。适合叠穿，也适合单穿。',
    specs: [
      { label: '面料', value: '180gsm 罗纹棉' },
      { label: '版型', value: '修身' },
      { label: '护理', value: '冷水机洗' },
    ],
  },
}

const tagCopy: Record<string, string> = {
  bestseller: '畅销',
  organic: '有机',
  unisex: '中性',
  winter: '冬季',
  gift: '礼物',
  everyday: '日常',
  canvas: '帆布',
  home: '家居',
  trending: '流行',
  tech: '科技',
  headwear: '帽饰',
  embroidery: '刺绣',
  women: '女款',
  summer: '夏季',
  soft: '柔软',
  kids: '童装',
  new: '新品',
  layering: '叠穿',
  premium: '高端',
  heavyweight: '重磅',
  essentials: '基础款',
  statement: '个性',
  limited: '限量',
  footwear: '鞋履',
  small: '小件',
}

const optionValueCopy: Record<string, string> = {
  Regular: '标准',
  Oversized: '宽松',
  Sand: '沙色',
  Black: '黑色',
  Olive: '橄榄绿',
  Matte: '哑光',
  Gloss: '亮面',
  Single: '单张',
  'Pack of 4': '4 张装',
  'Pack of 10': '10 张装',
  Standard: '标准',
  Large: '大号',
  '2–3 years': '2–3 岁',
  '4–5 years': '4–5 岁',
  '6–7 years': '6–7 岁',
  '8–10 years': '8–10 岁',
  'iPhone 16': 'iPhone 16',
  'iPhone 16 Pro': 'iPhone 16 Pro',
  'Samsung Galaxy S25': 'Samsung Galaxy S25',
}

const printingCopy: Record<string, { name: string; description: string }> = {
  dtg: {
    name: '直喷印花',
    description: '全彩水性墨水直接渗入面料纤维。',
  },
  embroidery: {
    name: '刺绣',
    description: '最多 8 种线色，柔软背衬，针脚细腻。',
  },
  screen: {
    name: '丝网印刷',
    description: '一至三种专色也能呈现饱满、不透底的覆盖力。',
  },
  uv: {
    name: 'UV 打印',
    description: '鲜艳、耐用的全彩 UV 打印，并覆保护层。',
  },
}

const printingByNameCopy: Record<string, string> = {
  'Direct-to-garment': '直喷印花',
  'Chest embroidery': '胸前刺绣',
  'Screen print': '丝网印刷',
  'UV print': 'UV 打印',
  'Front embroidery': '前幅刺绣',
}

const templateCopy: Record<string, { name: string; description: string }> = {
  'tpl-sunday-club': { name: '周日俱乐部', description: '复古太阳与堆叠标题。' },
  'tpl-good-things': { name: '美好事物', description: '手写字体与一颗小心心。' },
  'tpl-wildflower': { name: '野花', description: '植物气息，适合慢下来的周日。' },
  'tpl-studio-26': { name: '工作室 26', description: '大字、小细节、零废话。' },
  'tpl-bonjour': { name: '你好，巴黎', description: '来自巴黎的一张迷你明信片。' },
  'tpl-cosmic-club': { name: '宇宙俱乐部', description: '月相与午夜字体。' },
  'tpl-mountain-air': { name: '山间空气', description: '为户外而生的干净线条。' },
  'tpl-tiny-human': { name: '小小孩', description: '给家里最小的成员。' },
}

const clipartCopy: Record<string, string> = {
  'clip-star': '五角星',
  'clip-heart': '爱心',
  'clip-lightning': '闪电',
  'clip-smiley': '笑脸',
  'clip-flower': '雏菊',
  'clip-sun': '太阳',
  'clip-moon': '月牙',
  'clip-peace': '和平',
  'clip-arrow': '弧形箭头',
  'clip-crown': '皇冠',
  'clip-sparkle': '闪光',
  'clip-wave': '波浪',
  'clip-skull': '骷髅',
  'clip-eye': '眼睛',
}

/**
 * 把商品接口数据本地化为当前请求语言。
 */
export function localizeProduct(product: Product, locale: Locale): Product {
  const localized = clone(product)
  if (locale !== Locale.Chinese) return localized

  const copy = productCopy[product.id]
  if (copy) {
    localized.name = copy.name
    localized.tagline = copy.tagline
    localized.description = copy.description
    localized.specs = copy.specs
  }
  localized.tags = product.tags.map((tag) => tagCopy[tag] ?? tag)
  localized.options = product.options.map((option) => ({
    ...option,
    values: option.values.map((value) => ({
      ...value,
      label: optionValueCopy[value.label] ?? value.label,
    })),
  }))
  localized.printings = product.printings.map((printing) => ({
    ...printing,
    name: printingCopy[printing.id]?.name ?? printing.name,
    description: printingCopy[printing.id]?.description ?? printing.description,
  }))
  return localized
}

/**
 * 把模板接口数据本地化为当前请求语言。
 */
export function localizeTemplate(template: DesignTemplate, locale: Locale): DesignTemplate {
  const localized = clone(template)
  if (locale !== Locale.Chinese) return localized
  const copy = templateCopy[template.id]
  if (copy) {
    localized.name = copy.name
    localized.description = copy.description
  }
  return localized
}

/**
 * 把素材接口数据本地化为当前请求语言。
 */
export function localizeClipart(clipart: Clipart, locale: Locale): Clipart {
  const localized = clone(clipart)
  if (locale !== Locale.Chinese) return localized
  localized.name = clipartCopy[clipart.id] ?? clipart.name
  return localized
}

/**
 * 兼容旧购物车/订单快照中的英文印花名称。
 */
export function localizePrintingName(name: string, locale: Locale): string {
  return locale === Locale.Chinese ? (printingByNameCopy[name] ?? name) : name
}

import type { GeneratorDef } from './types'

/** 培育谱系：每一种孢灵都是原创设定 */
export const GENERATORS: GeneratorDef[] = [
  {
    id: 'moss',
    name: '微光苔',
    glyph: '苔',
    lore: '在雾气里铺开一层会呼吸的绿。',
    baseCost: 15,
    rate: 0.15,
    tint: 'rgba(126, 255, 214, 0.9)'
  },
  {
    id: 'cap',
    name: '绒伞菇',
    glyph: '菇',
    lore: '伞盖接住星尘，慢慢酿成光。',
    baseCost: 130,
    rate: 1,
    tint: 'rgba(255, 214, 160, 0.9)'
  },
  {
    id: 'vine',
    name: '星脉藤',
    glyph: '藤',
    lore: '脉络里流淌着熄灭前的银河。',
    baseCost: 1400,
    rate: 7,
    tint: 'rgba(160, 200, 255, 0.9)'
  },
  {
    id: 'bell',
    name: '潮汐铃',
    glyph: '铃',
    lore: '潮水经过时，它会轻轻摇响。',
    baseCost: 16000,
    rate: 45,
    tint: 'rgba(120, 236, 255, 0.9)'
  },
  {
    id: 'medusa',
    name: '回响水母',
    glyph: '母',
    lore: '每一次漂浮，都把旧日的回声拉长。',
    baseCost: 220000,
    rate: 300,
    tint: 'rgba(200, 170, 255, 0.9)'
  },
  {
    id: 'coral',
    name: '年轮珊瑚',
    glyph: '珊',
    lore: '时间在它身上结成年轮。',
    baseCost: 3200000,
    rate: 2200,
    tint: 'rgba(255, 170, 210, 0.9)'
  },
  {
    id: 'whale',
    name: '极光鲸',
    glyph: '鲸',
    lore: '穿过穹顶的极光，被它含在口中。',
    baseCost: 55000000,
    rate: 18000,
    tint: 'rgba(140, 255, 230, 0.95)'
  },
  {
    id: 'abyss',
    name: '归墟孢云',
    glyph: '云',
    lore: '万物归寂处，仍有一点微光在发芽。',
    baseCost: 1200000000,
    rate: 150000,
    tint: 'rgba(180, 255, 190, 0.95)'
  }
]

export const COST_GROWTH = 1.15

export const TIDE_INTERVAL = 90 * 1000
export const TIDE_DURATION = 12 * 1000
export const TIDE_MULT = 3
export const FIRST_TIDE_DELAY = 45 * 1000

export const WICK_BASE_COST = 20
export const WICK_COST_GROWTH = 1.55

export const RING_BONUS = 0.1
export const PRESTIGE_THRESHOLD = 1e6

export const OFFLINE_EFFICIENCY = 0.5
export const OFFLINE_CAP_SECONDS = 8 * 3600
export const OFFLINE_MIN_SECONDS = 30

export const SAVE_VERSION = 1

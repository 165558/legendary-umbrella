export interface GeneratorDef {
  id: string
  name: string
  glyph: string
  lore: string
  baseCost: number
  rate: number
  tint: string
}

export interface GameState {
  version: number
  dew: number
  lifetimeDew: number
  rings: number
  wickLevel: number
  gens: number[]
  lastTick: number
  lastSaved: number
  nextTideAt: number
  tideEndsAt: number
  taps: number
  prestiges: number
}

export type BuyAmount = 1 | 10 | 'max'

export type TabKey = 'grow' | 'wick' | 'rebirth'

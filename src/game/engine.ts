import {
  COST_GROWTH,
  FIRST_TIDE_DELAY,
  GENERATORS,
  OFFLINE_CAP_SECONDS,
  OFFLINE_EFFICIENCY,
  OFFLINE_MIN_SECONDS,
  PRESTIGE_THRESHOLD,
  RING_BONUS,
  SAVE_VERSION,
  TIDE_DURATION,
  TIDE_INTERVAL,
  TIDE_MULT,
  WICK_BASE_COST,
  WICK_COST_GROWTH
} from './data'
import type { BuyAmount, GameState } from './types'

export function createInitialState(now: number): GameState {
  return {
    version: SAVE_VERSION,
    dew: 0,
    lifetimeDew: 0,
    rings: 0,
    wickLevel: 0,
    gens: GENERATORS.map(() => 0),
    lastTick: now,
    lastSaved: now,
    nextTideAt: now + FIRST_TIDE_DELAY,
    tideEndsAt: 0,
    taps: 0,
    prestiges: 0
  }
}

export function ringMultiplier(rings: number): number {
  return 1 + rings * RING_BONUS
}

export function isTideActive(state: GameState, now: number): boolean {
  return now < state.tideEndsAt
}

export function tideMultiplier(state: GameState, now: number): number {
  return isTideActive(state, now) ? TIDE_MULT : 1
}

export function baseRate(state: GameState): number {
  let sum = 0
  for (let i = 0; i < GENERATORS.length; i++) {
    sum += GENERATORS[i].rate * (state.gens[i] || 0)
  }
  return sum
}

export function rateOf(state: GameState, now: number): number {
  return baseRate(state) * ringMultiplier(state.rings) * tideMultiplier(state, now)
}

export function tapValueOf(state: GameState, now: number): number {
  const base = 1 + state.wickLevel * 2 + baseRate(state) * 0.02
  return base * ringMultiplier(state.rings) * tideMultiplier(state, now)
}

export function costOf(index: number, owned: number): number {
  return Math.ceil(GENERATORS[index].baseCost * Math.pow(COST_GROWTH, owned))
}

export function bulkCost(index: number, owned: number, count: number): number {
  if (count <= 0) return 0
  const first = GENERATORS[index].baseCost * Math.pow(COST_GROWTH, owned)
  return Math.ceil((first * (Math.pow(COST_GROWTH, count) - 1)) / (COST_GROWTH - 1))
}

export function maxAffordable(index: number, owned: number, dew: number): number {
  if (dew <= 0) return 0
  const first = GENERATORS[index].baseCost * Math.pow(COST_GROWTH, owned)
  const raw = Math.floor(
    Math.log(1 + (dew * (COST_GROWTH - 1)) / first) / Math.log(COST_GROWTH)
  )
  let count = Math.max(0, Math.min(raw, 1000))
  while (count > 0 && bulkCost(index, owned, count) > dew) count -= 1
  while (count < 1000 && bulkCost(index, owned, count + 1) <= dew) count += 1
  return count
}

export interface PurchasePlan {
  count: number
  cost: number
}

export function planPurchase(
  state: GameState,
  index: number,
  amount: BuyAmount
): PurchasePlan | null {
  const owned = state.gens[index] || 0
  const count = amount === 'max' ? maxAffordable(index, owned, state.dew) : amount
  if (count <= 0) return null
  const cost = bulkCost(index, owned, count)
  if (cost > state.dew) return null
  return { count, cost }
}

export function buyGenerator(state: GameState, index: number, amount: BuyAmount): GameState {
  const plan = planPurchase(state, index, amount)
  if (!plan) return state
  const gens = state.gens.slice()
  gens[index] = (gens[index] || 0) + plan.count
  return { ...state, dew: state.dew - plan.cost, gens }
}

export function wickCost(level: number): number {
  return Math.ceil(WICK_BASE_COST * Math.pow(WICK_COST_GROWTH, level))
}

export function upgradeWick(state: GameState): GameState {
  const cost = wickCost(state.wickLevel)
  if (state.dew < cost) return state
  return { ...state, dew: state.dew - cost, wickLevel: state.wickLevel + 1 }
}

export function ringsGain(lifetimeDew: number): number {
  if (lifetimeDew < PRESTIGE_THRESHOLD) return 0
  return Math.floor(Math.pow(lifetimeDew / PRESTIGE_THRESHOLD, 0.55) * 3)
}

export function prestige(state: GameState, now: number): GameState {
  const gain = ringsGain(state.lifetimeDew)
  if (gain <= 0) return state
  return {
    ...state,
    dew: 0,
    lifetimeDew: 0,
    rings: state.rings + gain,
    wickLevel: 0,
    gens: GENERATORS.map(() => 0),
    nextTideAt: now + FIRST_TIDE_DELAY,
    tideEndsAt: 0,
    lastTick: now,
    lastSaved: now,
    prestiges: state.prestiges + 1
  }
}

export interface OfflineSettlement {
  state: GameState
  elapsed: number
  gain: number
}

export function settleOffline(state: GameState, now: number): OfflineSettlement {
  const elapsed = Math.min(
    Math.max((now - state.lastSaved) / 1000, 0),
    OFFLINE_CAP_SECONDS
  )
  const gain = elapsed > OFFLINE_MIN_SECONDS
    ? baseRate(state) * ringMultiplier(state.rings) * elapsed * OFFLINE_EFFICIENCY
    : 0
  let nextTideAt = state.nextTideAt
  if (nextTideAt <= now) {
    const cycles = Math.floor((now - nextTideAt) / TIDE_INTERVAL) + 1
    nextTideAt += cycles * TIDE_INTERVAL
  }
  return {
    elapsed,
    gain,
    state: {
      ...state,
      dew: state.dew + gain,
      lifetimeDew: state.lifetimeDew + gain,
      lastTick: now,
      lastSaved: now,
      nextTideAt,
      tideEndsAt: 0
    }
  }
}

export function advance(state: GameState, now: number): GameState {
  const elapsedMs = now - state.lastTick
  if (elapsedMs <= 0) return { ...state, lastTick: now }
  if (elapsedMs > OFFLINE_MIN_SECONDS * 1000) return settleOffline(state, now).state

  let cursor = state.lastTick
  let nextTideAt = state.nextTideAt
  let tideEndsAt = state.tideEndsAt
  let gain = 0
  const passiveRate = baseRate(state) * ringMultiplier(state.rings)

  while (cursor < now) {
    if (tideEndsAt > 0 && cursor >= tideEndsAt) tideEndsAt = 0
    if (cursor >= nextTideAt) {
      tideEndsAt = nextTideAt + TIDE_DURATION
      nextTideAt += TIDE_INTERVAL
    }

    const active = tideEndsAt > cursor
    const tideBoundary = active ? tideEndsAt : now
    const startBoundary = nextTideAt > cursor ? nextTideAt : now
    const boundary = Math.min(now, tideBoundary, startBoundary)
    const segmentMs = boundary - cursor
    if (segmentMs <= 0) break

    gain += passiveRate * (segmentMs / 1000) * (active ? TIDE_MULT : 1)
    cursor = boundary
  }

  if (tideEndsAt > 0 && now >= tideEndsAt) tideEndsAt = 0
  if (now >= nextTideAt) {
    tideEndsAt = nextTideAt + TIDE_DURATION
    nextTideAt += TIDE_INTERVAL
  }

  return {
    ...state,
    lastTick: now,
    nextTideAt,
    tideEndsAt,
    dew: state.dew + gain,
    lifetimeDew: state.lifetimeDew + gain
  }
}

const UNITS = ['', '万', '亿', '兆', '京', '垓']

export function fmt(value: number): string {
  if (!Number.isFinite(value)) return '∞'
  if (value < 0) return '0'
  if (value < 1000) {
    if (value === 0) return '0'
    if (value < 10) return value.toFixed(1).replace(/\.0$/, '')
    return Math.floor(value).toString()
  }
  let n = value
  let unit = 0
  while (n >= 10000 && unit < UNITS.length - 1) {
    n /= 10000
    unit += 1
  }
  const digits = n >= 100 ? 0 : n >= 10 ? 1 : 2
  const text = n.toFixed(digits)
  const trimmed = text.indexOf('.') >= 0 ? text.replace(/\.?0+$/, '') : text
  return `${trimmed}${UNITS[unit]}`
}

export function fmtDuration(seconds: number): string {
  if (seconds < 60) return `${Math.floor(seconds)} 秒`
  if (seconds < 3600) return `${Math.floor(seconds / 60)} 分钟`
  return `${(seconds / 3600).toFixed(1)} 小时`
}

export function describeRate(state: GameState, now: number): string {
  return `${fmt(rateOf(state, now))} / 秒`
}

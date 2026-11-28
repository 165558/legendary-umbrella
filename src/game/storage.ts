import Taro from '@tarojs/taro'
import { GENERATORS, SAVE_VERSION } from './data'
import { createInitialState } from './engine'
import type { GameState } from './types'

const STORAGE_KEY = 'gleamspore.save.v1'

function num(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

function normalize(raw: unknown): GameState {
  const now = Date.now()
  const base = createInitialState(now)
  if (!raw || typeof raw !== 'object') return base
  const source = raw as Record<string, unknown>
  const rawGens = source.gens
  const gens = Array.isArray(rawGens)
    ? GENERATORS.map((_, i) => Math.floor(num(rawGens[i])))
    : base.gens
  return {
    version: SAVE_VERSION,
    dew: num(source.dew),
    lifetimeDew: num(source.lifetimeDew),
    rings: num(source.rings),
    wickLevel: Math.floor(num(source.wickLevel)),
    gens,
    lastTick: now,
    lastSaved: num(source.lastSaved) || now,
    nextTideAt: num(source.nextTideAt) || base.nextTideAt,
    tideEndsAt: num(source.tideEndsAt),
    taps: Math.floor(num(source.taps)),
    prestiges: Math.floor(num(source.prestiges))
  }
}

export function loadGame(): GameState {
  try {
    const raw = Taro.getStorageSync(STORAGE_KEY)
    if (!raw) return createInitialState(Date.now())
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw
    return normalize(data)
  } catch (err) {
    console.warn('[gleamspore] load failed', err)
    return createInitialState(Date.now())
  }
}

export function saveGame(state: GameState, now = Date.now()): void {
  try {
    Taro.setStorageSync(STORAGE_KEY, JSON.stringify({ ...state, lastSaved: now }))
  } catch (err) {
    console.warn('[gleamspore] save failed', err)
  }
}

export function clearGame(): void {
  try {
    Taro.removeStorageSync(STORAGE_KEY)
  } catch (err) {
    console.warn('[gleamspore] clear failed', err)
  }
}

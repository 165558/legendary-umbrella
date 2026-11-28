import { useEffect, useRef, useState } from 'react'
import Taro, { useDidHide, useDidShow } from '@tarojs/taro'
import { OFFLINE_CAP_SECONDS } from '../game/data'
import {
  advance,
  advanceOffline,
  buyGenerator,
  createInitialState,
  fmt,
  fmtDuration,
  prestige,
  ringsGain,
  tapValueOf,
  upgradeWick
} from '../game/engine'
import { clearGame, loadGame, saveGame } from '../game/storage'
import type { BuyAmount, GameState } from '../game/types'

const TICK_MS = 250
const SAVE_MS = 4000
const OFFLINE_MIN_SECONDS = 30

export function useGame() {
  const [state, setState] = useState<GameState>(() => loadGame())
  const stateRef = useRef(state)
  stateRef.current = state

  const applyState = (updater: (current: GameState) => GameState): GameState => {
    const next = updater(stateRef.current)
    stateRef.current = next
    setState(next)
    return next
  }

  const persist = (render = true) => {
    const now = Date.now()
    const next = { ...advance(stateRef.current, now), lastSaved: now }
    stateRef.current = next
    saveGame(next)
    if (render) setState(next)
  }

  const resume = () => {
    const now = Date.now()
    const previous = stateRef.current
    const elapsed = Math.min(
      Math.max((now - previous.lastSaved) / 1000, 0),
      OFFLINE_CAP_SECONDS
    )
    const next = { ...advanceOffline(previous, now), lastSaved: now }
    const gain = next.dew - previous.dew
    applyState(() => next)
    saveGame(next)

    if (elapsed > OFFLINE_MIN_SECONDS && gain > 0) {
      Taro.showToast({
        title: `离园 ${fmtDuration(elapsed)}，带回 ${fmt(gain)} 光露`,
        icon: 'none',
        duration: 3200
      })
    }
  }

  useDidHide(() => {
    persist()
  })

  useDidShow(() => {
    resume()
  })

  useEffect(() => {
    resume()

    const tickTimer = setInterval(() => {
      applyState((prev) => advance(prev, Date.now()))
    }, TICK_MS)

    const saveTimer = setInterval(() => {
      persist()
    }, SAVE_MS)

    return () => {
      clearInterval(tickTimer)
      clearInterval(saveTimer)
      persist(false)
    }
  }, [])

  const tap = () => {
    applyState((prev) => {
      const gain = tapValueOf(prev, Date.now())
      return {
        ...prev,
        dew: prev.dew + gain,
        lifetimeDew: prev.lifetimeDew + gain,
        taps: prev.taps + 1
      }
    })
  }

  const buy = (index: number, amount: BuyAmount) => {
    applyState((prev) => buyGenerator(prev, index, amount))
  }

  const lightWick = () => {
    applyState((prev) => upgradeWick(prev))
  }

  const rebirth = (): number => {
    const gain = ringsGain(stateRef.current.lifetimeDew)
    if (gain <= 0) return 0
    applyState((prev) => prestige(prev, Date.now()))
    return gain
  }

  const reset = () => {
    clearGame()
    applyState(() => createInitialState(Date.now()))
  }

  return { state, tap, buy, lightWick, rebirth, reset }
}

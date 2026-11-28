import { useEffect, useRef, useState } from 'react'
import Taro from '@tarojs/taro'
import { OFFLINE_CAP_SECONDS, OFFLINE_EFFICIENCY } from '../game/data'
import {
  advance,
  buyGenerator,
  createInitialState,
  fmt,
  fmtDuration,
  prestige,
  rateOf,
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

  const offlineDone = useRef(false)

  useEffect(() => {
    const now = Date.now()
    if (!offlineDone.current) {
      offlineDone.current = true
      const loaded = stateRef.current
      const elapsed = Math.min(
        Math.max((now - loaded.lastSaved) / 1000, 0),
        OFFLINE_CAP_SECONDS
      )
      if (elapsed > OFFLINE_MIN_SECONDS) {
        const gain = rateOf(loaded, now) * elapsed * OFFLINE_EFFICIENCY
        if (gain > 0) {
          setState((prev) => ({
            ...prev,
            dew: prev.dew + gain,
            lifetimeDew: prev.lifetimeDew + gain
          }))
          Taro.showToast({
            title: `离园 ${fmtDuration(elapsed)}，带回 ${fmt(gain)} 光露`,
            icon: 'none',
            duration: 3200
          })
        }
      }
    }

    const tickTimer = setInterval(() => {
      setState((prev) => advance(prev, Date.now()))
    }, TICK_MS)

    const saveTimer = setInterval(() => {
      saveGame(stateRef.current)
    }, SAVE_MS)

    return () => {
      clearInterval(tickTimer)
      clearInterval(saveTimer)
      saveGame(stateRef.current)
    }
  }, [])

  const tap = () => {
    setState((prev) => {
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
    setState((prev) => buyGenerator(prev, index, amount))
  }

  const lightWick = () => {
    setState((prev) => upgradeWick(prev))
  }

  const rebirth = (): number => {
    const gain = ringsGain(stateRef.current.lifetimeDew)
    if (gain <= 0) return 0
    setState((prev) => prestige(prev, Date.now()))
    return gain
  }

  const reset = () => {
    clearGame()
    setState(createInitialState(Date.now()))
  }

  return { state, tap, buy, lightWick, rebirth, reset }
}

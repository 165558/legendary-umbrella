import { useCallback, useEffect, useRef, useState } from 'react'
import Taro, { useDidHide, useDidShow } from '@tarojs/taro'
import {
  advance,
  buyGenerator,
  createInitialState,
  fmt,
  fmtDuration,
  prestige,
  ringsGain,
  settleOffline,
  tapValueOf,
  upgradeWick
} from '../game/engine'
import { clearGame, loadGame, saveGame } from '../game/storage'
import type { BuyAmount, GameState } from '../game/types'

const TICK_MS = 250
const SAVE_MS = 4000

export function useGame() {
  const [state, setState] = useState<GameState>(() => loadGame())
  const stateRef = useRef(state)
  const activeRef = useRef(true)
  const resumedAtRef = useRef(0)
  stateRef.current = state

  const resume = useCallback(() => {
    const now = Date.now()
    if (now - resumedAtRef.current < 500) return
    resumedAtRef.current = now
    activeRef.current = true

    const settlement = settleOffline(stateRef.current, now)
    stateRef.current = settlement.state
    setState(settlement.state)
    saveGame(settlement.state, now)

    if (settlement.gain > 0) {
      Taro.showToast({
        title: `离园 ${fmtDuration(settlement.elapsed)}，带回 ${fmt(settlement.gain)} 光露`,
        icon: 'none',
        duration: 3200
      })
    }
  }, [])

  const hide = useCallback(() => {
    activeRef.current = false
    resumedAtRef.current = 0
    const now = Date.now()
    const current = advance(stateRef.current, now)
    const saved = { ...current, lastSaved: now }
    stateRef.current = saved
    setState(saved)
    saveGame(saved, now)
  }, [])

  useDidShow(resume)
  useDidHide(hide)

  useEffect(() => {
    resume()

    const tickTimer = setInterval(() => {
      if (activeRef.current) setState((prev) => advance(prev, Date.now()))
    }, TICK_MS)

    const saveTimer = setInterval(() => {
      if (!activeRef.current) return
      const now = Date.now()
      const saved = { ...stateRef.current, lastSaved: now }
      stateRef.current = saved
      saveGame(saved, now)
      setState(saved)
    }, SAVE_MS)

    return () => {
      clearInterval(tickTimer)
      clearInterval(saveTimer)
      const now = Date.now()
      saveGame({ ...stateRef.current, lastSaved: now }, now)
    }
  }, [resume])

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

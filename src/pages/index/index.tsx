import { useEffect, useRef, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useGame } from '../../hooks/useGame'
import { GENERATORS, PRESTIGE_THRESHOLD, TIDE_DURATION, TIDE_MULT, WICK_COST_GROWTH, WICK_BASE_COST } from '../../game/data'
import {
  baseRate,
  bulkCost,
  fmt,
  isTideActive,
  planPurchase,
  rateOf,
  ringMultiplier,
  ringsGain,
  tideMultiplier,
  tapValueOf
} from '../../game/engine'
import type { BuyAmount, TabKey } from '../../game/types'
import './index.scss'

interface FloatText {
  id: number
  value: number
  left: number
  top: number
}

const SPORES = [
  { top: 20, left: 26, size: 16, delay: 0, duration: 7, color: 'rgba(150, 255, 226, 0.95)' },
  { top: 34, left: 64, size: 10, delay: 1.2, duration: 8, color: 'rgba(255, 224, 173, 0.9)' },
  { top: 52, left: 18, size: 12, delay: 2.4, duration: 6.5, color: 'rgba(167, 214, 255, 0.9)' },
  { top: 66, left: 70, size: 18, delay: 0.6, duration: 9, color: 'rgba(198, 172, 255, 0.85)' },
  { top: 76, left: 38, size: 9, delay: 3.1, duration: 7.5, color: 'rgba(150, 255, 226, 0.8)' },
  { top: 14, left: 56, size: 8, delay: 4.2, duration: 6, color: 'rgba(255, 255, 255, 0.85)' },
  { top: 44, left: 46, size: 14, delay: 2, duration: 8.5, color: 'rgba(140, 240, 255, 0.85)' },
  { top: 60, left: 84, size: 7, delay: 1.7, duration: 7, color: 'rgba(255, 244, 214, 0.85)' },
  { top: 28, left: 10, size: 11, delay: 3.6, duration: 9.5, color: 'rgba(197, 255, 240, 0.8)' },
  { top: 82, left: 60, size: 15, delay: 0.9, duration: 8, color: 'rgba(178, 199, 255, 0.8)' },
  { top: 70, left: 12, size: 8, delay: 2.8, duration: 6.8, color: 'rgba(255, 217, 240, 0.8)' },
  { top: 40, left: 78, size: 12, delay: 4.8, duration: 7.6, color: 'rgba(160, 255, 220, 0.85)' }
]

const ECO_POSITIONS = [
  { top: 19, left: 30 },
  { top: 18, left: 68 },
  { top: 36, left: 13 },
  { top: 35, left: 86 },
  { top: 68, left: 14 },
  { top: 69, left: 84 },
  { top: 82, left: 31 },
  { top: 81, left: 67 }
]

const TABS: Array<{ key: TabKey; label: string; sub: string }> = [
  { key: 'grow', label: '培育', sub: '孢灵' },
  { key: 'wick', label: '灯芯', sub: '轻触' },
  { key: 'rebirth', label: '落日', sub: '重生' }
]

export default function Index() {
  const { state, tap, buy, lightWick, rebirth, reset } = useGame()
  const [tab, setTab] = useState<TabKey>('grow')
  const [amount, setAmount] = useState<BuyAmount>(1)
  const [floats, setFloats] = useState<FloatText[]>([])
  const [tapKey, setTapKey] = useState(0)
  const floatId = useRef(0)
  const floatTimers = useRef(new Set<ReturnType<typeof setTimeout>>())

  useEffect(() => () => {
    floatTimers.current.forEach((timer) => clearTimeout(timer))
    floatTimers.current.clear()
  }, [])

  const now = Date.now()
  const tideActive = isTideActive(state, now)
  const tideMult = tideMultiplier(state, now)
  const ringMult = ringMultiplier(state.rings)
  const currentRate = rateOf(state, now)
  const tapNow = tapValueOf(state, now)
  const tideCountdown = Math.max(0, Math.ceil((state.nextTideAt - now) / 1000))
  const wickPrice = Math.ceil(WICK_BASE_COST * Math.pow(WICK_COST_GROWTH, state.wickLevel))
  const canLightWick = state.dew >= wickPrice
  const gainPreview = ringsGain(state.lifetimeDew)
  const canRebirth = gainPreview > 0
  const progress = Math.min(100, (state.lifetimeDew / PRESTIGE_THRESHOLD) * 100)
  const firstRate = baseRate(state)
  const tideRemaining = tideActive ? Math.max(0, Math.ceil((state.tideEndsAt - now) / 1000)) : 0
  const tideProgress = tideActive ? Math.max(0, Math.min(100, (tideRemaining * 1000 / TIDE_DURATION) * 100)) : 0
  let domeHint = '轻触穹顶 · 收集光露'
  if (state.taps === 0) domeHint = '轻触穹顶 · 唤醒第一滴光露'
  else if (firstRate === 0 && planPurchase(state, 0, 1)) domeHint = '微光苔已就绪 · 点击下方培育'
  else if (firstRate === 0) domeHint = '继续轻触 · 15 光露可培育微光苔'
  else if (state.wickLevel === 0 && canLightWick) domeHint = '灯芯已可拨亮 · 提升轻触收获'
  else if (tideActive) domeHint = `潮汐正盛 · 全部产出 ×${TIDE_MULT}`

  const handleTap = () => {
    const value = tapValueOf(state, Date.now())
    tap()
    setTapKey((k) => k + 1)
    const id = floatId.current + 1
    floatId.current = id
    const item: FloatText = {
      id,
      value,
      left: 34 + Math.random() * 26,
      top: 34 + Math.random() * 16
    }
    setFloats((prev) => [...prev.slice(-5), item])
    const timer = setTimeout(() => {
      setFloats((prev) => prev.filter((f) => f.id !== id))
      floatTimers.current.delete(timer)
    }, 900)
    floatTimers.current.add(timer)
  }

  const handleBuy = (index: number) => {
    const plan = planPurchase(state, index, amount)
    if (!plan) return
    buy(index, amount)
  }

  const handleWick = () => {
    if (!canLightWick) return
    lightWick()
  }

  const handleRebirth = () => {
    if (!canRebirth) return
    Taro.showModal({
      title: '落日重生',
      content: `将获得 ${gainPreview} 枚年轮。本园光露、孢灵与灯芯都会归零，年轮永久保留。`,
      confirmText: '重生',
      cancelText: '再等等',
      success: (res) => {
        if (!res.confirm) return
        const got = rebirth()
        if (got > 0) {
          Taro.showToast({ title: `年轮 +${got}`, icon: 'none' })
        }
      }
    })
  }

  const handleReset = () => {
    Taro.showModal({
      title: '抹去这一园',
      content: '会清空全部存档，包括年轮与重生次数，且无法恢复。',
      confirmText: '继续',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) reset()
      }
    })
  }

  const buyCostFor = (index: number) => {
    const owned = state.gens[index] || 0
    const plan = planPurchase(state, index, amount)
    if (plan) return plan.cost
    return bulkCost(index, owned, amount === 'max' ? 1 : amount)
  }

  return (
    <View className={`page ${process.env.TARO_ENV === 'tt' ? 'page--tt' : ''}`}>
      <View className='sky'>
        <View className='starLayer starA' />
        <View className='starLayer starB' />
      </View>

      <View className='topbar'>
        <View className='brandBlock'>
          <Text className='brand'>拾光孢园</Text>
          <Text className='brandSub'>GLEAMSPORE CONSERVATORY</Text>
        </View>
        <View className='resetBtn' onClick={handleReset}>
          <Text className='resetTxt'>重置</Text>
        </View>
      </View>

      <View className='tideRow'>
        <View className={`tideChip ${tideActive ? 'tideOn' : ''}`}>
          <Text className='tideDot'>·</Text>
          <Text className='tideTxt'>
            {tideActive
              ? `潮汐涌动 · ×${TIDE_MULT} · ${tideRemaining}s`
              : `距下次潮汐 ${tideCountdown}s`}
          </Text>
        </View>
        {tideActive && (
          <View className='tideTrack'>
            <View className='tideProgress' style={{ width: `${tideProgress}%` }} />
          </View>
        )}
      </View>

      <View className='domeZone'>
        <View className='domeAura' />
        <View className={`dome ${tideActive ? 'domeTide' : ''}`} onClick={handleTap}>
          <View className='domeSheen' />
          <View className='domeCore' />
          {SPORES.map((spore, i) => (
            <View
              key={i}
              className='spore'
              style={{
                top: `${spore.top}%`,
                left: `${spore.left}%`,
                width: `${spore.size}px`,
                height: `${spore.size}px`,
                background: spore.color,
                animationDelay: `${spore.delay}s`,
                animationDuration: `${spore.duration}s`
              }}
            />
          ))}
          {GENERATORS.map((gen, index) => {
            if (!state.gens[index]) return null
            const position = ECO_POSITIONS[index]
            return (
              <View
                key={gen.id}
                className='ecoNode'
                style={{
                  top: `${position.top}%`,
                  left: `${position.left}%`,
                  color: gen.tint,
                  borderColor: gen.tint,
                  animationDelay: `${index * -0.7}s`
                }}
              >
                <Text className='ecoGlyph'>{gen.glyph}</Text>
              </View>
            )
          })}
          <View className='readout'>
            <Text className='dewLabel'>光露</Text>
            <Text className='dewValue'>{fmt(state.dew)}</Text>
            <Text className='dewRate'>每秒 +{fmt(currentRate)}</Text>
          </View>
          <View className='tapPulse' key={tapKey} />
        </View>
        {floats.map((f) => (
          <Text
            key={f.id}
            className='tapFloat'
            style={{ left: `${f.left}%`, top: `${f.top}%` }}
          >
            +{fmt(f.value)}
          </Text>
        ))}
        <Text className='domeHint'>{domeHint}</Text>
      </View>

      <View className='statStrip'>
        <View className='statCell'>
          <Text className='statValue'>{state.rings}</Text>
          <Text className='statName'>年轮</Text>
        </View>
        <View className='statDivider' />
        <View className='statCell'>
          <Text className='statValue'>×{ringMult.toFixed(1)}</Text>
          <Text className='statName'>年轮加成</Text>
        </View>
        <View className='statDivider' />
        <View className='statCell'>
          <Text className='statValue'>+{fmt(tapNow)}</Text>
          <Text className='statName'>单次轻触</Text>
        </View>
      </View>

      <View className='tabBar'>
        {TABS.map((item) => (
          <View
            key={item.key}
            className={`tabItem ${tab === item.key ? 'tabActive' : ''}`}
            onClick={() => setTab(item.key)}
          >
            <Text className='tabLabel'>{item.label}</Text>
            <Text className='tabSub'>{item.sub}</Text>
          </View>
        ))}
      </View>

      {tab === 'grow' && (
        <View className='panel'>
          <View className='buyRow'>
            <Text className='buyHint'>培育数量</Text>
            <View className='buyOptions'>
              {[1, 10, 'max'].map((opt) => (
                <View
                  key={String(opt)}
                  className={`buyOption ${amount === opt ? 'buyActive' : ''}`}
                  onClick={() => setAmount(opt as BuyAmount)}
                >
                  <Text className='buyOptionTxt'>{opt === 'max' ? '最大' : `×${opt}`}</Text>
                </View>
              ))}
            </View>
          </View>

          {GENERATORS.map((gen, index) => {
            const owned = state.gens[index] || 0
            const plan = planPurchase(state, index, amount)
            const cost = buyCostFor(index)
            const perSecond = gen.rate * ringMult * tideMult
            return (
              <View
                key={gen.id}
                className={`genRow ${plan ? 'genReady' : 'genDisabled'}`}
                onClick={() => handleBuy(index)}
              >
                <View className='glyphWrap' style={{ borderColor: gen.tint }}>
                  <Text className='glyph' style={{ color: gen.tint }}>
                    {gen.glyph}
                  </Text>
                </View>
                <View className='genBody'>
                  <View className='genHead'>
                    <Text className='genName'>{gen.name}</Text>
                    <Text className='genCount'>×{owned}</Text>
                  </View>
                  <Text className='genLore'>{gen.lore}</Text>
                  <Text className='genRate'>每株 +{fmt(perSecond)} / 秒</Text>
                </View>
                <View className={`genAction ${plan ? 'actionReady' : ''}`}>
                  <Text className='actionTop'>
                    {amount === 'max' ? (plan ? `×${plan.count}` : '最大') : `×${amount}`}
                  </Text>
                  <Text className='actionPrice'>{fmt(cost)}</Text>
                </View>
              </View>
            )
          })}

          <Text className='panelNote'>
            离园后孢园仍会缓慢生长，回来可领取一半的夜间光露。
          </Text>
        </View>
      )}

      {tab === 'wick' && (
        <View className='panel'>
          <View className='card'>
            <View className='cardHead'>
              <Text className='cardTitle'>灯芯</Text>
              <Text className='cardTag'>Lv.{state.wickLevel}</Text>
            </View>
            <Text className='cardDesc'>
              灯芯是守灯人的第二颗心。拨得越亮，轻触穹顶时收集到的光露越多。
            </Text>
            <View className='kvRow'>
              <Text className='kvKey'>当前轻触收获</Text>
              <Text className='kvVal'>+{fmt(tapNow)}</Text>
            </View>
            <View className='kvRow'>
              <Text className='kvKey'>下一级轻触收获</Text>
              <Text className='kvVal'>+{fmt((1 + (state.wickLevel + 1) * 2 + firstRate * 0.02) * ringMult * tideMult)}</Text>
            </View>
            <View
              className={`bigBtn ${canLightWick ? 'bigBtnOn' : 'bigBtnDisabled'}`}
              onClick={handleWick}
            >
              <Text className='bigBtnTxt'>拨亮灯芯</Text>
              <Text className='bigBtnCost'>{fmt(wickPrice)} 光露</Text>
            </View>
          </View>
          <Text className='panelNote'>
            已轻触 {state.taps} 次。灯芯的暖意也会随着年轮一同变亮。
          </Text>
        </View>
      )}

      {tab === 'rebirth' && (
        <View className='panel'>
          <View className='card'>
            <View className='cardHead'>
              <Text className='cardTitle'>落日重生</Text>
              <Text className='cardTag'>第 {state.prestiges + 1} 轮</Text>
            </View>
            <Text className='cardDesc'>
              把这一园的微光交还给夜色，换来更亮的年轮。每一次落日，都是下一次发芽的养分。
            </Text>
            <View className='ringPreview'>
              <Text className='ringNum'>+{gainPreview}</Text>
              <Text className='ringUnit'>年轮</Text>
              <Text className='ringBonus'>永久 +{(gainPreview * 10).toFixed(0)}% 全部产出</Text>
            </View>
            <View className='progressTrack'>
              <View className='progressFill' style={{ width: `${progress}%` }} />
            </View>
            <View className='kvRow'>
              <Text className='kvKey'>本轮累计光露</Text>
              <Text className='kvVal'>{fmt(state.lifetimeDew)}</Text>
            </View>
            <View className='kvRow'>
              <Text className='kvKey'>重生所需</Text>
              <Text className='kvVal'>{fmt(PRESTIGE_THRESHOLD)}</Text>
            </View>
            <View className='kvRow'>
              <Text className='kvKey'>当前拥有年轮</Text>
              <Text className='kvVal'>{state.rings} · ×{ringMult.toFixed(1)}</Text>
            </View>
            <View
              className={`bigBtn ${canRebirth ? 'bigBtnOn' : 'bigBtnDisabled'}`}
              onClick={handleRebirth}
            >
              <Text className='bigBtnTxt'>{canRebirth ? '迎接落日' : '微光尚浅'}</Text>
              <Text className='bigBtnCost'>
                {canRebirth ? `获得 ${gainPreview} 年轮` : `还需 ${fmt(Math.max(0, PRESTIGE_THRESHOLD - state.lifetimeDew))}`}
              </Text>
            </View>
          </View>
          <Text className='panelNote'>重生会重置光露、孢灵与灯芯，年轮永久保留。</Text>
        </View>
      )}

      <View className='footer'>
        <Text className='footerLine'>一园微光，与你同眠</Text>
        <Text className='footerSub'>原创放置养成 · GLEAMSPORE</Text>
      </View>
    </View>
  )
}

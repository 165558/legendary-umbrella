import Taro from '@tarojs/taro'

/**
 * 抖音平台能力封装。
 * 仅在 tt 端调用原生能力，其余端优雅降级（toast 提示），保证多端代码同构。
 */

export const isTt = process.env.TARO_ENV === 'tt'

/**
 * 激励视频广告位 ID。
 * 请到抖音开发者后台 → 流量主 → 激励视频 申请后替换此处。
 * 未配置时点击会提示，不会崩溃。
 */
export const TT_REWARDED_AD_UNIT_ID = 'YOUR_AD_UNIT_ID_HERE'

/** 开启页面右上角分享菜单（抖音端） */
export function setupShareMenu(): void {
  if (!isTt) return
  try {
    Taro.showShareMenu({
      withShareTicket: true,
      // 抖音支持分享到对话和朋友圈
      menus: ['shareAppMessage', 'shareTimeline']
    } as Taro.showShareMenu.Option)
  } catch (err) {
    console.warn('[gleamspore] showShareMenu failed', err)
  }
}

/** 主动拉起分享（抖音端分享按钮触发） */
export function shareGame(): void {
  if (!isTt) {
    Taro.showToast({ title: '分享仅抖音端可用', icon: 'none' })
    return
  }
  try {
    Taro.shareAppMessage({
      title: '拾光孢园 · 一园微光，与你同眠',
      path: '/pages/index/index'
    })
  } catch (err) {
    Taro.showToast({ title: '分享失败', icon: 'none' })
  }
}

/** 展示激励视频广告，用户完整看完返回 true，否则 false */
export function showRewardedAd(): Promise<boolean> {
  return new Promise((resolve) => {
    if (!isTt) {
      Taro.showToast({ title: '广告奖励仅抖音端可用', icon: 'none' })
      resolve(false)
      return
    }
    if (TT_REWARDED_AD_UNIT_ID === 'YOUR_AD_UNIT_ID_HERE') {
      Taro.showModal({
        title: '尚未配置广告位',
        content:
          '请在 src/game/tt.ts 中填入抖音激励视频广告位 ID（TT_REWARDED_AD_UNIT_ID），即可启用看广告领光露。',
        showCancel: false
      })
      resolve(false)
      return
    }
    try {
      const ad = Taro.createRewardedVideoAd({ adUnitId: TT_REWARDED_AD_UNIT_ID })
      let settled = false
      const finish = (value: boolean) => {
        if (settled) return
        settled = true
        try {
          ad.offClose(handleClose)
          ad.offError(handleError)
        } catch {
          /* noop */
        }
        resolve(value)
      }
      const handleClose = (res: { isEnded?: boolean } | undefined) => {
        finish(!!(res && res.isEnded))
      }
      const handleError = () => {
        Taro.showToast({ title: '广告加载失败，请稍后再试', icon: 'none' })
        finish(false)
      }
      ad.onClose(handleClose)
      ad.onError(handleError)
      ad.load()
        .then(() => ad.show())
        .catch(() => {
          // 若广告已展示或加载失败，由 onClose / onError 收尾
        })
    } catch (err) {
      Taro.showToast({ title: '广告暂不可用', icon: 'none' })
      resolve(false)
    }
  })
}

// 抖音小程序 navigationStyle: 'custom' 需申请「页面结构自定义能力」，
// 未开通会阻止上传，故 tt 端使用默认导航栏；微信 / H5 保持沉浸式自定义导航。
const isTt = process.env.TARO_ENV === 'tt'

export default defineAppConfig({
  pages: ['pages/index/index'],
  window: {
    backgroundColor: '#030b10',
    backgroundTextStyle: 'dark',
    navigationStyle: isTt ? 'default' : 'custom',
    navigationBarTitleText: '拾光孢园',
    navigationBarBackgroundColor: '#071b22',
    navigationBarTextStyle: 'white'
  }
})

export default defineAppConfig({
  pages: ['pages/index/index'],
  window: {
    backgroundColor: '#030b10',
    backgroundTextStyle: 'dark',
    navigationStyle: process.env.TARO_ENV === 'tt' ? 'default' : 'custom',
    navigationBarTitleText: '拾光孢园',
    navigationBarBackgroundColor: '#071b22',
    navigationBarTextStyle: 'white'
  }
})

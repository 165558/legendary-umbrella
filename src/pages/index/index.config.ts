export default definePageConfig({
  navigationStyle: process.env.TARO_ENV === 'tt' ? 'default' : 'custom',
  backgroundColor: '#030b10',
  disableScroll: false
})

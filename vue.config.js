var date = new Date()

process.env.VUE_APP_VERSION = require('./package.json').version
process.env.VUE_APP_BUILD_DATE = date.getDate() + ' ' + date.toLocaleString('en-US', { month: 'short' }).toLowerCase()
// only pass the optional settings when they hold a value,
// otherwise webpack bakes the string "undefined" into the bundle
if (process.env.PROXY_URL) process.env.VUE_APP_PROXY_URL = process.env.PROXY_URL
if (process.env.API_URL) process.env.VUE_APP_API_URL = process.env.API_URL
if (process.env.API_SUPPORTED_PAIRS) process.env.VUE_APP_API_SUPPORTED_PAIRS = process.env.API_SUPPORTED_PAIRS

module.exports = {
  // relative paths so the same build works from any folder, port or static host
  publicPath: './',
  devServer: {
    hot: true,
    inline: true,
    historyApiFallback: true
  },
  css: {
    loaderOptions: {
      sass: {
        prependData: `@import "@/assets/sass/variables.scss";`
      }
    }
  },
  pwa: {
    name: 'SignificantTrades',
    themeColor: '#43a047',
    msTileColor: '#43a047'
  }
}

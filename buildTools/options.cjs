/** @type {{ runEnv: 'development' | 'production', browser: 'chrome' | 'edge' | 'firefox', buildMode: 'pack' | 'devup'}} */
const options = {}

process.argv.forEach(function (value, index) {
  if (index >= 2) {
    const [key, val] = value.replace(/^--/, '').split('=')
    options[key] = val || true
    if (options[key] === 'true') {
      options[key] = true
    }
    if (options[key] === 'false') {
      options[key] = false
    }
  }
})

if (!options.browser) {
  options.browser = 'chrome'
}

if (options.runEnv === 'dev') {
  options.runEnv = 'development'
}
if (options.runEnv === 'prod') {
  options.runEnv = 'production'
}

// 控制使用测试环境还是生产环境的配置
if (!options.runEnv) {
  options.runEnv = 'production'
}

// --mode 和 --env 为 webpack 内置参数，不能使用。因此这里使用 --buildMode 和 --runEnv
// 控制编译模式为开发模式还是打包模式
if (!options.buildMode) {
  options.buildMode = 'pack'
}

module.exports = {
  options,
}

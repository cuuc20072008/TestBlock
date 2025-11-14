const { options } = require('./options.cjs')
const { runDevServer } = require('./devServer.cjs')
const { runBuild } = require('./build.cjs')

const main = () => {
  if (options.buildMode === 'devup') {
    runDevServer()
  } else {
    runBuild()
  }
}

main()

const chokidar = require('chokidar')
const path = require('path')
const { debounce } = require('lodash')
const http = require('http')
const WebSocket = require('ws')
const color = require('cli-color')
const { runBuild } = require('./build.cjs')
const { options } = require('./options.cjs')

const root = path.resolve(__dirname, '../src')

/**
 * @type {WebSocket | null}
 */
let bgClient = null

const doBuild = async () => {
  const now = Date.now()
  try {
    console.log(color.white(`Start building ...`))
    await runBuild()
    console.log(color.white(`Build finished in ${Date.now() - now}ms`))
    if (bgClient) {
      if (!options.disableAutoReload) {
        console.log(color.white('send reload message to background...'))
        bgClient.send('reload')
      }
    }
  } catch (error) {
    console.log(color.red(error))
  }
}

const handleFileChange = debounce(async (path) => {
  console.log(color.white(`File ${path} has been changed`))
  doBuild()
}, 100)

const createFileWatcher = () => {
  // 监听 src 目录下 ts 、less 、tsx 文件的变化
  const watcher = chokidar.watch(
    [
      path.resolve(root, '**/*.ts'),
      path.resolve(root, '**/*.tsx'),
      path.resolve(root, '**/*.less'),
    ],
    {
      persistent: true,
    }
  )

  console.log(color.green(`Start watching files ...`))

  // 监听文件变化
  watcher.on('change', (path) => {
    // get path relative to root
    handleFileChange(path.replace(root, '/src'))
  })

  doBuild()
}

const createServer = () => {
  const server = http.createServer()
  const wss = new WebSocket.Server({ server })

  wss.on('connection', function connection(ws) {
    console.log('background connected')
    if (bgClient) {
      bgClient.close()
    }
    bgClient = ws
  })

  server.listen(8088, () => {
    console.log(color.green('Dev server started on http://localhost:8088'))
  })
}

const runDevServer = async () => {
  createFileWatcher()
  createServer()
}

module.exports = {
  runDevServer,
}

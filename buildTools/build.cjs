const path = require('path')
const fse = require('fs-extra')
const esbuild = require('esbuild')
const postCssPlugin = require('esbuild-style-plugin')
const { options } = require('./options.cjs')
const lodash = require('lodash')

const root = path.resolve(__dirname, '../src')
const outDir = path.resolve(root, '../dist')

const { theme } = require('antd')
const { getDesignToken } = theme
const defaultThemeTokenConfig = {
  colorPrimary: '#832fff',
  colorPrimaryHover: '#772AE9',
  colorText: '#333333',
}
const lenovoThemeTokenConfig = {
  colorPrimary: '#6165F7',
  colorPrimaryHover: '#595DE3',
  colorText: '#333333',
}

const copyStatic = () => {
  return new Promise((resolve) => {
    const exec = require('child_process').exec
    const copyStaticCmdStr = 'yarn run copy-static'
    const copyLocalesCmdStr = (() => {
      if (options.isCn) {
        return ''
      }
      return 'yarn run copy-locales'
    })()
    const cmdStr = [copyStaticCmdStr, copyLocalesCmdStr].filter((v) => !!v).join(' && ')
    exec(cmdStr, () => {
      resolve()
    })
  })
}

const getRawManifestJson = () => {
  const manifestPath = '../manifest.json'
  const manifest = JSON.parse(JSON.stringify(require(manifestPath)))
  const EXTERNALLY_CONNECTABLE = {
    development: [
    ],
    production: [],
  }
  manifest.externally_connectable = { matches: EXTERNALLY_CONNECTABLE[options.runEnv] }
  let namePrefix = ''
  if (options.buildMode === 'devup') {
    if (options.runEnv === 'development') {
      namePrefix = '[DEV_DEVUP] '
    } else {
      namePrefix = '[PROD_DEVUP] '
    }
  } else {
    if (options.runEnv === 'development') {
      namePrefix = '[DEV_PACK] '
    }
  }
  manifest.name = namePrefix ? `${namePrefix} ${manifest.name}` : manifest.name
  let logoPath = 'static/logo/logo.png'
  manifest.icons = {
    16: logoPath,
    32: logoPath,
    48: logoPath,
    128: logoPath,
  }
  manifest.action.default_icon = {
    16: logoPath,
    32: logoPath,
    48: logoPath,
    128: logoPath,
  }
  return manifest
}

const forEdgeManifest = (rawManifest) => {
  const edgeManifest = lodash.cloneDeep(rawManifest)
  delete edgeManifest.side_panel
  return {
    ...edgeManifest,
    permissions: rawManifest.permissions.filter((p) => p !== 'sidePanel'),
  }
}

const forFirefoxManifest = (rawManifest) => {
  const firefoxManifest = lodash.cloneDeep(rawManifest)
  firefoxManifest.manifest_version = 2
  /** Firefox 中 options_page 被废弃，应采用 options_ui。 see: https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/options_page*/
  const optionsPage = firefoxManifest.options_page
  firefoxManifest.options_ui = { page: optionsPage, browser_style: false, open_in_tab: true }
  delete firefoxManifest.options_page
  /** Firefox 中的 permissions 声明中未找到 tts。see: https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/permissions */
  const newPermissions = firefoxManifest.permissions.filter((p) => p !== 'tts')
  //NOTE: 这个 permissions 中的 <all_urls> 不能去掉，如果去掉则会导致 background.js 中的请求出现问题
  firefoxManifest.permissions = ['<all_urls>', ...newPermissions]
  /** Firefox 不支持在 background 中声明 service_worker 。see: https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/background */
  const backgroundJs = firefoxManifest.background.service_worker
  firefoxManifest.background = { scripts: [backgroundJs] }
  /** Firefox manifest 没有 update_url 的 key，需要重新改到 browser_specific_settings 。see: https://developer.mozilla.org/zh-CN/docs/Mozilla/Add-ons/WebExtensions/manifest.json/browser_specific_settings */
  // const updateUrl = firefoxManifest.update_url
  delete firefoxManifest.update_url
  const browserSpecificSettings = {
    gecko: {
      //   // id 后续可能需要修改
      // id: 'chaddavidtv@gmail.com',
      // update_url: updateUrl,
      strict_min_version: '91.1.0',
    },
  }
  firefoxManifest.browser_specific_settings = browserSpecificSettings
  // const manifestExternallyConnectable = manifest.externally_connectable
  // manifest.externally_connectable = {
  //   ...manifestExternallyConnectable,
  //   ids: ['*'],
  // }
  // Firefox 这里暂时不指定外部通信的限制
  delete firefoxManifest.externally_connectable
  firefoxManifest.content_scripts.forEach((script) => {
    if (script.js[0] === 'content.js') {
      script.all_frames = true
    }
  })
  firefoxManifest.content_scripts.push({
    css: ['content.css'],
    matches: ['<all_urls>'],
    all_frames: true,
    run_at: 'document_start',
  })
  // NOTE: v2 写法
  firefoxManifest.content_security_policy =
    "script-src 'self'; object-src 'self';img-src * data:;style-src 'unsafe-inline';"
  // NOTE: v2 写法
  firefoxManifest.web_accessible_resources = firefoxManifest.web_accessible_resources.map((res) => {
    return res.resources[0]
  })
  // NOTE: v2 写法
  const action = firefoxManifest.action
  firefoxManifest.browser_action = {
    default_icon: action.default_icon,
    default_title: firefoxManifest.name,
    default_popup: action.default_popup,
  }
  delete firefoxManifest.action
  // NOTE: v2写法
  delete firefoxManifest.host_permissions
  return firefoxManifest
}

const genManifest = () => {
  let manifest = getRawManifestJson()
  if (options.browser === 'edge') {
    manifest = forEdgeManifest(manifest)
  }
  if (options.browser === 'firefox') {
    manifest = forFirefoxManifest(manifest)
  }

  const manifestPath = path.resolve(outDir, 'manifest.json')
  fse.outputFileSync(manifestPath, JSON.stringify(manifest), () => {
    resolve()
  })
}

const runEsbuild = async () => {
  const allEntries = fse.readdirSync(path.resolve(root, './entries'))
  const finallyEntries = allEntries.filter((item) => {
    // if start width black list, remove it
    return !item.startsWith('_')
  })
  const entryPoints = finallyEntries.map((item) => {
    return path.resolve(root, `./entries/${item}`)
  })

  const targetEnvPath = (() => {
    if (options.runEnv === 'development') {
      return path.resolve(__dirname, './envs/env.dev.cjs')
    }
    return path.resolve(__dirname, './envs/env.prod.cjs')
  })()

  const tempEnvPath = targetEnvPath.replace(/.cjs$/, '.temp.cjs')

  fse.writeFileSync(
    tempEnvPath,
    fse
      .readFileSync(targetEnvPath, 'utf-8')
      .replace(/\$browser\$/g, options.browser)
      .replace(/\$buildMode\$/g, options.buildMode)
  )

  // 当 options.dev 为 false 时，检查环境变量中的 host 是否为生产环境的 host
  if (options.runEnv === 'production') {
    // 用正则表达式，从环境变量文件中，取出 host
    const hostReg = /host: '(.*)',/
    const envContent = fse.readFileSync(tempEnvPath, 'utf-8')
    const host = hostReg.exec(envContent)[1]
    // 如果 host 不是生产环境的 host，则抛出错误
    if (host !== 'https://localhost.net') {
      throw new Error('生产环境的 host 应该是 https://localhost.net')
    }
  }
  let tokenConfig = defaultThemeTokenConfig
  const globalToken = getDesignToken({
    token: tokenConfig,
  })

  await esbuild.build({
    bundle: true,
    outdir: outDir,
    treeShaking: true,
    plugins: [
      postCssPlugin({
        cssModulesOptions: {
          localsConvention: 'camelCase',
          generateScopedName: '[local]-[hash:base64:6]',
        },
        renderOptions: {
          lessOptions: {
            // 在这里设置 LESS 选项，包括变量替换逻辑
            modifyVars: {
              'color-primary': globalToken.colorPrimary,
              'color-primary-hover': globalToken.colorPrimaryHover,
              'color-text': globalToken.colorText,
            },
          },
        },
      }),
    ],
    tsconfig: path.resolve(__dirname, '../tsconfig.json'),
    minify: options.buildMode === 'devup' ? false : true,
    loader: {
      '.png': 'file',
      '.html': 'copy',
      '.ttf': 'dataurl',
      '.woff': 'dataurl',
      '.woff2': 'dataurl',
    },
    assetNames: '[name]',
    entryNames: '[name]',
    entryPoints,
    // insert env variables to global this
    inject: [tempEnvPath],
    pure: ['console.log'],
  })

  fse.removeSync(tempEnvPath, 'utf-8')
}

const runBuild = async () => {
  genManifest()
  await copyStatic()
  await runEsbuild()
}

module.exports = {
  runBuild,
}

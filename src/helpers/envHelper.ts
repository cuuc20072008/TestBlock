/**
 * NOTE:
 * @dependencyLevel 0
 * 这个模块不能引用其他任何模块 (type 方式或第三方依赖除外)
 */

interface Envvars {
  host: string
  browser: 'chrome' | 'edge' | 'firefox'
  buildMode: 'devup' | 'pack'
}

class EnvHelper {
  public envvars = (globalThis as any)['__template_extension_envvars__'] as Envvars
  private _isBackground = false

  get extensionPrefix() {
    return 'template_extension'
  }

  get productName() {
    return 'TEMPLATE_EXTENSION'
  }

  get browser() {
    return this.envvars.browser
  }

  get buildMode() {
    return this.envvars.buildMode
  }

  get browserDisplayName() {
    if (this.envvars.browser === 'edge') {
      return 'Edge'
    }
    return 'Chrome'
  }

  get isBackground() {
    return this._isBackground
  }

  get host() {
    return this.envvars.host
  }

  get apiBasePath() {
    return '/api'
  }

  public markIsBackground() {
    this._isBackground = true
  }

  public withExtensionPrefix(flagName: string) {
    return `${this.extensionPrefix}-${flagName}`
  }
}

export const envHelper = new EnvHelper()

/* eslint-disable no-param-reassign */
/* eslint-disable no-restricted-syntax */
/* eslint-disable @typescript-eslint/no-explicit-any */
/** 3rd party dependencies */
import { envHelper } from "@/helpers/envHelper"
import { MD5 } from "crypto-js"
import numeral from "numeral"
import { v4 as uuidV4 } from "uuid"
import Browser, { Manifest } from "webextension-polyfill"

type InputValue = string | number | null | undefined

class CommonUtils {
  isFirefox(): boolean {
    return navigator.userAgent.toLowerCase().includes("firefox")
  }
  getOsType(): "OSX" | "IOS" | "Windows" | "Linux" | "Android" {
    const userAgent = navigator.userAgent
    const platform =
      (navigator as any).userAgentData?.platform || navigator.platform
    const macosPlatforms = [
      "Macintosh",
      "MacIntel",
      "MacPPC",
      "Mac68K",
      "macOS",
    ]
    const windowsPlatforms = ["Win32", "Win64", "Windows", "WinCE"]
    const iosPlatforms = ["iPhone", "iPad", "iPod"]

    if (macosPlatforms.indexOf(platform) !== -1) {
      return "OSX"
    }
    if (iosPlatforms.indexOf(platform) !== -1) {
      return "IOS"
    }
    if (windowsPlatforms.indexOf(platform) !== -1) {
      return "Windows"
    }
    if (/Android/.test(userAgent)) {
      return "Android"
    }
    if (/Linux/.test(platform)) {
      return "Linux"
    }
    console.error(
      "unable to detect os type, use Windows as default",
      platform,
      userAgent
    )
    return "Windows"
  }

  getIsMobile() {
    return /Android|webOS|iPhone|iPod|BlackBerry/i.test(navigator.userAgent)
  }

  /**
   * check if browser is chrome
   * 注意这个方法并不是完全可靠，在一些情况下edge会伪装自己的userAgent，使其和chrome一致，具体条件不明
   */
  isChrome() {
    const userAgent = navigator.userAgent
    const isChromiumBased =
      userAgent.includes("Chrome") && userAgent.includes("Safari")
    const isEdge = userAgent.includes("Edg")
    const isOpera = userAgent.includes("OPR")

    return isChromiumBased && !isEdge && !isOpera
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  isPromise(obj: any): obj is Promise<unknown> {
    return (
      !!obj &&
      (typeof obj === "object" || typeof obj === "function") &&
      typeof obj.then === "function"
    )
  }

  /** 按照指定 query 参数构建 url */
  genUrl(
    base: string,
    query: { [key: string]: string } = {},
    encode = true
  ): string {
    const keys = Object.keys(query)
    if (keys.length === 0) {
      return base
    }
    let url = base
    if (/:[a-zA-Z]/.test(base)) {
      // eslint-disable-next-line no-param-reassign
      // 处理 pattern 中声明的 restful 风格参数
      const patternParts = base.split("/")
      patternParts.forEach((p) => {
        if (p.startsWith(":")) {
          const name = p.slice(1)
          url = url.replace(p, query[name])
          delete query[name]
        }
      })
    }
    url += "?"
    for (const k of keys) {
      let v = query[k]
      if (!v) {
        continue
      }
      v = encode ? encodeURIComponent(v) : v
      url += `${k}=${v}&`
    }
    return url.slice(0, -1) // cut off last '&' or '?'
  }

  removeQueryFromUrl(url: string) {
    return url.split("?")[0]
  }

  getWebOrigin() {
    return envHelper.host
  }

  getPricingPageUrl(query: { [key: string]: string } = {}) {
    return this.genUrl(`${this.getWebOrigin()}/pricing`, query)
  }

  getStaticFile(name: string) {
    return Browser.runtime.getURL(`static/${name}`)
  }

  genId(short = false) {
    const uuid = uuidV4()
    return short ? uuid.split("-")[0] : uuid
  }

  md5(content: string) {
    return MD5(content).toString()
  }

  onDOMReady(callback: () => void) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", callback)
    } else {
      callback()
    }
  }

  /**
   * 将key字符串转换成驼峰方式命名（如 "someName"） 的字符串
   * @param key string类型
   * @param separators key分隔符 "-"中划线/"_"下划线
   */
  camelizeKey(key: string, separators: string[] = ["-", "_"]): string {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const out: any = []
    let i = 0
    const separatorsSet = new Set(separators)
    while (i < key.length) {
      if (separatorsSet.has(key[i])) {
        out.push(key[i + 1].toUpperCase())
        i++
      } else {
        out.push(key[i])
      }
      i++
    }
    return out.join("")
  }

  /**
   * 将对象键值对中的 key 转换为按照驼峰方式命名的 key
   * @param obj
   */
  camelize(obj: object): { [key: string]: any } {
    if (obj === null || obj === undefined) {
      return null as any
    }
    if (obj instanceof Array) {
      return obj.map((item) => {
        return this.camelize(item)
      })
    }
    if (typeof obj === "object") {
      const out: any = {}
      // eslint-disable-next-line no-restricted-syntax
      for (const key in obj as any) {
        const v = (obj as any)[key]
        out[this.camelizeKey(key)] = this.camelize(v)
      }
      return out
    }
    return obj
  }

  /**
   * 将key字符串转换成下划线方式命名 (如 "some_name") 的字符串
   * @param key 对象字符串
   * @param ignoreFirst 是否忽略第一个大写字母，如果忽略，会将其当成小写字母处理
   */
  underlizeKey(key: string, ignoreFirst = false): string {
    const out: string[] = []
    let i = 0
    const lowerCasedStr: string = key.toString().toLowerCase()
    while (i < key.length) {
      if (key[i] !== lowerCasedStr[i]) {
        if (!ignoreFirst || i !== 0) {
          out.push("_")
          out.push(lowerCasedStr[i])
          i++
          continue
        }
      }
      out.push(key[i].toLocaleLowerCase())
      i++
    }
    return out.join("")
  }

  /**
   * 将对象键值对中的 key 转换为按照下划线方式命名的 key
   * @param obj 需要转换的对象
   */
  underlize(obj: object): {} {
    if (obj === null || obj === undefined) {
      return null as any
    }
    if (obj instanceof Array) {
      return obj.map((item) => {
        return this.underlize(item)
      })
    }
    if (typeof obj === "object") {
      const out: any = {}
      // eslint-disable-next-line no-restricted-syntax
      for (const key in obj as any) {
        const v = (obj as any)[key]
        const underlizeKey = this.underlizeKey(key)
        const value = this.underlize(v)
        if (value !== null && value !== undefined) {
          out[underlizeKey] = value
        }
      }
      return out
    }
    return obj
  }

  /**
   * 将字符串转为首字母大写
   * @param str
   * @returns
   */
  capitalize(str: string) {
    return str.charAt(0).toUpperCase() + str.slice(1)
  }

  copyToClipboard(text: string) {
    const input = document.createElement("textarea")
    input.id = "copy-to-clipboard"
    const container = document.body
    container.appendChild(input)
    input.oncopy = (e) => {
      e.stopPropagation()
    }
    input.value = text
    input.select()
    document.execCommand("copy")
    container.removeChild(input)
  }

  getOffsetOfPageTop(element: HTMLElement) {
    return (
      document.documentElement.clientHeight -
      (element.getBoundingClientRect().top -
        document.documentElement.getBoundingClientRect().top)
    )
  }

  async delay(time: number) {
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        resolve()
      }, time)
    })
  }

  getProductName() {
    return envHelper.productName
  }

  formatNumber(number: InputValue) {
    if (number === undefined || number === null) {
      return "-"
    }

    const format = numeral(number).format("0,0.0")

    const key = ".0"
    const isInteger = format.includes(key)

    return isInteger ? format.replace(key, "") : format
  }

  selectFile(
    callBack: (fileList: File[]) => void,
    options?: {
      accept?: string[]
      multiple?: boolean
    }
  ) {
    const { multiple = false, accept = [] } = options || {}
    const input = document.createElement("input")

    input.type = "file"
    if (multiple) {
      input.multiple = true
    }
    input.style.display = "none"
    input.accept = accept
      .map((el) => {
        if (el === ".txt") {
          return "text/plain"
        }
        return el
      })
      .join(", ")

    document.body.appendChild(input)

    const handler = () => {
      if (input.files) {
        callBack(Array.from(input.files))
      }
      input.removeEventListener("change", handler)
      input.remove()
    }

    input.addEventListener("change", handler)
    input.click()
  }

  async downloadFile(url: string) {
    const link = document.createElement("a")
    link.href = url
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  getQueryFromUrl(key: string, url: string) {
    const urlObj = new URL(url)
    return urlObj.searchParams.get(key)
  }

  convertUnixToHms(num: number) {
    const h = num < 3600 ? 14 : 11
    return new Date(num * 1000).toISOString().substring(h, 19).toString()
  }

  getRealRandomNumber(range = 10) {
    const arr = new Uint32Array(1)
    window.crypto.getRandomValues(arr)
    return arr[0] % range
  }

  async asyncDelay(ms: number) {
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        resolve()
      }, ms)
    })
  }

  /**
   * 获取 url 中的参数, 以 dict 形式返回
   * @param pattern url 范式，比如 /file/:id，会自动识别其中的参数并抽取到结果 dict 中
   * @param url url，默认为当前页面 url
   */
  getUrlParams(
    pattern: string | null = null,
    url = window.location.href
  ): { [key: string]: string } {
    let u: URL
    if (url.startsWith("http:") || url.startsWith("https:")) {
      u = new URL(url)
    } else {
      u = new URL(window.location.origin + url)
    }
    const res: { [key: string]: string } = {}
    if (pattern) {
      // 处理 pattern 中声明的 restful 风格参数
      const patternParts = pattern.split("/")
      const pathParts = u.pathname.split("/")
      patternParts.forEach((p, i) => {
        if (p.startsWith(":")) {
          const name = p.slice(1)
          res[name] = pathParts[i]
        }
      })
    }
    const params = new URLSearchParams(u.search)
    for (const k of params.keys()) {
      // params.get 会自动处理 decodeURLComponent，不需要手动调用
      const v = params.get(k)
      if (v) {
        res[k] = v
      }
    }
    return res
  }

  isInputNode(el: HTMLElement): boolean {
    if (el instanceof HTMLInputElement) {
      return true
    }
    if (el instanceof HTMLTextAreaElement) {
      return true
    }
    if (el.isContentEditable) {
      return true
    }
    return false
  }

  formatErrorMsg(err: any, defaultMsg = "未知错误，请重试或联系客服") {
    if (err instanceof Error) {
      return err.message
    }
    if (typeof err === "string") {
      return err
    }
    if (typeof err === "object") {
      return err.statusMessage || err.message || defaultMsg
    }
    return defaultMsg
  }

  formatFileSize(bytes: number, decimalPoint = 2) {
    if (bytes === 0) return "0 Bytes"
    const k = 1000,
      dm = decimalPoint || 2,
      sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"],
      i = Math.floor(Math.log(bytes) / Math.log(k))
    // eslint-disable-next-line no-restricted-properties
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
  }

  getRandomIntForRange(min: number, max: number) {
    const _min = Math.ceil(min)
    const _max = Math.floor(max)
    return Math.floor(Math.random() * (_max - _min) + _min)
  }

  getTextWidth(text: string, style: Partial<CSSStyleDeclaration>) {
    const canvas = document.createElement("canvas")
    const context = canvas.getContext("2d")
    if (!context) {
      return 0
    }
    const defaultFontFamily =
      style.fontFamily ||
      " -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, 'Noto Sans JP', 'Noto Sans KR', sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji'"
    const fontWeight = style.fontWeight || "normal"
    context.font = `${fontWeight} ${style.fontSize} ${defaultFontFamily}`
    const metrics = context.measureText(text)

    return metrics.width
  }

  isBing() {
    return window.location.host.includes("bing.com")
  }

  /**
   * @author mpc
   * 根据配置的 UI 语言，获取指定 locale 对应的 displayName
   * UI 语言：English，locale === 'en'，displayName === 'English'
   * UI 语言：简体中文，locale === 'en'，displayName === '英语'
   * @returns displayName
   */
  getLanguageDisplayNameByLocale(locale: string): string | null {
    try {
      const languageNames = new Intl.DisplayNames(["zh_CN"], {
        type: "language",
      })
      return languageNames.of(this.standardizeLocale(locale)) || null
    } catch (error) {
      return null
    }
  }

  /**
   * @author mpc
   * 将项目中原本声明的非正式的 locale key 转换为国际通用的 locale key
   * 如：zh_CN -> zh-Hans
   */
  standardizeLocale(locale: string): string {
    switch (locale) {
      case "pt_BR":
        return "pt"
      case "pt_PT":
        return "pt-PT"
      case "zh_TW":
      case "zh_HK":
        return "zh-Hant"
      case "zh":
      case "zh_CN":
        return "zh-Hans"
      case "es_419":
        return "es-419"
      default:
        return locale
    }
  }

  /**
   * 生成URL链接
   * @param path URL中的路径
   * @param queryArgs URL中 “?” 后面的参数
   */
  genApiUrl(path: string, queryArgs: object, underlizeKeys = false): string {
    if (!queryArgs) {
      queryArgs = {}
    }
    if (underlizeKeys) {
      queryArgs = commonUtils.underlize(queryArgs)
    }
    const args: string[] = []
    for (const key in queryArgs as any) {
      const v = (queryArgs as any)[key]
      if (v !== null) {
        args.push(`${key}=${v}`)
      }
    }
    if (args.length === 0) {
      return path
    }
    return `${path}?${args.join("&")}`
  }

  getDefaultAvatar() {
    return commonUtils.getStaticFile("icon__default-avatar.png")
  }

  transformNumberToKilo(num: number, fixed = 2) {
    if (num < 1000) {
      return num
    }
    return `${(num / 1000).toFixed(fixed)}k`
  }

  getExtensionInfo() {
    const extensionId = Browser.runtime.id
    const extensionInfo: Manifest.WebExtensionManifest & {
      update_url: string
    } = Browser.runtime.getManifest() as Manifest.WebExtensionManifest & {
      update_url: string
    }
    const extensionVersion = extensionInfo.version
    const extensionName = extensionInfo.name
    const updateUrl = extensionInfo.update_url || ""
    return {
      extensionId,
      updateUrl,
      extensionVersion,
      extensionName,
    }
  }

  getPackageType() {
    const { updateUrl } = commonUtils.getExtensionInfo()
    if (updateUrl.includes("edge")) {
      return "edge"
    }
    return "chrome"
  }

  /**
   * 检查是否需要更新
   * @param currentVersion 当前版本
   * @param remoteVersion  最新版本
   */
  checkIfNeedUpdate(currentVersion: string, remoteVersion: string): boolean {
    const [a, b, c] = currentVersion.split(".")
    const [a1, b1, c1] = remoteVersion.split(".")
    const v1 = parseInt(a) * 1000000 + parseInt(b) * 1000 + parseInt(c) * 1
    const v2 = parseInt(a1) * 1000000 + parseInt(b1) * 1000 + parseInt(c1) * 1
    if (v2 > v1) {
      return true
    }
    return false
  }

  fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = (error) => reject(error)
    })
  }

  async openOptionPage() {
    await Browser.runtime.openOptionsPage()
  }

  matchUrl(urlList: string[], baseUrl?: string): boolean {
    if (!urlList.length) {
      return false
    }
    if (!baseUrl) {
      baseUrl = location.host + location.pathname
    }
    baseUrl = baseUrl.replace(/^www./, "").replace(/\/$/, "")
    return urlList.some((url) => {
      if (url.indexOf("*") > -1) {
        return new RegExp(
          `^${url
            .replace(/\*/g, "(.*)")
            .replace(/^http[s]?:\/\//, "")
            .replace(/^www./, "")}$`
        ).test(baseUrl!)
      }
      return (
        url
          .split("?")[0]
          .split("#")[0]
          .replace(/^http[s]?:\/\//, "")
          .replace(/^www./, "")
          .replace(/\/$/, "") === baseUrl
      )
    })
  }

  getAllUrlMatcher(urlList: string[], baseUrl?: string) {
    if (!baseUrl) {
      baseUrl = location.host + location.pathname
    }
    baseUrl = baseUrl.replace(/^www./, "").replace(/\/$/, "")
    return urlList.filter((url) => {
      if (url.indexOf("*") > -1) {
        return new RegExp(
          `^${url
            .replace(/\*/g, "(.*)")
            .replace(/^http[s]?:\/\//, "")
            .replace(/^www./, "")}$`
        ).test(baseUrl!)
      }
      return (
        url
          .split("?")[0]
          .split("#")[0]
          .replace(/^http[s]?:\/\//, "")
          .replace(/^www./, "")
          .replace(/\/$/, "") === baseUrl
      )
    })
  }

  getBarWidth() {
    const outDiv = document.createElement("div")
    outDiv.style.width = "100px"
    outDiv.style.position = "absolute"
    outDiv.style.top = "-9999px"
    document.body.appendChild(outDiv)
    const widthnobar = outDiv.offsetWidth

    outDiv.style.overflow = "scroll"

    const innerDiv = document.createElement("div")
    innerDiv.style.width = "100%"
    outDiv.appendChild(innerDiv)
    const widthbar = innerDiv.offsetWidth

    document.body.removeChild(outDiv)

    return widthnobar - widthbar
  }

  /**
   * 获得URL中”？“后面的参数 以键值对的形式放回
   * **同一个 key 仅获取一次、默认取第一个值**
   * @param url string类型
   */
  getUrlArgs(url: string = window.location.href): { [key: string]: string } {
    // remove url hash
    const [href] = url.split("#")
    const s = href.split("?")[1]
    if (!s) {
      return {}
    }
    const args: {
      [key: string]: string
    } = {}
    for (const a of s.split("&")) {
      const i = a.indexOf("=")
      if (i < 0) {
        continue
      }
      const key = a.substr(0, i)
      const rest = a.substr(i + 1)
      if (args[key]) {
        continue
      }

      let value: string
      try {
        value = decodeURIComponent(rest)
      } catch (error) {
        value = rest
      }
      args[key] = value
    }
    return args
  }

  isLocalFile(url: string) {
    if (!url) {
      return false
    }
    return url.startsWith("file://")
  }

  isPdfFile(file: File) {
    return file.type === "application/pdf"
  }

  /** 同步获取指定元素
   * @param selector 选择器, e.g.#root .icon section
   */
  asyncGetTargetElementBySelector(selector: string): Promise<HTMLElement> {
    const queryElement = (selector: string): HTMLElement => {
      return document.querySelector(selector) as HTMLElement
    }
    const targetEl: HTMLElement = queryElement(selector)
    if (targetEl) {
      return Promise.resolve(targetEl)
    }
    return new Promise((resolve) => {
      const observer = new MutationObserver((mutationRecords) => {
        for (const rec of mutationRecords) {
          if (rec.type !== "childList") {
            return
          }
          const targetEl = rec.target as HTMLElement
          if (
            targetEl?.matches?.(selector) ||
            targetEl?.querySelector(selector)
          ) {
            observer.disconnect()
            resolve(queryElement(selector))
            return
          }
          commonUtils.forEachElement(
            rec.addedNodes as NodeListOf<Node>,
            (node) => {
              const el = node as HTMLElement
              if (el?.matches?.(selector)) {
                observer.disconnect()
                resolve(queryElement(selector))
                return true
              }
              return null
            }
          )
        }
      })
      observer.observe(document, { childList: true, subtree: true })
    })
  }

  forEachElement<T extends Node>(
    list: NodeListOf<T>,
    handler: (item: T, idx: number) => void
  ) {
    for (let arr = list, i = 0; i < arr.length; i++) {
      const el = arr[i]
      handler(el, i)
    }
  }

  public defaultRootHandlers() {
    return {
      onCopy: (e: React.ClipboardEvent) => {
        e.stopPropagation()
      },
      onPaste: (e: React.ClipboardEvent) => {
        e.stopPropagation()
      },
      onKeyDown: (e: React.KeyboardEvent) => {
        e.stopPropagation()
      },
      onKeyUp: (e: React.KeyboardEvent) => {
        e.stopPropagation()
      },
      onKeyPress: (e: React.KeyboardEvent) => {
        e.stopPropagation()
      },
      onMouseDown: (e: React.MouseEvent) => {
        e.stopPropagation()
      },
    }
  }

  jsonClone<T>(target: T): T {
    return JSON.parse(JSON.stringify(target))
  }

  parsePriceStr(price: number) {
    return (price / 100).toString()
  }

  getFaviconUrl() {
    const link = document.querySelector('link[rel*="icon"]')
    if (link) {
      const href = link.getAttribute("href")
      if (href) {
        const absoluteUrl = new URL(href, document.baseURI).href
        return absoluteUrl
      }
    }
    return undefined
  }

  public checkUrlIsMatched(
    rawUrl: string,
    rawMatches: string | string[]
  ): boolean {
    const matchAll = ["*://*/*", "*", "*://*"]
    const placeholder = "baidu.com"
    let matches: string[] = []
    if (!rawUrl || !rawMatches) {
      return false
    }
    if (typeof rawMatches === "string") {
      matches = [rawMatches]
    } else {
      matches = [...rawMatches]
    }
    if (!matches.length) {
      return false
    }
    if (matches.some((m) => matchAll.includes(m))) {
      return true
    }

    const isTwoUrlMatched = (url1: string, url2: string) => {
      const urlObj1 = new URL(url1)
      const urlObj2 = new URL(url2)
      return (
        urlObj1.hostname === urlObj2.hostname &&
        urlObj1.pathname === urlObj2.pathname &&
        urlObj1.protocol === urlObj2.protocol &&
        urlObj1.port === urlObj2.port
      )
    }

    const makeRegExp = (scheme: string, host: string, path: string) => {
      let h = host
      let regex = "^"
      return (
        scheme === "*:" ? (regex += "(http:|https:|file:)") : (regex += scheme),
        (regex += "//"),
        h &&
          (scheme === "file:" ||
            (h === "*"
              ? (regex += "[^/]+?")
              : (h.match(/^\*\./) &&
                  ((regex += "[^/]*?"), (h = h.substring(2))),
                (regex += h.replace(/\./g, "\\.").replace(/\*/g, "[^/]*"))))),
        path
          ? path === "*" || path === "/*"
            ? (regex += "(/.*)?")
            : path.includes("*")
            ? ((regex += path.replace(/\*/g, ".*?")), (regex += "/?"))
            : (regex += path.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&"))
          : (regex += "/?"),
        (regex += "$"),
        new RegExp(regex)
      )
    }

    try {
      const urlObj = new URL(rawUrl)
      urlObj.hash = ""
      urlObj.search = ""
      const url = urlObj.href
      const hostname2 = urlObj.hostname
      const matched = matches.some((match) => {
        if (match === hostname2) return true
        if (matchAll.includes(match)) return true
        if (!match.includes("*") && match.includes("://")) {
          const matchUrl = new URL(match)
          return matchUrl.pathname === "/" && !match.endsWith("/")
            ? matchUrl.hostname === hostname2
            : isTwoUrlMatched(url, match)
        }
        let scheme
        const rawMatch = match
        if (match.includes("://")) {
          const parts = match.split("://")
          let scheme = parts[0]
          if (scheme === "*" && parts.length > 1) {
            scheme = "*"
            // eslint-disable-next-line no-param-reassign
            match = `https://${parts[1]}`
          }
        } else {
          scheme = "*"
          // eslint-disable-next-line no-param-reassign
          match = `https://${match}`
        }
        const validUrlMatch = match.replace(/\*/g, placeholder)
        const validUrlObj = new URL(validUrlMatch)
        const hostname3 = validUrlObj.hostname
        let pathname = validUrlObj.pathname
        if (pathname === "/" && rawMatch.replace("://", "").includes("/")) {
          pathname = "/*"
        }
        const regex = makeRegExp(
          `${scheme}:`,
          hostname3.replaceAll(placeholder, "*"),
          pathname.replaceAll(placeholder, "*")
        )
        if (regex) {
          const clonedUrl = new URL(url)
          clonedUrl.port = ""
          return regex.test(clonedUrl.href)
        }
        return false
      })
      return matched
    } catch (error) {
      return false
    }
  }

  // eslint-disable-next-line complexity
  public isVisible(element: HTMLElement) {
    // Check if the element is null or undefined
    if (!element) return false

    // Get the element's bounding client rect
    const boundingRect = element.getBoundingClientRect()

    // Check if the element has a positive width and height
    if (boundingRect.width <= 0 || boundingRect.height <= 0) return false

    // Check if the element's top and left values are within the viewport
    const top = boundingRect.top
    const left = boundingRect.left
    const viewportWidth =
      window.innerWidth || document.documentElement.clientWidth
    const viewportHeight =
      window.innerHeight || document.documentElement.clientHeight
    if (top > viewportHeight || left > viewportWidth) return false

    // Check if the element's right and bottom values are within the viewport
    const right = boundingRect.right
    const bottom = boundingRect.bottom
    if (right < 0 || bottom < 0) return false

    // Check if the element is hidden by the overflow property
    const parentNode = element.parentElement
    if (
      parentNode &&
      window.getComputedStyle(parentNode).overflow === "hidden"
    ) {
      const parentRect = parentNode.getBoundingClientRect()
      if (
        top < parentRect.top ||
        bottom > parentRect.bottom ||
        left < parentRect.left ||
        right > parentRect.right
      ) {
        return false
      }
    }

    const elementComputedStyle = getComputedStyle(element)

    // Check if the element has a z-index of less than 0
    const zIndex = parseInt(elementComputedStyle.zIndex)
    if (zIndex < 0) return false

    // Check if the element has a display value of 'none' or an opacity of 0
    const display = elementComputedStyle.display
    const opacity = elementComputedStyle.opacity
    if (display === "none" || opacity === "0") return false

    // Check if the element is hidden by an ancestor element with a display value of 'none' or an opacity of 0
    let ancestorElement = element.parentElement
    while (ancestorElement) {
      const ancestorComputedStyle = getComputedStyle(ancestorElement)
      const ancestorDisplay = ancestorComputedStyle.display
      const ancestorOpacity = ancestorComputedStyle.opacity
      if (ancestorDisplay === "none" || ancestorOpacity === "0") return false
      ancestorElement = ancestorElement.parentElement
    }
    return true
  }

  /**
   * 复制图片到剪贴板
   * imgUrl: 图片地址。支持 http、https、dataURL
   */
  async copyImgToClipboard(imgUrl: string) {
    return new Promise<void>((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = "anonymous"
      img.src = imgUrl
      img.onload = () => {
        const canvas = document.createElement("canvas")
        const ctx = canvas.getContext("2d")
        if (!ctx) {
          reject()
          return
        }
        canvas.width = img.width
        canvas.height = img.height
        ctx.drawImage(img, 0, 0)
        canvas.toBlob((blob) => {
          if (!blob) {
            reject()
            return
          }
          const item = new ClipboardItem({ "image/png": blob })
          navigator.clipboard.write([item]).then(resolve).catch(reject)
        })
      }
    })
  }
}

export const commonUtils = new CommonUtils()

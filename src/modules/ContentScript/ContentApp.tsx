import { configController } from "@/controllers/configController"
import { userController } from "@/controllers/userController"
import { extensionMessaging } from "@/extension/ExtensionMessaging"
import { commonUtils } from "@/helpers/commonUtils"
import { envHelper } from "@/helpers/envHelper"
import { themeHelper } from "@/helpers/themeHelper"
import { configService } from "@/services/configService"
import { createCache, StyleProvider } from "@ant-design/cssinjs"
import { ConfigProvider } from "antd"
import { createRoot, Root } from "react-dom/client"
import Browser from "webextension-polyfill"
import { ContentRoot } from "./ContentRoot"

class ContentApp {
  private rootId = envHelper.withExtensionPrefix("content-shadow-root")
  private currentReactRoot: Root | null = null
  private cache = createCache()
  private contentUpdateEventName = "contentUpdate"
  private maxRetryTimes = 5

  constructor() {
    this.init()
    if (commonUtils.isFirefox()) {
      /**
       * 如果是 Firefox 则需要监听 webpage 的 postMessage 通信。
       * 因为 Firefox 不支持在 webpage 中无法使用 chrome.runtime.sendMessage 直接和
       * 插件的 background.js 进行通信，所以这里要用 postMessage 进行通信，在 content.js
       * 中进行转发给 background.js
       * */
      this.registerWebPageListeners()
    }
    if (envHelper.buildMode === "devup") {
      this.keepBackgroundAlive()
    }
  }

  public async ensureContentRootExists() {
    const oldRoot = document.getElementById(this.rootId)
    if (oldRoot) {
      return
    }

    if (this.currentReactRoot) {
      this.currentReactRoot.unmount()
      this.currentReactRoot = null
    }

    await this.initContentRoot()
  }

  private async init() {
    console.log("init content app by template extension")
    await this.initFirstLevelControllers()
    commonUtils.onDOMReady(async () => {
      this.insertExtensionInfo()
      this.initContentRoot()
      let retryCount = 0
      const timer = setInterval(() => {
        if (retryCount < this.maxRetryTimes) {
          retryCount++
        } else {
          clearInterval(timer)
          return
        }
        this.ensureContentRootExists()
      }, 2000)
    })
  }

  private insertExtensionInfo() {
    const { extensionId, extensionVersion } = commonUtils.getExtensionInfo()
    document.body.setAttribute(
      `${envHelper.withExtensionPrefix("version")}`,
      extensionVersion
    )
    document.body.setAttribute(
      `${envHelper.withExtensionPrefix("id")}`,
      extensionId
    )
  }

  private async initContentRoot() {
    const res = await this.getRenderRoot()
    if (!res) {
      return
    }
    const { container, renderRoot } = res
    const isIframe = window.self !== window.top
    renderRoot(
      <StyleProvider
        container={container}
        hashPriority="low"
        cache={this.cache}
      >
        <ConfigProvider
          button={{ autoInsertSpace: false }}
          theme={themeHelper.theme}
        >
          <ContentRoot isIframe={isIframe} />
        </ConfigProvider>
      </StyleProvider>
    )
  }

  private async getRenderRoot(): Promise<RenderRoot | null> {
    const root = document.createElement("div")
    root.id = this.rootId
    const oldRoot = document.getElementById(this.rootId)
    if (oldRoot) {
      oldRoot.remove()
      document.dispatchEvent(new Event(this.contentUpdateEventName))
      return null
    }

    const shadowRoot = root.attachShadow({ mode: "open" })
    // append style
    const contentStylePath = Browser.runtime.getURL("content.css")
    const styleContent = await (await fetch(contentStylePath)).text()
    const oldRootV1 = document.getElementById(this.rootId)
    if (oldRootV1) {
      oldRootV1.remove()
      document.dispatchEvent(new Event(this.contentUpdateEventName))
      return null
    }
    const style = document.createElement("style")
    style.textContent = styleContent
    shadowRoot.appendChild(style)

    // append components
    const componentsRoot = document.createElement("div")
    shadowRoot.appendChild(componentsRoot)
    this.currentReactRoot = createRoot(componentsRoot)
    document.documentElement.appendChild(root)
    document.addEventListener(
      this.contentUpdateEventName,
      this.handleContentUpdateOnce
    )

    return {
      renderRoot: this.currentReactRoot.render.bind(this.currentReactRoot),
      container: shadowRoot,
    }
  }

  private handleContentUpdateOnce = () => {
    this.currentReactRoot?.unmount()
    this.currentReactRoot = null
    document.removeEventListener(
      this.contentUpdateEventName,
      this.handleContentUpdateOnce
    )
  }

  private async initFirstLevelControllers() {
    await configController.init()
    await userController.init()
  }

  private async keepBackgroundAlive() {
    const interval = 1000 * 20
    setInterval(() => {
      configService.keepAlive()
    }, interval)
  }

  private registerWebPageListeners() {
    const origins = ["localhost"]
    window.addEventListener("message", (messageEvent) => {
      if (origins.includes(messageEvent.origin)) {
        if (messageEvent.data && typeof messageEvent.data === "object") {
          extensionMessaging.sendToBackground(
            "webEvent",
            messageEvent.data.data
          )
        }
      }
    })
  }
}
new ContentApp()

import { extensionMessaging } from '@/extension/ExtensionMessaging'
import { envHelper } from '@/helpers/envHelper'
import type { ServiceCaller } from '@/services/base'
import { serviceIndex, ServiceIndexType } from '@/services/serviceIndex'
import Browser from 'webextension-polyfill'

envHelper.markIsBackground()

export class BackgroundApp {
  serviceMap: typeof serviceIndex.nameMap
  services: ServiceIndexType

  constructor() {
    this.serviceMap = serviceIndex.nameMap
    this.services = serviceIndex.services
    this.init()
  }

  private init() {
    console.log('init background', new Date())
    this.initService()
    this.initContextMenu()
    this.initInstalledEventListener()
    this.initExtensionEventListener()
    this.connectDevServer()
  }

  private initService() {
    for (const serviceName of Object.keys(this.serviceMap)) {
      console.debug('init service', serviceName)
      this.serviceMap[serviceName]._initBaseService(serviceName, this.services)
    }
    for (const service of serviceIndex.initOrder) {
      service._initService()
    }
  }

  private onFirstInstall() { }

  private connectDevServer() {
    if (envHelper.buildMode === 'pack') {
      return
    }
    const reloadKey = 'template:dev:reload'
    // reload 白名单
    const reloadWhiteList = ['lanhuapp.com']
    Browser.storage.local.get().then((data) => {
      if (data?.[reloadKey]) {
        // reload active tab
        Browser.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
          tabs.forEach((tab) => {
            if (tab.id) {
              if (reloadWhiteList.some((host) => tab.url?.includes(host))) {
                return
              }
              console.log('reload tab', tab.id)
              Browser.tabs.reload(tab.id)
            }
          })
        })
        Browser.storage.local.set({
          [reloadKey]: false,
        })
      }
    })

    const ws = new WebSocket('ws://localhost:8088')

    ws.onopen = () => {
      console.log('dev server connected')
    }

    ws.onmessage = (e) => {
      console.log('dev server message', e.data)
      if (e.data === 'reload') {
        Browser.storage.local
          .set({
            [reloadKey]: true,
          })
          .then(() => {
            Browser.runtime.reload()
          })
      }
    }
  }

  private initContextMenu() { }

  private initInstalledEventListener() {
    Browser.runtime.onInstalled.addListener(async (details) => {
      console.log('on install hook executed')
      if (details.reason === 'install') {
        this.onFirstInstall()
      }
      console.log('extension installed or updated')
    })
  }

  private initExtensionEventListener() {
    extensionMessaging.addListener('callServiceMethod', async (data, id, sender) => {
      const { tab, url } = sender
      // re-dispatch message to service
      const { serviceName, methodName, finalArgs } = data
      const key = `${serviceName}.${methodName}`
      console.debug(`[RemoteServiceCall] ${key}`, {
        msgId: id,
        finalArgs,
        senderTab: sender?.tab?.id,
      })
      const caller: ServiceCaller = {
        type: url?.startsWith('http') || url?.startsWith('file') ? 'tab' : 'popup',
        tabId: tab?.id,
        url,
      }
      const res = this.serviceMap[serviceName]._onCallMethod(caller, methodName, finalArgs)
      return res
        .then((data) => {
          console.debug(`- ${key} success`, { msgId: id, data })
          return [null, data]
        })
        .catch((error) => {
          console.error(`- ${key} error:`, { msgId: id, error })
          return [error, null]
        })
    })
  }
}

new BackgroundApp()

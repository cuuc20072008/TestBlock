import { commonUtils } from '@/helpers/commonUtils'
import { envHelper } from '@/helpers/envHelper'
import Browser, { Runtime } from 'webextension-polyfill'

type MessageType =
  | 'callServiceMethod'
  | 'proxiedFuncCall'
  | 'serviceEvent'
  | 'webEvent'

interface Message {
  type: MessageType
  id: string
  data: any
}

type Listener = (
  data: any,
  id: string,
  sender: Runtime.MessageSender,
  sendResponse: (data: any) => void
) => void | true | Promise<any>

class ExtensionMessaging {
  async sendToBackground(type: MessageType, data: any, id?: string): Promise<any> {
    const msg: Message = { type, data, id: id || commonUtils.genId() }
    return Browser.runtime.sendMessage(msg)
  }

  async addListener(type: MessageType, listener: Listener) {
    Browser.runtime.onMessage.addListener((msg: Message, sender, sendResponse) => {
      if (msg.type === type) {
        return listener(msg.data, msg.id, sender, sendResponse)
      }
      return undefined
    })
  }

  async addExternalListener(type: MessageType, listener: Listener) {
    Browser.runtime.onMessageExternal.addListener((msg: Message, sender, sendResponse) => {
      console.log('incoming external msg', msg)
      if (msg.type === type) {
        return listener(msg.data, msg.id, sender, sendResponse)
      }
      return undefined
    })
  }

  async sendToContent(tabId: number, type: MessageType, data: any, id?: string): Promise<any> {
    const msg: Message = { type, data, id: id || commonUtils.genId() }
    return Browser.tabs.sendMessage(tabId, msg)
  }

  async sendToPopup(type: MessageType, data: any, id?: string): Promise<any> {
    // identical to sendToBackground because popup dose not have tabId
    const msg: Message = { type, data, id: id || commonUtils.genId() }
    return Browser.runtime.sendMessage(msg)
  }

  broadcastFromBackground(type: MessageType, data: any, id?: string) {
    if (!envHelper.isBackground) {
      throw new Error('only allowed in background')
    }
    const _id = id || commonUtils.genId()
    Browser.tabs.query({}).then((tabs) => {
      tabs.forEach((tab) => {
        if (tab.id) {
          this.sendToContent(tab.id, type, data, _id).catch(() => {
            // may got 'receiving end not exists error', do nothing
          })
        }
      })
    })
    this.sendToPopup(type, data, _id).catch(() => {
      // may got 'receiving end not exists error', do nothing
    })
  }
}

export const extensionMessaging = new ExtensionMessaging()

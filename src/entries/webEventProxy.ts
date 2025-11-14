/* eslint-disable @typescript-eslint/no-explicit-any */

import { envHelper } from '@/helpers/envHelper'
import { v4 as uuidV4 } from 'uuid'

interface ExtensionEventResponse {
  event: ExtensionEventType
  data: any
}

interface ExtensionEventListen {
  id: string
  eventName: string
  callback: (data: any) => void
}

type WebEventType = 'establishExternalSocket'
type ExtensionEventType = string

class WebEventProxy {
  private socketId = uuidV4()
  private extensionId = ''
  private extensionEventListeners: { [eventName: string]: ExtensionEventListen[] } = {}

  constructor() {
    this.init()
  }

  init() {
    const enableHostList = ['localhost']
    console.log('init web event proxy', window.location.hostname)
    if (!enableHostList.includes(window.location.hostname)) {
      return
    }
    const extensionId = document.body.getAttribute(`${envHelper.withExtensionPrefix('id')}`)
    this.extensionId = extensionId as string
      ; (window as any).__template_extension_event_proxy = {
        sendEvent: this.sendEvent.bind(this),
        listenExtensionEvent: this.listenExtensionEvent.bind(this),
        unListenExtensionEvent: this.unListenExtensionEvent.bind(this),
      }
    this.establishEventSocket()
  }

  sendEvent(eventName: WebEventType, data?: any): Promise<ExtensionEventResponse> {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(this.extensionId, { type: eventName, data }, (response) => {
        resolve(response)
      })
    })
  }

  listenExtensionEvent(eventName: ExtensionEventType, callback: (data: any) => void) {
    if (!this.extensionEventListeners[eventName]) {
      this.extensionEventListeners[eventName] = []
    }
    const uuid = uuidV4()
    this.extensionEventListeners[eventName].push({ id: uuid, eventName, callback })
    return uuid
  }

  unListenExtensionEvent(eventName: ExtensionEventType, id: string) {
    if (!this.extensionEventListeners[eventName]) {
      return
    }
    this.extensionEventListeners[eventName] = this.extensionEventListeners[eventName].filter(
      (listener) => listener.id !== id
    )
  }

  private establishEventSocket() {
    console.log('establish extension event socket', this.socketId)
    this.sendEvent('establishExternalSocket', { socketId: this.socketId })
      .then((res) => {
        try {
          const { event, data } = res
          this.handleExtensionEvent(event, data)
        } catch (error) {
          console.error(error, res)
        }
        this.establishEventSocket()
      })
      .catch(() => {
        setTimeout(() => {
          this.establishEventSocket()
        }, 1000)
      })
  }

  private handleExtensionEvent(event: ExtensionEventType, data: any) {
    console.log('handle extension event', event, data)
    if (this.extensionEventListeners[event]) {
      for (const l of this.extensionEventListeners[event]) {
        l.callback(data)
      }
    }
  }
}

new WebEventProxy()

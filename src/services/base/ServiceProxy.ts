/* eslint-disable @typescript-eslint/no-explicit-any */
import { extensionMessaging } from '@/extension/ExtensionMessaging'
import { commonUtils } from '@/helpers/commonUtils'
import { envHelper } from '@/helpers/envHelper'
import { BaseService, ServiceEventListener } from './BaseService'

type Handler<D> = (data: D) => void

interface ProxiedFuncCallData {
  funcId: string
  args: any[]
}

export class ServiceProxy {
  private _instance: BaseService<{}, unknown>
  private _eventListeners: {
    [eventName: string]: ServiceEventListener[]
  } = {}

  constructor(serviceName: string, ServiceCls: Constructor<BaseService<any, any>>) {
    this._instance = new ServiceCls()
    const instance = this._instance
    const self = this as any
    const proto = Object.getPrototypeOf(instance)
    const baseServiceProto = Object.getPrototypeOf(proto)
    /**
     * get function members from service prototype
     * this way, properties of service will not be proxied
     */
    const members = [
      ...Object.getOwnPropertyNames(proto),
      ...Object.getOwnPropertyNames(baseServiceProto),
    ]
    // console.debug('instance', instance, 'members', members)
    for (const member of members) {
      const v = (instance as any)[member]
      if (typeof v === 'function') {
        self[member] = (...args: any[]) => {
          if (envHelper.isBackground) {
            return (v as Function).apply(instance, args)
          }
          // is popup or content
          if (member.startsWith('_')) {
            throw TypeError('method starting with _ can only be called from background')
          }
          if (member === 'on') {
            const [event, handler] = args
            return this._addEventListener(event, handler)
          }
          return this._sendMethodCallToBackground(serviceName, member, args)
        }
      } else {
        // console.debug('passed member', member, v)
      }
    }
    /** 等一个 tick 确保 envHelper.isBackground 的值是正确的之后再进行判断 */
    Promise.resolve()
      .then(() => {
        if (!envHelper.isBackground) {
          extensionMessaging.addListener('serviceEvent', (msg) => {
            const { serviceName: _serviceName, eventName, data } = msg
            if (serviceName === _serviceName) {
              const listeners = this._eventListeners[eventName]
              if (listeners) {
                listeners.forEach((l) => l.call(data))
              }
            }
          })
        }
      })
      .catch((error) => {
        console.error(error)
      })
    console.debug('service proxy created', serviceName, this)
  }

  private async _sendMethodCallToBackground(serviceName: string, methodName: string, args: any[]) {
    // console.log('send event call', serviceName, methodName, args)
    const id = commonUtils.genId()
    const finalArgs: any[] = []
    args.forEach((a, i) => {
      if (typeof a === 'function') {
        const funcId = `__func:${id}:${i}`
        finalArgs.push(funcId)
        this._addProxiedFunc(funcId, a)
      } else {
        finalArgs.push(a)
      }
    })
    return extensionMessaging
      .sendToBackground('callServiceMethod', { serviceName, methodName, finalArgs }, id)
      .then(([error, data]) => {
        if (error) {
          throw error
        }
        return data
      })
  }

  private _addEventListener(event: string, handler: Handler<any>): ServiceEventListener {
    if (!this._eventListeners[event]) {
      this._eventListeners[event] = []
    }
    const listener = new ServiceEventListener(event as string, handler, () => {
      this._eventListeners[event] = this._eventListeners[event]?.filter((l) => l !== listener)
    })
    this._eventListeners[event]!.push(listener)
    return listener
  }

  private _addProxiedFunc(funcId: string, func: AnyFunc) {
    extensionMessaging.addListener('proxiedFuncCall', (data: ProxiedFuncCallData) => {
      if (funcId === data.funcId) {
        func(...data.args)
      }
    })
  }
}

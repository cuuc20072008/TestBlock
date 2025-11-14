/* eslint-disable @typescript-eslint/no-explicit-any */
import { extensionMessaging } from '@/extension/ExtensionMessaging'
import { commonUtils } from '@/helpers/commonUtils'
import { isEmpty } from 'lodash'
import type { ServiceIndexType } from '../serviceIndex'
import { ServiceStorage } from './ServiceStorage'

type Handler<D> = (data: D) => void

export interface ServiceCaller {
  type: 'bg' | 'popup' | 'tab'
  tabId?: number | undefined
  url?: string | undefined
}

export class ServiceEventListener {
  constructor(public event: string, private handler: AnyFunc, private onDestroy: () => void) { }
  public destroy() {
    this.onDestroy()
  }
  public call(data: any) {
    this.handler(data)
  }
}

/**
 * NOTE:
 * All subclass of BaseService should **only** have private or protected properties
 */
export abstract class BaseService<StorageType extends {}, Events> {
  protected _serviceName = ''
  protected storage!: ServiceStorage<StorageType>
  /**
   * Will be set dynamically when method is called
   * If method is called from background, id will be null
   * Be sure to get this value before calling async method
   */
  protected lastCaller?: ServiceCaller
  protected services!: ServiceIndexType
  private eventListeners: {
    [eventName in keyof Events]?: ServiceEventListener[]
  } = {}
  protected abstract storagePrefix: string
  protected abstract defaultStorageValues: StorageType

  public _initBaseService(serviceName: string, services: ServiceIndexType) {
    this._serviceName = serviceName
    const storagePrefix = this.storagePrefix
    this.storage = new ServiceStorage<StorageType>(storagePrefix, this.defaultStorageValues)
    this.services = services
  }

  /** 受到 prioritizedServiceList 的优先级调控 */
  public _initService(): void | Promise<void> {
    return this.onInit()
  }

  public on<E extends keyof Events>(event: E, handler: Handler<Events[E]>): ServiceEventListener {
    // this implementation will only be called from background
    // call from other places will handled by ServiceProxy
    if (!this.eventListeners[event]) {
      this.eventListeners[event] = []
    }
    const listener = new ServiceEventListener(event as string, handler, () => {
      this.eventListeners[event] = this.eventListeners[event]?.filter((l) => l !== listener)
    })
    this.eventListeners[event]!.push(listener)
    return listener
  }

  public async _onCallMethod(caller: ServiceCaller, methodName: string, args: any[]): Promise<any> {
    const self = this as any
    if (typeof self[methodName] !== 'function') {
      throw new Error(`method ${methodName} not found`)
    }
    const finalArgs: any[] = []
    args.forEach((a) => {
      if (typeof a === 'string' && a.startsWith('__func:')) {
        const funcId = a
        finalArgs.push((...funcArgs: any[]) => {
          // const methodKey = `${this._serviceName}.${methodName}`
          // console.debug(`- call proxied func for ${methodKey}:${funcId}`, { funcArgs })
          // event is either from content or popup
          if (caller.tabId) {
            extensionMessaging.sendToContent(caller.tabId, 'proxiedFuncCall', {
              funcId,
              args: funcArgs,
            })
          } else {
            extensionMessaging.sendToPopup('proxiedFuncCall', { funcId, args: funcArgs })
          }
        })
      } else {
        finalArgs.push(a)
      }
    })
    // do method call
    this.lastCaller = caller
    const res = self[methodName](...finalArgs)
    if (res !== undefined && !commonUtils.isPromise(res)) {
      throw new TypeError('public service method must return a promise')
    }
    return res
  }


  public async get<K extends keyof StorageType & string>(key: K): Promise<StorageType[K]> {
    return this.storage.get(key)
  }

  public async set<K extends keyof StorageType & string>(
    key: K,
    value: StorageType[K]
  ): Promise<void> {
    this.storage.set(key, value)
  }

  public async getAll() {
    return this.storage.getAll()
  }

  protected emit<E extends keyof Events>(eventName: E, data: Events[E]) {
    const listeners = this.eventListeners[eventName]
    if (listeners) {
      listeners.forEach((l) => l.call(data))
    }
    extensionMessaging.broadcastFromBackground('serviceEvent', {
      serviceName: this._serviceName,
      eventName,
      data,
    })
  }

  /**
   * fetch remote data and cache to storage
   * if useCache is true, will return cached data first
   */
  protected async _fetchWithCache<K extends keyof StorageType & string>(
    storageKey: K,
    fetcher: () => Promise<StorageType[K]>,
    cacheOptions?: CommonCacheOptions
  ) {
    const { useCache = true, autoUpdate = true, cacheOnly = false } = cacheOptions || {}
    const updater = async () => {
      const newData = await fetcher()
      this.storage.set(storageKey, newData)
      return newData
    }
    if (useCache || cacheOnly) {
      const cachedData = await this.storage.get(storageKey)
      if (cacheOnly) {
        return cachedData
      }
      // if cache is not empty, use it, and check if autoUpdate is needed
      if (cachedData && !isEmpty(cachedData)) {
        // console.debug('cache hit', storageKey, cachedData)
        if (autoUpdate) {
          // console.debug('trigger auto update', storageKey)
          updater()
        }
        return cachedData
      }
    }
    // console.debug('cache miss, fetch now', storageKey)
    return await updater()
  }

  /** init should only be called from background */
  protected abstract onInit(): void | Promise<void>
}

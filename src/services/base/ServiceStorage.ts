/* eslint-disable @typescript-eslint/no-explicit-any */
import { defaults, isEmpty } from 'lodash'
import Browser from 'webextension-polyfill'

export class ServiceStorage<T extends Object> {
  constructor(private prefix: string, private defaultValues: T) { }

  public addChangeListener(listener: (changedValues: Partial<T>) => void) {
    Browser.storage.local.onChanged.addListener((changes) => {
      const _changes: Partial<T> = {}
      if (this.prefix) {
        for (const key of Object.keys(changes)) {
          if (key.startsWith(this.prefix)) {
            _changes[this.decodeKey(key)] = this.normalizeValue(changes[key].newValue)
          }
        }
      } else {
        for (const key of Object.keys(changes)) {
          if (key.split('.').length === 1) {
            _changes[this.decodeKey(key)] = this.normalizeValue(changes[key].newValue)
          }
        }
      }
      if (!isEmpty(_changes)) {
        listener(_changes)
      }
    })
  }

  async get<K extends keyof T & string>(key: K): Promise<T[K]> {
    const _key = this.encodeKey(key)
    const res = await Browser.storage.local.get(_key)
    let value: T[K] = this.normalizeValue(res[_key] as T[K])
    if (value === undefined) {
      value = this.defaultValues[key]
    }
    // console.debug('got storage key', key, value)
    return value
  }

  async set<K extends keyof T & string>(key: K, value: T[K]): Promise<void> {
    // console.debug('set key', key, value)
    const data: Partial<T> = { [key]: value } as any
    return this.update(data)
  }

  async getAll(): Promise<T> {
    const keys = Object.keys(this.defaultValues).map((k) => this.encodeKey(k as any))
    const res = await Browser.storage.local.get(keys)
    if (!res) {
      return this.defaultValues
    }
    return defaults(this.transformValues(res), this.defaultValues)
  }

  async update(partialData: Partial<T>) {
    // console.debug('batch set keys', partialData)
    await Browser.storage.local.set(this.transformValues(partialData))
  }

  private encodeKey(key: keyof T & string) {
    if (!this.prefix) {
      return key
    }
    return `${this.prefix}.${key}`
  }

  private decodeKey(key: string): keyof T & string {
    if (!this.prefix) {
      return key as keyof T & string
    }
    return key.replace(`${this.prefix}.`, '') as keyof T & string
  }

  private transformValues(values: any,) {
    const finalValues = {} as any
    const availKeysSet = new Set(Object.keys(this.defaultValues as object))
    for (const key of Object.keys(values)) {
      const _key = this.decodeKey(key)
      if (availKeysSet.has(_key)) {
        finalValues[_key] = this.normalizeValue(values[key])
      }
    }
    // console.debug('got all storage keys', values)
    return finalValues
  }

  private normalizeValue<V>(value: V): V {
    return value
  }
}

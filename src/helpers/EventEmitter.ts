/* eslint-disable @typescript-eslint/no-empty-interface */
/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * NOTE:
 * @dependencyLevel 0
 * 这个模块不能引用其他任何模块 (type 方式或第三方依赖除外)
 */

type Handler<D> = (data: D) => void

export namespace EventEmitter {
  // tslint:disable-next-line:no-empty-interface
  export interface EmittableEvents {}
}

type EmittableEvents = EventEmitter.EmittableEvents

class EventListener {
  public emitter: EventEmitter<any>
  public event: string
  public handler: Handler<any>
  public destroyed = false
  public listenBy: any

  constructor(event: string, handler: Handler<any>, emitter: EventEmitter<any>, listenBy: any) {
    this.event = event
    this.handler = handler
    this.emitter = emitter
    this.listenBy = listenBy
  }

  public unregister() {
    this.emitter.off(this.event, this)
    this._destroy()
  }

  public _destroy(): boolean {
    if (this.destroyed) {
      return false
    }
    this.handler = null as any
    this.emitter = null as any
    this.destroyed = true
    return true
  }
}

export class EventEmitter<E extends EmittableEvents> {
  protected _events: {
    [eventName in keyof E]?: EventListener[]
  } = {}

  /**
   * Bind a handler to the event emitted by this object, similar to addEventListener in the native js, the event that can be listened to is specified by the E parameter
   * @param event Event name, must be a key in the E parameter
   * @param handler Event handler, will be called when the event occurs, the type of data in the parameter is determined by the parameter
   */
  public on<N extends keyof E>(event: N, handler: Handler<E[N]>): EventListener {
    if (!handler) {
      throw new TypeError('invalid handler! --EventEmitter')
    }
    if (!this._events[event]) {
      this._events[event] = []
    }
    const listener = new EventListener(event as string, handler, this, null)
    this._events[event]?.push(listener)
    return listener
  }

  public listenBy<N extends keyof E>(object: any, event: N, handler: Handler<E[N]>): EventListener {
    if (!handler) {
      throw new TypeError('invalid handler! --EventEmitter')
    }
    if (!this._events[event]) {
      this._events[event] = []
    }
    const listener = new EventListener(event as string, handler, this, object)
    this._events[event]?.push(listener)
    return listener
  }

  /**
   * Bind an event handler to the object. The handler is executed whenever the event is triggered.
   * @param event A string containing one or more JavaScript event types, such as "click" or "submit," or custom event names.
   * @param handler A function to execute each time the event is triggered.
   */
  public once<N extends keyof E>(event: N, handler: Handler<E[N]>): EventListener {
    const listener = this.on(event, (data) => {
      handler(data)
      listener.unregister()
    })
    return listener
  }

  /**
   * Emit an event, the event can be sent by the E parameter, after the emission, the response listener will be called
   * @param event event name, must be the key in the E parameter
   * @param data event data, the type is specified by the E parameter
   */
  public emit<N extends keyof E>(event: N, data: E[N] = null as any): boolean {
    if (!this._events[event]) {
      return false
    }
    const remains: EventListener[] = []
    for (const listener of this._events[event]!) {
      if (listener.destroyed) {
        continue
      }
      remains.push(listener)
      listener.handler.call(this, data)
    }
    return true
  }

  /**
   * Remove an event listener.
   * @param event The name of the event to remove
   * @param target The listener to remove. Only necessary if you want to remove a single listener
   */
  public off<N extends keyof E>(event: N, target?: EventListener): boolean {
    if (!this._events[event]) {
      return false
    }
    if (target) {
      for (let arr = this._events[event], i = 0; i < arr!.length; i++) {
        const listener = arr![i]
        if (!(listener === target)) {
          continue
        }
        this._events[event] = this._events[event]?.filter((l) => {
          return l !== listener
        })
        if (this._events[event]?.length === 0) {
          delete this._events[event]
        }
        return true
      }
      console.error(target, this)
      console.error(`Cannot find listener of ${event as any} --EventEmitter`)
      return false
    }
    for (let arr = this._events[event], i = 0; i < arr!.length; i++) {
      const listener = arr![i]
      this._events[event]![i] = null as any
      listener._destroy()
    }
    delete this._events[event]
    return true
  }

  public stopListenBy(object: any) {
    // eslint-disable-next-line no-restricted-syntax
    for (const key in this._events) {
      this._events[key] = this._events[key]?.filter((l) => {
        if (l.listenBy === object) {
          l._destroy()
          return false
        }
        return true
      })
    }
  }

  public removeAllListeners() {
    // eslint-disable-next-line no-restricted-syntax
    for (const name in this._events) {
      const events = this._events[name]
      if (!events) {
        continue
      }
      for (let arr = events, i = 0; i < arr!.length; i++) {
        events![i] = null as any
      }
      this._events[name] = null as any
    }
  }
}

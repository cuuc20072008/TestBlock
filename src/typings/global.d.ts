/* eslint-disable @typescript-eslint/no-explicit-any */
/// <reference types="react" />

interface RenderRoot {
  renderRoot: (element: ReactElement) => void
  container: HTMLElement | ShadowRoot
}

type Constructor<T> = new (...args: any[]) => T

type AnyFunc = (...args: any[]) => any

declare module 'pdfjs-dist/build/pdf.worker.entry' {
  const pdfjsWorker: string
  export default pdfjsWorker
}

declare module '*.module.less' {
  const classes: CSSModuleClasses
  export default classes
}

declare module '*.less' {
  const css: string
  export default css
}

interface CommonCacheOptions {
  /** 是否使用缓存 */
  useCache?: boolean
  /** 配合 useCache 使用，是否触发异步自动更新 */
  autoUpdate?: boolean
  /**
   * 是否只用缓存
   * 指定此选项时不会触发更新
   * 相当于 useCache = true, autoUpdate = false
   */
  cacheOnly?: boolean
}
import { makeObservable, observable } from 'mobx'
class UiController {
  // 需要保持至少一个 observable 属性，否则 MobX 会报错
  @observable test: null | number = null
  constructor() {
    makeObservable(this)
  }
}

export const uiController = new UiController()

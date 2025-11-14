import { EventEmitter } from '@/helpers/EventEmitter'
import { makeObservable, observable } from 'mobx'

class UserController extends EventEmitter<{}> {
  // 需要保持至少一个 observable 属性，否则 MobX 会报错
  @observable currentTab: null | number = null
  constructor() {
    super()
    makeObservable(this)
  }

  public async init() {
    await this.loadConfigs()
    await this.addConfigListeners()
  }

  private loadConfigs() { }
  private addConfigListeners() { }

}

export const userController = new UserController()

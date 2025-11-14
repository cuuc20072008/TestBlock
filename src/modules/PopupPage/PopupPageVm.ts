import { BaseVm } from '@/mobxTools'
import { PopupPageProps } from './PopupPage'
import { observable } from 'mobx'

export class PopupPageVm extends BaseVm<PopupPageProps> {
  props!: PopupPageProps
  @observable status = "init"

  public async onViewCreate() { }

  public onViewDestroy(): void {
    // view 被销毁后执行
  }

}
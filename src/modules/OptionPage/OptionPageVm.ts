import { BaseVm } from '@/mobxTools'
import { OptionPageProps } from './OptionPage'
import { observable } from 'mobx'

export class OptionPageVm extends BaseVm<OptionPageProps> {
  props!: OptionPageProps
  @observable status = "init"

  public async onViewCreate() { }

  public onViewDestroy(): void {
    // view 被销毁后执行
  }

}
import { BaseVm } from '@/mobxTools'
import { observable } from 'mobx'
import type { TemplateNameProps } from './TemplateName'

export class SettingsRowItemVm extends BaseVm<TemplateNameProps> {
  /** props 不应该被修饰为 state */
  props!: TemplateNameProps

  // states
  @observable someState = true

  public onViewCreate(): void {
    // view 被创建完成后执行
  }

  public onViewDestroy(): void {
    // view 被销毁后执行
  }
}

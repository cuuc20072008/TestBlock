import { BaseVm } from '@/mobxTools'
import type { ContentRootProps } from './ContentRoot'

export class ContentRootVm extends BaseVm<ContentRootProps> {
  /** props 不应该被修饰为 state */
  props!: ContentRootProps

  public onViewCreate(): void {
    // do nothing
  }

  public onViewDestroy(): void {
    // view 被销毁后执行
  }
}

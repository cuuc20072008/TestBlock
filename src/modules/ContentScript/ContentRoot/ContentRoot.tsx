import { commonUtils } from "@/helpers/commonUtils"
import { ComponentFactory, ViewProps } from "@/mobxTools"
import classNames from "classnames"
import style from "./ContentRoot.module.less"
import { ContentRootVm } from "./ContentRootVm"

/** ContentRoot 组件的 Props */
export type ContentRootProps = ViewProps<{ isIframe: boolean }>

/**
 * @author cheng
 */
export const ContentRoot = ComponentFactory.createComponent(
  "ContentRoot",
  ContentRootVm,
  (vm) => {
    const handlers = commonUtils.defaultRootHandlers()
    return (
      <div>
        <div className={classNames(style.contentRoot)} {...handlers}></div>
      </div>
    )
  }
)

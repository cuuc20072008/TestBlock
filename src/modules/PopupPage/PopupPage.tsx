/* eslint-disable complexity */
import { ComponentFactory, ViewProps } from "@/mobxTools"
import classNames from "classnames"
import styles from "./PopupPage.module.less"
import { PopupPageVm } from "./PopupPageVm"

/** PopupPage 组件的 Props */
export type PopupPageProps = ViewProps<{
  // 在这里添加 props
}>

export const PopupPage = ComponentFactory.createComponent(
  "PopupPage",
  PopupPageVm,
  (vm) => {
    return <section className={classNames(styles.popupPage)}>
    </section>
  }
)

export default PopupPage

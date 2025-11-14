/* eslint-disable complexity */
import { ComponentFactory, ViewProps } from "@/mobxTools"
import classNames from "classnames"
import styles from "./OptionPage.module.less"
import { OptionPageVm } from "./OptionPageVm"

/** OptionPage 组件的 Props */
export type OptionPageProps = ViewProps<{
  // 在这里添加 props
}>

export const OptionPage = ComponentFactory.createComponent(
  "OptionPage",
  OptionPageVm,
  (vm) => {
    return <section className={classNames(styles.optionPage)}></section>
  }
)

export default OptionPage

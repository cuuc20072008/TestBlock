import { ComponentFactory } from '@/mobxTools'
import classNames from 'classnames'
import style from './TemplateName.module.less'
import { TemplateNameVm } from './TemplateNameVm'

/** TemplateName 组件的 Props */
export type TemplateNameProps = {}

/**
 * @author TODO
 * (在这里对组件进行说明)
 */
export const TemplateName = ComponentFactory.createComponent(
  'TemplateName',
  TemplateNameVm,
  (vm) => {
    return <div className={classNames(style.templateName)}>TemplateName Component</div>
  }
)

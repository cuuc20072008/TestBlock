import { ConfigService, configService } from './configService'
import { UserService, userService } from './userService'

const services = {
  config: configService,
  user: userService,
}

const nameMapping = {
  [ConfigService.serviceName]: configService,
  [UserService.serviceName]: userService,
}

const initOrder = [
  configService,
  userService,
]

const serviceCnt = Object.keys(services).length

if (Object.keys(nameMapping).length !== serviceCnt || initOrder.length !== serviceCnt) {
  throw new Error('service count not match, please check')
}

export type ServiceIndexType = typeof services
export const serviceIndex = {
  services,
  nameMap: nameMapping,
  initOrder,
}

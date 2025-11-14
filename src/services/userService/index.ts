export * from './UserService'
export * from './serviceTypes'

import { ServiceProxy } from '../base'
import { UserService } from './UserService'

export const userService = new ServiceProxy(
  UserService.serviceName,
  UserService
) as unknown as UserService

export * from './ConfigService'
export * from './serviceTypes'

import { ServiceProxy } from '../base'
import { ConfigService } from './ConfigService'

export const configService = new ServiceProxy(
  ConfigService.serviceName,
  ConfigService
) as unknown as ConfigService

import { BaseService } from '../base'
import { ConfigServiceTypes as Types } from './serviceTypes'

type StorageData = Types.StorageData

interface ConfigServiceEvents {
  storageChange: Partial<StorageData>
}

export class ConfigService extends BaseService<StorageData, ConfigServiceEvents> {
  static serviceName = 'ConfigService'
  protected storagePrefix = 'configService'
  protected defaultStorageValues: StorageData = {}

  protected onInit() {
    this.addStorageChangeListener()
  }

  private addStorageChangeListener() {
    this.storage.addChangeListener((changedValues) => {
      this.emit('storageChange', changedValues || {})
    })
  }

  public async keepAlive() {
    return 'keep alive'
  }
}

import { BaseService } from '../base'
import { UserServiceTypes as Types } from './serviceTypes'

interface ServiceEvents {
  storageChange: Partial<Types.StorageData>
}

export class UserService extends BaseService<Types.StorageData, ServiceEvents> {
  static serviceName = 'UserService'
  protected storagePrefix = 'userService'
  protected defaultStorageValues: Types.StorageData = {}

  protected async onInit() {
    this.addStorageChangeListener()
  }

  private addStorageChangeListener() {
    this.storage.addChangeListener((changedValues) => {
      this.emit('storageChange', changedValues || {})
    })
  }

}

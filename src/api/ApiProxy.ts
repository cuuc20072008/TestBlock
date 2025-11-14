/* eslint-disable @typescript-eslint/no-explicit-any */
import { commonUtils } from '@/helpers/commonUtils'
import { envHelper } from '@/helpers/envHelper'

export type MethodType = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
interface ReqInfo {
  url: string
  method: MethodType
  headers: Record<string, string>
  bodyArgs: APIBodyArgCollection
  camelize: boolean
  controller?: AbortController
}

type APIQueryArgCollection = ApiTypes.APIBodyArgCollection
type APIBodyArgCollection = ApiTypes.APIBodyArgCollection

export class ApiProxy {
  public async request(
    method: MethodType,
    pathPrefix: string,
    urlArgs: APIQueryArgCollection = {},
    bodyArgs: APIBodyArgCollection = {},
    camelize = true,
    controller?: AbortController
  ): Promise<any> {
    let path = ''
    if (path.indexOf('http') === 0) {
      path = commonUtils.underlizeKey(path)
    } else {
      path = `${envHelper.host}${envHelper.apiBasePath}${commonUtils.underlizeKey(pathPrefix)}`
    }
    const url = commonUtils.genApiUrl(path, commonUtils.underlize(urlArgs || {}))
    const headers = await this.getExtraHeaders()
    return this.doRequest({
      url,
      headers,
      method,
      bodyArgs,
      camelize,
      controller,
    })
  }

  private doRequest(reqInfo: ReqInfo): Promise<any> {
    const body: RequestInit = {
      method: reqInfo.method,
      headers: reqInfo.headers,
      signal: reqInfo.controller?.signal,
    }
    if (reqInfo.method === 'POST') {
      body.body = JSON.stringify(commonUtils.underlize(reqInfo.bodyArgs || {}))
    }
    const req = fetch(reqInfo.url, body)
    return req
      .then((res) => {
        if (res.status >= 200 && res.status < 300) {
          return res.json()
        }
        throw commonUtils.camelize(res)
      })
      .then((res) => {
        if (res.success) {
          if (reqInfo.camelize) {
            return commonUtils.camelize(res)
          }
          return res
        }
        throw commonUtils.camelize(res)
      })
  }

  private async getExtraHeaders(): Promise<{ [key: string]: string }> {
    const { extensionVersion } = await commonUtils.getExtensionInfo()
    return {
      'X-Extension-Version': extensionVersion,
    }
  }
}

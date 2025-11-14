/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-inner-declarations */
import { ApiProxy } from './ApiProxy'

type APIQueryArgCollection = ApiTypes.APIQueryArgCollection
type APIBodyArgCollection = ApiTypes.APIBodyArgCollection
type ApiBaseResult = ApiTypes.ApiBaseResult
/**
 * 发送 get 请求
 * @param path 请求路径
 * @param urlArgs query参数，参数名会自动被转化成下划线命名法
 */
export function get<T = {}>(
  path: string,
  urlArgs?: APIQueryArgCollection,
  bodyArgs?: APIBodyArgCollection,
  camelize?: boolean,
  controller?: AbortController
): Promise<T> {
  return new ApiProxy().request('GET', path, urlArgs, bodyArgs, camelize, controller)
}

/**
 * 发送 post 请求
 * @param path 请求路径
 * @param urlArgs query参数，参数名会自动被转化成下划线命名法
 * @param bodyArgs body参数，参数名会自动被转化成下划线命名法
 */
export function post<T = {}>(
  path: string,
  urlArgs?: APIQueryArgCollection,
  bodyArgs?: APIBodyArgCollection,
  camelize?: boolean,
  controller?: AbortController
): Promise<T> {
  return new ApiProxy().request('POST', path, urlArgs, bodyArgs, camelize, controller)
}

export namespace api {

}
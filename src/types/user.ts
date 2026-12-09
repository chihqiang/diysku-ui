/** 用户相关数据类型。 */
import type { Address } from './common'
import type { UserRole } from './enums'

export interface User {
  /** 用户唯一标识。 */
  id: string
  /** 用户显示名称。 */
  name: string
  /** 用户邮箱，用于登录与联系。 */
  email: string
  /** 用户角色，决定权限范围。 */
  role: UserRole
  /** 用户联系电话。 */
  phone?: string
  /** 用户头像图片地址。 */
  avatarUrl?: string
  /** 用户默认收货地址。 */
  defaultAddress?: Address
  /** 用户注册时间（ISO 日期字符串）。 */
  createdAt: string
}

export interface AuthSession {
  /** 用于接口鉴权的访问令牌。 */
  accessToken: string
  /** 当前登录用户信息。 */
  user: User
}

export interface LoginInput {
  /** 登录邮箱。 */
  email: string
  /** 登录密码。 */
  password: string
}

export interface RegisterInput {
  /** 注册用户显示名称。 */
  name: string
  /** 注册邮箱。 */
  email: string
  /** 注册密码。 */
  password: string
}

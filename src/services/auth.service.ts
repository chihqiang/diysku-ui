/** 认证相关的接口服务。 */
import type { AuthSession, LoginInput, RegisterInput, User } from '@/types'

import { http } from '@/utils/http'

/**
 * 使用账号密码登录。
 */
export function login(input: LoginInput): Promise<AuthSession> {
  return http.post<AuthSession>('/api/auth/login', input)
}

/**
 * 注册新用户账号。
 */
export function register(input: RegisterInput): Promise<AuthSession> {
  return http.post<AuthSession>('/api/auth/register', input)
}

/**
 * 更新当前用户的个人资料。
 */
export function updateProfile(
  userId: string,
  patch: Partial<Pick<User, 'name' | 'phone' | 'defaultAddress'>>,
): Promise<User> {
  return http.patch<User>(`/api/users/${encodeURIComponent(userId)}`, patch)
}

/**
 * 按标识符查询用户。
 */
export function getUserById(userId: string): Promise<User | undefined> {
  return http.get<User | undefined>(`/api/users/${encodeURIComponent(userId)}`)
}

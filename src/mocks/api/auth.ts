/** 模拟认证接口。 */
import type { AuthSession, LoginInput, RegisterInput, User } from '@/types'
import { UserRole } from '@/types'
import { mockDb } from '@/mocks/database'
import type { MockUser } from '@/mocks/seed/shop'
import { clone, mockLatency } from '@/utils/async'
import { MockApiError } from '@/mocks/errors'

/**
 * 把内部用户数据转换为公开用户信息。
 */
function toPublicUser(user: MockUser): User {
  const { password: _password, ...publicUser } = user
  return clone(publicUser)
}

/**
 * 使用账号密码登录。
 */
export async function login(input: LoginInput): Promise<AuthSession> {
  await mockLatency()
  const email = input.email.trim().toLowerCase()
  const user = mockDb.users.find((candidate) => candidate.email.toLowerCase() === email)
  if (!user || user.password !== input.password) {
    throw new MockApiError(
      'INVALID_CREDENTIALS',
      'That email and password combination is not right.',
    )
  }
  return {
    accessToken: `mock_${user.id}_${Date.now().toString(36)}`,
    user: toPublicUser(user),
  }
}

/**
 * 注册新用户账号。
 */
export async function register(input: RegisterInput): Promise<AuthSession> {
  await mockLatency()
  const email = input.email.trim().toLowerCase()
  if (mockDb.users.some((candidate) => candidate.email.toLowerCase() === email)) {
    throw new MockApiError('EMAIL_TAKEN', 'An account with that email already exists.')
  }
  const user: MockUser = {
    id: `usr-${Date.now().toString(36)}`,
    name: input.name.trim(),
    email,
    password: input.password,
    role: UserRole.Customer,
    createdAt: new Date().toISOString(),
  }
  mockDb.users.push(user)
  return {
    accessToken: `mock_${user.id}_${Date.now().toString(36)}`,
    user: toPublicUser(user),
  }
}

/**
 * 更新当前用户的个人资料。
 */
export async function updateProfile(
  userId: string,
  patch: Partial<Pick<User, 'name' | 'phone' | 'defaultAddress'>>,
): Promise<User> {
  await mockLatency()
  const user = mockDb.users.find((candidate) => candidate.id === userId)
  if (!user) throw new MockApiError('NOT_FOUND', 'Account not found.')
  Object.assign(user, patch)
  return toPublicUser(user)
}

/**
 * 按标识符查询用户。
 */
export async function getUserById(userId: string): Promise<User | undefined> {
  const user = mockDb.users.find((candidate) => candidate.id === userId)
  return user ? toPublicUser(user) : undefined
}

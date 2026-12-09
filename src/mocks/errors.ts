/** 模拟接口错误类型。 */
export type MockErrorCode =
  'INVALID_CREDENTIALS' | 'EMAIL_TAKEN' | 'NOT_FOUND' | 'INVALID_COUPON' | 'VALIDATION' | 'UNKNOWN'

export class MockApiError extends Error {
  readonly code: MockErrorCode

  constructor(code: MockErrorCode, message: string) {
    super(message)
    this.name = 'MockApiError'
    this.code = code
  }
}

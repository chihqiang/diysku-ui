/** HTTP 请求客户端与 API 响应包处理。 */
export interface ApiResponse<T> {
  /** 业务状态码，0 表示成功。 */
  code: number
  /** 可直接展示的提示信息。 */
  msg: string
  /** 业务数据。 */
  data: T
}

export class ApiError extends Error {
  readonly status: number
  readonly code: number

  constructor(code: number, message: string, status = 500) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

export interface HttpClientOptions {
  baseUrl?: string
  tokenProvider?: () => string | undefined
}

type Query = Record<string, unknown>

function isSuccessCode(code: number): boolean {
  return code === 0 || code === 200
}

export class HttpClient {
  private readonly baseUrl: string
  private readonly tokenProvider: () => string | undefined

  constructor(options: HttpClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
    this.tokenProvider = options.tokenProvider ?? (() => readStoredToken())
  }

  get<T>(path: string, query?: Query): Promise<T> {
    return this.request<T>('GET', path, { query })
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, { body })
  }

  put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PUT', path, { body })
  }

  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PATCH', path, { body })
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>('DELETE', path)
  }

  private buildUrl(path: string, query?: Query): string {
    const url = `${this.baseUrl}${path}`
    if (!query) return url
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue
      params.set(key, String(value))
    }
    const serialized = params.toString()
    return serialized ? `${url}?${serialized}` : url
  }

  private headers(body: unknown): Record<string, string> {
    const token = this.tokenProvider()
    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'Accept-Language': readLocale(),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    }
  }

  private async request<T>(
    method: string,
    path: string,
    options: { query?: Query; body?: unknown } = {},
  ): Promise<T> {
    let response: Response
    try {
      response = await fetch(this.buildUrl(path, options.query), {
        method,
        headers: this.headers(options.body),
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      })
    } catch {
      throw new ApiError(50000, 'The API is unreachable.', 0)
    }

    if (response.status === 204) return undefined as T

    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) {
      throw new ApiError(50001, 'The API returned an invalid response.', response.status)
    }

    const payload = (await response.json()) as Partial<ApiResponse<T>>
    const code = typeof payload.code === 'number' ? payload.code : response.status
    const message = payload.msg ?? `Request failed with status ${response.status}.`

    if (!response.ok || !isSuccessCode(code)) {
      throw new ApiError(code, message, response.status)
    }

    return payload.data as T
  }
}

/**
 * 读取当前界面语言，作为 API 语言协商依据。
 */
function readLocale(): string {
  try {
    return localStorage.getItem('diysku:locale') ?? navigator.language ?? 'en'
  } catch {
    return 'en'
  }
}

/**
 * 从本地存储读取登录令牌。
 */
function readStoredToken(): string | undefined {
  try {
    const session = JSON.parse(localStorage.getItem('diysku:auth') ?? 'null') as {
      session?: { accessToken?: string }
    }
    return session?.session?.accessToken
  } catch {
    return undefined
  }
}

export const http = new HttpClient()

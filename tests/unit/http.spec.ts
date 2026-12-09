import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, HttpClient, http } from '@/utils/http'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function envelope(data: unknown, code = 200, msg = 'OK'): Response {
  return jsonResponse({ code, msg, data })
}

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('HTTP client', () => {
  it('serializes query parameters, attaches the bearer token and unwraps data', async () => {
    localStorage.setItem('diysku:auth', JSON.stringify({ session: { accessToken: 'demo-token' } }))
    const fetchMock = vi.fn().mockResolvedValue(envelope({ items: [] }))
    vi.stubGlobal('fetch', fetchMock)

    const result = await http.get('/api/products', { search: 'tee', page: 2, empty: undefined })

    expect(result).toEqual({ items: [] })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/products?search=tee&page=2',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer demo-token' }),
      }),
    )
  })

  it('can be configured with a base URL and token provider', async () => {
    const fetchMock = vi.fn().mockResolvedValue(envelope({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)
    const client = new HttpClient({
      baseUrl: 'https://api.example.com/',
      tokenProvider: () => 'injected-token',
    })

    await client.get('/api/orders', { page: 1 })

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/api/orders?page=1',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer injected-token' }),
      }),
    )
  })

  it('maps HTTP and business errors to ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(jsonResponse({ code: 404, msg: 'Product not found.', data: null }, 404)),
    )

    await expect(http.get('/api/products/missing')).rejects.toMatchObject({
      name: 'ApiError',
      code: 404,
      status: 404,
    } satisfies Partial<ApiError>)

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(envelope(null, 400, 'Coupon is invalid.')))
    await expect(http.get('/api/coupons')).rejects.toMatchObject({
      code: 400,
      status: 200,
      message: 'Coupon is invalid.',
    })
  })

  it('returns undefined for 204 responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
    await expect(http.delete('/api/designs/1')).resolves.toBeUndefined()
  })
})

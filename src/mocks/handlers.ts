/** 模拟接口请求处理器。 */
import { HttpResponse, http } from 'msw'

import { Locale } from '@/types'
import type {
  CartItem,
  CartTotals,
  Design,
  DesignTemplate,
  LoginInput,
  OrderQuery,
  PlaceOrderInput,
  Product,
  RegisterInput,
  ShopSettings,
  User,
} from '@/types'
import { MockApiError } from '@/mocks/errors'
import { resetMockDatabase } from '@/mocks/database'
import * as authApi from '@/mocks/api/auth'
import * as catalogApi from '@/mocks/api/catalog'
import * as designApi from '@/mocks/api/designs'
import * as orderApi from '@/mocks/api/orders'
import * as shareApi from '@/mocks/api/shares'
import * as outlineApi from '@/mocks/api/outline-requests'

/**
 * 把接口异常转换为标准的错误响应包。
 */
function fail(error: unknown) {
  if (error instanceof MockApiError) {
    const status =
      error.code === 'INVALID_CREDENTIALS'
        ? 401
        : error.code === 'EMAIL_TAKEN'
          ? 409
          : error.code === 'NOT_FOUND'
            ? 404
            : 400
    return HttpResponse.json({ code: status, msg: error.message, data: null }, { status })
  }
  return HttpResponse.json(
    {
      code: 500,
      msg: error instanceof Error ? error.message : 'Mock API error',
      data: null,
    },
    { status: 500 },
  )
}

/**
 * 包装成功响应为统一的 API 响应包。
 */
function ok<T>(data: T, status: number | { status: number } = 200) {
  const statusCode = typeof status === 'number' ? status : status.status
  return HttpResponse.json({ code: 200, msg: 'OK', data }, { status: statusCode })
}

/**
 * 把链接中的查询参数转换为对象。
 */
function requestLocale(request: Request): Locale {
  const language = request.headers.get('accept-language')?.toLowerCase() ?? ''
  return language.startsWith('zh') ? Locale.Chinese : Locale.English
}

function queryObject(url: URL): Record<string, string> {
  return Object.fromEntries(url.searchParams.entries())
}

/**
 * 从链接中解析商品查询参数。
 */
function productQuery(url: URL): catalogApi.ProductQuery {
  const query = queryObject(url)
  return {
    page: query.page ? Number(query.page) : undefined,
    pageSize: query.pageSize ? Number(query.pageSize) : undefined,
    search: query.search,
    categoryId: query.categoryId,
    sort: query.sort,
    status: query.status,
    categorySlug: query.categorySlug,
    collection: query.collection,
    featured: query.featured === undefined ? undefined : query.featured === 'true',
  }
}

export const handlers = [
  http.get('/api/products', async ({ request }) => {
    try {
      const url = new URL(request.url)
      return ok(await catalogApi.listProducts(productQuery(url), requestLocale(request)))
    } catch (error) {
      return fail(error)
    }
  }),
  http.get('/api/products/slug/:slug', async ({ params, request }) => {
    try {
      return ok(
        (await catalogApi.getProductBySlug(String(params.slug), requestLocale(request))) ?? null,
      )
    } catch (error) {
      return fail(error)
    }
  }),
  http.get('/api/products/:id/related', async ({ params, request }) => {
    try {
      const product = await catalogApi.getProductById(String(params.id))
      if (!product) return ok([])
      const limit = Number(new URL(request.url).searchParams.get('limit') ?? 4)
      return ok(await catalogApi.getRelatedProducts(product, limit, requestLocale(request)))
    } catch (error) {
      return fail(error)
    }
  }),
  http.get('/api/products/:id', async ({ params, request }) => {
    try {
      return ok(
        (await catalogApi.getProductById(String(params.id), requestLocale(request))) ?? null,
      )
    } catch (error) {
      return fail(error)
    }
  }),
  http.post('/api/products', async ({ request }) => {
    try {
      const body = (await request.json()) as catalogApi.ProductInput
      return ok(await catalogApi.createProduct(body, requestLocale(request)), { status: 201 })
    } catch (error) {
      return fail(error)
    }
  }),
  http.put('/api/products/:id', async ({ params, request }) => {
    try {
      return ok(
        await catalogApi.updateProduct(
          String(params.id),
          (await request.json()) as Partial<Product>,
          requestLocale(request),
        ),
      )
    } catch (error) {
      return fail(error)
    }
  }),
  http.delete('/api/products/:id', async ({ params }) => {
    try {
      await catalogApi.deleteProduct(String(params.id))
      return ok(null)
    } catch (error) {
      return fail(error)
    }
  }),
  http.post('/api/products/:id/duplicate', async ({ params, request }) => {
    try {
      return ok(await catalogApi.duplicateProduct(String(params.id), requestLocale(request)), {
        status: 201,
      })
    } catch (error) {
      return fail(error)
    }
  }),
  http.get('/api/categories', async ({ request }) => {
    const url = new URL(request.url)
    return ok(await catalogApi.listCategories(url.searchParams.get('type') as never))
  }),
  http.get('/api/templates', async ({ request }) => {
    const url = new URL(request.url)
    return ok(
      await catalogApi.listTemplates(
        url.searchParams.get('categoryId') ?? undefined,
        requestLocale(request),
      ),
    )
  }),
  http.get('/api/cliparts', async ({ request }) => {
    const url = new URL(request.url)
    return ok(
      await catalogApi.listCliparts(
        url.searchParams.get('categoryId') ?? undefined,
        requestLocale(request),
      ),
    )
  }),
  http.get('/api/fonts', async () => ok(await catalogApi.listFonts())),
  http.get('/api/testimonials', async () => ok(await catalogApi.listTestimonials())),
  http.get('/api/settings', async () => ok(await catalogApi.getSettings())),
  http.put('/api/settings', async ({ request }) => {
    try {
      return ok(await catalogApi.updateSettings((await request.json()) as Partial<ShopSettings>))
    } catch (error) {
      return fail(error)
    }
  }),
  http.put('/api/templates/:id', async ({ params, request }) => {
    try {
      return ok(
        await catalogApi.updateTemplate(
          String(params.id),
          (await request.json()) as Partial<DesignTemplate>,
        ),
      )
    } catch (error) {
      return fail(error)
    }
  }),
  http.delete('/api/templates/:id', async ({ params }) => {
    await catalogApi.deleteTemplate(String(params.id))
    return ok(null)
  }),
  http.put('/api/cliparts/:id', async ({ params, request }) => {
    try {
      return ok(
        await catalogApi.updateClipart(
          String(params.id),
          (await request.json()) as Partial<import('@/types').Clipart>,
        ),
      )
    } catch (error) {
      return fail(error)
    }
  }),
  http.delete('/api/cliparts/:id', async ({ params }) => {
    await catalogApi.deleteClipart(String(params.id))
    return ok(null)
  }),
  http.post('/api/auth/login', async ({ request }) => {
    try {
      return ok(await authApi.login((await request.json()) as LoginInput))
    } catch (error) {
      return fail(error)
    }
  }),
  http.post('/api/auth/register', async ({ request }) => {
    try {
      return ok(await authApi.register((await request.json()) as RegisterInput), {
        status: 201,
      })
    } catch (error) {
      return fail(error)
    }
  }),
  http.get('/api/users/:id', async ({ params }) => {
    try {
      return ok((await authApi.getUserById(String(params.id))) ?? null)
    } catch (error) {
      return fail(error)
    }
  }),
  http.patch('/api/users/:id', async ({ params, request }) => {
    try {
      return ok(
        await authApi.updateProfile(
          String(params.id),
          (await request.json()) as Partial<Pick<User, 'name' | 'phone' | 'defaultAddress'>>,
        ),
      )
    } catch (error) {
      return fail(error)
    }
  }),
  http.get('/api/orders', async ({ request }) => {
    try {
      return ok(await orderApi.listOrders(queryObject(new URL(request.url)) as OrderQuery))
    } catch (error) {
      return fail(error)
    }
  }),
  http.get('/api/orders/:id', async ({ params }) => {
    try {
      return ok((await orderApi.getOrder(String(params.id))) ?? null)
    } catch (error) {
      return fail(error)
    }
  }),
  http.post('/api/orders', async ({ request }) => {
    try {
      const body = (await request.json()) as {
        input: PlaceOrderInput
        cartItems: CartItem[]
        totals: CartTotals
      }
      return ok(await orderApi.placeOrder(body.input, body.cartItems, body.totals), {
        status: 201,
      })
    } catch (error) {
      return fail(error)
    }
  }),
  http.patch('/api/orders/:id/status', async ({ params, request }) => {
    try {
      const body = (await request.json()) as { status: OrderQuery['status'] }
      return ok(await orderApi.updateOrderStatus(String(params.id), body.status as never))
    } catch (error) {
      return fail(error)
    }
  }),
  http.get('/api/dashboard', async () => ok(await orderApi.getDashboardStats())),
  http.post('/api/admin/reset', async () => {
    resetMockDatabase()
    return ok({ ok: true })
  }),
  http.get('/api/designs', async () => ok(await designApi.listDesigns())),
  http.get('/api/designs/:id', async ({ params }) => {
    try {
      return ok((await designApi.getDesign(String(params.id))) ?? null)
    } catch (error) {
      return fail(error)
    }
  }),
  http.post('/api/designs', async ({ request }) => {
    try {
      return ok(await designApi.saveDesign((await request.json()) as Design), {
        status: 201,
      })
    } catch (error) {
      return fail(error)
    }
  }),
  http.delete('/api/designs/:id', async ({ params }) => {
    await designApi.deleteDesign(String(params.id))
    return ok(null)
  }),
  http.post('/api/shares', async ({ request }) => {
    try {
      const body = (await request.json()) as {
        design: Parameters<typeof shareApi.saveSharedDesign>[0]
        productSlug: string
        title: string
      }
      return ok(await shareApi.saveSharedDesign(body.design, body.productSlug, body.title), {
        status: 201,
      })
    } catch (error) {
      return fail(error)
    }
  }),
  http.get('/api/shares/:id', async ({ params }) => {
    try {
      return ok((await shareApi.getSharedDesign(String(params.id))) ?? null)
    } catch (error) {
      return fail(error)
    }
  }),
  http.post('/api/outline-requests', async ({ request }) => {
    try {
      const body = (await request.json()) as Parameters<typeof outlineApi.createOutlineRequest>[0]
      return ok(await outlineApi.createOutlineRequest(body), { status: 201 })
    } catch (error) {
      return fail(error)
    }
  }),
  http.get('/api/outline-requests', async ({ request }) => {
    const url = new URL(request.url)
    const query = Object.fromEntries(url.searchParams.entries()) as never
    return ok(await outlineApi.listOutlineRequests(query))
  }),
  http.get('/api/outline-requests/:id/files', async ({ params }) => {
    try {
      return ok((await outlineApi.getOutlineRequestFiles(String(params.id))) ?? null)
    } catch (error) {
      return fail(error)
    }
  }),
  http.get('/api/outline-requests/:id', async ({ params }) => {
    try {
      return ok((await outlineApi.getOutlineRequest(String(params.id))) ?? null)
    } catch (error) {
      return fail(error)
    }
  }),
  http.patch('/api/outline-requests/:id/quote', async ({ params, request }) => {
    try {
      return ok(
        await outlineApi.quoteOutlineRequest(
          String(params.id),
          (await request.json()) as Parameters<typeof outlineApi.quoteOutlineRequest>[1],
        ),
      )
    } catch (error) {
      return fail(error)
    }
  }),
  http.patch('/api/outline-requests/:id/accept', async ({ params }) => {
    try {
      return ok(await outlineApi.acceptOutlineQuote(String(params.id)))
    } catch (error) {
      return fail(error)
    }
  }),
  http.patch('/api/outline-requests/:id/pay', async ({ params }) => {
    try {
      return ok(await outlineApi.payOutlineRequest(String(params.id)))
    } catch (error) {
      return fail(error)
    }
  }),
  http.patch('/api/outline-requests/:id/status', async ({ params, request }) => {
    try {
      const body = (await request.json()) as {
        status: Parameters<typeof outlineApi.updateOutlineRequestStatus>[1]
      }
      return ok(await outlineApi.updateOutlineRequestStatus(String(params.id), body.status))
    } catch (error) {
      return fail(error)
    }
  }),
]

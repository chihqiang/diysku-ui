# 架构说明

本文说明 `diysku-ui` 的整体结构、状态归属以及扩展方式。

## 1. 总体结构

```mermaid
flowchart LR
  UI["Vue 页面与组件"] --> Q["TanStack Query"]
  UI --> S["Pinia Store"]
  Q --> SVC["类型化 Service"]
  S --> SVC
  SVC --> HTTP["fetch HTTP 客户端"]
  HTTP --> MSW["MSW Mock API（开发）"]
  MSW --> DB["响应式 Mock 数据库（localStorage）"]
  MSW --> IDB["设计/分享存储（IndexedDB）"]
  HTTP -. "关闭 Mock + VITE_API_BASE_URL" .-> API["真实后端"]
```

- **页面和组件**负责渲染 UI，并调用组合式函数或 Store。
- **TanStack Query** 管理“服务端状态”：商品目录、订单、看板统计。
- **Pinia** 管理客户端状态：登录态、购物车、店铺设置、UI 浮层。
- **Service** 是访问数据的唯一入口，只依赖 `src/utils/http.ts` 的 `HttpClient`，请求标准 `/api/*`。
- **MSW** 在开发/演示环境拦截 HTTP，handler 调用 `src/mocks/api/*` 的实现。
- **Mock 数据库**是响应式对象，持久化到 `localStorage`；设计/分享快照在 IndexedDB。
- 生产环境关闭 MSW 后，同一个 HTTP 客户端直接请求 `VITE_API_BASE_URL`。

页面不直接依赖 `src/mocks`。`src/mocks` 只在浏览器启动时注册 Service Worker，或由测试
直接调用。

## 2. 目录职责

| 目录                    | 职责                                                        |
| ----------------------- | ----------------------------------------------------------- |
| `src/pages`             | 路由级页面。保持轻薄：组合组件、查询数据、分发 Store 动作。 |
| `src/layouts`           | 商城、账户、管理后台的外壳布局。                            |
| `src/components/ui`     | 设计系统基础组件，不包含业务逻辑。                          |
| `src/components/shop`   | 可复用的商城展示组件（商品卡片、分类卡片、评价）。          |
| `src/components/studio` | 画布、工具面板、属性面板、模板预览、素材图形。              |
| `src/stores`            | 长期存在的客户端状态与动作。                                |
| `src/services`          | HTTP 客户端封装；函数签名独立于 Mock 实现。                 |
| `src/types`             | 枚举和接口，所有共享模型都放在这里。                        |
| `src/utils`             | 纯函数工具（价格、金额、日期、分页、校验）。                |
| `src/mocks`             | MSW handlers、Mock API 实现和种子数据。                     |
| `src/constants`         | 静态 UI 常量（导航、国家）。                                |
| `src/i18n`              | 语言包、运行时、日期 locale 和商品目录翻译。                |
| `src/composables`       | 基于 i18n 的共享标签/商品文案组合式函数。                   |

## 3. 领域模型

公共契约统一从 `src/types/index.ts` 导出。

### 枚举

`Currency`、`Locale`、`ProductStatus`、`ProductStageSide`、`ProductOptionType`、
`PrintMethod`、`CategoryType`、`DesignObjectKind`、`TextEffect`、`ShapeKind`、
`FontCategory`、`DesignStatus`、`OrderStatus`、`PaymentStatus`、`PaymentMethod`、
`ShippingMethod`、`UserRole`、`ProductSort`、`ProductAvailability`。

枚举值会被持久化，因此新增成员时应保持向后兼容，不要随意重命名旧值。

### 主要实体

- `Product`：基础价格（最小货币单位）、设计面、选项、印花方式、规格和图片。
- `DesignTemplate`：归一化的文字/图形/素材图层以及预览配色。
- `Clipart`：SVG path 数据，可在 Fabric 中构建可改色的矢量对象。
- `Design` / `DesignDocument`：带版本的设计容器，保存每个设计面的 Fabric 快照；
  详见 [STUDIO.md](./STUDIO.md)。
- `CartItem`：选项快照、多个印花方式、价格拆分和可选的设计引用。
- `ProductVariant`：选项组合、SKU、绝对价格和可售状态；未命中变体时回退到基础价
  加选项加价。
- `QuantityPriceTier`：数量折扣；商品页、工作台和购物车改数量时都会重新计算单价。
- `ProductPackage`：固定总价的套餐数量；命中时优先于数量折扣。
- `Order`：下单时的客户/地址快照、订单行、金额和状态时间线。
- `User` / `MockUser`：`MockUser` 额外包含明文密码，仅用于演示。

### 金额

所有金额都是**以货币最小单位表示的整数**（美元即美分）。展示格式化在
`utils/money.ts`，计算逻辑在 `utils/pricing.ts`。

## 4. 状态归属

| 状态                     | 归属               | 持久化                                         |
| ------------------------ | ------------------ | ---------------------------------------------- |
| 登录态                   | `stores/auth.ts`   | `pinia-plugin-persistedstate` → `localStorage` |
| 购物车、优惠码、配送方式 | `stores/cart.ts`   | `localStorage`                                 |
| 店铺设置（运行时副本）   | `stores/shop.ts`   | 来源 `/api/settings`                           |
| 抽屉 / 移动端面板        | `stores/ui.ts`     | 无                                             |
| 工作台画布和历史         | `StudioCanvas.vue` | 显式保存设计快照                               |
| 商品/订单/看板           | TanStack Query     | `/api/*`（开发环境 MSW）                       |

店铺设置在 `App.vue` 中加载一次，后台修改后重新加载。购物车总价基于实时设置和
配送选择计算，税率逻辑只有一份。

### Query Key

便于排查缓存失效问题：

- `['products', category, search, sort, page, collection]`：商品列表页
- `['product', slug]`、`['related-products', slug]`：商品详情
- `['home-*']`：首页各区块
- `['account-orders']`、`['account-order-list']`、`['account-order', number]`：账户
- `['account-designs']`：已保存设计
- `['admin-orders']`、`['admin-recent-orders']`、`['admin-dashboard']`：后台
- `['admin-products']`、`['admin-templates']`、`['admin-cliparts']`：后台 CRUD
- `['studio-product']`、`['studio-templates']`、`['studio-cliparts']`、`['studio-fonts']`：工作台

后台的写操作会失效所有受影响的 key，包括公开商品目录和看板。

### 国际化

UI 文案在 `src/i18n/locales/en.ts` 和 `zh-CN.ts`；商品目录数据由 API 按
`Accept-Language` 返回本地化字段，Mock 实现位于 `src/mocks/localization.ts`。
组件中不硬编码用户可见文案。当前语言保存在 `localStorage`，并驱动日期、状态标签、
表单校验和 Toast；切换语言会失效 TanStack Query 缓存。详见 [I18N.md](./I18N.md)。

## 5. HTTP 服务契约

所有 Service 都通过统一的 `fetch` 客户端访问 `/api/*`：

```ts
export function listProducts(query: ProductQuery = {}) {
  return http.get<Paginated<Product>>('/api/products', query as Record<string, unknown>)
}
```

所有接口统一使用响应包：

```json
{ "code": 200, "msg": "OK", "data": { "items": [] } }
```

失败响应：

```json
{ "code": 404, "msg": "Product not found.", "data": null }
```

- `src/utils/http.ts` 的 `HttpClient` 负责 base URL、查询参数、JSON、响应包解包和 `Authorization`。
- Service 只拿到 `data`，不会把 `code` / `msg` 泄漏给页面。
- HTTP 状态码和 `code` 保持一致（成功 `200`，失败 `4xx/5xx`）；`HttpClient` 也兼容部分后端的 `code: 0` 成功约定。
- 失败时抛出 `ApiError`，带 HTTP `status` 和业务 `code`。
- 删除接口也返回统一响应包，`data` 为 `null`；`HttpClient` 同时兼容 `204 No Content`。
- `HttpClient` 支持构造参数注入 `baseUrl` / `tokenProvider`，测试无需依赖环境变量。
- `VITE_API_BASE_URL` 为空时使用同源 `/api`；真实后端可直接使用完整域名。
- `VITE_ENABLE_MOCKS=true` 时浏览器启动 MSW；开发环境默认启用，生产环境默认关闭。
- Mock handler 的延迟、过滤、分页和持久化都在 `src/mocks/api/*` 中，Service 不依赖它们。

### Mock 端点

| 资源      | 端点                                                               |
| --------- | ------------------------------------------------------------------ |
| 商品      | `GET/POST /api/products`，`GET/PUT/DELETE /api/products/:id`       |
| 商品关联  | `GET /api/products/:id/related`，`GET /api/products/slug/:slug`    |
| 目录      | `/api/categories`、`/api/templates`、`/api/cliparts`、`/api/fonts` |
| 认证      | `POST /api/auth/login`、`/api/auth/register`；`/api/users/:id`     |
| 订单      | `GET/POST /api/orders`、`GET /api/orders/:id`、`PATCH .../status`  |
| 设计      | `GET/POST /api/designs`、`GET/DELETE /api/designs/:id`             |
| 分享      | `POST /api/shares`、`GET /api/shares/:id`                          |
| 设置/重置 | `GET/PUT /api/settings`、`POST /api/admin/reset`                   |

## 6. 切换真实 API

1. 复制 `.env.example` 为 `.env.local`。
2. 设置 `VITE_ENABLE_MOCKS=false`，避免注册 Service Worker。
3. 设置 `VITE_API_BASE_URL=https://api.example.com`（不要带结尾 `/`）。
4. 按 `src/types` 和上表端点实现后端；可选地实现 Bearer Token 校验。
5. 重新构建/刷新页面。

本地开发仍可设置 `VITE_ENABLE_MOCKS=true` 并保留真实 `VITE_API_BASE_URL` 调试跨域；
MSW 未匹配的请求会按 `onUnhandledFrame: 'bypass'` 透传。

## 7. 路由

路由定义在 `src/router/index.ts`：

- `/` 商城布局，嵌套商品列表、详情、购物车、结算、登录、账户和帮助页面。
- `/studio/:slug?` 全屏设计工作台，不带商城头部和页脚。
- `/outline` 独立图片轮廓工具，位于商城布局内，不绑定商品。
- `/admin/*` 管理后台布局，使用 `requiresAdmin` 守卫。
- `/account/*` 使用 `requiresAuth` 守卫；未登录跳转时把原地址放进 `?redirect=`。
- 守卫顺序：登录 → 管理员 → 仅游客。页面标题在 `afterEach` 中设置。
- 滚动行为支持恢复位置、锚点和回顶。

## 7. 样式系统

Tailwind CSS 4 使用 CSS-first 配置，入口是 `src/assets/styles/main.css`。

- 品牌色：`paper`、`cream`、`ink`、`brand`（橙色）、`lime`、`sage`、`sky`、`blush`。
- 字体：Manrope（正文）、Fraunces（标题）、Anton / Bebas Neue / Playfair / Caveat
  （画布和海报字体），均通过 Fontsource 自托管。
- 圆角、阴影和动画 token 在 `@theme` 中声明。
- `cn()` 组合 `clsx` + `tailwind-merge`，方便组件覆盖样式。
- 有真实变体的组件使用 `class-variance-authority`（主要是 `Button`）。
- 商品图片使用暖色 `#efe9df` 背景，白色空白商品在页面和画布中都能保持可读。
- `public/` 下的项目资源直接使用 `/products/...` 等根路径；接入后端后，商品图片
  直接使用接口返回的 URL。应用默认部署在根路径。

如果部署环境无法配置 SPA history fallback，可运行 `pnpm build:hash-router`，路由会使用
`createWebHashHistory`，URL 形如 `/#/products`。普通 `pnpm build` 仍使用 history 路由。

## 8. 错误处理与交互

- 异步页面使用骨架屏、Spinner 和空状态，而不是留下空白。
- 写操作失败通过 `vue-sonner` Toast 提示。
- 结算/登录/注册表单用 Zod 校验，并显示字段级错误。
- 404 有独立页面；未知帮助主题显示友好的空状态。
- Mock 层对可选资源缺失（例如设计不存在）不抛异常，由调用方决定空状态。

## 9. 质量门禁

- `vue-tsc --noEmit`，开启 `strict`、`noUnusedLocals`、`verbatimModuleSyntax`。
- ESLint 10 flat config + `eslint-plugin-vue` + TypeScript 规则 + Prettier。
- Vitest（jsdom）覆盖纯逻辑和 Store 行为。
- GitHub Actions 依次执行安装 → lint → 类型检查 → 测试 → 构建。

### TypeScript 版本说明

项目跟踪最新稳定依赖，但 `typescript` 固定在 `6.0.3`：`vue-tsc@3.4.1` 仍会解析
旧的 `typescript/lib/tsc` 入口，而 TypeScript 7 已不再导出该路径。等 `vue-tsc`
支持 TS 7、`typescript-eslint` 放宽 peer 范围后即可移除该锁定。

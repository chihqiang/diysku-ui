# Mock 数据与持久化

`diysku-ui` 没有真实后端。演示环境由 **MSW** 拦截 `src/services` 发出的 `/api/*` HTTP
请求，再由类型化 Mock API 读写 localStorage / IndexedDB。本文说明 Mock 数据的存放和
修改方法；服务层本身仍然只依赖 HTTP。

## 数据存放位置

| 数据                                           | 存储           | Key / 数据库                | 说明                               |
| ---------------------------------------------- | -------------- | --------------------------- | ---------------------------------- |
| 商品、分类、模板、素材、字体、用户、订单、设置 | `localStorage` | `diysku:mock-db`            | 响应式 `mockDb`，第一次修改时写入  |
| 登录态                                         | `localStorage` | `diysku:auth`               | Pinia 持久化状态                   |
| 购物车                                         | `localStorage` | `diysku:cart`               | 商品、优惠码、配送方式             |
| 设计 + 缩略图                                  | IndexedDB      | `diysku-studio` / `designs` | `idb-keyval`，刷新后保留           |
| 分享的设计快照                                 | IndexedDB      | `diysku-shares` / `shares`  | 纯前端演示分享，仅当前浏览器可访问 |
| UI 状态                                        | 内存           | —                           | 抽屉、菜单、工作台面板             |

MSW 启动后，Mock handler 在请求时访问 `mockDb`。`schemaVersion` 用于防止旧结构
数据导致问题；递增 `src/mocks/database.ts` 中的 `SCHEMA_VERSION` 会丢弃旧数据并重新
注入种子数据。

```ts
export interface MockDatabase {
  schemaVersion: number
  products: Product[]
  categories: Category[]
  templates: DesignTemplate[]
  cliparts: Clipart[]
  fonts: FontDefinition[]
  testimonials: Testimonial[]
  orders: Order[]
  users: MockUser[]
  settings: ShopSettings
}
```

## 种子数据

全部位于 `src/mocks/seed/`：

- `products.ts`：14 个商品，覆盖 8 个分类，包含设计面、打印区域、选项和印花方式。
  其中有一个草稿商品，便于测试后台状态筛选。
- `catalog.ts`：设计模板、14 个 SVG 素材、字体、用户评价和素材分类。
- `shop.ts`：演示用户、覆盖不同状态的 22 个生成订单，以及店铺设置（币种、税率、
  配送费率、免邮门槛）。

订单基于当前日期生成，因此看板的“最近 30 天”和图表始终有数据。商品样机是
`public/products` 下的静态 PNG。

## 重置

两种方式：

1. **管理后台 → 设置 → 重置演示数据**：调用 `POST /api/admin/reset`，恢复种子数据库、
   清空 TanStack Query 缓存并刷新页面。IndexedDB 中的设计会保留。
2. 使用新的浏览器配置，或在开发时清除该站点的存储数据。

单元测试可以导入 `src/mocks/database.ts` 的 `resetMockDatabase()`。

## 新增数据

### 新增商品

在 `src/mocks/seed/products.ts` 中添加 `Product`，并把样机图片放到
`public/products/`。图片路径直接写 `/products/xxx.png`，接入真实后端后直接使用接口返回
的图片 URL。价格使用最小货币单位。`variants` 用 `combination` 把选项 id 映射到值 id，
`price` 是该组合的绝对单价，`available` 控制是否可售。`quantityTiers` 配置数量折扣，
例如 `{ minQuantity: 5, discountPercent: 5 }`。`packages` 配置固定总价套餐，
例如 `{ quantity: 3, totalPrice: 7500 }`。`stages[].printArea` 使用 0–1 的归一化，`printWidthCm` 可选的物理打印宽度用于 PPI 提示
坐标。最后在 `categories` 中设置分类。

> 如果修改了种子数据，而浏览器已经有 `diysku:mock-db`，旧数据会继续生效，直到你重置
> 数据或递增 `SCHEMA_VERSION`。

### 新增订单

正常流程由结算生成。作为种子数据时，可以在 `buildOrders()` 中增加 `Order` 或直接
追加数组。请保证订单行、小计、运费、税费和总计彼此一致；后台看板和订单详情依赖这些
金额。

### 新增用户

在 `users` 中添加 `MockUser`，包含明文密码。这只是演示捷径，真实后端严禁这样做。
登录页的演示按钮会填充两个种子账号。

### 新增模板或素材

在 `src/mocks/seed/catalog.ts` 中添加 `DesignTemplate` / `Clipart`。素材使用 SVG
path 数据，工作台会构建可改色的 Fabric `Path`。模板使用相对打印区域的 0–1 归一化
坐标。

## 迁移到真实后端

服务边界已经是 HTTP。迁移步骤：

1. 关闭 `VITE_ENABLE_MOCKS`，配置 `VITE_API_BASE_URL`。
2. 按 `src/services/*` 的函数签名实现相同的 `/api/*` 端点。
3. 保持 `src/types` 中的响应类型不变。
4. 把设计文档迁移到你的 API/对象存储；如果希望工作台继续兼容，保持相同的
   `DesignDocument` JSON 结构。
5. 用真实 Token 替换登录，并从客户端移除密码。
6. `localStorage` 只保留非敏感的 UI 偏好。

端点和服务契约见 [ARCHITECTURE.md](./ARCHITECTURE.md#5-http-服务契约)。

## 注意事项

- 这里不是安全边界。Mock API 和密码校验全部在浏览器本地执行。
- `localStorage` 大约只有 5MB 配额。设计缩略图会附加到购物车项和订单；较大的自定义
  图片随设计文档存放在 IndexedDB。
- 隐私模式、不同域名或清除存储都会导致数据丢失。
- 种子订单是合成数据，不应用于真实数据分析。

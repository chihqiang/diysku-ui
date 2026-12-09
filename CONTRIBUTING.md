# 参与贡献

感谢关注 DIYSKU Studio。这个项目偏前端、强调结构清晰和类型边界，代码可读性和视觉效果
同样重要。

## 本地开发

```bash
pnpm install
pnpm dev
```

环境要求：Node.js 26.4.0，pnpm 12.16.1。演示账号和功能说明见 [README](./README.md)。

## 提交 PR 之前

请在本地跑完整质量门禁：

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

如果修改了格式敏感文件，先执行 `pnpm format`。Prettier 会按照项目样式表自动排序
Tailwind 类名。

## 项目约定

- **全面使用 TypeScript。** 优先使用明确的领域类型和枚举，不要用零散的内联对象。
  枚举放在 `src/types/enums.ts`，模型放在对应类型模块，并从 `src/types/index.ts`
  统一导出。
- **金额使用最小货币单位的整数。** 不要存 `29.99`，存 `2999`。展示使用
  `utils/money.ts`，计算使用 `utils/pricing.ts`。
- **图片地址保持简单。** 项目内资源直接使用 `/products/...`，接入后端后使用接口
  返回的绝对 URL，不再额外包一层资源解析函数。
- **页面不直接访问 Mock DB。** 通过 Service 或 Store。唯一例外是后台的“重置演示数据”。
- **页面保持轻薄。** 可复用展示放在 `components/`；领域转换放在 `utils/` 或 Service。
- **样式只用 Tailwind。** 除非浏览器能力无法用 utility 表达（Fabric 画布外壳除外），
  不要新增零散 CSS 文件。
- **注意无障碍。** 使用语义化元素、输入框标签、焦点样式和键盘操作。复杂组件优先使用
  Reka UI。
- **图标使用 `lucide-vue-next`。** 除非是工作台素材数据，不要手写图标 path。

## 提交信息

使用简短的祈使句，例如：

```text
feat(studio): add layer locking
fix(cart): keep coupon after quantity change
docs: document design persistence
refactor(services): return cloned mock data
```

目前使用的 scope：`studio`、`cart`、`checkout`、`admin`、`account`、`ui`、`docs`、
`i18n`、`mocks`、`types`。

## 新增功能

1. 定义或更新领域类型/枚举。
2. 如果需要数据，补充种子数据或 Service。
3. 使用现有基础组件搭建 UI。
4. 为价格、筛选、状态或 Store 的新逻辑补充单元测试。
5. 更新相关文档（`ARCHITECTURE.md`、`STUDIO.md`、`MOCK-DATA.md`、`I18N.md`）。
6. 运行完整质量门禁。

## 反馈问题

请尽量包含：

- 路由/URL；
- 是否登录、以什么角色登录；
- 预期结果和实际结果；
- 控制台报错或截图；
- 清除站点数据或“重置演示数据”后是否仍然复现。

## 行为准则

参与本项目即表示同意遵守 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)。请保持友善。

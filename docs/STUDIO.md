# 设计工作台

设计工作台的路由是 `/studio/:slug?`，主要实现文件：

- `src/pages/studio/StudioPage.vue`：页面编排、商品/设计面状态、保存与加购。
- `src/components/studio/StudioCanvas.vue`：Fabric.js 画布、工具、图层、历史记录。
- `src/components/studio/StudioToolPanel.vue`：商品、模板、文字、图片、素材、图形、图层面板。
- `src/components/studio/StudioProperties.vue`：选中对象属性面板。
- `src/components/studio/StudioExportDialog.vue`：导出/打印参数。
- `src/components/studio/StudioShareDialog.vue`：分享标题和链接。
- `src/utils/studio-export.ts`：PNG/SVG/PDF 合成与下载。
- `src/components/studio/TemplatePreview.vue`：轻量 CSS/SVG 模板预览。

## 布局与职责

```text
StudioPage
├─ 顶栏：返回、撤销/重做、打印区域开关、保存、加入购物袋
├─ 工具导航 + StudioToolPanel（移动端为抽屉）
├─ 设计面切换 + StudioCanvas（占满剩余空间）
└─ StudioProperties（xl 以上在右侧，较窄屏幕为抽屉）
```

`StudioPage` 不直接操作 Fabric，而是通过 `StudioCanvas` 暴露的
`StudioCanvasHandle`（定义在 `src/types/design.ts`）调用方法。画布通过事件把图层、
选中状态、历史状态和“已修改”状态回传给页面。

## 坐标与打印区域

商品样机按原始宽高比显示。画布会适配可用舞台区域（最大 760px 宽），对象坐标使用
**画布像素**。

打印区域使用归一化坐标保存在商品设计面上：

```ts
interface PrintArea {
  x: number // 0–1，相对样机宽度
  y: number // 0–1，相对样机高度
  width: number // 0–1
  height: number // 0–1
}
```

画布尺寸变化时换算成像素：

```ts
printLeft = stage.printArea.x * canvasWidth
printTop = stage.printArea.y * canvasHeight
printWidth = stage.printArea.width * canvasWidth
printHeight = stage.printArea.height * canvasHeight
```

拖动对象时会限制对象包围盒不超出虚线打印区域。缩放和旋转暂未严格限制，因此极端变换
仍可能超出边界；导出缩略图时会按打印区域裁剪。

## 设计面生命周期

商品可以包含一个或多个 `ProductStage`（正面、背面、侧面等）。

1. `StudioPage` 维护 `stageStates: Record<stageId, DesignStageSnapshot>`。
2. 切换设计面前，先调用 `canvas.getStageState()` 保存当前快照。
3. 更新 `activeStageId`；`StudioCanvas` 监听 `stage.id`，通过 `initialState` 属性
   接收目标快照。
4. 画布加载样机图片、计算适配尺寸、加载 Fabric JSON 并恢复对象。
5. 如果快照记录时的画布宽度与当前不同，会按比例缩放对象位置、缩放值、文字宽度和
   字号。
6. 切回某个设计面时，从 `stageStates` 恢复其快照。

设计面标签在有内容时显示橙色小圆点，顶栏会显示已设计的设计面数量。

## 设计文档

设计保存在 IndexedDB（`diysku-studio` / `designs`）。

```ts
interface DesignDocument {
  version: 1
  productId: string
  activeStageId: string
  stages: Record<string, DesignStageSnapshot>
}

interface DesignStageSnapshot {
  stageId: string
  canvas: Record<string, unknown> // Fabric canvas.toObject(CUSTOM_PROPS)
  canvasWidth?: number
  canvasHeight?: number
  thumbnail?: string
}

interface Design {
  id: string
  name: string
  productId: string
  userId?: string
  document: DesignDocument
  thumbnail: string // JPEG Data URL
  status: DesignStatus
  createdAt: string
  updatedAt: string
}
```

Fabric 会序列化完整画布场景，并包含自定义属性：

```ts
const CUSTOM_PROPS = ['layerId', 'layerKind', 'displayName', 'locked', 'clipFill']
canvas.toObject(CUSTOM_PROPS)
```

这些属性驱动图层面板、选中对象快照和属性面板。`layerKind` 使用
`DesignObjectKind`（`text`、`image`、`clipart`、`shape`）。

## 对象与工具

| 工具     | Fabric 类                                           | 说明                                                                    |
| -------- | --------------------------------------------------- | ----------------------------------------------------------------------- |
| 文字预设 | `Textbox`                                           | 宽度适配打印区域；提供 Anton / Bebas / Manrope / Caveat 预设            |
| 图片上传 | `FabricImage`                                       | FileReader → Data URL → `FabricImage.fromURL`，最大缩放到打印区域的 72% |
| 素材     | 多 `Path` 组成的 `Group`                            | 使用 Mock 目录中的 SVG path，可整体改色                                 |
| 图形     | `Rect` / `Circle` / `Triangle` / `Polygon` / `Path` | 矩形、圆形、三角形、五角星、线条、心形、六边形、菱形、箭头、气泡        |
| 模板     | 混合批量创建                                        | 按打印区域比例添加图形、素材和文字                                      |

### 文字路径

文字面板提供三种路径文字预设：

- **Curved**：沿弧线向上排列。
- **Bridge**：沿 S 形/桥形路径排列。
- **Oblique**：沿斜线排列。

路径文字使用 Fabric 的 `Text`（不是 `Textbox`）并设置 `path`、`pathSide` 和
`pathAlign`。路径本身不可见，也不进入图层列表；文字对象仍支持字号、字体、颜色、
字距、旋转和删除。属性面板的「路径强度」滑块可以调整弯曲程度。路径文字的序列化与
普通文字一致。

> Fabric 目前对文字路径的 SVG 输出不完整。导出 SVG 时，只要画布包含路径文字，就会
> 输出一张高分辨率栅格 SVG，保证文件可打开且内容正确；PNG/PDF 不受影响。

Product 面板的印花方式是复选列表，可以同时选择多种并实时累加价格；至少保留一种。
数量区域会显示可用套餐，点击后直接设置对应数量并应用套餐价。

属性面板支持：

- **文字**：文案、字体、字号、对齐、字距、行高
- **填充**：调色板 + 原生颜色选择器（文字、图形、素材）
- **通用**：不透明度、旋转、复制、删除
- 锁定图层不能在画布上选中，需要先在图层解锁。

## 文件与设计管理

顶栏的 File 菜单提供：

- **Import design file**：读取 `.diys.json`，恢复标题和所有设计面；商品不匹配或没有匹配
  的设计面时会给出提示。
- **Save as file**：把当前标题、商品 slug 和所有设计面快照导出为 `.diys.json`。
- **Clear current surface**：清空当前设计面的对象；该操作会进入历史记录，可以撤销。

文件格式是带 `version: 1` 的 `StudioDesignFile`，解析和校验在
`src/utils/design-file.ts`。导入后会重新挂载画布，避免旧画布状态残留。

## 二维码

文字面板的二维码区域可以把 URL 或短文本生成 PNG 二维码，并作为普通图片图层添加到
画布。生成使用 `qrcode`，深色码点配浅色底，后续可以移动、缩放、裁剪、加蒙版，也会
随设计保存和导出。

## 模板追加与替换

Templates 面板提供两种应用模式：

- **Append**：保留当前画布对象，把模板追加进来。
- **Replace canvas**：先清空当前设计面，再应用模板。

两种模式都只产生一条历史记录，可以一次撤销。模板价格仍然在应用时计入设计附加费。

## 切换商品

Product 面板顶部的商品底衫选择器可以切换到其他商品。切换前会先保存当前设计，
然后进入新商品的 `/studio/:slug` 工作台；设计本身按商品隔离。

## 多选、组合与自动吸附

- 画布支持拖拽框选，或按住 Shift 点击多选。
- `Cmd/Ctrl + A` 全选当前设计面，`Cmd/Ctrl + G` 组合，`Cmd/Ctrl + Shift + G`
  取消组合。
- 组合后在图层面板中作为一个整体显示，可以统一移动、缩放、旋转和删除。
- 顶栏的磁铁按钮切换自动吸附；开启时对象靠近打印区域边缘或中心会自动贴合。

组合对象会作为 `DesignObjectKind.Group` 保存，子对象仍保留各自的图层属性。取消组合时
使用 Fabric 的 `removeAll()` 恢复子对象在画布中的绝对位置。

## 帮助与缩放

- 顶栏帮助按钮打开快捷键和操作提示。
- 画布上方可以放大、缩小或适应屏幕（50%–200%）。
- 缩放使用 CSS transform，Fabric 在缩放后会重新计算画布偏移。
- `⌘/Ctrl + A` 全选、`⌘/Ctrl + G` 组合、`⇧ + ⌘/Ctrl + G` 取消组合。

## 导出与打印

顶栏下载按钮打开导出面板，支持：

- **PNG**：按 DPI 输出透明背景位图；默认只输出图案。
- **SVG**：矢量文字和图形，嵌入所用字体，适合继续排版。
- **PDF**：把当前设计面或全部设计面逐页输出，使用物理尺寸和 DPI；普通设计使用
  jsPDF + svg2pdf 输出矢量文字和图形，嵌入印刷字体。
- 打印宽度（cm/inch）、DPI（150/300/600）、出血（mm）、裁切线。
- 「完整商品样机（预览）」和「裁切线」默认都开启，也可以同时使用。开启样机预览后
  输出整张商品图，裁切线仍会标出打印区域；关闭样机预览后输出透明生产图案。

导出时会先把当前设计面写回 `stageStates`，再在离屏 `StaticCanvas` 中恢复每个快照，
因此不会把选中框和打印区域参考线带进文件。SVG 使用 Fabric 的矢量输出，并把使用到的
Fontsource 字体以 data URL 嵌入。PDF 使用 jsPDF + svg2pdf 把普通文字和图形转为矢量；
带路径文字、蒙版或复杂滤镜的设计会回退到高质量栅格 PDF。

## 分享设计

分享会把当前设计保存到 IndexedDB 的 `diysku-shares` 数据库，并生成
`/studio/:slug?share=<id>` 链接。打开链接时会恢复分享快照的标题、设计面和画布对象。

当前是纯前端演示实现：分享记录只存在当前浏览器中，不会上传到服务器。正式部署时应把
分享记录保存到后端，并让链接能被其他设备访问。

## 自由绘制

工具导航中的 Drawing 面板提供画笔颜色和粗细。启用后 Fabric 的 `isDrawingMode` 打开，
绘制完成的 `path:created` 路径会标记为图层并进入历史记录；切换到其他工具或按 Esc
退出绘制模式。

## 独立轮廓工具

轮廓工具已拆成独立页面 `/outline`，不绑定商品或设计工作台。完整设计、参数、输出和遗留问题见
[OUTLINE.md](./OUTLINE.md)。

## 图片编辑

选中图片后，属性面板可以：

- 从本地文件替换当前图片；
- 调整亮度、饱和度和对比度（Fabric filters）；
- 按打印区域比例、正方形、4:5 竖版裁剪，或重置裁剪；
- 应用圆形、圆角或星形蒙版并重置。

图片工具面板还支持通过 URL 添加图片。上传图片大小上限为 10MB，且要求至少
240×240 像素；属性面板会根据 `ProductStage.printWidthCm`（缺省 30cm）估算有效 PPI，
并标记“适合印刷”或“分辨率偏低”。实际印刷前仍建议检查原图分辨率。

## 历史记录

`StudioCanvas` 在内存中维护画布 JSON 快照数组。

- 修改后 180ms 防抖保存快照。
- 工具栏撤销/重做通过 `loadFromJSON` 恢复，并在此期间抑制历史事件。
- 历史只作用于当前设计面会话；切换设计面或调整画布尺寸会把当前场景重置为基线。
- 输入框、文本域或可编辑元素聚焦时，快捷键不会生效。

| 快捷键             | 动作                                |
| ------------------ | ----------------------------------- |
| ⌘/Ctrl + Z         | 撤销                                |
| ⇧ + ⌘/Ctrl + Z     | 重做                                |
| ⌘/Ctrl + D         | 复制选中对象                        |
| Delete / Backspace | 删除选中对象                        |
| Esc                | 取消选择                            |
| 方向键             | 微调选中对象（按住 Shift 步长更大） |

## 缩略图与购物车交接

`getThumbnail()` 会依次合成：

1. 当前设计面的商品样机，尺寸与画布一致；
2. 设计画布，并裁剪到打印区域；
3. 输出质量 0.85 的 JPEG。

`StudioPage.persistDesign()` 会收集当前设计面和所有已保存的设计面快照，保存到
IndexedDB 并返回设计对象。加入购物袋时写入：

```ts
design: {
  ;(id, name, thumbnail, stageCount)
}
designPrice: templatePrice
```

购物车商品图使用缩略图，因此购物袋、结算和后台订单看到的都是实际设计。设计文档会保留，
可以从**账户 → 已保存设计**或购物车行的“编辑”重新打开。

## 自适应与响应式

- 画布监听外壳的 `ResizeObserver`，并对尺寸变化做防抖。
- 宽度同时受可用宽高约束，最大 760px。
- 移动端工具面板变成左侧抽屉；选中图层后，属性面板以右侧抽屉打开。
- 画布保持固定宽高比，窄屏下不会造成页面横向溢出。

## 扩展工作台

### 新增文字效果

1. 在 `src/types/enums.ts` 的 `TextEffect` 中增加成员。
2. 创建自定义 Fabric 子类，或把文字后处理成 `Path`。
3. 注册类，确保 JSON 能恢复。
4. 在 `StudioProperties.vue` 增加控制项，并在 `StudioToolPanel.vue` 增加入口。

### 新增素材

在 `src/mocks/seed/catalog.ts` 中添加带 SVG path 数据和 `viewBox` 的 `Clipart`。
工作台会直接根据数据创建可改色的 Fabric Path，不需要额外图片资源。

### 新增商品

在 `src/mocks/seed/products.ts` 中添加 `Product`，包含设计面、归一化打印区域、选项
和印花方式；样机图片放在 `public/products`。如果只是想在后台快速新建商品，可以使用
“新建商品”复用已有商品的设计面/选项模板。

### 新增工具

1. 在 `src/types/design.ts` 中扩展 `StudioTool`。
2. 在 `StudioPage.vue` 工具导航中添加入口。
3. 在 `StudioToolPanel.vue` 中添加面板内容。
4. 在 `StudioCanvasHandle` 中增加方法，并在 `StudioCanvas.vue` 实现。
5. 在 `StudioPage.vue` 中完成事件接线。

## 已知限制

- 复杂文字遮罩和节点级路径编辑尚未实现；带路径文字/蒙版的 PDF 会回退为栅格。
- 上传图片以 Data URL 内联到设计文档中，大图会增加 IndexedDB 占用。真实部署应上传
  原图并只保存 URL。
- 字体是精选集合；可以按需继续扩展 Google Fonts。
- 带路径文字的 SVG 是栅格回退，不是纯矢量。
- 打印区域目前是矩形；异形或环绕区域需要 clip path 和不同的导出流程。
- 购物车缩略图来自当前设计面。只在其他设计面有内容时，设计仍能正确保存，但缩略图会
  是空白，直到当前设计面添加内容。

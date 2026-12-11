# 独立图片轮廓工具

`/outline` 是一个独立页面，用于从透明图片提取轮廓并生成 SVG / PNG 文件。

它不依赖商品、设计工作台、购物车或后端，也不属于 DIYSKU Studio 的设计流程。

## 页面入口

```text
顶部导航 → Outline tool
URL: /outline
```

页面位于商城布局中，使用常规站点头部和页脚，但没有商品上下文。

## 输入

- 本地透明 PNG
- 本地透明 WebP
- 最大文件 20 MB
- 必须存在 alpha 通道
- 纯不透明图片会直接提示错误

不支持：

- 远程 URL
- base64 输入
- JPEG

## 处理流程

```text
File
  → createImageBitmap
  → Canvas 缩放
  → Canvas 读取 RGBA
  → OpenCV.js
      split(alpha)
      threshold
      findContours(RETR_EXTERNAL)
  → 选择一个或全部外轮廓
  → RDP 简化
  → Catmull-Rom 转三次贝塞尔
  → 孔洞 / 旋转 / 外扩 / 裁切
  → SVG / Canvas 合成
  → 下载
```

### OpenCV 部分

- 使用 `@techstark/opencv-js`
- 只负责 alpha 二值化和轮廓提取
- 不使用 JS 轮廓算法回退
- OpenCV 失败会直接显示错误

### 前端后处理

- RDP 轮廓简化
- 贝塞尔平滑
- 多主体过滤
- 孔洞、旋转、外扩
- mask / inner / final 合成
- SVG / ZIP 生成

## 参数更新

参数调整使用 300ms 防抖自动更新，不需要「更新预览」按钮：

- OpenCV 轮廓会按 `threshold`、`allSubjects` 和尺寸缓存
- 线宽、颜色、外扩、孔洞、旋转、裁切、平滑等参数只重新合成，不重复提取轮廓
- 只有改变 alpha 阈值、主体范围或输出尺寸时才重新运行 OpenCV
- 重新提取轮廓时，旧预览保留并覆盖加载层；普通参数更新不会整页刷新

## 参数

| 参数         | 作用                                 |
| ------------ | ------------------------------------ |
| 轮廓线宽     | SVG / final 描边宽度                 |
| 轮廓颜色     | 描边颜色                             |
| 简化强度     | RDP 容差，越大路径越简单             |
| 平滑度       | 贝塞尔平滑强度                       |
| alpha 阈值   | 判断透明像素的阈值                   |
| 外扩距离     | 生成外扩轮廓的像素距离               |
| 旋转角度     | 手动旋转                             |
| 自动旋转     | 根据孔洞和轮廓质心自动计算角度       |
| 孔洞         | 位置、半径，可点击预览定位           |
| 保留所有主体 | 默认只取最大外轮廓                   |
| 保持原始尺寸 | 桌面最高 3000px，移动端最高 2000px   |
| 裁切空白边缘 | 默认开启，紧贴轮廓并保留 20px 内边距 |

## 询价与报价流程

轮廓是按难度人工报价的服务，不进入普通商品购物车。

```text
用户生成轮廓
→ 提交询价（登录）
→ 账户中心「轮廓询价」
→ 后台技术评估：难度 / 报价 / 工期 / 备注
→ 用户接受报价
→ 模拟付款
→ 生成 OUT-XXXXX 轮廓订单号
```

### 存储

- 询价元数据：IndexedDB `diysku-outline-requests` / `requests`
- 生产文件：IndexedDB `diysku-outline-files` / `files`
- Mock API：`/api/outline-requests`

### 页面

```text
/outline                         生成并提交询价
/account/outline-requests       用户询价列表
/account/outline-requests/:id   用户查看报价、接受、付款
/admin/outline-requests         技术评估和报价
```

### 状态

```text
submitted → reviewing → quoted → accepted → paid
paid → in_production → completed
```

当前是纯前端 Mock：报价和订单只存在当前浏览器，跨设备交付生产文件需要后端上传。

## 输出文件

| 文件                    | 内容              |
| ----------------------- | ----------------- |
| `svg.svg`               | 纯轮廓 SVG        |
| `svg_real.svg`          | 轮廓 + final 底图 |
| `flipped_svg_real.svg`  | 水平翻转版本      |
| `flipped_svg.svg`       | 翻转纯轮廓        |
| `svg_real_outer.svg`    | 外扩轮廓          |
| `flipped_svg_outer.svg` | 翻转外扩轮廓      |
| `mask.png`              | 白色遮罩          |
| `inner.png`             | 轮廓内部图片      |
| `final.png`             | 原图 + 轮廓合成   |

支持逐个下载，也支持 ZIP 一次打包。

## 页面结构

```text
src/pages/OutlinePage.vue
src/components/outline/
  index.ts                   对外公开入口
  ImageOutlinePanel.vue      状态、自动更新、提交询价
  workspace/
    OutlineUploadPanel.vue   空状态上传
    OutlinePreview.vue       预览和孔洞定位
    OutlineParameters.vue    v-model 参数面板
    OutlineDownloads.vue     下载操作
    OutlineRequestDialog.vue 询价弹窗
    types.ts                 局部类型
src/utils/image-outline.ts
src/utils/opencv-outline.ts
```

## 国际化

所有 Outline 文案位于语言包的 `outlinePage` 分组：

```ts
outlinePage.upload
outlinePage.lineWidth
outlinePage.hole
outlinePage.downloadSvg
...
```

组件不再使用 `studio.*` 命名空间。

## 尺寸与内存

| 设备            | 默认处理上限 | 原始尺寸上限 |
| --------------- | ------------ | ------------ |
| 桌面 / 内存充足 | 1600px       | 3000px       |
| 移动端 / 低内存 | 1200px       | 2000px       |

超过上限：

- 默认模式会自动缩小
- 原始尺寸模式会提示先缩小图片

## 错误处理

- 非 PNG / WebP：格式提示
- 超过 20 MB：文件过大
- 没有透明像素：要求透明背景
- 没有找到轮廓：提取失败
- 超过原始尺寸上限：尺寸提示
- OpenCV 初始化 / 处理失败：引擎错误提示

连续换图使用请求 ID 防止旧结果覆盖新结果。

## 测试

- `tests/e2e/outline.spec.ts`
  - 上传透明图片
  - 生成和下载 SVG
  - inner 下载
  - 外扩 SVG
  - ZIP 内容
  - 孔洞 SVG
  - 原始尺寸输出
  - 多主体轮廓

## 遗留问题

### 1. OpenCV.js 仍在主线程

当前 OpenCV.js 在主线程加载和执行：

- 约 10MB 的懒加载 chunk
- 首次加载会短暂阻塞
- 3000px 图片处理时可能明显卡顿
- 移动端有内存风险

曾尝试 module Worker 和 classic Worker，但 OpenCV 的 UMD 初始化不稳定；当前保留了可用性优先的主线程方案。

### 2. 自动旋转不是绕轮廓质心

目前旋转围绕图片中心，和理想的“绕轮廓质心旋转”仍有偏差。

### 3. 外扩是近似 offset

实现方式是：

```text
轮廓加粗
→ 重新追踪边界
```

不是几何库的精确 polygon buffer，尖角和圆弧可能有差异。

### 4. 构建大 chunk

OpenCV.js 是约 10MB 的懒加载 chunk，只由 `/outline` 使用，不影响首页首屏。
构建配置已将 `chunkSizeWarningLimit` 调整到 11MB，避免这个已知资源持续触发警告。

### 5. 移动端没有真实设备测试

目前只有动态尺寸限制和桌面 Chromium E2E，没有在真实低内存手机上验证。

### 6. 没有撤销 / 历史

参数修改只能重新生成，没有参数级撤销或历史记录。

## 后续方向

1. 把 OpenCV 稳定放入 Worker
2. 自动旋转围绕轮廓质心
3. 用几何库替换近似外扩
4. 增加真实移动端测试
5. 参数历史 / 预设

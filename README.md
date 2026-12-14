# 星光圣诞树 · Christmas Star Tree

一页式的 Three.js 圣诞体验：数万颗粒子从雪原升起，汇聚成一棵会呼吸的圣诞树；相机绕树一周后，树体瓦解重组为 `MERRY CHRISTMAS` 祝福文字，最终化为上升星尘与一片雪花晶体。整条叙事只由一个滚动进度 `0 → 1` 驱动，所有节奏、形态、配色都收敛在 `src/config.js` 和几个小型配置常量里。

| 汇聚成树 | 重组为文字 | 终章晶体 |
| --- | --- | --- |
| ![](preview/01-tree.png) | ![](preview/02-text.png) | ![](preview/03-finale.png) |

## 特性

- **粒子树**：7 层枝层圆锥 + 表面壳/内部填充两层分布，方向光明暗、枝层凹陷、树尖密度补偿逐层衰减。
- **真五角星**：灯珠之外的小星星在片元着色器里裁出五角轮廓，不是圆光斑。
- **三层雪**：远景飘雪、贴镜头的虚焦雪（Bokeh）、可吸附堆积的积雪（树 → 文字 → 挂饰轮廓）。
- **相机机位关键帧**：树顶星与树底在所有环绕角度都留有余量，竖屏自动拉远。
- **后处理**：UnrealBloom 只贴着过曝高光，另有一道自定义 `GradePass` 做冷暖分离与轻胶片颗粒。
- **自动播放 / 可滚动**：入口按钮触发 GSAP 时间线一路演到底，滚轮/触摸随时可接管。
- **程序化音乐**：WebAudio 五声音阶随机漫步，无需音频文件，首次点击才启动。

## 快速开始

```bash
git clone <repo-url> christmas-tree   # 已有本地目录可跳过这一步
cd christmas-tree
npm install
npm run dev        # 本地开发，默认 http://localhost:5173
```

```bash
npm run build      # 产物在 dist/，base 为相对路径，可直接丢到任意静态托管
npm run preview    # 本地预览构建产物
```

要求 Node `^20.19.0 || >=22.12.0`（Vite 8 的引擎约束）。浏览器需支持 WebGL2（Chrome / Edge / Safari 16+ / Firefox 最新版）。

## 叙事节拍

滚动进度 `p ∈ [0, 1]` 是唯一的叙事时钟，`src/config.js` 里的 `beats` 定义所有层的出现窗口：

| 区间 | 事件 |
| --- | --- |
| `0.03 – 0.10` | 粒子自地面升起 |
| `0.04 – 0.30` | 星尘汇聚成树 |
| `0.23 – 0.32` | 树顶星点亮 |
| `0.26 – 0.42` | 飘雪渐入 |
| `0.44 – 0.56` | 相机绕树一周（180° → 360°） |
| `0.54 – 0.74` | 树体瓦解重组为文字 |
| `0.74 – 0.83` | 文字静止阅读窗口（唯一的"停住"） |
| `0.835 – 0.95` | 文字化为上升星尘 |
| `0.87 – 1.00` | 终章雪花晶体 + 卡片 |

## 可配置参数

### 1. 文案：`CONFIG.copy`

`index.html` 中带 `data-copy="key"` 的元素会在启动时被自动填充，改文案不需要碰 DOM。

| key | 默认值 | 位置 |
| --- | --- | --- |
| `pageTitle` | `圣诞快乐 · 星光圣诞树` | 浏览器标签标题 |
| `brand` | `christmas-star-tree` | 左上角品牌字 |
| `brandSub` | `@偷走晴晴堡` | 右上角署名 |
| `heroOverline` | `MERRY CHRISTMAS` | 首屏小标 |
| `heroTitle` | `圣诞快乐` | 首屏主标题 |
| `heroSub` | `愿星光为你点亮这一夜` | 首屏副标 |
| `enterBtn` | `点亮圣诞之夜` | 入口按钮 |
| `orbitCaption` | `与星光环绕\n许愿一切安好` | 竖排副标，`\n` 即换行 |
| `endPoem` | `漫天星辰不及你\n愿年年 皆如初见 总如归` | 终章诗句，`\n` 分行 |
| `endSign` | `MERRY CHRISTMAS & HAPPY NEW YEAR` | 终章落款 |
| `replayText` | `再赏一次` | 终章按钮 |

### 2. 节奏：`CONFIG.beats` 与 `CONFIG.enter.timeline`

`beats` 是**所有层共用的窗口表**（`[渐入起, 渐入止]` 或 `[起, 满, 渐出起, 渐出止]`），改一处即可同步树、雪、文字、UI。

| 字段 | 含义 |
| --- | --- |
| `rise` / `tree` / `starTop` | 升起、汇聚成树、顶星点亮 |
| `snowIn` | 飘雪渐入 |
| `settle` | 树体停止呼吸，准备重组 |
| `text` / `textHold` | 文字成型区间 / 静止停留到的进度 |
| `dust` / `flare` | 化星尘 / 终章晶体 |
| `ui.titleOut` | 首屏标题退场 |
| `ui.caption` | 竖排副标进出（四段） |
| `ui.card` | 终章卡片渐显 |

`enter.timeline` 控制点击入口后的自动播放，按顺序执行：

```js
timeline: [
  { to: 0.3, duration: 7.0 },  // 汇聚成树
  { hold: 4.0 },               // 赏树停留（秒）
  { to: 0.54, duration: 6.0 }, // 相机环绕 + 飘雪
  { to: 0.74, duration: 4.4 }, // 重组为文字
  { hold: 2.4 },               // 只留够读完一句的时间
  { to: 1.0, duration: 4.8 },  // 星尘 → 晶体 → 终章，一路到底
]
```

`to` 是目标进度，`hold` 是在当前进度停留的秒数。`reducedDuration` 是系统开启「减少动态效果」时的整体时长。

### 3. 粒子规模：`CONFIG.particles`

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `countDesktop` | `70000` | 桌面粒子总数（树 + 文字 + 灯带 + 饰品共享） |
| `countMobile` | `30000` | 移动端 |

### 4. 雪：`CONFIG.snow`

| 分组 | 字段 | 默认 | 说明 |
| --- | --- | --- | --- |
| 飘雪 | `countDesktop` / `countMobile` | `2500` / `1200` | 雪花颗粒数 |
| | `speed` / `size` / `sway` / `opacity` | `1.0` | 下落速度、大小、横向摆动、整体透明度倍率 |
| 虚焦雪 | `bokeh.enabled` | `true` | 近景镜头雪开关（贴着相机，负责景深） |
| | `bokeh.countDesktop` / `countMobile` | `42` / `24` | 光斑数量 |
| | `bokeh.opacity` | `1.0` | 光斑亮度 |
| | `bokeh.fadeWithText` | `0.04` | 文字阶段保留比例；留多会在字上浮一圈白圆珠 |
| 吸附雪 | `pin.treeShare` / `textShare` | `0.1` | 分配到树 / 文字的吸附比例 |
| | `pin.tree` / `pin.text` | 四段窗口 | 吸附生效区间 |
| 积雪 | `accumulate.enabled` | `true` | 堆积层总开关 |
| | `accumulate.tree.countDesktop` / `countMobile` | `1500` / `750` | 树面积雪粒子数 |
| | `accumulate.tree.reveal` / `fadeOut` | `[0.30, 0.56]` / `[0.54, 0.60]` | 逐粒堆积 / 文字前隐去 |
| | `accumulate.text.countDesktop` / `countMobile` | `950` / `480` | 文字顶积雪粒子数 |
| | `accumulate.text.reveal` / `fadeOut` | `[0.64, 0.76]` / `[0.835, 0.92]` | 落上字顶 / 随星尘消散 |

### 5. 树体：`CONFIG.tree`

**形体**

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `height` | `9.6` | 树高（世界单位） |
| `radius` | `3.4` | 底部半径 |
| `yBase` | `0.2` | 树底离地高度 |
| `tiers` | `7` | 枝层数，制造非光滑的层层轮廓 |
| `tierDepth` | `0.085` | 枝层凹陷深度（0 = 纯圆锥） |

**粒子分布与明暗**

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `bodyBrightness` | `0.126` | 树体亮度；过高会白爆、失去立体感 |
| `bodySizeMin` / `bodySizeRange` | `1.06` / `0.78` | 树体粒子基础大小；太细会读成铁丝网 |
| `shellShare` / `shellMin` | `0.7` / `0.86` | 贴表面壳的粒子占比与半径下限，其余为体内填充 |
| `interiorDim` | `0.52` | 体内填充额外压暗，暗芯越深壳层越显体积 |
| `shadeStrength` | `0.74` | 方向光强度（0 无阴影，1 暗面全黑） |
| `shadeDir` | `0.7` | 光源方位角（弧度，xz 平面） |
| `apexDim` / `apexPow` / `apexSizeDim` | `0.5` / `1.3` / `0.35` | 树尖密度与尺寸的衰减曲线 |
| `tierShade` | `0.34` | 枝层凹陷压暗强度 |

**灯带与饰品**

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `bandShare` / `bandBrightness` | `0.12` / `0.4` | 灯带粒子占比与亮度 |
| `bandSizeMin` / `bandSizeRange` | `1.3` / `1.1` | 灯带点径 |
| `ornamentShare` / `ornamentSizeMul` / `ornamentProtrude` | `0.0125` / `0.9` / `1.18` | 挂饰占比、大小、伸出表面倍率 |
| `starShare` | `0.32` | 挂饰中星形占比（其余为圆灯） |
| `starSizeMin` / `starSizeRange` / `starBrightMin` / `starBrightRange` | `3.4` / `2.2` / `1.32` / `0.32` | 星形挂饰尺寸与亮度 |
| `bulbSizeMin` / `bulbSizeRange` / `bulbBrightMin` / `bulbBrightRange` | `2.2` / `1.1` / `1.16` / `0.26` | 圆灯尺寸与亮度 |
| `star5Share` | `0.0034` | 五角星粒子占比（桌面约 240 颗） |
| `star5Protrude` / `star5SizeMin` / `star5SizeRange` | `1.1` / `3.4` / `1.7` | 五角星贴枝、尺寸 |
| `star5BrightMin` / `star5BrightRange` | `1.3` / `0.3` | 五角星亮度；过高会被 ACES 压成白、丢色相 |

### 6. 树顶星与相机

`CONFIG.topStar`：

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `y` | `9.95` | 高度，略低于树尖与顶部辉光融合 |
| `baseScale` / `scaleGain` | `2.0` / `0.7` | 基础尺寸 / 亮起时额外尺寸 |
| `pulse` / `wobble` | `0.12` / `0.06` | 呼吸幅度 / 缓慢摇曳角度（弧度） |

`CONFIG.camera`：

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `portraitPullBack` | `1.45` | 竖屏（`aspect < 1`）相机额外拉远上限，保证整树入画 |

机位关键帧不在 `config.js`，而在 `src/core/CameraRig.js` 的 `CAM_FRAMES`，按 `p` 插值：

```js
{ p: 0.54, yaw: TAU, r: 14.0, h: 4.85, lookY: 5.0 }
//       进度   水平角    半径   相机高度  视线高度
```

环绕段（`0.44 – 0.56`）的 `r` 与 `lookY` 决定顶星是否被裁切；文字阅读段（`0.56 – 0.86`）机位几乎静止，避免文字随视差漂移。

### 7. 树旁圣诞元素：`CONFIG.elements`

`enabled` 总开关，`hideOnNarrow` 在竖屏（宽高比 < 0.85）整体隐藏。

| 子项 | 关键字段 | 默认 | 说明 |
| --- | --- | --- | --- |
| `santa` | `x / y / z` | `-6.2 / 7.0 / -4.4` | 空中位置 |
| | `scale` / `opacity` | `5.2` / `0.7` | 尺寸与亮度系数（点云叠加易过曝） |
| | `drift` / `bob` | `0.7` / `0.18` | 水平漂移 / 上下浮动 |
| | `fadeOut` | `[0.38, 0.45]` | 相机贴近前必须淡出，否则 5.2 宽的雪橇会占满画面 |
| `snowmobile` | `x / y / z` / `scale` | `-5.4 / 0.62 / 4.0` / `2.8` | 地面雪地车 |
| | `fadeOut` | `[0.40, 0.46]` | 避开树体辉光 |
| `gifts` | `opacity` / `fadeOut` | `0.5` / `[0.48, 0.54]` | 树底礼物盒 |
| `canes` | `opacity` / `fadeOut` | `0.42` / `[0.48, 0.54]` | 雪地拐杖糖 |
| `stockings` | `enabled` / `sizeMul` / `opacity` | `true` / `0.75` / `0.34` | 树枝圣诞袜 |
| `hats` | `enabled` / `sizeMul` / `opacity` | `true` / `0.75` / `0.36` | 树枝圣诞帽 |
| `bows` | `enabled` / `sizeMul` / `opacity` | `true` / `0.7` / `0.58` | 树枝蝴蝶结 |

所有子项都支持 `fadeOut`（淡出窗口）与 `capReveal`（轮廓上缘积雪出现的区间）。挂饰的高饱和圣诞红/金配色写在 `src/particles/FestiveElements.js` 顶部与 `GIFT_PALETTES`，例如：

```js
const RED_HAT = [1.0, 0.14, 0.16, 1.35];           // 红 + 亮度权重
{ body: [0.60, 0.08, 0.13], ribbon: [1.0, 0.84, 0.48] } // 深红 + 香槟金
```

### 8. 画质档：`src/core/context.js`

按 `pointer: coarse` 或视口宽度 < 768 判定移动端，所有预算在这里按档位下发：

| 字段 | 桌面 | 移动端 | 说明 |
| --- | --- | --- | --- |
| `particleCount` | 70000 | 30000 | 取自 `CONFIG.particles` |
| `snowCount` / `bokehCount` | 2500 / 42 | 1200 / 24 | 取自 `CONFIG.snow` |
| `updraftCount` | 2400 | 900 | 上升气流粒子 |
| `starCount` | 1500 | 650 | 远景星空 |
| `maxDPR` | 2 | 1.25 | 设备像素比上限 |
| `composerScale` | 1 | 0.85 | 后处理单独降分辨率，泛光最吃填充率 |
| `bloomStrength` | 0.3 | 0.22 | 泛光强度 |
| `bloomRadius` | 0.17 | 0.13 | 泛光半径，收得紧只贴过曝点 |
| `bloomThreshold` | 1.8 | 1.9 | 泛光阈值，抬高避免夜空发灰 |
| `pointSize` | 0.14 | 0.16 | 单点基础尺寸 |
| `brightBoost` | 1.0 | 1.22 | 移动端粒子少、叠加不足，用亮度补偿 |

运行时自带两档自动降级（`src/core/App.js` 的 `trackPerf()`）：连续两个 2 秒窗口平均帧时间 > 22ms（约 45fps）就降一档——第 1 档关泛光，第 2 档再把渲染分辨率压到 `1.25 × composerScale`。阈值与窗口时长都写在这个方法里，按需要可调。

### 9. 文字点云：`src/shapes/textShape.js`

| 常量 | 默认 | 说明 |
| --- | --- | --- |
| `FONT_FAMILY` | `Poppins`（兜底 system-ui） | 需与 `main.js` 引入的 `@fontsource/poppins` 一致 |
| `FONT_SIZE` | `220` | 采样画布字号，只影响采样精度 |
| `LETTER_SPACING` | `14` | 字距（px） |
| `lines` | `['MERRY', 'CHRISTMAS']` 或单行 | 由 `twoLine` 决定；宽高比 < 0.85 时自动切双行并重建字顶积雪 |

### 10. 样式与按钮：`src/style.css`

`--bg` `--ink` `--gold` 与三套字体族定义在 `:root`；`#track` 的 `height: 500vh` 决定滚动总长度（改这里等于改整段叙事的"物理长度"）。

入口与终章按钮共用一套样式：

```css
#gateEnter > span { font-size: 18px; }   /* 入口文案 */
#replay > span    { font-size: 17px; }   /* 终章文案 */
.btn-star { font-size: 14px; animation: btnTwinkle 2.6s ease-in-out infinite; }
```

两侧 `✦` 由 `btnTwinkle` 做透明度 `0.2 → 1`、缩放 `0.72 → 1.26` 的错相位闪烁，第二颗延迟 `1.3s`。移动端在 `@media (max-width: 640px)` 里单独收紧字号与间距。

### 11. 音乐：`src/audio/MusicEngine.js`

五声音阶随机漫步，默认音阶：

```js
this.scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];
```

改这个数组即可换调式；`scheduler()` 里的间隔与包络控制节奏密度与音色衰减。首次点击音乐按钮才会创建 `AudioContext`（浏览器自动播放策略要求）。

### 12. URL 调试参数

| 参数 | 作用 |
| --- | --- |
| `?p=0.72` | 直接锁定到指定进度（只读，不响应滚动），用于逐帧检查画面 |
| `?debug` | 移除入口门、显示进度滑杆与 FPS；开发模式（`npm run dev`）下生效 |

```bash
http://localhost:5173/?p=0.9
http://localhost:5173/?debug
```

## 目录结构

```
christmas-tree/
├── index.html                 # 单页外壳：文案占位、按钮、滚动轨道
├── src/
│   ├── config.js              # 全局可调参数（本文档大部分内容）
│   ├── main.js                # 组装场景、自动播放、调试参数
│   ├── style.css              # 覆盖层、按钮、响应式
│   ├── core/                  # App / 相机 / 后处理 / 天穹 / 地面 / 滚动
│   ├── particles/             # 粒子树、雪、积雪、星空、上升气流、挂饰
│   ├── shapes/                # 树形、文字、云朵的采样几何
│   ├── ui/Overlay.js          # 文案与卡片的显隐
│   └── audio/MusicEngine.js   # WebAudio 程序化音乐
├── public/favicon.svg
├── scripts/                   # Puppeteer 截图 / 探针脚本
└── preview/                   # 各阶段截图
```

## 开发脚本

`scripts/shot.mjs` 与 `scripts/probe.mjs` 通过 CDP 连接本机无头浏览器（默认 `127.0.0.1:9222`）截图，用于核对画面：

```bash
# 先启动带调试端口的浏览器
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" \
  --headless=new --remote-debugging-port=9222 --user-data-dir=/tmp/edge-shot about:blank

node scripts/shot.mjs http://localhost:5173/ 1440 900 preview/desktop.png
node scripts/probe.mjs "http://localhost:5173/?p=0.9" preview/finale.png "" 4
```

两个脚本都从同级项目的 `puppeteer-core` 引入，路径写死在文件首行，换机器时按需修改。

## 部署

`vite.config.js` 里 `base: './'`，构建产物不依赖根路径，可直接放到 GitHub Pages、OSS、Nginx 子目录：

```bash
npm run build
# 将 dist/ 整个目录上传即可
```

GitHub Pages 可用任意静态发布方式（`gh-pages` 分支或 Actions），无需额外配置路由，项目是单页且没有前端路由。

## 性能提示

- 粒子总数是最直接的杠杆：先降 `particles.countDesktop`，再降 `snow.accumulate` 的配额。
- 泛光是填充率大头：`composerScale` 降到 `0.85`、`bloomStrength` 降到 `0.22` 肉眼几乎无损。
- 挂饰密度问题通常是"点太少、单个太大"：优先调 `sizeMul` 与 `opacity`，不要盲目加点数。
- 移动端若树身发虚，是叠加密度不足，用 `brightBoost` 补亮度比加粒子便宜得多。

## License

仅用于个人节日作品与学习交流；字体（Poppins / Playfair Display）遵循 SIL Open Font License。

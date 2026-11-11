# Mercedes-AMG ONE — 部署与维护说明

非官方车型档案站，中英双语单页（`index.html` 中文 / `en.html` 英文），纯静态，无构建依赖。

## 本地预览

```bash
cd F:\Agent\Hypercar\amg-one
python -m http.server 8781
# http://127.0.0.1:8781/index.html   （中文）
# http://127.0.0.1:8781/en.html     （英文）
```

调试参数：`?plain=1` 关闭进场动画；`?plain=1&shot=ch06` 直接定位章节（验收截图用）。

## 目录

```
index.html / en.html   由 _src/build_pages.py 生成，**不要手改**（会被下次构建覆盖）
css/style.css          设计系统（令牌 / 组件 / 响应式）
js/main.js             交互（导航 / 计数 / 能量流 canvas / 热点 / 模式 tab / 时间线轨道）
fonts/                 MB Corpo S（官方 5 个 woff2，自托管）
assets/                40 张精选 webp + 2 条官方视频 + poster + PWA 图标
shared/v1/             站群共享：lang.js（语言分流）、tokens.css、components.css
sw.js / manifest.json  PWA 骨架缓存
CNAME                  amg-one.hypercar.site
robots.txt / sitemap.xml 由 tools/seo.py 生成
_src/                  原始素材、抓取证据、构建脚本（**不进部署仓库**，已在 .gitignore）
```

## 改内容的唯一正确姿势

1. 改 `_src/copy/content.json`（文案，241 个双语槽位）、`_src/copy/layout.json`（章节配图）、
   `_src/copy/captions.json`（图说）；
2. 改 `_src/build_pages.py`（结构/组件）、`css/style.css`、`js/main.js`；
3. 跑完整构建（生成 → 注入 SEO → 注入 `?v=` 内容哈希）：

```bash
python _src/build_all.py
```

4. 交付闸门（必须 PASS）：

```bash
python F:\Agent\Hypercar\tools\check.py --site amg-one
```

## 素材来源与版权

- 图片/视频/文档：Mercedes-Benz Media 官方媒体库（topic 242，12 篇官方稿，179 张原图全量落盘于 `_src/media-raw/`），
  版权 © Mercedes-Benz AG；本站为非官方档案，图注保留官方英文图说与中文翻译。
- 字体：Mercedes-AMG 官网自托管 MB Corpo S（woff2），仅用于本档案站的视觉还原。
- 数据：官方发布稿 > 官方技术数据 PDF > 官网 > 媒体二次源；逐条出处见 `_src/research/facts.md`（137 条）。
- 能源消耗与排放：页脚保留官方 WLTP 声明原文。

## 部署（GitHub Pages）

```bash
git add -A && git commit -m "feat: AMG ONE archive site"
git remote add origin git@github.com:<用户>/AMG-ONE.git
git push -u origin main
```

仓库 Settings → Pages → Source: `main` / root；`CNAME` 已指向 `amg-one.hypercar.site`。
`_src/` 不在部署产物里（约 1 GB 原始素材留在本地）。

## 改动后必做

- 任何 css/js 改动后跑 `python _src/build_all.py`（`?v=` 哈希会自动更新，否则浏览器缓存不会失效）；
- 任何图片替换后确认单文件 < 3MB（`check.py` 会拦）；
- `sw.js` 的 `CACHE` 版本号在页面壳变化时 +1。

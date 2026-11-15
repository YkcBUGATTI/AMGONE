# fonts/ — 自托管字体子集（AMG ONE 档案站）

本目录为站点提供**自托管、子集化**的中文字体与等宽字体，替代「中文回退微软雅黑、等宽标签用正文字体冒充」的现状。

改动范围仅限 `fonts/`：原有 MB Corpo S 官方拉丁字体（`mbcorpo-*.woff2`）原样保留、未改动；**未修改** `css/`、`js/`、`html`、`assets/`、`_src/`。

---

## 1. 交付文件

| 文件 | 内部 family / style | 字重 | 体积 | 上限 | 字形数 | 站点非 ASCII 覆盖 |
|---|---|---|---:|---:|---:|---|
| `noto-sans-sc-400.woff2` | Noto Sans SC / Regular | 400 | 194.1 KiB（198,804 B） | 300 KiB | 1816 | 662/662（另 2 个符号由 mono 承接，见 §4） |
| `noto-sans-sc-500.woff2` | Noto Sans SC / Medium | 500 | 194.9 KiB（199,664 B） | 300 KiB | 1816 | 662/662 |
| `noto-sans-sc-700.woff2` | Noto Sans SC / Bold | 700 | 196.1 KiB（200,756 B） | 300 KiB | 1816 | 662/662 |
| `noto-serif-sc-600.woff2` | Noto Serif SC / SemiBold | 600 | 171.2 KiB（175,332 B） | 250 KiB | 1277 | 662/662 |
| `plex-mono-400.woff2` | IBM Plex Mono / Regular | 400 | 6.3 KiB（6,484 B） | 40 KiB | 148 | 拉丁 + 符号 100%（含承接的 ₂ ✕） |
| `plex-mono-500.woff2` | IBM Plex Mono / Medium | 500 | 6.3 KiB（6,464 B） | 40 KiB | 148 | 同上 |

全集（6 个字体）对当前 `index.html` + `en.html` 中**全部非 ASCII 字符（664 个）联合覆盖率 100%**。
`mbcorpo-*.woff2`（5 个，官方 MB Corpo S 拉丁字体）不属于本次产物，保持原样。

> 体积均使用 KiB（1 KiB = 1024 B），与 `verify_fonts.py` 的判定一致。

## 2. 来源与许可

全部为 **SIL Open Font License 1.1（OFL-1.1）**，允许子集化、转格式与再分发（三者均无 Reserved Font Name）。子集产物保留原版权声明（name ID 0），仅在 name 表中改写 family/style/PostScript 名以便 CSS 使用。

| 产物 | 上游字体 | 许可 | 原始文件（优先源） | 实际下载地址（本次使用） |
|---|---|---|---|---|
| noto-sans-sc-400/500/700 | Noto Sans CJK SC（思源黑体） | OFL-1.1 | `https://raw.githubusercontent.com/notofonts/noto-cjk/main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Regular.otf`（Medium / Bold 同目录） | `https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-*.otf` |
| noto-serif-sc-600 | Noto Serif CJK SC（思源宋体，SC 语言子集 OTF） | OFL-1.1 | `https://raw.githubusercontent.com/notofonts/noto-cjk/main/Serif/SubsetOTF/SC/NotoSerifSC-SemiBold.otf` | 同上 jsDelivr 镜像：`https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Serif/SubsetOTF/SC/NotoSerifSC-SemiBold.otf` |
| plex-mono-400/500 | IBM Plex Mono | OFL-1.1 | `https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexmono/IBMPlexMono-Regular.ttf`（Medium 同目录；upstream: github.com/IBM/plex） | `https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/ibmplexmono/IBMPlexMono-*.ttf` |
| （仅 U+2715 字形来源） | Noto Sans Symbols 2 | OFL-1.1 | `https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssymbols2/NotoSansSymbols2-Regular.ttf` | `https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/notosanssymbols2/NotoSansSymbols2-Regular.ttf` |

许可证全文：
- Noto：<https://github.com/notofonts/noto-cjk/blob/main/LICENSE>
- IBM Plex：<https://github.com/IBM/plex/blob/master/LICENSE.txt>

> 说明：本次构建时 `raw.githubusercontent.com` 不可达/限速，改用 jsDelivr CDN（内容同源）。jsDelivr 单文件上限 20 MB，因此 Serif 使用的是 noto-cjk 仓库中**按语言子集**的 `Serif/SubsetOTF/SC/` 版本（11.5 MB，字集与 SC 完整版一致，仅去掉其他语言字形）——体积更小、子集结果一致。

## 3. 可复现子集步骤

### 3.1 准备源字体（`%TEMP%\amgfonts\`）

```powershell
$dir = Join-Path $env:TEMP 'amgfonts'; New-Item -ItemType Directory -Force $dir | Out-Null
$src = @{
  'NotoSansCJKsc-Regular.otf'   = 'https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Regular.otf'
  'NotoSansCJKsc-Medium.otf'    = 'https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Medium.otf'
  'NotoSansCJKsc-Bold.otf'      = 'https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Bold.otf'
  'NotoSerifSC-SemiBold.otf'    = 'https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Serif/SubsetOTF/SC/NotoSerifSC-SemiBold.otf'
  'IBMPlexMono-Regular.ttf'     = 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/ibmplexmono/IBMPlexMono-Regular.ttf'
  'IBMPlexMono-Medium.ttf'      = 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/ibmplexmono/IBMPlexMono-Medium.ttf'
  'NotoSansSymbols2-Regular.ttf'= 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/notosanssymbols2/NotoSansSymbols2-Regular.ttf'
}
foreach ($k in $src.Keys) { curl.exe -sL --retry 3 -A "Mozilla/5.0" -o (Join-Path $dir $k) $src[$k] }
```

### 3.2 提取站点用字 → `fonts/chars.txt`

```powershell
python fonts/_build/extract_chars.py
```

来源：`index.html`、`en.html`（含 HTML 实体还原）、`js/main.js`、`css/style.css` 中的全部非 ASCII 字符去重；
另补 GB2312 常用标点（，。、；：？！“”‘’（）《》〈〉【】「」『』〔〕—…·～％＃＆＊＋－＝＜＞ 等）、
规格标签符号（× ° ℃ ‰ ± ≈ ≤ ≥ μ Σ Δ π → ← ↑ ↓ ↗ ↘ · — –）与 **ASCII 95 个可打印字符**（中英混排时作拉丁备用）。

### 3.3 子集化 + 生成 woff2

```powershell
python fonts/_build/build_fonts.py     # 内部等价于下面的 pyftsubset 命令
```

中文 4 个字体等价命令（以 400 为例；500/700/serif 600 完全相同，仅输入/输出文件名不同）：

```powershell
pyftsubset "$env:TEMP\amgfonts\NotoSansCJKsc-Regular.otf" `
  --text-file=fonts/chars.txt `
  --flavor=woff2 `
  --layout-features='*' `
  --no-hinting `
  --desubroutinize `
  --drop-tables+=DSIG `
  --output-file=fonts/noto-sans-sc-400.woff2
```

等宽 2 个字体：

```powershell
pyftsubset "$env:TEMP\amgfonts\IBMPlexMono-Regular.ttf" `
  --unicodes=U+0020-007E,U+00A0,U+00A9,U+00AE,U+00B0-00B3,U+00B7,U+00D7,U+2010-2015,U+2018-201D,U+2022,U+2026,U+2030,U+2032-2033,U+2039-203A,U+2044,U+2080-2089,U+20AC,U+2122,U+2190-2199,U+2212,U+221E,U+2248,U+2264-2265 `
  --no-hinting --layout-features=kern --drop-tables+=DSIG `
  --output-file="$env:TEMP\mono-400-raw.ttf"
# 再由 build_fonts.py 追加 U+2715 字形（来自 Noto Sans Symbols 2）、
# 为 U+2011 添加 → hyphen 的 cmap 别名，改写 name 表后压缩为 woff2：
#   fonts/plex-mono-400.woff2
```

构建脚本额外做两步（`build_fonts.py` 内实现，便于复现）：
1. 中文字体传入的临时文本 = `chars.txt` 去掉 U+2082/U+2715（Noto CJK 无此二字形，见 §4）；
2. 改写 name 表（nameID 1/2/4/6/16/17）为 `Noto Sans SC` / `Noto Serif SC` / `IBM Plex Mono` + 对应 style，并把 `OS/2.usWeightClass` 设为 400/500/700/600。

### 3.4 校验

```powershell
python fonts/verify_fonts.py
```

## 4. 字符集与 U+2082 / U+2715 的「符号承接」

- 站点当前用字（`index.html` + `en.html`）非 ASCII：**664 个**（index 662 / en 16，去重后合计；中文字符 664 中含中文标点、× ° ₂ ✕ 等符号）。
- `fonts/chars.txt` 全量清单：**848 个 codepoint** = ASCII 95 + 非 ASCII 753（其中 CJK 统一表意文字 689）。
- **Noto Sans/Serif CJK 上游字体不含 U+2082「₂」（CO₂ 用）与 U+2715「✕」（灯箱关闭按钮字形）**（已对 3 个源 OTF 逐一用 fontTools 验证）。因此：
  - 两个符号由 **IBM Plex Mono 子集承接**：U+2082 为 Plex Mono 原生字形；U+2715 字形从同为 OFL、同为 1000 upem 的 **Noto Sans Symbols 2** 合并进 Plex Mono 子集。
  - Plex Mono 亦缺 U+2011「‑」（不换行连字符），已用 **cmap 别名**映射到其 hyphen 字形（形状一致）。
  - 结果：6 个字体联合覆盖页面全部 664 个非 ASCII 字符，且渲染时中文正文里的 CO₂ 与灯箱 ✕ 都能命中自托管字体（见 §6 字体栈）。
- 若后续文案新增字符：`verify_fonts.py` 会列出缺失字符并 FAIL（不会崩溃），按 §3.2→§3.4 重跑即可。

## 5. 字形覆盖报告（`python fonts/verify_fonts.py` 实测）

```
AMG ONE webfont verification
  fonts dir : F:\Agent\Hypercar\amg-one\fonts
  site chars: index.html + en.html -> 664 non-ASCII (index.html 662, en.html 16)
  inventory : fonts/chars.txt -> 848 codepoints

[PASS] noto-sans-sc-400.woff2    194.1 KB / 300 KB   1816 glyphs  family=Noto Sans SC   weight=400  662/662 site chars
[PASS] noto-sans-sc-500.woff2    195.0 KB / 300 KB   1816 glyphs  family=Noto Sans SC   weight=500  662/662 site chars
[PASS] noto-sans-sc-700.woff2    196.1 KB / 300 KB   1816 glyphs  family=Noto Sans SC   weight=700  662/662 site chars
[PASS] noto-serif-sc-600.woff2   171.2 KB / 250 KB   1277 glyphs  family=Noto Serif SC  weight=600  662/662 site chars
[PASS] plex-mono-400.woff2         6.3 KB / 40 KB    148 glyphs  family=IBM Plex Mono  weight=400  126/126 mono glyphs
[PASS] plex-mono-500.woff2         6.3 KB / 40 KB    148 glyphs  family=IBM Plex Mono  weight=500  126/126 mono glyphs

[PASS] union site coverage: 664/664 non-ASCII chars covered by the self-hosted set

RESULT: PASS  (6 fonts checked, limits ok, site coverage 100%)
```

- 中文 4 字体对 `chars.txt` 全量清单覆盖 **846/848**（差的正是转由 mono 承接的 U+2082、U+2715）。
- 等宽 2 字体：ASCII 95 + 符号 31 共 126 个 codepoint 全覆盖（`× ° ₂ ³ · — – ‑ → ↑ ↓ ← ↔ ± ≈ ≤ ≥ ‰ ′ ″ … “ ” ‘ ’ • © ® € ™ ✕`）。

## 6. 给 CSS 的 @font-face 与字体栈建议

在 `css/style.css` 现有 MB Corpo S 的 `@font-face` 之后追加（路径相对 `css/`）：

```css
/* ---------- 中文 / 引文 / 等宽：自托管子集字体 ---------- */
@font-face {
  font-family: 'Noto Sans SC';
  src: url('../fonts/noto-sans-sc-400.woff2') format('woff2');
  font-weight: 400; font-style: normal; font-display: swap;
}
@font-face {
  font-family: 'Noto Sans SC';
  src: url('../fonts/noto-sans-sc-500.woff2') format('woff2');
  font-weight: 500; font-style: normal; font-display: swap;
}
@font-face {
  font-family: 'Noto Sans SC';
  src: url('../fonts/noto-sans-sc-700.woff2') format('woff2');
  font-weight: 700; font-style: normal; font-display: swap;
}
@font-face {
  font-family: 'Noto Serif SC';
  src: url('../fonts/noto-serif-sc-600.woff2') format('woff2');
  font-weight: 600; font-style: normal; font-display: swap;
}
@font-face {
  font-family: 'IBM Plex Mono';
  src: url('../fonts/plex-mono-400.woff2') format('woff2');
  font-weight: 400; font-style: normal; font-display: swap;
}
@font-face {
  font-family: 'IBM Plex Mono';
  src: url('../fonts/plex-mono-500.woff2') format('woff2');
  font-weight: 500; font-style: normal; font-display: swap;
}
```

字体栈（替换 `:root` 中的四个变量；`--f-quote` 若尚未使用可直接新增）：

```css
--f-display: 'MB Corpo S Title', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
--f-text:    'MB Corpo S Text', 'Noto Sans SC', 'IBM Plex Mono', 'PingFang SC', 'Microsoft YaHei', sans-serif;
--f-mono:    'IBM Plex Mono', 'Noto Sans SC', ui-monospace, 'SF Mono', 'Cascadia Mono', Consolas, monospace;
--f-quote:   'Noto Serif SC', 'Noto Sans SC', 'Songti SC', 'STSong', serif;
```

要点：
- **MB Corpo S 在前**：拉丁/数字继续用官方字体，中文自动落到 `Noto Sans SC`（按字逐个回退）。
- `--f-text` 中把 `'IBM Plex Mono'` 放在 `'Noto Sans SC'` 之后作为**符号兜底**：承接 `₂`（CO₂）与灯箱 `✕`；它只在前面字体缺该字形时才被使用。
- `--f-mono` 必须在 `'IBM Plex Mono'` 之后加 `'Noto Sans SC'`：`.unit__k` 等 mono 标签里含中文（如「前轴双电机」），否则中文会继续回退到系统字体（正是本次要修的问题）。
- 引文改用 `--f-quote`，并把 `.quote blockquote` 改为：

  ```css
  .quote blockquote { font-family: var(--f-quote); font-weight: 600; }
  ```

- 字重映射：中文 `font-weight: 800`（如 `.hero__title`）在 `Noto Sans SC` 中只有 400/500/700，浏览器按 CSS 字重匹配规则落到 **700**（不会伪粗）；如需 800 精确对应，可再复制一条 `font-weight: 800` 指向 `noto-sans-sc-700.woff2` 的 `@font-face`。
- 可选 `<link rel="preload">`（只建议 preload 首屏必用的 3 个，避免同时抢带宽）：

  ```html
  <link rel="preload" as="font" type="font/woff2" href="fonts/noto-sans-sc-400.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="fonts/noto-sans-sc-700.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="fonts/plex-mono-400.woff2" crossorigin>
  ```

## 7. 文案更新后的再生成流程

页面文案追加少量字时（`chars.txt` 覆盖率不足，`verify_fonts.py` 会打印缺失字符并 FAIL）：

```powershell
python fonts/_build/extract_chars.py   # 重新提取站点用字
python fonts/_build/build_fonts.py     # 重新子集化（约 2–3 分钟）
python fonts/verify_fonts.py           # 直到 PASS
```

## 8. 构建工具与校验

| 路径 | 作用 |
|---|---|
| `fonts/chars.txt` | 站点用字清单（UTF-8，≈848 codepoint），子集输入 |
| `fonts/verify_fonts.py` | fontTools 校验：解析 / family-weight / 体积阈值 / 站点覆盖 / 联合覆盖，输出 PASS/FAIL 与缺字清单（缺字只列清单，不抛异常） |
| `fonts/_build/extract_chars.py` | 从 `index.html`、`en.html`、`js/main.js`、`css/style.css` 提取字符 → `chars.txt` |
| `fonts/_build/build_fonts.py` | 下载源字体后的可复现子集脚本（pyftsubset 调用 + 符号合并 + name 表改写） |

工具版本：fontTools 4.63.0 + brotli（`pyftsubset`）、Python 3.14。
压缩格式：WOFF2（CFF 字体经 `--desubroutinize` 后由 brotli 压缩；等宽为 TTF 源）。

## v7 追加（OFL-1.1）
- Saira / Saira Condensed（Omnibus-Type，OFL-1.1）：英文标题与副题
- JetBrains Mono（JetBrains，OFL-1.1）：遥测数字与标签


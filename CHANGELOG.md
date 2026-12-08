# 更新日志 (Changelog)

本项目遵循 [语义化版本控制 (Semantic Versioning)](https://semver.org/lang/zh-CN/)。

## [v1.0.3] - 2026-12-08

### 修复 (Fixed)
- **修复正文行首 `Fig. 1(c).` 等引用导致误判为图注的问题**：当上一行正文以介词/动词换行、下一行行首恰好出现 `Fig. 1(c).`、`Table I.` 等结构（如 `...presented in\nFig. 1(c). A 4-μm buffer layer...`）时，结合上一页行上下文与字体样式识别为正文延续，不再将后续正文误删；同时保留对独立 LaTeX `Figure 1:` 及加粗前缀 `Fig. 1.` 真图注的过滤。
- **扩展正文动词引用模式**：补充支持复数 `Figs.`、多编号与带括号子图列表（如 `Fig. 2 (a) and (b) shows`）。
- **修复弹窗状态徽章按钮文字竖排换行**：为 `[详情]`、`[翻译原文]` / `[切回净化]` 按钮补充 `white-space: nowrap; flex-shrink: 0; min-width: max-content;` 样式约束。

### 新增 (Added)
- 补全开源仓库发布文件：`update.json`、中英文 `README`、`docs/USER_GUIDE.md`、`CHANGELOG.md`、`CONTRIBUTING.md`、MIT `LICENSE`、Issue 模板与 GitHub Actions CI/Release 工作流。
- 公开版测试集隐私脱敏处理，保持 **18/18** 自动化测试全量通过。

---

## [v1.0.2] - 2026-12-08

### 增强 (Improved)
- **强化底部页脚与出版商版权水印过滤**：
  - 扩展 `FOOTER_STAMP_RE` 与纯文本回退规则，覆盖 IEEE Xplore 4 行版权块中的 `See https://www.ieee.org/publications/rights/index.html for more information.`、TDM/AI 训练声明、ISSN 版权行及 Elsevier/Springer/Wiley/IOP/CC BY/CNKI 水印，同时保护正文普通链接不被误删。
  - 新增超底部边缘小字号几何过滤与**页脚带传播（Footer-Band Propagation）**机制。
- **强化首页高区脚注识别**：
  - `buildPageProfile` 优先使用非粗体行估算正文字号，避免 IEEE 首页加粗 `Abstract` 拉偏基线；
  - 新增 `are with the`、`(e-mail: ...)`、`(Corresponding authors: ...)`、`Digital Object Identifier`、`under Grant` 等首页作者/基金/编辑脚注规则，并支持同栏向下传播过滤。

---

## [v1.0.1] - 2026-12-07

### 修复 (Fixed)
- 修复 Zotero 10 首次安装提示缺少 `update_url` 导致无法安装的问题。
- 修复 Gecko `loadSubScript` 下顶级 `this` 与目标上下文不一致导致工具菜单缺失的问题（`ctx._globalThis = ctx`）。
- 修复热安装时 Fluent 本地化文件（`clean-selection.ftl`）未注入已打开窗口的问题，补全 `.label` / `.value` 绑定。

---

## [v1.0.0] - 2026-12-07

### 新增 (Added)
- 首次实现 **Clean Selection for Zotero** 核心架构：
  - 基于 PDF.js 底层坐标、字号、字体、旋转角与跨页重复信号的非正文过滤引擎；
  - 支持页眉、页脚、图注/表题、图表内散字、表格主体、脚注过滤及跨行/跨页英文连字符修复；
  - 无侵入拦截 `Zotero.Reader._dispatchEvent` 对接 `Translate for Zotero`；
  - 提供工具栏快速开关、偏好设置面板与弹窗内联 `[详情]` / `[翻译原文]` 控制徽章。

# Clean Selection for Zotero（Zotero 图注与多余信息过滤插件）

[![Version](https://img.shields.io/badge/version-v1.0.3-blue.svg)](https://github.com/chen123-aa/zotero-clean-selection/releases/latest)
[![Zotero](https://img.shields.io/badge/Zotero-7.0%20--%2011.*-red.svg)](https://www.zotero.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![CI](https://github.com/chen123-aa/zotero-clean-selection/actions/workflows/ci.yml/badge.svg)](https://github.com/chen123-aa/zotero-clean-selection/actions/workflows/ci.yml)

[English README](./README_EN.md) | [详细使用手册](./docs/USER_GUIDE.md) | [更新日志](./CHANGELOG.md) | [下载最新版 (.xpi)](https://github.com/chen123-aa/zotero-clean-selection/releases/latest)

一个轻量级 **Zotero 7–11** 插件（中文界面名：**选区净化翻译**），用于在使用 **Translate for Zotero**（`zotero-pdf-translate`）等划词翻译工具跨页、跨栏划选 PDF 文本时，自动识别并剔除夹杂在其中的**页眉、页脚版权水印、图注表题、图表内部散字、表格主体及底部脚注**，再将连续干净的正文送去翻译。

---

## 为什么需要它？

阅读 IEEE、Elsevier、Springer、中文期刊等双栏或跨页排版的学术论文时，一旦连续拖选跨越栏边界或页面边界，PDF 文本流往往会夹带大量非正文噪声：

```text
【划选原文（含噪声）】
...the cross-sectional SEM image of DUT 1 is presented in Fig. 1(c).
1557-9646 © 2025 IEEE. All rights reserved... Personal use is permitted...
See https://www.ieee.org/publications/rights/index.html for more information.
Authorized licensed use limited to: Example University. Downloaded on ... from IEEE Xplore.
6594   IEEE TRANSACTIONS ON ELECTRON DEVICES, VOL. 72, NO. 5, MAY 2025
Leakage Current (A)   10-3 10-5 10-7   (a) (b)
Fig. 3. Blocking characteristics of the devices irradiated under (a) VDS = 200 V...
A 4-μm buffer layer was introduced to enhance postir-
[跨页]
radiation tolerance to SEB.

【净化后送译文本】
...the cross-sectional SEM image of DUT 1 is presented in Fig. 1(c). A 4-μm buffer layer
was introduced to enhance postirradiation tolerance to SEB.
```

---

## 核心功能

1. **多维排版特征过滤（基于 PDF.js 字号、字体家族、坐标边界、旋转角与跨页重复信号）**
   - **页眉 / 独立页码**：如 `IEEE TRANSACTIONS ON ELECTRON DEVICES...`、作者姓氏跑马灯、跨页重复页眉、独立页码 `6594`、`第 3 页`。
   - **页脚 / 出版商版权与下载水印**：如 IEEE Xplore 4 行版权声明、授权链接 `See https://www.ieee.org/publications/rights/...`、下载水印、Elsevier / Springer / Wiley / IOP / CC BY 版权行等。
   - **图注与表题**：`Fig. X.`、`Figure X:`、`TABLE I` + 全大写表题、`图 1 ...`、`表 1 ...`。
   - **图表内部散落文字**：旋转坐标轴标题（如纵轴 `Leakage Current (A)`）、刻度数字、图例标签、子图序号 `(a)` `(b)` 等。
   - **表格主体内容**：紧跟 `TABLE` / `表` 标题下方的表格单元行。
   - **页面底部脚注 / 基金信息**：如 `Manuscript received...`、作者单位与邮箱 `(e-mail: ...)`、基金项目、DOI 行等。
2. **正文防误删保护**
   - 自动区分真正图注与正文行首的图表引用（如 `...presented in Fig. 1(c). A 4-μm...`、`Fig. 2 (a) and (b) shows...`、`如图 1 所示`），避免正文被截断。
   - 若用户刻意**仅划选**一段图注或页眉（过滤后无正文剩余），自动兜底保留完整原文，不做误删。
3. **跨行 / 跨页英文连字符修复**
   - 自动将页尾或行尾拆分的 `postir-` + `radiation` 拼接为 `postirradiation`，减少断词造成的机翻错误。
4. **无侵入兼容与内联弹窗控制**
   - 无需修改 `Translate for Zotero` 源码或配置。
   - **默认不修改 Zotero 原生高亮/笔记摘录文本**，仅净化传给翻译弹窗的文本（可在设置中开启同步净化）。
   - 当选区触发过滤时，划词弹窗底部显示状态徽章 `已过滤 N 处（页眉、图注/表题…）`：
     - **`[详情]`**：展开查看被剔除的每一段文本及分类标签；
     - **`[翻译原文]` / `[切回净化]`**：一键让翻译插件临时切换译文对比，无需重新划词。

---

## 快速安装

1. 前往本仓库 [Releases 页面](https://github.com/chen123-aa/zotero-clean-selection/releases/latest) 下载最新的 `.xpi` 安装包（当前最新版：`zotero-clean-selection-1.0.3.xpi`）。
2. 打开 Zotero，菜单栏点击 **工具（Tools）→ 插件（Add-ons / Plugins）**。
3. 点击右上角齿轮图标 → **从文件安装插件（Install Add-on From File...）**。
4. 选择下载好的 `.xpi` 文件完成安装（支持热安装，或按 Zotero 提示重启一次生效）。

> **兼容性**：支持 **Zotero 7.0 – 11.\***（已在 **Zotero 10.0.10** + `Translate for Zotero` 环境下实测）。

---

## 快速上手

- **菜单栏快速开关**：Zotero 主窗口 **工具（Tools）→ 选区净化翻译（已开启 / 已暂停）** 可一键启用或暂停过滤。
- **详细配置面板**：Zotero **设置（Settings）→ 选区净化翻译**，支持调整生效范围（`智能模式` / `仅跨页模式`）、6 类过滤开关、连字符修复、状态徽章显示与自定义正则表达式规则。
- 更多规则示例与疑难排查请查阅 [**详细使用手册 (`docs/USER_GUIDE.md`)**](./docs/USER_GUIDE.md)。

---

## 本地开发、测试与打包

```sh
# 1. 语法检查
node --check bootstrap.js chrome/content/scripts/filter-engine.js chrome/content/scripts/reader-hook.js chrome/content/preferences.js tests/filter-engine.test.js

# 2. 运行全部 18 组自动化测试
node tests/filter-engine.test.js

# 3. 打包生成 .xpi 安装包
sh build.sh
```

---

## 反馈与贡献

- 遇到漏过滤的期刊模板、正文误删或其它 Bug，欢迎提交 [Bug 反馈](./.github/ISSUE_TEMPLATE/bug_report.md)。
- 希望支持更多排版风格或新增过滤特性，欢迎提交 [功能建议](./.github/ISSUE_TEMPLATE/feature_request.md) 或参考 [贡献指南](./CONTRIBUTING.md) 提交 PR。

## License

基于 [MIT License](./LICENSE) 开源。

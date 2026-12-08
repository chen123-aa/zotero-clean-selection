# 贡献指南 (Contributing)

感谢你关注并为 **Clean Selection for Zotero** 贡献代码、过滤规则或文档改进！

---

## 目录结构

```text
zotero-clean-selection/
├── manifest.json                         # 插件元数据（请保持 addon id 不变）
├── update.json                           # Zotero 自动更新清单
├── bootstrap.js                          # Zotero 7–11 Bootstrap 生命周期入口
├── prefs.js                              # 偏好设置默认值
├── icon.svg                              # 插件图标
├── build.sh                              # 打包生成 .xpi 安装包的白名单脚本
├── chrome/content/
│   ├── preferences.xhtml                 # 偏好设置界面（XUL/HTML + Fluent）
│   ├── preferences.js                    # 设置页交互与正则校验逻辑
│   └── scripts/
│       ├── filter-engine.js              # PDF 版面分块、分类过滤与文本回退引擎
│       └── reader-hook.js                # Reader 选区弹窗拦截与 UI 徽章控制
├── locale/
│   ├── zh-CN/clean-selection.ftl         # 简体中文 Fluent 本地化文案
│   └── en-US/clean-selection.ftl         # 英文 Fluent 本地化文案
├── docs/
│   └── USER_GUIDE.md                     # 详细中文使用手册
└── tests/
    └── filter-engine.test.js             # 单元测试、E2E 模拟测试与启动器测试
```

---

## 本地开发与验证流程

每次修改代码后，请确保以下检查全部通过再提交 PR：

```sh
# 1. JS 语法检查
node --check bootstrap.js chrome/content/scripts/filter-engine.js chrome/content/scripts/reader-hook.js chrome/content/preferences.js tests/filter-engine.test.js

# 2. 运行全部自动化测试
node tests/filter-engine.test.js

# 3. 验证打包产物白名单与完整性
sh build.sh
unzip -l zotero-clean-selection-*.xpi
```

---

## 新增或调整过滤规则的注意事项

1. **避免误删正文与刻意单选场景**：新增任何正则或几何规则时，需在 `tests/filter-engine.test.js` 中同时补充：
   - **正例测试**：确认目标噪声在跨页/跨栏混选时被完整剔除；
   - **反例测试**：确认类似结构出现在正文句中（如 `Fig. 1(c). ...` 或正文 URL）或用户单独只选图注/页眉时不会被误删。
2. **注意隐私脱敏**：切勿在测试样例或文档中提交真实个人路径、私人邮箱或可识别的机构下载授权水印。
3. **版本发布规范**：发布新版本时需同步更新 `manifest.json`、`chrome/content/scripts/reader-hook.js`、`update.json`、`README.md`、`README_EN.md` 与 `CHANGELOG.md` 中的版本号，随后推送 `vX.Y.Z` 标签触发 GitHub Actions 自动构建 Release。

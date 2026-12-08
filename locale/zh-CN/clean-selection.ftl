clean-selection-pref-title = 选区净化翻译 (Clean Selection)
clean-selection-pref-general = 基本设置
clean-selection-pref-enabled =
    .label = 启用划线选区净化（在翻译弹窗接收文本前自动过滤非正文）
clean-selection-pref-scope-label =
    .value = 生效范围：
clean-selection-pref-scope-smart =
    .label = 智能模式（跨页选区 + 同页跨多段/跨栏包含非正文的选区）
clean-selection-pref-scope-crosspage =
    .label = 仅跨页模式（仅在划选跨越至少两页时触发过滤）

clean-selection-pref-filters-title = 过滤内容类型
clean-selection-pref-filter-headers =
    .label = 过滤页眉（期刊/会议跑马灯页眉、独立页码）
clean-selection-pref-filter-footers =
    .label = 过滤页脚与出版商版权/下载水印（IEEE Xplore 授权行、页脚页码等）
clean-selection-pref-filter-captions =
    .label = 过滤图注与表题（Fig. / Figure / Table / 图 / 表 及其标题）
clean-selection-pref-filter-figure-text =
    .label = 过滤图表内部散落文字（坐标轴文字、刻度、子图标号 (a)(b) 等）
clean-selection-pref-filter-tables =
    .label = 过滤表格主体内容（表题下方紧随的表格单元与表注）
clean-selection-pref-filter-footnotes =
    .label = 过滤页面底部脚注与基金/作者信息

clean-selection-pref-behavior-title = 文本拼接与界面选项
clean-selection-pref-repair-hyphens =
    .label = 修复跨行与跨页英文连字符断词（如 postir- + radiation → postirradiation）
clean-selection-pref-show-badge =
    .label = 在划词弹窗底部显示过滤状态徽章（支持查看被过滤内容与一键“翻译原文”）
clean-selection-pref-clean-native =
    .label = 同时将过滤结果写入 Zotero 原生高亮/笔记摘录（默认关闭，仅净化翻译文本）
clean-selection-pref-debug =
    .label = 开启调试日志（在 Zotero 调试输出中打印分段与过滤详情）

clean-selection-pref-custom-title = 自定义正则过滤规则
clean-selection-pref-custom-desc = 每行一条正则表达式（不区分大小写，匹配整块或整行非正文噪声；无效正则将被安全忽略）：
clean-selection-pref-custom-input =
    .placeholder = 示例：^Preprint submitted to
clean-selection-pref-reset =
    .label = 恢复默认设置

clean-selection-menu-toggle =
    .label = { $enabled ->
        [true] 选区净化翻译（已开启）
       *[false] 选区净化翻译（已暂停）
    }

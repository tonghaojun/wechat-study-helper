# 只读当前题

## 数据来源

使用工具公开的可访问性文本。Windows 微信网页常见的片段如下，编号只标识这一次观察。

```text
21 text (文本) 判断题（共2题，合计10分）
22 text (文本) 限时
23 text (文本) 2、
24 text (文本) 题目内容
25 text (文本) A.
26 group (组)
27 text (文本) 错
28 text (文本) B.
29 text (文本) 对
30 button (按钮) 上一题
31 button (按钮) (disabled) 下一题
32 button (按钮) 提交
```

先检查最上层对话框，再读当前题型标题到翻页按钮的内容。答题卡的题型标题用于统计，不能拼入题干。按 A、B 等选项标记分段，合并其后的文本。选项只有图片、文字不完整、多个题块、公式或按钮无法区分时，查看当前画面再决定。

## 复用解析逻辑

[page-reader.js](../scripts/page-reader.js) 提供 `studyRows`、`studyPage`，识别须知、题目、漏答、确认与成绩状态。[question-parser.js](../scripts/question-parser.js) 提供 `studyQuestion` 和 `studyPick`。它们不读取浏览器，也不会点击。先在开始报告前读取需要的文件。若当前界面工具允许普通 JavaScript 函数，在会话中依次写入这四个纯函数定义即可。省略文件顶部的 Node 加载语句和底部导出语句，保留函数名。不要在界面工具中导入文件或使用其他方式访问系统。若无需脚本，可直接按相同规则阅读当前页。

```js
const readStudy = async () => studyQuestion(await w.getAXState({emit:false,disableDiffing:true}))
let currentStudy = await readStudy()
nodeRepl.write(currentStudy)
```

只保留当前题的题型、题号、题干、选项、导航和分组数量。读到 `inspect` 时查看具体界面，`missing` 时检查未答题，`check-result` 时核对成绩。`confirm` 仅说明看到了确认框。若页面结构不同，重新确认元素和文字。按钮编号为空时不要点击。每次观察更新后，之前的序号都应作废。

若列表只显示部分报告，用最新截图找到列表内部，向下滚动一次并重新读取。按课程、班次和报告名合并，遇到同名项目用可见章节区分。滚动到底或连续两次没有新增条目后停止，无法确认完整性时说明范围。

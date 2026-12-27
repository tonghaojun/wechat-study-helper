# 记录和恢复一批报告

## 断点

在工作区使用独立的课程批次文件，每个批次只包含用户指定的报告。文件保存在技能目录以外。只记录必要的课程简称、批次、报告名称、题数、成绩、剩余次数与状态。不要存姓名、学号、登录信息、截图、页面原文和长期有效的页面地址。单份只读请求无需建档。

[进度示例](../examples/progress.json) 使用虚构数据。通过 [progress-manager.js](../scripts/progress-manager.js) 在普通本地命令环境运行，网页交互只用获准的界面工具。以下是 Windows PowerShell 示例，应用时按实际安装位置和批次替换。每一步只在相应事实已经发生时执行。

```powershell
$root = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $HOME '.codex' }
$scripts = Join-Path $root 'skills\wechat-study-helper\scripts'
$progress = Join-Path $scripts 'progress-manager.js'
$record = Join-Path (Get-Location) 'course-batch-01.json'
node $progress init $record '示例课程' '示例批次' '示例甲' '示例乙'
node $progress record $record '{"name":"示例甲","state":"待处理","before":80,"leftBefore":3}'
node $progress record $record '{"name":"示例甲","state":"进行中","total":10}'
node $progress record $record '{"name":"示例甲","state":"待核验","answered":10}'
node $progress record $record '{"name":"示例甲","state":"已提交","score":95,"best":95,"left":2}'
node $progress show $record
node (Join-Path $scripts 'score-summary.js') $record
```

`init` 只新建。已有进度用 `show`。`before` 是开始前的最高分，`leftBefore` 是开始前机会数，`answered` 是已核验题数，`total` 是总题数，`score` 是本次分数，`best` 是平台保留的最高分，`left` 是提交后机会数。未知字段省略，零分按实际写 0。只在平台按最高分计时用 `best`，其他规则按实际成绩单记录 `score`，另在回复中说明。次数变化异常时暂不写冲突数据，先记“待核验”。

## 恢复顺序

| 本地状态 | 下一步 |
|---|---|
| 待处理 | 查是否已有正在做的答卷，核对本批目标和已用机会后再开始 |
| 进行中 | 先读当前页面，核对同一课程、报告和实际选中状态。答题卡优先于本地计数 |
| 待核验 | 暂停重做。查用户指定的成绩单、列表剩余次数和当前窗口。确认已交后补记结果 |
| 已提交、跳过 | 本批跳过。如果用户明确要再做一轮，为新一轮另建文件 |

平时在本次会话中按题型与题号暂记进度，避免频繁离开答题窗口。开始前记基线，在不会打断计时页面操作的节点保存，每完成一份立即更新。交卷发生连接中断或自动交卷时，先标记待核验。只看到“提交成功”而成绩未加载时查结果，不能再次提交。最高分不变不能证明没有交卷。若重连后只剩列表、无法判定是否已交，保留待核验并说明具体缺失信息，不再消耗一次。

“待核验”只允许继续核验或记为“已提交”。如果页面明确仍是原答卷，只能在原答卷内补全，不重新开始。脚本遇到同名文件、结束项改写或遗留 `.new` 时会报错。检查原文件和临时文件与页面的对应关系，保留可核对的版本，避免直接覆盖。

[score-summary.js](../scripts/score-summary.js) 仅对已提交且最高分已核实的项目计算等权平均，提分数只比较有基线的项目。不同满分、权重或规则时分组展示，不能用该平均值代替课程总评。

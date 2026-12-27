# 作答、翻页和核验

使用 [页面读取](page-reading.md) 中的 `currentStudy`。每次操作前检查窗口、报告、题号和最新选项。根据当前题意推导答案，特别留意“错误的”“不属于”“多选”等限定。题干或配图不全时先补读。题意有歧义时结合可见课程材料判断并记录不确定点，避免编造实验数据。

| 题型 | 选项匹配 | 核验重点 |
|---|---|---|
| 单选 | 只选本题的一个字母 | 选中标记是否落在对应文本 |
| 判断 | 按实际的“对／错”或“正确／错误”匹配 | 即使上一题 A 是对，本题也可能是错 |
| 多选 | 确定目标集合后和当前勾选集合比较 | 只切换两集合的差异项，恢复时不要重复勾选 |
| 图片或公式 | 结合截图确认图、单位和选项顺序 | 箭头、上下标和负号可能在文字里丢失 |

### 单题示例

下面演示在已观察的页面选择一项。`chosenStudy` 是分析当前题目得到的答案，例如判断题的“对”。运行前核对当前题仍与所读内容一致。代码不负责判断答案。

```js
const chooseStudyOne = async (q, answer) => {
  const ids = studyPick(q, answer)
  if (q.type === '多选题' || ids.length !== 1) throw Error('需逐项核对')
  await w.click(ids[0])
  return await readStudy()
}
currentStudy = await chooseStudyOne(currentStudy, chosenStudy)
nodeRepl.write(currentStudy)
```

若文本未显示选中状态，使用截图看选中标记，并在下一次按编号操作前重新读取。多选题先查勾选状态，对每个需要改变的字母用 `studyPick(currentStudy, letter)[0]` 找最新目标，逐次点击并刷新，核实最终集合。已经选中的答案无需重复点击。

### 翻页和末题

确认已选中，且“下一题”仅用于翻页时，按最新状态操作。若答案会自动翻页，先看题号，避免再翻一次。界面稳定、工具允许时可合并确定性的选择和翻页，遇到不确定操作立即分开检查。会提交或确认的动作须独立执行。

```js
const turnStudy = async q => {
  if (q.kind !== 'question' || q.last || !q.next) throw Error('请核对末题或页面状态')
  await w.click(q.next)
  const after = await readStudy()
  if (after.kind === 'question' && after.key === q.key) return {kind:'inspect', reason:'题号未变，先核对画面'}
  return after
}
currentStudy = await turnStudy(currentStudy)
nodeRepl.write(currentStudy)
```

按 `单选题#1`、`判断题#1` 等键去重。跨节时核对本节已到末题，下一节从第一题开始。遇到跳号、同号或异样弹窗时不要继续连点。各节题数之和应与已核验题数一致。列表缺失时用实际题数和答题卡补核。末题常只显示“正在做”，必须看左侧选项是否真选中。即使总数一致，只要弹窗说“有题目未作答”，也要优先选择“继续答题”。

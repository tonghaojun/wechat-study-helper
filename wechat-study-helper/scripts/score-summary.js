'use strict';
const {readProgress,verify} = require('./progress-manager.js');
function summarize(data) {
  const rows = verify(data).reports;
  const sent = rows.filter(r => r.state === '已提交');
  const graded = sent.filter(r => r.best != null);
  const baseline = graded.filter(r => r.before != null);
  const names = state => rows.filter(r => r.state === state).map(r => r.name);
  return {
    课程:data.course, 批次:data.batch, 报告数:rows.length, 已提交:sent.length,
    待处理:names('待处理'), 进行中:names('进行中'), 待核验:names('待核验'), 跳过:names('跳过'),
    已核实最高分份数:graded.length,
    最高分等权平均:graded.length ? Number((graded.reduce((s,r)=>s+r.best,0)/graded.length).toFixed(2)) : null,
    可比较份数:baseline.length, 提分份数:baseline.filter(r=>r.best>r.before).length,
    详情:rows.map(r=>[r.name,r.state,r.before??null,r.score??null,r.best??null,r.left??null]),
    列名:['报告','状态','原最高分','本次得分','保留最高分','剩余次数']
  };
}
if (require.main===module) {
  try { console.log(JSON.stringify(summarize(readProgress(process.argv[2])),null,2)); }
  catch (err) { console.error(err.message); process.exitCode=1; }
}
module.exports = {summarize};

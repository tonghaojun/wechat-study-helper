'use strict';
// Local UTF-8 progress file. No network, credentials or UI access.
const fs = require('node:fs');
const path = require('node:path');
const states = ['待处理','进行中','待核验','已提交','跳过'];
const transitions = {
  '待处理':['待处理','进行中','待核验','已提交','跳过'],
  '进行中':['进行中','待核验','已提交','跳过'],
  '待核验':['待核验','已提交'],
  '已提交':[], '跳过':[]
};
const numbers = ['before','leftBefore','answered','total','score','best','left'];
function check(ok, msg) { if (!ok) throw Error(msg); }
function label(s) {
  return typeof s === 'string' && !!s.trim() && s === s.trim() &&
    s.length <= 120 && !/[\r\n\t]|:\/\/|(?:token|password|cookie)\s*=/i.test(s);
}
function validate(item) {
  check(item && Object.keys(item).every(k => ['name','state',...numbers].includes(k)),
    '进度只允许报告名称、状态、题数、分数和次数');
  check(label(item.name) && states.includes(item.state),'报告名称或状态错误');
  for (const k of numbers) if (Object.hasOwn(item,k)) {
    const v = item[k];
    check(Number.isFinite(v) && v >= 0 &&
      (['before','score','best'].includes(k) || Number.isSafeInteger(v)), '数字无效 '+k);
  }
  check(!(item.answered > item.total) && item.total !== 0, '请检查题数');
  if (item.state === '待处理')
    check(!['answered','score','best','left'].some(k => Object.hasOwn(item,k)),'待处理只能保存基线和总题数');
  check(!(item.best < item.score) && !(item.best < item.before),'最高分记录冲突，请先核查平台规则和列表');
  if (item.state === '已提交') {
    check(item.score != null || item.best != null,'需要成绩单或列表成绩');
    if (item.leftBefore != null && item.left != null)
      check(item.leftBefore - item.left === 1,'次数变化异常，先记为待核验并查阅列表');
  }
  return item;
}
function verify(data) {
  check(data?.version === 1 && label(data.course) && label(data.batch) &&
    Object.keys(data).every(k => ['version','course','batch','reports'].includes(k)) &&
    Array.isArray(data.reports) && data.reports.length > 0,'无效的批次文件');
  data.reports.forEach(validate);
  check(new Set(data.reports.map(r => r.name)).size === data.reports.length, '同名报告请加班次或章节区分');
  return data;
}
function readProgress(file) {
  return verify(JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')));
}
function update(data, patch) {
  verify(data);
  check(patch && label(patch.name) && states.includes(patch.state), '须指明名称和状态');
  const old = data.reports.find(r => r.name === patch.name);
  check(old, '该报告不在本批次内');
  check(transitions[old.state].includes(patch.state),'已经结束或提交待核验，禁止重复开始');
  for (const k of ['before','leftBefore','total']) {
    check(old[k] == null || patch[k] == null || patch[k] === old[k], '与原记录冲突 '+k);
  }
  const current = validate({...old,...patch});
  return {...data,reports:data.reports.map(r => r === old ? current : r)};
}
function run([action, file, ...args]) {
  check(file && /\.json$/i.test(file),'请指定工作区内的进度 JSON 文件');
  const full = path.resolve(file);
  const encode = data => JSON.stringify(verify(data),null,2)+'\n';
  if (action === 'init') {
    const [course,batch,...names] = args;
    const data = {version:1,course,batch,reports:names.map(name => ({name,state:'待处理'}))};
    fs.writeFileSync(full,encode(data),{flag:'wx',mode:0o600});
    return {batch,count:names.length};
  }
  if (action === 'show') return readProgress(full);
  check(action === 'record' && args.length === 1,'用法见 references/error-recovery.md');
  const patch = JSON.parse(args[0]);
  const pending = full+'.new';
  const fd = fs.openSync(pending,'wx',0o600);
  let closed = false, ready = false;
  try {
    const data = update(readProgress(full),patch);
    fs.writeFileSync(fd,encode(data),'utf8');
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    closed = ready = true;
    fs.renameSync(pending,full);
    return data.reports.find(r => r.name===patch.name);
  } finally {
    if (!closed) fs.closeSync(fd);
    if (!ready) fs.unlinkSync(pending);
  }
}
if (require.main===module) {
  try { console.log(JSON.stringify(run(process.argv.slice(2)),null,2)); }
  catch (err) { console.error(err.message); process.exitCode=1; }
}
module.exports = { readProgress, update, verify, run };

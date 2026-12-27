// Pure helpers. In the UI session, use the function definitions only.
function studyRows(ax) {
  if (typeof ax !== 'string') throw new TypeError('需要页面的可访问性文本');
  return ax.split(/\r?\n/).flatMap(line => {
    const m = line.match(/^\s*(\d+)\s+(list item|text|button|window|image|graphic|checkbox|radio button)\s*(?:[（(](?!disabled[)）])[^()（）]*[)）])?\s*(.*)$/i);
    if (!m) return [];
    const off = /^\(disabled\)|^（禁用）/i.test(m[3]);
    return [{id:Number(m[1]), role:m[2].toLowerCase(), off,
      text:m[3].replace(/^\(disabled\)\s*|^（禁用）\s*/i,'').trim()}];
  });
}

function studyPage(ax) {
  const rows = studyRows(ax);
  const dialog = rows.map(r => r.role).lastIndexOf('window');
  const front = dialog < 0 ? rows : rows.slice(dialog);
  const text = front.map(r => r.text).join('\n');
  const btn = (scope, label) => {
    const matches = scope.filter(r => r.role === 'button' && !r.off && r.text === label);
    return matches.length === 1 ? matches[0].id : null;
  };
  if (/未作答|未答题|未完成作答|漏答|尚有.{0,8}未答/.test(text) &&
      /确定提交|提交后|确认交卷|交卷后|继续答题/.test(text))
    return {kind:'missing', resume:btn(front,'继续答题')};
  if (/(?:已经?|系统已|被)(?:强制|自动)(?:交卷|提交)|时间已到.*(?:交卷|提交)/.test(text))
    return {kind:'check-result'};
  if (/你确定提交吗[?？]/.test(text) && /提交后将不可修改/.test(text))
    return {kind:'confirm', confirm:btn(front,'确定'), cancel:btn(front,'取消')};
  if (/报告须知/.test(text)) return {kind:'notice', start:btn(front,'继续'),
    rules:front.filter(r => r.role === 'list item').map(r => r.text)};
  const at = rows.findIndex(r => r.role === 'text' && r.text === '成绩单');
  if (at >= 0) {
    const value = rows.slice(at+1).find(r => r.role === 'text')?.text || '';
    const score = /^\d+(?:\.\d+)?\s*分?$/.test(value) ? parseFloat(value) : null;
    const back = rows.filter(r => ['text','button'].includes(r.role) && !r.off && r.text === '返回');
    return {kind:'result', score, back:back.length===1 ? back[0].id : null};
  }
  if (/提交成功|交卷成功/.test(text)) return {kind:'check-result'};
  if (front.some(r => r.role === 'button' && r.text === '下一题')) {
    const sections = rows.filter(r => r.role === 'list item')
      .map(r => r.text.match(/^(单选题|多选题|判断题)\s*[（(]\s*共\s*(\d+)\s*题/))
      .filter(Boolean).map(m => [m[1],Number(m[2])]);
    return {kind:'question', sections, next:btn(front,'下一题'), submit:btn(front,'提交')};
  }
  return {kind:front.some(r => r.text === '在线做报告') ? 'list' : 'inspect'};
}

if (typeof module !== 'undefined') module.exports = { studyRows, studyPage };

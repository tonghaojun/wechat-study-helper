// Paste the pure functions after studyRows and studyPage in a UI session.
// For offline Node use, load the companion reader with require.
const studyRead = typeof module !== 'undefined' ? require('./page-reader.js') : null;
function studyQuestion(ax) {
  const page = typeof studyPage === 'function' ? studyPage(ax) : studyRead.studyPage(ax);
  if (page.kind !== 'question') return page;
  const rows = typeof studyRows === 'function' ? studyRows(ax) : studyRead.studyRows(ax);
  const headers = rows.flatMap((r,i) => r.role === 'text' &&
    /^(单选题|判断题|多选题)(?:\s*[（(]|$)/.test(r.text) ? [i] : []);
  const inspect = reason => ({kind:'inspect', reason});
  if (headers.length !== 1) return inspect('题型不明确');
  const type = rows[headers[0]].text.slice(0,3);
  const stop = rows.findIndex((r,i) => i > headers[0] && r.role === 'button' && /^(?:上|下)一题$/.test(r.text));
  if (stop < 0) return inspect('缺少翻页边界');
  const body = rows.slice(headers[0]+1,stop);
  if (body.some(r => ['image','graphic'].includes(r.role))) return inspect('有图片，请查看截图');
  const lines = body.filter(r => r.role === 'text' && r.text && r.text !== '限时');
  const n = lines[0]?.text.match(/^(\d+)\s*[、.．]\s*(.*)$/);
  if (!n) return inspect('题号不明确');
  let title = n[2], choices = [];
  for (const row of lines.slice(1)) {
    const opt = row.text.match(/^([A-H])\s*[.．、]\s*(.*)$/);
    if (opt) choices.push({letter:opt[1], label:opt[2], id:row.id});
    else if (choices.length) {
      const current = choices[choices.length-1];
      if (!current.label) current.id = row.id;
      current.label += row.text;
    } else title += row.text;
  }
  if (!title || /如图|见图|下图|图示|图中|图所示/.test(title)) return inspect('请查看题干和配图');
  if (choices.length < 2 || choices.some((o,i) => !o.label || o.letter !== 'ABCDEFGH'[i]) ||
      (type === '判断题' && choices.length !== 2)) return inspect('选项缺失或顺序不明');
  const next = rows.filter(r => r.role === 'button' && r.text === '下一题');
  if (next.length !== 1) return inspect('翻页按钮不唯一');
  return {kind:'question', type, number:Number(n[1]), key:type+'#'+Number(n[1]),
    title, choices, next:page.next, last:next[0].off, sections:page.sections};
}

function studyPick(q, answer) {
  if (q.kind !== 'question' || typeof answer !== 'string') throw Error('需要明确的题目和答案');
  let labels = answer.trim().toUpperCase().replace(/[\s,，、]/g,'');
  if (q.type === '判断题' && /^(对|错|正确|错误)$/.test(labels)) {
    const polarity = s => /^(对|正确)$/.test(s) ? 1 : /^(错|错误)$/.test(s) ? -1 : 0;
    const matches = q.choices.filter(c => polarity(c.label) === polarity(labels));
    if (matches.length !== 1 || !q.choices.every(c => polarity(c.label))) throw Error('判断选项不明确');
    labels = matches[0].letter;
  }
  if (!/^[A-H]+$/.test(labels) || new Set(labels).size !== labels.length ||
      (q.type !== '多选题' && labels.length !== 1)) throw Error('答案与题型不符');
  return [...labels].map(letter => {
    const found = q.choices.find(c => c.letter === letter);
    if (!found) throw Error('找不到选项 '+letter);
    return found.id;
  });
}

if (typeof module !== 'undefined') module.exports = { studyQuestion, studyPick };

// 词书构建脚本：从临时下载的四级/六级/高考词表 + 现有 words.js 生成 books.js
// 用法：node build-books.js
const fs = require('fs');
const path = require('path');
const dir = process.env.TEMP + '\\vocab_src\\';
const out = path.join(__dirname, 'books.js');

const POSMAP = { v:'v.', vt:'vt.', vi:'vi.', n:'n.', adj:'adj.', adv:'adv.', prep:'prep.', conj:'conj.', pron:'pron.', num:'num.', int:'int.', art:'art.', det:'det.', aux:'aux.', modal:'modal.', phr:'phr.' };

function convert(srcPath, cat) {
  const arr = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
  const words = [], seen = new Set();
  for (const it of arr) {
    const w = String(it.word || '').trim();
    if (!w || seen.has(w.toLowerCase())) continue;
    seen.add(w.toLowerCase());
    const tr = it.translations || [], types = [], cns = [];
    for (const t of tr) {
      const txt = (t.translation || '').trim();
      if (txt) cns.push(txt);
      if (t.type) types.push(String(t.type).trim());
    }
    let cn = cns.join('；');
    if (!types.length) {
      const m = cn.match(/^(n|v|adj|adv|vt|vi|prep|conj|pron|num|int|aux|modal)\.?\s/);
      if (m) types.push(m[1]);
    }
    let pos = [...new Set(types)].map(t => POSMAP[t] || t + '.').join('/');
    if (!pos) pos = 'n.';
    words.push({ w, p: '', pos, cn, en: '', ex: '', excn: '', cat, rel: [] });
  }
  return words;
}

function cleanAI(ws) {
  return ws.map(x => ({ w: x.w, p: x.p || '', pos: x.pos || '', cn: x.cn || '', en: x.en || '', ex: x.ex || '', excn: x.excn || '', cat: x.cat || 'AI 词汇', rel: x.rel || [] }));
}

const aiWords = new Function(fs.readFileSync(path.join(__dirname, 'words.js'), 'utf8') + '; return WORDS;')();
const find = p => dir + fs.readdirSync(dir).find(f => f.startsWith(p));
const gk = convert(find('2-'), '高考词汇');
const cet4 = convert(find('3-'), '四级词汇');
const cet6 = convert(find('4-'), '六级词汇');

const BOOKS = [
  { id: 'ai',   name: 'AI 词汇', icon: 'spark', desc: '和 AI 对话中的高频词汇',       words: cleanAI(aiWords) },
  { id: 'gk',   name: '高考词汇', icon: 'graduation', desc: '高考英语高频词汇 · ' + gk.length + ' 词',   words: gk },
  { id: 'cet4', name: '四级词汇', icon: 'book', desc: '大学英语四级核心词汇 · ' + cet4.length + ' 词', words: cet4 },
  { id: 'cet6', name: '六级词汇', icon: 'library', desc: '大学英语六级核心词汇 · ' + cet6.length + ' 词', words: cet6 },
];

fs.writeFileSync(out, '// AI 英语词汇 · 多词书数据（AI/高考/四级/六级）\nconst BOOKS = ' + JSON.stringify(BOOKS) + ';\n', 'utf8');
console.log('books.js written:', BOOKS.map(b => b.name + '=' + b.words.length).join(', '));

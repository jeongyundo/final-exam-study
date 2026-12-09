/* 새 서버(worker/)가 보낸 셋트를 지금 셋트 파일(data/unit-chunks)과 같은 모양으로 펼친다.
   서버는 문항과 지문 줄을 한 번씩만 보낸다: {set, questions:{id:문항}, revisions:{id:번호}, passages:{ref:{title,label,text?,lines:{줄id:{…}}}}} */
var HomeworkDbSets = (function () {
  'use strict';
  function expandQuestion(q, passages) {
    return {...q, evidence: {...q.evidence, sources: q.evidence.sources.map(ref => {
      const p = passages[ref.id];
      return {id: ref.id, title: p.title, label: p.label, ...(ref.text ? {text: p.text} : {}),
        sentences: ref.lines.map(id => ({id, ...p.lines[id]}))};
    })}};
  }
  function expandSet({set, questions, passages}) {
    const full = new Map();
    const get = id => full.get(id) || full.set(id, expandQuestion(questions[id], passages)).get(id);
    return {...set, parts: set.parts.map(p => ({name: p.name, items: p.items.map(get)}))};
  }
  // 셋트 하나 받기. 실패하면 null(화면은 지금 셋트 파일로 푼다)
  // 서버에 닿지 않으면(중국처럼 주소가 막힌 곳) 10분 동안은 묻지 않고 바로 셋트 파일로 푼다. 셋트마다 기다리지 않게
  let downUntil = 0;
  async function load(url, id, timeout = 4000) {
    if (!url || Date.now() < downUntil) return null;
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url.replace(/\/+$/, '') + '/sets/' + encodeURIComponent(id), {credentials: 'omit', signal: controller.signal});
      return response.ok ? expandSet(await response.json()) : null;
    } catch (_) { downUntil = Date.now() + 600000; return null; } finally { clearTimeout(timer); }
  }
  return {expandQuestion, expandSet, load};
})();
if (typeof module === 'object' && module.exports) module.exports = HomeworkDbSets;  // 새 서버(worker/)가 import

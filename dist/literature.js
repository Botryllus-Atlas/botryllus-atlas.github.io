/* Curated primary literature. Annotation keywords suggest topics, never protein identity. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtlasLiterature = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  const D = {
    title: ['Papers & biological context', '论文与生物学背景', 'מאמרים והקשר ביולוגי'],
    proteinTitle: ['Related primary studies', '相关原始研究', 'מחקרים מקוריים קשורים'],
    topicMatch: ['Topic match only — protein identity not validated', '仅主题匹配，尚未验证蛋白身份', 'התאמה לנושא בלבד — זהות החלבון לא אומתה'],
    dataset: ['Dataset context — not record-specific evidence', '数据集背景，非此条目的特定证据', 'הקשר של מערך הנתונים — לא ראיה ספציפית לרשומה'],
    matchHelp: ['Suggested from annotation keywords. Read the study species and evidence before transferring a claim to this protein.', '根据注释关键词推荐。将结论用于此蛋白之前，请先核对研究物种与证据。', 'ההצעות מבוססות על מילות מפתח באנוטציה. יש לבדוק את מין המחקר ואת הראיות לפני שמייחסים מסקנה לחלבון הזה.'],
    intro: ['A curated starting point for reading. Study findings remain attached to their original species and experiments.', '精选阅读起点。研究结论始终与原始物种及实验对应。', 'נקודת מוצא נבחרת לקריאה. ממצאי המחקרים נשארים קשורים למין ולניסוי שבהם נבדקו.'],
    empty: ['No curated topic match for this annotation yet. This does not mean that no relevant literature exists.', '此注释暂未匹配到已整理的论文。这不表示没有相关文献。', 'לא נמצאה כרגע התאמה למאמרים שנבחרו לפי האנוטציה הזו. אין פירוש הדבר שאין ספרות רלוונטית.'],
    unavailable: ['Curated literature is unavailable. Reload the page to try again.', '精选文献暂时不可用，请重新载入页面。', 'רשימת המאמרים אינה זמינה כרגע. יש לטעון את הדף מחדש.'],
    all: ['All studies', '全部研究', 'כל המחקרים'],
    species: ['Study species', '研究物种', 'מין המחקר'],
    findings: ['What the study supports', '研究支持的结论', 'מה המחקר תומך בו'],
    limit: ['Evidence boundary', '证据边界', 'גבולות הראיות'],
    source: ['Read primary source', '阅读原始论文', 'קריאת המקור הראשוני'],
    details: ['Findings & limitations', '结果与局限', 'ממצאים ומגבלות'],
    search: ['Search Atlas annotations', '检索 Atlas 注释', 'חיפוש באנוטציות Atlas'],
    expression: ['Expression evidence', '表达证据', 'ראיות לביטוי'],
    functional: ['Functional experiments', '功能实验', 'ניסויים תפקודיים'],
    datasetType: ['Proteomics dataset', '蛋白组数据集', 'מערך נתונים פרוטאומי'],
    reference: ['Source location', '来源位置', 'מיקום במקור'],
    updated: ['Curation updated', '文献整理更新', 'עדכון רשימת המאמרים']
  };
  let hooks = {}, data = null;
  const contexts = new Map(), bound = new WeakSet();
  const language = () => root.AtlasI18n?.getLanguage?.() || 'en';
  const t = key => (D[key] || [key, key, key])[{en: 0, zh: 1, he: 2}[language()] ?? 0];
  const local = value => typeof value === 'string' ? value : value?.[language()] || value?.en || '';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function safeURL(value) {
    try { const url = new URL(String(value)); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; }
    catch { return ''; }
  }
  const paperURL = paper => safeURL(paper.url) || (typeof paper.doi === 'string' && /^10\.\d{4,9}\//.test(paper.doi) ? safeURL('https://doi.org/' + paper.doi) : '');
  const sortedPapers = () => (Array.isArray(data?.papers) ? data.papers : []).filter(p => p && typeof p.id === 'string' && typeof p.title === 'string').slice().sort((a,b) => ({rinkevich:0,primary:1,dataset:2}[a.priority] ?? 1) - ({rinkevich:0,primary:1,dataset:2}[b.priority] ?? 1) || Number(a.year) - Number(b.year) || a.title.localeCompare(b.title));
  function normalize(value) {
    return String(value || '').normalize('NFKC').toLowerCase().replace(/[\u2010-\u2015\u2212]/g, '-');
  }
  function termMatch(text, term) {
    const needle = normalize(term).trim();
    if (!needle || needle.length < 3) return false;
    // Separators distinguish unc13 from unc130 and arl3 from arl30. Common hyphen/space spelling is equivalent.
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[-\s]+/g, '[-\\s]?');
    return new RegExp('(^|[^a-z0-9])' + escaped + '(?=$|[^a-z0-9])', 'i').test(text);
  }
  function matches(protein, paper) {
    if (!protein || paper?.priority === 'dataset') return false;
    const parts = [protein.name, ...(Array.isArray(protein.aliases) ? protein.aliases : []), protein.homolog?.description, ...(Array.isArray(protein.functions) ? protein.functions : [])];
    const text = normalize(parts.filter(v => typeof v === 'string').join(' '));
    return (Array.isArray(paper.searchTerms) ? paper.searchTerms : []).some(term => typeof term === 'string' && termMatch(text, term));
  }
  function relatedPapers(protein) { return sortedPapers().filter(p => matches(protein, p)); }
  function evidenceType(type) { return t(type === 'dataset' ? 'datasetType' : ['functional', 'expression'].includes(type) ? type : 'findings'); }
  function sourceLink(url, label, className = '') {
    const safe = safeURL(url);
    return safe ? `<a class="${esc(className)}" href="${esc(safe)}" target="_blank" rel="noopener noreferrer">${esc(label)} <span aria-hidden="true">↗</span></a>` : '';
  }
  function card(paper, proteinContext = false) {
    const species = Array.isArray(paper.species) ? paper.species.join('; ') : String(paper.species || '');
    const authors = Array.isArray(paper.authors) ? paper.authors.join(', ') : String(paper.authors || '');
    const claims = Array.isArray(paper.claims) ? paper.claims : [];
    const relation = paper.priority === 'dataset' ? t('dataset') : proteinContext ? t('topicMatch') : '';
    return `<article class="literature-card" data-literature-paper="${esc(paper.id)}">
      <div class="literature-meta"><span dir="auto">${esc(paper.year)}${authors ? ' · ' + esc(authors) : ''}</span></div>
      <h4 dir="auto">${sourceLink(paperURL(paper), paper.title) || esc(paper.title)}</h4>
      <p class="literature-species"><strong>${esc(t('species'))}:</strong> <span dir="auto">${esc(species)}</span></p>
      ${relation ? `<p class="literature-relationship">${esc(relation)}</p>` : ''}
      <p class="literature-summary" dir="auto">${esc(local(paper.summary))}</p>
      <details class="literature-findings"><summary>${esc(t('details'))}</summary>
        ${claims.length ? `<ul>${claims.map(claim => `<li><span class="literature-evidence-type">${esc(evidenceType(claim.evidenceType))}</span><p dir="auto">${esc(local(claim.text))}</p>${claim.locator ? `<small>${esc(t('reference'))}: ${esc(claim.locator)}</small>` : ''}${claim.url && safeURL(claim.url) !== paperURL(paper) ? sourceLink(claim.url, t('source'), 'literature-claim-link') : ''}</li>`).join('')}</ul>` : ''}
        ${paper.limitation ? `<div class="literature-limit"><strong>${esc(t('limit'))}</strong><p dir="auto">${esc(local(paper.limitation))}</p></div>` : ''}
      </details>
      <div class="literature-card-footer">${sourceLink(paperURL(paper), t('source'))}${paper.doi ? `<span dir="ltr">DOI: ${esc(paper.doi)}</span>` : ''}</div>
    </article>`;
  }
  function setHost(host, context) {
    if (!host) return false;
    host.dataset && (host.dataset.i18nIgnore = '');
    host.dir = language() === 'he' ? 'rtl' : 'ltr';
    contexts.set(host, context);
    if (!bound.has(host) && typeof host.addEventListener === 'function') {
      host.addEventListener('click', event => {
        const button = event.target?.closest?.('[data-literature-topic],[data-literature-query]');
        if (!button || !host.contains(button)) return;
        if (button.hasAttribute('data-literature-query')) { hooks.search?.(button.dataset.literatureQuery); return; }
        const current = contexts.get(host);
        if (current?.type === 'library') renderLibrary(host, button.dataset.literatureTopic);
      });
      bound.add(host);
    }
    return true;
  }
  function renderProtein(host, protein) {
    if (!setHost(host, {type:'protein', protein})) return;
    const papers = relatedPapers(protein);
    host.innerHTML = `<section class="literature-section literature-protein"><div class="literature-heading"><h3>${esc(t('proteinTitle'))}</h3></div><p class="literature-intro">${esc(t('matchHelp'))}</p>${!data ? `<p class="literature-empty">${esc(t('unavailable'))}</p>` : papers.length ? `<div class="literature-grid">${papers.map(p => card(p,true)).join('')}</div>` : `<p class="literature-empty">${esc(t('empty'))}</p>`}</section>`;
  }
  function renderLibrary(host, topicId = '') {
    if (!setHost(host, {type:'library', topicId})) return;
    const topics = (Array.isArray(data?.topics) ? data.topics : []).filter(topic => topic && typeof topic.id === 'string');
    const topic = topics.find(item => item.id === topicId), selected = topic?.id || '';
    const paperIds = topic && Array.isArray(topic.paperIds) ? new Set(topic.paperIds) : null;
    const papers = sortedPapers().filter(p => !paperIds || paperIds.has(p.id));
    host.innerHTML = `<section class="literature-section"><div class="literature-heading"><h3>${esc(t('title'))}</h3>${data?.updatedAt ? `<small>${esc(t('updated'))}: ${esc(data.updatedAt)}</small>` : ''}</div><p class="literature-intro">${esc(local(data?.notice) || t('intro'))}</p>
      ${!data ? `<p class="literature-empty">${esc(t('unavailable'))}</p>` : `<div class="literature-topic-controls" aria-label="${esc(t('title'))}"><button type="button" class="chip${selected ? '' : ' is-active'}" data-literature-topic="" aria-pressed="${!selected}">${esc(t('all'))}</button>${topics.map(item => `<button type="button" class="chip${item.id === selected ? ' is-active' : ''}" data-literature-topic="${esc(item.id)}" aria-pressed="${item.id === selected}">${esc(local(item.label))}</button>`).join('')}</div>${topic?.query ? `<div class="literature-search"><button type="button" class="outline-btn" data-literature-query="${esc(topic.query)}">${esc(t('search'))}: <span dir="auto">${esc(topic.query)}</span> <span aria-hidden="true">→</span></button></div>` : ''}<div class="literature-grid">${papers.map(p => card(p)).join('')}</div>`}</section>`;
  }
  function getEvidence(protein) {
    return sortedPapers().filter(p => p.priority === 'dataset' || matches(protein,p)).map(p => ({
      title:p.title, url:paperURL(p), species:Array.isArray(p.species) ? p.species.join('; ') : String(p.species || ''),
      summary:local(p.summary), relationship:p.priority === 'dataset' ? t('dataset') : t('topicMatch')
    }));
  }
  function refresh() {
    for (const [host, context] of contexts) {
      if (host.isConnected === false) { contexts.delete(host); continue; }
      if (context.type === 'protein') renderProtein(host,context.protein);
      else renderLibrary(host,context.topicId);
    }
  }
  function configure(options = {}) {
    hooks = {...hooks,...options};
    if (Object.prototype.hasOwnProperty.call(options,'data')) data = options.data;
    refresh();
  }
  root.document?.addEventListener?.('atlas-language-change',refresh);
  return {configure,renderProtein,renderLibrary,getEvidence,relatedPapers,matches};
});

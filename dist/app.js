'use strict';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = (n, digits = 2) => n == null || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString('en-US', {maximumFractionDigits:digits});
const scientific = n => n == null || !Number.isFinite(Number(n)) ? '—' : Number(n) === 0 ? '0（原表值）' : Number(n) < 0.001 ? Number(n).toExponential(2) : Number(n).toFixed(4);
const fcFormat = n => n == null || !Number.isFinite(Number(n)) ? '—' : Number(n) > 999 || (Number(n) > 0 && Number(n) < .001) ? Number(n).toExponential(2) : Number(n).toFixed(Number(n) < .1 ? 3 : 2);
const validNumber = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
const safeURL = value => { try { const u = new URL(value, location.href); return ['https:','http:'].includes(u.protocol) ? u.href : '#'; } catch { return '#'; } };
const help = (text, label) => window.AtlasHelp?.button(text, label) || '';
const noteDetails = text => `<details class="compact-details"><summary>注释说明</summary><div>${esc(text)}</div></details>`;
const evidenceNames = {quantified:'已定量', identified:'已鉴定', reference:'参考序列'};
const categoryNames = {recognition:'异体识别',adhesion:'细胞黏附',junction:'连接与极性',membrane:'膜与囊泡运输',cytoskeleton:'细胞骨架',ecm:'细胞外基质',metabolism:'代谢',immune:'免疫',uncharacterized:'功能未明确'};
const groupNames = {C:'实验室 · 圣巴巴拉', W:'野外 · 圣巴巴拉', T:'野外 · 华盛顿'};
const groupColors = {C:'#0b9e92',W:'#8b5cf6',T:'#e6a23a'};
const comparisonNames = {CW:'C / W', CT:'C / T', TW:'T / W'};
const evidenceRank = {quantified:0,identified:1,reference:2};
const state = {view:'explore', query:'', category:'all', evidence:'quantified', diff:'all', contrast:'CW',sort:'name',ascending:true,page:0,pageSize:30,detailId:null,detailTab:'overview',sequenceQuery:'',plotRange:'6',favorites:new Set(),compare:[]};
state.domainScope='all';
let manifest, proteins = [], proteinMap = new Map(), quant = {}, hne = {available:false,byProtein:{}}, curated = [], currentResults = [], sequenceCache = new Map(), peptideCache = new Map(), detailRenderToken = 0;
let toastTimer;
let detailOrigin=null;
window.AtlasI18n?.register([['研究清单与报告','Research lists & reports','רשימות מחקר ודוחות'],['加入研究清单','Add to research list','הוספה לרשימת מחקר']]);
window.AtlasI18n?.register([['序列搜索 · BLAST','Sequence search · BLAST','חיפוש רצפים · BLAST']]);
window.AtlasI18n?.register([
 ['结构域与家族','Domains & families','דומיינים ומשפחות'],
 ['结构域注释','Domain annotations','אנוטציות דומיינים'],
 ['全部注释状态','All','הכול'],
 ['有归档 InterPro 注释','Annotated','עם אנוטציה'],
 ['没有归档 InterPro 记录','No archive record','ללא רשומה בארכיון'],
 ['查看 InterPro 条目','View InterPro entries','צפייה ברשומות InterPro'],
 ['注释暂时不可用','Annotations temporarily unavailable','האנוטציות אינן זמינות כרגע'],
 ['InterPro 归档注释','Archived InterPro annotations','אנוטציות InterPro מהארכיון'],
 ['有归档注释的蛋白 / 全部参考蛋白','Proteins with archived annotations / all reference proteins','חלבונים עם אנוטציות בארכיון / כל חלבוני הייחוס'],
 ['匹配位置来自 ANISEED 的 2018-04-27 归档；条目名称与类型来自 InterPro 111.0。这不是重新运行的最新 InterProScan 结果。','Match positions come from the ANISEED archive dated 2018-04-27; entry names and types come from InterPro 111.0. These are not newly computed InterProScan results.','מיקומי ההתאמות נלקחו מארכיון ANISEED מתאריך 2018-04-27; שמות וסוגי הרשומות מגיעים מ־InterPro 111.0. אלה אינם תוצרי InterProScan שחושבו מחדש.'],
 ['下载原始注释归档 ZIP','Download original annotation archive ZIP','הורדת ארכיון האנוטציות המקורי ZIP'],
 ['下载注释来源与验证记录','Download annotation provenance and validation','הורדת מקורות האנוטציות ובדיקות האימות'],
 ['没有归档记录，不代表没有结构域。','No archived record does not mean no domains.','היעדר רשומה בארכיון אינו מעיד על היעדר דומיינים.'],
 ['搜索 cadherin、C2、IPR000008、蛋白编号或功能…','Search cadherin, C2, IPR000008, a protein ID or function…','חיפוש cadherin, C2, IPR000008, מזהה חלבון או תפקוד…']
]);
window.AtlasI18n?.register([
 ['说明','More information','מידע נוסף'],['示例','Examples','דוגמאות'],['样本丰度','Sample abundance','רמות חלבון'],['肽段覆盖','Peptide coverage','כיסוי פפטידים'],
 ['证据类型','Evidence status','סוג הנתונים'],['证据类型说明','About evidence status','הסבר על סוגי הנתונים'],['查看数据来源 →','Data sources →','מקורות הנתונים ←'],['FC 说明','About fold change','הסבר על יחס השינוי'],['统计说明','About statistics','הסבר על הנתונים הסטטיסטיים'],['功能注释说明','About functional annotations','הסבר על האנוטציות התפקודיות'],['InterPro 说明','About InterPro entries','הסבר על רשומות InterPro'],
 ['FC = 分子组 ÷ 分母组。0.5 为一半，2 为两倍。作者差异标准同时考虑倍数变化与校正后 p 值。','FC is the numerator group divided by the denominator group. 0.5 means half as much; 2 means twice as much. The authors’ differential-abundance criteria combine fold change and adjusted p-value.','FC הוא יחס הכמויות בין הקבוצה שבמונה לקבוצה שבמכנה: 0.5 מציין מחצית, ו־2 מציין פי שניים. קביעת ההבדל במחקר מבוססת על יחס השינוי ועל ערך p מתוקן.'],
 ['参考序列、质谱鉴定与蛋白定量是不同证据层级。没有定量数据不代表蛋白不存在；未达差异标准也不代表两组相同。','Reference sequence, mass-spectrometry identification and protein quantification are distinct evidence levels. Missing quantitative data does not establish absence; not meeting the difference criteria does not establish equality.','רצף ייחוס, זיהוי בספקטרומטריית מסות ומדידה כמותית מספקים סוגים שונים של מידע. היעדר נתוני כימות אינו מעיד שהחלבון אינו קיים; אי־עמידה בספי המחקר אינה מוכיחה שהקבוצות זהות.'],
 ['数字表示归档中的不同 InterPro 条目数，包含结构域、家族和其他注释类型。“—”表示没有归档记录，不代表没有结构域。','The number counts distinct archived InterPro entries, including domains, families and other annotation types. A dash means no archived record, not absence of domains.','המספר מציין את מספר רשומות InterPro השונות בארכיון, ובהן דומיינים, משפחות וסוגי אנוטציה נוספים. מקף מציין שאין רשומה בארכיון, ולא שאין דומיינים.'],
 ['经过多重检验校正的 p 值。差异判断还需结合倍数变化；具体结果沿用作者统计。','P-value adjusted for multiple testing. Fold change is also required to determine differential abundance; results follow the authors’ statistics.','ערך p לאחר תיקון לריבוי בדיקות. קביעת הבדל ברמת החלבון מתחשבת גם ביחס השינוי. התוצאות מבוססות על הניתוח הסטטיסטי של מחברי המחקר.'],
 ['注释说明','Annotation notes','הערות לאנוטציה'],['比较说明','About this comparison','על ההשוואה'],['图表说明','About this plot','הסבר על התרשים'],['序列说明','About this sequence','מידע על הרצף'],['覆盖说明','About coverage','הסבר על הכיסוי'],['统计方法','Statistical methods','שיטות סטטיסטיות'],['鉴定与定量说明','Identification and quantification','זיהוי ומדידה כמותית'],
 ['无定量数据','No quantitative data','אין נתונים כמותיים'],['仅参考序列','Reference sequence only','רצף ייחוס בלבד'],['有鉴定，未定量','Identified, not quantified','זוהה, ללא כימות'],
 ['群体丰度比较','Group abundance','רמות החלבון בין הקבוצות'],['查看肽段','View peptides','הצגת פפטידים'],['序列版本','Sequence version','גרסת הרצף'],['未知氨基酸','Unknown amino acids','חומצות אמינו לא ידועות'],['覆盖与修饰','Coverage & modifications','כיסוי ומודיפיקציות'],['参考序列对应','Reference sequence matches','התאמות לרצפי ייחוס'],['无精确 RefSeq 对应','No exact RefSeq match','לא נמצא רצף זהה ב־RefSeq'],
 ['修饰数据说明','About modification data','מידע על נתוני המודיפיקציות'],['数据核对与方法','Data checks & methods','בדיקות נתונים ושיטות'],['功能注释','Functional annotations','אנוטציות תפקודיות']
]);
const workspaceKeys=['view','query','category','evidence','diff','contrast','sort','ascending','page','topicIds','plotRange','domainScope'];
function workspaceSnapshot(){const result={};workspaceKeys.forEach(key=>result[key]=Array.isArray(state[key])?[...state[key]]:state[key]);return result;}
function portableSnapshot(){
  const blast=window.AtlasBlast.getSession(),candidateCompare=window.AtlasCandidateCompare?.getState()||{queryId:null,allTypes:false};
  if(!blast.result?.request?.queries?.some(query=>query.id===candidateCompare.queryId))candidateCompare.queryId=null;
  return {atlas:{...workspaceSnapshot(),favorites:[...state.favorites],compare:[...state.compare],detailId:$('#protein-dialog').open?state.detailId:null,detailTab:state.detailTab,sequenceQuery:state.sequenceQuery},blast,candidateCompare,research:window.AtlasResearch?.getSnapshot()};
}
async function restorePortableSnapshot(snapshot){
  if(window.AtlasBlast.isBusy())throw new Error('Please wait for the current search to finish.');
  const next=JSON.parse(JSON.stringify(snapshot)),previous=portableSnapshot();
  const apply=async data=>{
    const dialog=$('#protein-dialog');
    if(dialog.open){detailOrigin=null;await new Promise(resolve=>{dialog.addEventListener('close',resolve,{once:true});dialog.close('navigate');});}
    clearTimeout(searchTimer);detailOrigin=null;detailRenderToken++;
    workspaceKeys.forEach(key=>{if(data.atlas[key]!==undefined)state[key]=data.atlas[key];});
    state.topicIds=data.atlas.topicIds||null;state.favorites=new Set(data.atlas.favorites);state.compare=[...data.atlas.compare];state.detailId=null;state.detailTab=data.atlas.detailTab;state.sequenceQuery=data.atlas.sequenceQuery||'';
    window.AtlasCandidateCompare?.restoreState(data.candidateCompare||{queryId:null,allTypes:false});
    window.AtlasBlast.restoreSession(data.blast);
    if(data.research!==undefined)window.AtlasResearch.restore(data.research);
    renderExplore();setView(data.atlas.view);saveLocal();updateCounts();document.dispatchEvent(new Event('atlas-compare-change'));
    if(data.atlas.detailId){openProtein(data.atlas.detailId);state.detailTab=data.atlas.detailTab;state.sequenceQuery=data.atlas.sequenceQuery||'';await renderDetail();}
  };
  try{await apply(next);}catch(error){await apply(previous);throw error;}
}
function saveWorkspace(){try{sessionStorage.setItem('botryllus-atlas-workspace',JSON.stringify(workspaceSnapshot()));}catch{/* Session-only state remains in memory. */}}
function restoreWorkspace(){try{const data=JSON.parse(sessionStorage.getItem('botryllus-atlas-workspace')||'null');if(!data||typeof data!=='object')return;workspaceKeys.forEach(key=>{if(data[key]!==undefined)state[key]=data[key];});if(typeof state.query!=='string')state.query='';if(!Number.isInteger(state.page)||state.page<0)state.page=0;if(!['CW','CT','TW'].includes(state.contrast))state.contrast='CW';if(!['quantified','identified','hne','all'].includes(state.evidence))state.evidence='quantified';if(!Array.isArray(state.topicIds))state.topicIds=null;if(!['all','annotated','unannotated'].includes(state.domainScope))state.domainScope='all';}catch{/* Ignore malformed old workspace state. */}}

function storageRead(key, fallback) { try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; } }
function saveLocal() { try { localStorage.setItem('botryllus-atlas-favorites',JSON.stringify([...state.favorites]));localStorage.setItem('botryllus-atlas-compare',JSON.stringify(state.compare)); } catch { toast('浏览器未允许保存，当前会话仍可使用。'); } }
async function getJSON(url) {
  if ('DecompressionStream' in window && /^data\/(proteins|quant|hne)\.json$/.test(url)) {
    try { const compressed=await fetch(url+'.gz');if(compressed.ok&&compressed.body){const stream=compressed.body.pipeThrough(new DecompressionStream('gzip'));return JSON.parse(await new Response(stream).text());} } catch { /* Plain JSON is the compatibility fallback. */ }
  }
  const r = await fetch(url); if (!r.ok) throw new Error(`${url} (${r.status})`); return r.json();
}
function toast(message) { clearTimeout(toastTimer); $('#toast').textContent = message;$('#toast').hidden = false;toastTimer=setTimeout(()=>$('#toast').hidden=true,3500); }
function badge(p) { return `<span class="badge badge-${esc(p.evidence)}">${esc(evidenceNames[p.evidence] || p.evidence)}</span>`; }
function domainCell(p) {if(!window.AtlasDomains?.isReady())return '<span class="muted" title="注释暂时不可用">—</span>';const n=window.AtlasDomains.getSummary(p)?.entries?.length||0;return `<button class="domain-count-btn${n?' has-annotations':''}" data-protein="${esc(p.id)}" data-open-tab="domains" title="${n?'查看 InterPro 条目':'没有归档记录，不代表没有结构域。'}" aria-label="查看 InterPro 条目 · ${esc(p.shortId)}">${n||'—'}</button>`;}
function indexDomainAnnotations() {proteins.forEach(p=>{if(!p._domainsIndexed&&window.AtlasDomains?.isReady()){p._search+=' '+window.AtlasDomains.searchText(p).toLowerCase();p._domainsIndexed=true;}});}
function comparison(p, contrast = state.contrast) { return quant[p.id]?.comparisons?.[contrast] || null; }
function callOf(c) { if (!c) return 'missing'; return c.call === 'up' || c.call === 'down' ? c.call : 'none'; }
function callLabel(c) { const call=callOf(c);return call==='up'?'显著升高':call==='down'?'显著降低':call==='missing'?'没有定量结果':'未达差异标准'; }
function statusBadge(c) { return `<span class="status-${callOf(c)}">${callOf(c)==='up'?'↑ ':callOf(c)==='down'?'↓ ':''}${callLabel(c)}</span>`; }
function shortName(p) { return p.name && p.name !== '-' ? p.name : '功能注释未明确'; }
function favoriteButton(p) { return `<button class="icon-btn favorite-toggle ${state.favorites.has(p.id)?'is-saved':''}" data-favorite="${esc(p.id)}" aria-label="${state.favorites.has(p.id)?'取消收藏':'收藏'} ${esc(shortName(p))}" title="${state.favorites.has(p.id)?'取消收藏':'收藏'}">${state.favorites.has(p.id)?'★':'☆'}</button>`; }
function groupInfo(id) { const g=(manifest?.groups||[]).find(x=>x.id===id);return {...g,id,label:g?.label||groupNames[id]||id,color:groupColors[id]||g?.color||'#596b85'}; }
function readableNote(text) {
  const s=String(text||'');
  if(s.startsWith('Source: final published'))return 'HNE 数据来自 2025 年最终发表版（DOI 10.1002/pmic.70032；PMC12491926 第 1 版），未混用预印本。';
  if(s.startsWith('Table S1 contains'))return 'HNE 补充表 S1 实际包含 1,849 条证据记录，涉及 1,051 个蛋白、1,825 个唯一蛋白－残基位点；重复位点的不同证据保留。';
  if(s.startsWith('The article reports'))return '论文正文报告 1,052 个 HNE 蛋白及 1,195 个最高定位分数位点；实际补充表 S1 包含 1,051 个蛋白编号、946 条分数为 1000 的记录。资料库按实际表格计数，并保留这一不一致。';
  if(s.startsWith('Table S3 contains'))return 'HNE 补充表 S3 每个比较有 70 条测量记录、60 个蛋白；正文称 72 个定量位点。导入时排除了空白行与汇总页脚，没有补造缺少的记录。';
  if(s.startsWith('S3 has no residue'))return 'HNE 补充表 S3 没有残基或肽段编号，三个比较各自排序。因此比较结果按来源行独立保留，未强行配对到具体位点或其他比较的行。';
  if(s.startsWith('HNE comparisons concern'))return 'HNE 比较针对修饰／未修饰肽段的信号比值，不是蛋白总丰度或经校准的位点占有率。S3 的 p 值未经多重检验校正。';
  if(s.startsWith('The source third comparison'))return 'HNE 原表的第三组比较为 W/T。为与本资料库的 T/W 一致，页面显示其倒数；p 值和显著性不变，原始方向仍保留在下载数据中。';
  if(s.startsWith('Homology-derived'))return '基于同源序列的蛋白名称与注释，不等同于已经验证其参与群体融合。';
  return s;
}

async function init() {
  try {
    [manifest, proteins, quant] = await Promise.all([getJSON('data/manifest.json'),getJSON('data/proteins.json'),getJSON('data/quant.json')]);
    if (!Array.isArray(proteins)) proteins = proteins.proteins || proteins.records || [];
    if (!proteins.length) throw new Error('蛋白索引为空。');
    proteins.forEach(p=>{p.tags=p.tags||[];p.aliases=p.aliases||[];p.shortId=p.shortId||p.id.replace('Boschl.CG.Botznik2013.','');p._search=[p.id,p.shortId,p.name,...p.aliases,...(p.functions||[]),...p.tags.flatMap(t=>[t,categoryNames[t]||t,...['en','he'].map(lang=>window.AtlasI18n?.translate(categoryNames[t]||t,lang)||'')]),p.homolog?.id,p.homolog?.description].filter(Boolean).join(' ').toLowerCase();proteinMap.set(p.id,p);});
    state.favorites=new Set(storageRead('botryllus-atlas-favorites',[]).filter(id=>proteinMap.has(id)));
    state.compare=storageRead('botryllus-atlas-compare',[]).filter(id=>proteinMap.has(id)).slice(0,4);
    restoreWorkspace();
    [hne,curated]=await Promise.all([getJSON('data/hne.json').catch(()=>({available:false,notes:['本次资料库未载入 HNE 数据。'],byProtein:{}})),getJSON('data/curated.json').catch(()=>[])]);
    try { await window.AtlasDomains?.init({proteins,downloadText}); indexDomainAnnotations(); } catch { /* Core data remains available; domain panels show a retryable load error. */ }
    window.AtlasBlast?.configure({proteins,manifest,openProtein,openProteinTab,getSequence,downloadText,toast,toggleCompare,isCompared:id=>state.compare.includes(id)});
    window.AtlasCandidateCompare?.configure({getSequence,getPeptides,openProteinTab,downloadText,getBlastResult:()=>window.AtlasBlast?.getResult()});
    const literature=await getJSON('data/literature.json').catch(()=>null);
    window.AtlasLiterature?.configure({data:literature,search:query=>{if($('#protein-dialog').open)$('#protein-dialog').close('navigate');state.query=query;state.evidence='all';state.category='all';state.diff='all';state.domainScope='all';state.topicIds=null;state.page=0;setView('explore');renderExplore();}});
    window.AtlasResearch?.configure({proteins,manifest,getProtein:id=>proteinMap.get(id),getQuant:id=>quant[id],getEvidence:id=>window.AtlasLiterature?.getEvidence(proteinMap.get(id))||[],getFavorites:()=>[...state.favorites],openProtein,downloadText,toast});
    window.AtlasPeptideSharing?.init({proteins,openProtein}).catch(()=>{});
    window.AtlasWorkspace?.configure({host:'.topbar-actions',proteins,manifest,getSnapshot:portableSnapshot,applySnapshot:restorePortableSnapshot,isBusy:()=>window.AtlasBlast?.isBusy(),downloadText,toast});
    $('#load-state').hidden=true;$('#workspace').hidden=false;
    $('#version-badge').textContent='Atlas 2.0';
    window.AtlasStudyDesign?.render(manifest);
    renderStats();renderQuickSearches();renderExplore();updateCounts();
    readHash();
  } catch (err) { $('#load-state').hidden=true;$('#load-error').hidden=false;$('#load-error-text').textContent=`无法读取资料库文件。请稍后重试。${err.message ? '（'+err.message+'）':''}`; }
}

function renderStats() {
  const s=manifest.stats||{};
  const cards=[['quantified','已定量蛋白','可比较各组丰度'],['identified','已鉴定蛋白','有质谱鉴定证据'],['reference','参考蛋白序列','ANISEED · Botznik2013'],['samples','生物样本','实验室与两个野外群体']];
  $('#stats').innerHTML=cards.map(([key,label,caption])=>`<div class="stat-card" data-stat="${esc(key)}"><div class="stat-value">${number(s[key],0)}</div><div class="stat-label">${label} ${help(caption,label)}</div></div>`).join('');
}
function renderQuickSearches() {
  const defaults=[{title:'Cadherin · 钙黏蛋白',query:'cadherin'},{title:'FuHC / Fester',query:'fester'},{title:'膜与囊泡运输',query:'膜'},{title:'细胞外基质',query:'细胞外基质'}];
  const topics=(curated?.length?curated:defaults).slice(0,5);
  $('#quick-searches').innerHTML='<span>从一个问题开始</span>'+topics.map((c,i)=>`<button class="chip" data-topic="${i}">${esc(c.title)}</button>`).join('');
  state.topics=topics;
}
function applyFilters() {
  const terms=state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let list=proteins.filter(p=>{
    if(state.topicIds?.length && !state.topicIds.includes(p.id))return false;
    if(state.evidence==='quantified' && p.evidence!=='quantified')return false;
    if(state.evidence==='identified' && p.evidence==='reference')return false;
    if(state.evidence==='hne' && !hneRecord(p))return false;
    if(window.AtlasDomains?.isReady()&&state.domainScope==='annotated'&&!window.AtlasDomains.has(p))return false;
    if(window.AtlasDomains?.isReady()&&state.domainScope==='unannotated'&&window.AtlasDomains.has(p))return false;
    if(state.category!=='all' && !p.tags.includes(state.category))return false;
    if(terms.length && !terms.every(t=>p._search.includes(t)))return false;
    if(state.diff!=='all') { const c=comparison(p),call=callOf(c);if(state.diff==='significant' && call!=='up' && call!=='down')return false;if(state.diff!=='significant' && call!==state.diff)return false; }
    return true;
  });
  const dir=state.ascending?1:-1;
  list.sort((a,b)=>{let x,y;if(state.sort==='name'){x=shortName(a).toLowerCase();y=shortName(b).toLowerCase();return dir*x.localeCompare(y)||a.id.localeCompare(b.id);}if(state.sort==='evidence'){x=evidenceRank[a.evidence]??3;y=evidenceRank[b.evidence]??3;}else{x=comparison(a)?.[state.sort];y=comparison(b)?.[state.sort];if(!validNumber(x))return validNumber(y)?1:0;if(!validNumber(y))return -1;x=Number(x);y=Number(y);}return dir*(x-y)||a.id.localeCompare(b.id);});
  currentResults=list;state.page=Math.min(state.page,Math.max(0,Math.ceil(list.length/state.pageSize)-1));return list;
}
function renderExplore() {
  const list=applyFilters(),start=state.page*state.pageSize,rows=list.slice(start,start+state.pageSize);
  $('#results-count').textContent=`${number(list.length,0)} 个条目`;
  $('#protein-table-body').innerHTML=rows.map(p=>{
    const c=comparison(p);
    return `<tr><td class="favorite-col">${favoriteButton(p)}</td><td><button class="protein-link" data-protein="${esc(p.id)}"><span class="protein-name">${esc(shortName(p))}</span><span class="protein-id">${esc(p.shortId)}</span></button></td><td>${badge(p)}</td><td class="interpro-count-col">${domainCell(p)}</td><td class="numeric ${callOf(c)==='up'?'fc-up':callOf(c)==='down'?'fc-down':''}">${fcFormat(c?.fc)}</td><td class="numeric">${scientific(c?.q)}</td><td>${statusBadge(c)}</td><td class="compare-col"><button class="icon-btn ${state.compare.includes(p.id)?'is-compared':''}" data-compare="${esc(p.id)}" aria-label="${state.compare.includes(p.id)?'移出比较':'加入比较'} ${esc(shortName(p))}" title="加入或移出比较">${state.compare.includes(p.id)?'✓':'+'}</button></td></tr>`;
  }).join('');
  $('#empty-results').hidden=list.length!==0;
  $('#page-status').textContent=list.length?`${number(start+1,0)}–${number(Math.min(start+state.pageSize,list.length),0)} / ${number(list.length,0)}`:'0 个条目';
  $('#prev-page').disabled=state.page===0;$('#next-page').disabled=start+state.pageSize>=list.length;
  $$('#evidence-tabs button').forEach(b=>{b.classList.toggle('active',b.dataset.evidence===state.evidence);b.setAttribute('aria-pressed',String(b.dataset.evidence===state.evidence));});
  $('#search-input').value=state.query;$('#category-filter').value=state.category;$('#contrast-filter').value=state.contrast;$('#difference-filter').value=state.diff;
  $('#domain-filter').value=state.domainScope;$('#domain-filter').disabled=!window.AtlasDomains?.isReady();
  renderContext();
  saveWorkspace();
}
function renderContext() {
  const descriptions={CW:['同一来源，不同环境','实验室群体源自圣巴巴拉，与同地野外群体比较。培养历史和发育阶段等因素仍可能影响结果。'],CT:['不同环境，不同地点','实验室圣巴巴拉群体与华盛顿野外群体比较，同时存在地理和培养条件差异。'],TW:['相隔约 1,800 公里','比较华盛顿与圣巴巴拉两个野外群体。T 是分子，W 是分母。']};
  const [title,desc]=descriptions[state.contrast];$('#context-title').textContent=comparisonNames[state.contrast];$('#context-description').innerHTML=help(desc,'比较说明');
  const ids=state.contrast.split('');$('#context-groups').innerHTML=ids.map(id=>{const g=groupInfo(id);return `<div><span class="group-label" style="--group-color:${esc(g.color)}">${esc(id)}</span><span>${esc(g.label)}<small>n = ${number(g.n,0)}</small></span></div>`;}).join('');
}
function resetFilters() {state.query='';state.category='all';state.diff='all';state.evidence='quantified';state.domainScope='all';state.topicIds=null;state.page=0;renderExplore();}
function setView(view, updateHash=true) {
  if(!['explore','volcano','blast','compare','saved','sources'].includes(view))view='explore';state.view=view;
  $$('.workspace-view').forEach(s=>s.hidden=s.id!==view+'-view');$$('.nav-item').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);b.setAttribute('aria-current',b.dataset.view===view?'page':'false');});
  $('#current-view-label').textContent={explore:'蛋白检索',volcano:'火山图与图表',blast:'序列搜索 · BLAST',compare:'并排比较',saved:'我的收藏',sources:'数据与来源'}[view];
  if(view==='volcano')renderVolcano();if(view==='compare')renderCompare();if(view==='saved')renderSaved();if(view==='sources')renderSources();
  if(view==='blast')window.AtlasBlast?.render();
  if(updateHash&&!state.detailId)history.replaceState(null,'',`#view=${view}`);
  updateCounts();
  saveWorkspace();
  window.scrollTo({top:0,behavior:'smooth'});
}
function readHash() {const params=new URLSearchParams(location.hash.slice(1));const id=params.get('protein');if(id&&proteinMap.has(id)){setView(params.get('view')||state.view,false);openProtein(id,false);}else setView(params.get('view')||state.view||'explore',false);}
function toggleFavorite(id) {if(state.favorites.has(id))state.favorites.delete(id);else state.favorites.add(id);saveLocal();updateCounts();if(state.detailId){renderDetailHeader();return;}if(state.view==='explore')renderExplore();if(state.view==='saved')renderSaved();}
function toggleCompare(id) {if(!proteinMap.has(id))return;const i=state.compare.indexOf(id);if(i>=0)state.compare.splice(i,1);else {if(state.compare.length>=4){toast('最多并排比较 4 个蛋白，请先移除一个。');return;}state.compare.push(id);}saveLocal();updateCounts();document.dispatchEvent(new Event('atlas-compare-change'));if(state.detailId){renderDetailHeader();return;}if(state.view==='explore')renderExplore();if(state.view==='compare')renderCompare();}
function updateCounts() {$('#saved-count').textContent=state.favorites.size;$('#compare-count').textContent=state.compare.length;$('#tray-count').textContent=state.compare.length;$('#compare-tray').hidden=state.compare.length===0||state.view==='compare';}

function openProtein(id, updateHash=true) {
  if(!proteinMap.has(id))return;
  if(!$('#protein-dialog').open){clearTimeout(searchTimer);detailOrigin={workspace:workspaceSnapshot(),scrollY:window.scrollY};saveWorkspace();}
  state.detailId=id;state.detailTab='overview';state.sequenceQuery='';
  renderDetailHeader();renderDetail();const dialog=$('#protein-dialog');if(!dialog.open){dialog.returnValue='';dialog.showModal();}dialog.scrollTop=0;
  if(updateHash)history.replaceState(null,'',`#view=${state.view}&protein=${encodeURIComponent(id)}`);
}
function openProteinTab(id,tab) {openProtein(id);if(['overview','peptides','sequence','domains','hne','evidence'].includes(tab)){state.detailTab=tab;renderDetail();}}
function renderDetailHeader() {
  const p=proteinMap.get(state.detailId);if(!p)return;
  $('#detail-header').innerHTML=`<div class="detail-heading"><div><div class="protein-meta">${badge(p)}<span>${number(p.length,0)} aa（氨基酸）</span>${p.tags.slice(0,3).map(t=>`<span class="tag">${esc(categoryNames[t]||t)}</span>`).join('')}</div><h2 class="detail-title">${esc(shortName(p))}</h2><div class="detail-subtitle">${esc(p.id)}</div></div><div class="detail-actions">${favoriteButton(p)}<button class="outline-btn" data-compare="${esc(p.id)}">${state.compare.includes(p.id)?'✓ 已加入比较':'+ 加入比较'}</button><button class="outline-btn" data-research-add="${esc(p.id)}">加入研究清单</button><button class="outline-btn" data-copy-link="${esc(p.id)}">复制链接</button></div></div>`;
}
async function renderDetail() {
  const token=++detailRenderToken,p=proteinMap.get(state.detailId);if(!p)return;
  $$('.detail-tabs button').forEach(b=>{b.classList.toggle('active',b.dataset.detailTab===state.detailTab);b.setAttribute('aria-selected',String(b.dataset.detailTab===state.detailTab));});
  if(state.detailTab==='overview'){renderOverview(p);placeSamplePlotFirst();}
  if(state.detailTab==='hne')renderHNE(p);
  if(state.detailTab==='evidence')renderEvidence(p);
  if(state.detailTab==='domains')await window.AtlasDomains.render($('#detail-content'),p);
  if(state.detailTab==='sequence'||state.detailTab==='peptides') {
    $('#detail-content').innerHTML='<div class="no-data"><div class="loader"></div><p>正在读取本研究对应的氨基酸序列…</p></div>';
    try {const [sequence,peptides]=await Promise.all([getSequence(p),getPeptides(p)]);if(token!==detailRenderToken)return;if(state.detailTab==='peptides'){window.AtlasPeptides.render({container:$('#detail-content'),p,seq:sequence,peptides,hneRecord:hneRecord(p),downloadText});}else renderSequence(p,sequence,peptides);}catch(err){if(token===detailRenderToken)$('#detail-content').innerHTML=`<div class="no-data"><h3>序列暂时无法载入</h3><p>${esc(err.message)}</p><button class="outline-btn" id="retry-sequence">重新读取</button></div>`;}
  }
}
function renderOverview(p) {
  const q=quant[p.id];
  if(!q) {$('#detail-content').innerHTML=`<div class="info-box"><h3>${p.evidence==='identified'?'有鉴定，未定量':'仅参考序列'} ${help(p.evidence==='identified'?'这个条目出现在原研究的蛋白鉴定结果中，但没有可用的三组丰度比较。不能把缺少定量结果解释为蛋白不存在。':'参考蛋白序列来自基因组预测。该条目没有在本次导入的鉴定与定量表中获得对应证据。','鉴定与定量说明')}</h3>${p.discovery?`<div class="discovery-summary"><span><strong>${number(p.discovery.peptides,0)}</strong> 条肽段</span><span><strong>${number(p.discovery.spectra,0)}</strong> 条谱图</span></div>`:''}</div>${p.note?noteDetails(p.note):''}<div class="detail-grid"><div class="source-card"><h3>氨基酸序列</h3><button class="outline-btn" data-detail-tab="sequence">查看氨基酸序列 →</button></div><div class="source-card"><h3>HNE 修饰 ${help('修饰鉴定与全蛋白定量属于不同证据层次。','修饰数据说明')}</h3><button class="outline-btn" data-detail-tab="hne">查看修饰结果 →</button></div></div>`;return;}
  $('#detail-content').innerHTML=`<div class="section-title"><h3>群体丰度比较 ${help('原作者处理后的相对定量','统计说明')}</h3></div><div class="comparison-cards">${['CW','CT','TW'].map(key=>{const c=q.comparisons?.[key];return `<div class="summary-card"><div class="tiny-label">${comparisonNames[key]} <span>${key==='CW'?'实验室 / 同地野外':key==='CT'?'实验室 / 华盛顿野外':'华盛顿 / 圣巴巴拉野外'}</span></div><div class="summary-value ${callOf(c)==='up'?'fc-up':callOf(c)==='down'?'fc-down':''}">${fcFormat(c?.fc)}<small>倍</small></div>${statusBadge(c)}<dl><div><dt>校正后 p</dt><dd>${scientific(c?.q)}</dd></div><div><dt>log₂ FC</dt><dd>${number(c?.log2fc,3)}</dd></div></dl></div>`;}).join('')}</div><div class="compact-help-line">统计方法 ${help('作者差异标准：校正后 p < 0.05，同时丰度变化达到两倍。未达标准不代表两组完全相同。倍数与显著性来自作者统计结果；下方样本图展示处理后的相对丰度，不用样本均值比替代模型结果。','统计说明')}</div><div class="section-title"><h3>样本丰度图</h3><button class="text-btn" data-export-chart="sample">下载图表 SVG ↓</button><button class="text-btn" data-export-samples="${esc(p.id)}">下载样本数值 ↓</button></div><div class="chart-card publication-chart-card">${sampleChart(p,q)}</div>${p.note?noteDetails(p.note):''}`;
}
function placeSamplePlotFirst() {
  const content=$('#detail-content'), chart=$('.chart-card',content);
  if(chart){const heading=chart.previousElementSibling;content.prepend(heading,chart);}
}
function sampleChart(p,q,compact=false) {
  return window.AtlasPublicationPlot.render(p,q,manifest,compact);
}

async function getSequence(p) { const shard=p.seqShard;if(!shard)throw new Error('此条目尚未关联序列文件。');if(!sequenceCache.has(shard))sequenceCache.set(shard,getJSON(`data/sequences/${shard}.json`).catch(error=>{sequenceCache.delete(shard);throw error;}));const records=await sequenceCache.get(shard);const seq=records[p.id];if(!seq)throw new Error('序列文件中未找到此蛋白编号。');return typeof seq==='string'?seq:seq.sequence; }
async function getPeptides(p) {const shard=p.seqShard;if(!shard)return [];if(!peptideCache.has(shard))peptideCache.set(shard,getJSON(`data/peptides/${shard}.json`).catch(error=>{peptideCache.delete(shard);throw error;}));const records=await peptideCache.get(shard);return records[p.id]||[];}
function sequenceHTML(seq,query='',coverage=new Set(),sites=new Map()) {
  const hits=new Set();if(query){let at=seq.indexOf(query);while(at>=0){for(let i=at;i<at+query.length;i++)hits.add(i);at=seq.indexOf(query,at+1);}}
  let out='';for(let start=0;start<seq.length;start+=60){const chunk=seq.slice(start,start+60);let chars='';for(let i=0;i<chunk.length;i++){const c=chunk[i],at=start+i,classes=[];if(hits.has(at))classes.push('sequence-hit');if(c==='X')classes.push('sequence-unknown');if(coverage.has(at))classes.push('sequence-covered');if(sites.has(at))classes.push('sequence-hne');const title=sites.has(at)?`位置 ${at+1} · HNE 记录 ${sites.get(at).length} 条；最高定位分数 ${Math.max(...sites.get(at).map(x=>Number(x.score)||0))}`:'';chars+=(i&&i%10===0?' ':'')+(classes.length?`<mark class="${classes.join(' ')}"${title?` title="${esc(title)}"`:''}>${esc(c)}</mark>`:esc(c));}out+=`<div class="sequence-line"><span class="sequence-number">${start+1}</span><span class="sequence-letters">${chars}</span><span class="sequence-number">${start+chunk.length}</span></div>`;}return out;
}
function renderSequence(p,seq,peptides=[]) {
  const unknown=(seq.match(/X/g)||[]).length;
  const coverage=new Set(),siteMap=new Map();
  peptides.forEach(pep=>{if(Number.isInteger(pep.start)&&Number.isInteger(pep.end)&&pep.start>=0&&pep.end<=seq.length)for(let i=pep.start;i<pep.end;i++)coverage.add(i);});
  (hneRecord(p)?.sites||[]).forEach(site=>{if(Number.isInteger(site.position)&&site.position>=1&&site.position<=seq.length){const i=site.position-1;if(!siteMap.has(i))siteMap.set(i,[]);siteMap.get(i).push(site);}});
  $('#detail-content').innerHTML=`<div class="section-title"><h3>氨基酸序列</h3><span>${number(seq.length,0)} aa</span></div><div class="sequence-version-line"><span>ANISEED · Botznik2013</span>${help('使用与论文蛋白编号对应的参考序列。已定量蛋白及公开 HNE 定量库的序列已与存档逐条核对；不会静默替换成新版本。','序列说明')}${unknown?`<span class="unknown-count">X: ${unknown}</span>${help('X 表示未知氨基酸，按原始参考保留。','未知氨基酸')}`:''}</div><div class="sequence-controls"><label class="sequence-search"><span>查找氨基酸片段</span><input id="sequence-search" type="search" placeholder="例如 PEPTIDE" spellcheck="false" value="${esc(state.sequenceQuery)}"></label><button class="outline-btn" id="copy-sequence">复制序列</button><button class="primary-btn" id="download-fasta">下载 FASTA ↓</button></div><p class="small-note" id="sequence-match-count">${state.sequenceQuery?sequenceMatchMessage(seq,state.sequenceQuery):''}</p><div class="sequence-legend"><label><input id="show-peptide-coverage" type="checkbox" checked> <span class="coverage-key"></span> ${peptides.length?`定量谱库肽段覆盖 ${number(100*coverage.size/seq.length,1)}%`:"没有可用的定量谱库肽段序列"}</label><label><input id="show-hne-sites" type="checkbox" checked> <span class="hne-key"></span> HNE 鉴定位点 ${siteMap.size} 个</label></div><div class="sequence-view" id="sequence-view" tabindex="0" aria-label="氨基酸序列">${sequenceHTML(seq,state.sequenceQuery,coverage,siteMap)}</div><div class="compact-help-line">覆盖与修饰 ${help('绿色区域来自公开定量谱库的肽段位置；不表示每个样本都检测到这些肽段。HNE 标记包含不同定位分数，悬停可查看。序列及位点编号均对应本研究版本。','覆盖说明')}</div>${p.referenceMatch?.length?`<div class="source-card"><h3>参考序列对应 ${help('以下条目氨基酸序列完全相同。没有把同源相似当成同一条序列。','序列说明')}</h3>${p.referenceMatch.map(m=>`<p><a href="${safeURL('https://www.ncbi.nlm.nih.gov/protein/'+encodeURIComponent(m.id))}" target="_blank" rel="noopener">${esc(m.id)} ↗</a> ${esc(m.description||'')}</p>`).join('')}</div>`:`<div class="compact-help-line">无精确 RefSeq 对应 ${help('本条目没有列出与所下载新 RefSeq 版本完全相同的序列对应；这不代表没有同源蛋白。','序列说明')}</div>`}`;
  const drawSequence=()=>$('#sequence-view').innerHTML=sequenceHTML(seq,state.sequenceQuery,$('#show-peptide-coverage').checked?coverage:new Set(),$('#show-hne-sites').checked?siteMap:new Map());
  $('#show-peptide-coverage').addEventListener('change',drawSequence);$('#show-hne-sites').addEventListener('change',drawSequence);
  $('#sequence-search').addEventListener('input',e=>{const text=e.target.value.toUpperCase().replace(/[^A-Z*]/g,'');state.sequenceQuery=text;drawSequence();$('#sequence-match-count').textContent=text?sequenceMatchMessage(seq,text):'';});
  $('#copy-sequence').addEventListener('click',()=>copyText(seq,'氨基酸序列已复制'));
  $('#download-fasta').addEventListener('click',()=>downloadText(fasta(p,seq),`${p.shortId}.fasta`,'text/plain'));
}
function sequenceMatchMessage(seq,q){let n=0,at=seq.indexOf(q),positions=[];while(q&&at>=0){n++;if(positions.length<12)positions.push(at+1);at=seq.indexOf(q,at+1);}return n?`找到 ${n} 处匹配。起始位置：${positions.join('、')}${n>12?'…':''}`:'没有找到完全匹配的连续片段。';}
function fasta(p,seq){return `>${p.id} ${shortName(p).replace(/[\r\n]/g,' ')} | source=ANISEED_Botznik2013 | study=10.1002/pmic.202300628\n${seq.match(/.{1,60}/g).join('\n')}\n`;}

function hneRecord(p) {return hne.byProtein?.[p.id]||hne.byProtein?.[p.shortId]||null;}
function renderHNE(p) {
  const record=hneRecord(p);
  if(!hne.available){$('#detail-content').innerHTML=`<div class="no-data"><h3>本版本暂未载入 HNE 表</h3><p>${esc((hne.notes||[]).join(' ')||'可通过数据来源页面打开原研究的公开记录。')}</p></div>`;return;}
  if(!record){$('#detail-content').innerHTML='<div class="no-data"><h3>当前 HNE 数据中没有这个条目的对应记录</h3><p>没有对应记录不等于证实该蛋白不能发生 HNE 修饰。</p></div>';return;}
  const sites=record.sites||[],qrows=record.quant||[];
  $('#detail-content').innerHTML=`<div class="info-box"><h3>HNE 修饰 ${help('这是脂质过氧化相关的蛋白修饰证据，和蛋白总丰度分开解释。修饰／未修饰肽段的信号比值，不是经过校准的位点占有率。','修饰数据说明')}</h3></div><div class="section-title"><h3>修饰鉴定记录</h3><span>${sites.length} 条导入记录</span></div>${sites.length?`<div class="table-scroll"><table class="evidence-table hne-table"><thead><tr><th>位置 / 残基</th><th>肽段</th><th>定位分数</th></tr></thead><tbody>${sites.map(s=>`<tr><td>${esc(s.residue||'')}${esc(s.position??s.site??'未明确')}</td><td class="mono break-all">${esc(s.peptide||s.modifiedPeptide||s.sequence||'—')}</td><td>${number(s.score??s.aScore,0)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small-note">未导入可以明确定位的鉴定记录。</p>'}<div class="section-title"><h3>群体比较</h3><span>${qrows.length} 条对应记录</span></div>${qrows.length?`<div class="table-scroll"><table class="evidence-table"><thead><tr><th>结果条目</th><th>比较</th><th>修饰比值的倍数变化</th><th>p 值（未校正）</th><th>原表判断</th></tr></thead><tbody>${qrows.flatMap((r,i)=>Object.entries(r.comparisons||{}).map(([key,c])=>`<tr><td>${esc(r.site||String(r.label||`记录 ${i+1}`).replace(/ row /,' · 行 '))}${!r.site?'<small>原表未标明对应位点</small>':''}</td><td>${esc(comparisonNames[key]||key)}</td><td>${fcFormat(c.fc)}</td><td>${scientific(c.p)}</td><td>${c.significant===true?'达到差异标准':c.significant===false?'未达差异标准':esc(c.call||'未提供')}</td></tr>`)).join('')}</tbody></table></div>`:'<div class="no-data"><p>有修饰鉴定证据，但当前记录没有可对应的群体定量比较。</p></div>'}<div class="compact-help-line">统计方法 ${help('HNE 表中 p 值未经多重检验校正，与 2024 蛋白丰度的校正后 p 值不同。原表没有明确连接的位点不会仅凭蛋白编号强行合并。','统计说明')}</div>${(hne.notes||[]).filter(n=>/no residue|70 measurements|reciprocals/i.test(n)).map(n=>noteDetails(readableNote(n))).join('')}${(record.notes||[]).map(n=>noteDetails(n)).join('')}`;
}
function renderEvidence(p) {
  const q=quant[p.id],sources=manifest.sources||[];
  $('#detail-content').innerHTML=`<div class="section-title"><h3>这条记录包含什么证据</h3></div><dl class="metadata-list"><div><dt>完整研究编号</dt><dd class="mono break-all">${esc(p.id)}</dd></div><div><dt>证据层级</dt><dd>${badge(p)}</dd></div><div><dt>原作者注释</dt><dd>${esc(shortName(p))}</dd></div><div><dt>参考序列版本</dt><dd>ANISEED · Botznik2013</dd></div><div><dt>序列长度</dt><dd>${number(p.length,0)} aa</dd></div>${p.homolog?.id?`<div><dt>同源注释参考</dt><dd><a target="_blank" rel="noopener" href="${safeURL('https://www.ncbi.nlm.nih.gov/protein/'+encodeURIComponent(p.homolog.id))}">${esc(p.homolog.id)} ↗</a> ${esc(p.homolog.description||'')}</dd></div>`:''}${validNumber(p.homolog?.similarity)?`<div><dt>原表同源相似度字段</dt><dd>${number(p.homolog.similarity,2)}%（不是功能验证）</dd></div>`:''}${p.discovery?`<div><dt>鉴定记录</dt><dd>${number(p.discovery.peptides,0)} 条肽段；${number(p.discovery.spectra,0)} 条谱图</dd></div>`:''}${q?`<div><dt>丰度比较来源</dt><dd>2024 Table S2；C/W 行 ${esc(q.sourceRows?.S2?.CW??q.comparisons?.CW?.row??'—')}；C/T 行 ${esc(q.sourceRows?.S2?.CT??q.comparisons?.CT?.row??'—')}；T/W 行 ${esc(q.sourceRows?.S2?.TW??q.comparisons?.TW?.row??'—')}</dd></div><div><dt>样本丰度来源</dt><dd>2024 Table S3；行 ${esc(q.sourceRows?.S3?.row??q.sourceRows?.S3??'—')}</dd></div>`:''}</dl>${p.note?`<div class="info-box">${esc(p.note)}</div>`:''}${p.functions?.length?`<div class="source-card"><h3>原始功能注释</h3><ul>${p.functions.map(f=>`<li>${esc(f)}</li>`).join('')}</ul><p class="small-note">来自原作者的功能与网络注释，不等同于逐项功能验证。</p></div>`:''}<div class="compact-help-line">功能注释 ${help('“同源蛋白”名称来自序列注释，不自动表示本物种中已经验证了同样功能。整个群体单元的丰度比较也不提供融合接触部位的细胞定位。','功能注释说明')}</div><div class="source-grid">${sources.filter(s=>String(s.year).includes('2024')||String(s.year).includes('2025')).map(sourceCard).join('')}</div>`;
  const literatureHost=document.createElement('section');literatureHost.dataset.i18nIgnore='';$('#detail-content').appendChild(literatureHost);window.AtlasLiterature?.renderProtein(literatureHost,p);
}

function renderVolcano() {
  $('#volcano-contrast').value=state.contrast;$('#volcano-range').value=state.plotRange;
  const pts=proteins.filter(p=>quant[p.id]).map(p=>({p,c:comparison(p)})).filter(x=>validNumber(x.c?.log2fc)&&validNumber(x.c?.q)&&Number(x.c.q)>=0).map(x=>({...x,x:Number(x.c.log2fc),y:-Math.log10(Math.max(Number(x.c.q),1e-300))}));
  if(!pts.length){$('#volcano-chart').innerHTML='<div class="no-data">此比较没有可绘制的数据。</div>';return;}
  const up=pts.filter(x=>callOf(x.c)==='up').length,down=pts.filter(x=>callOf(x.c)==='down').length;
  $('#volcano-summary').innerHTML=`<strong>${comparisonNames[state.contrast]}</strong><span>${number(pts.length,0)} 个蛋白</span><span class="fc-up">↑ ${number(up,0)} 升高</span><span class="fc-down">↓ ${number(down,0)} 降低</span>`;
  const mobile=window.matchMedia('(max-width:600px)').matches;const w=mobile?420:1100,h=mobile?440:540,pad={l:80,r:35,t:30,b:65};const xr=state.plotRange==='all'?Math.ceil(Math.max(2,...pts.map(x=>Math.abs(x.x)))):Number(state.plotRange),yr=Math.min(20,Math.ceil(Math.max(3,...pts.map(x=>x.y))));
  const xx=x=>pad.l+(Math.max(-xr,Math.min(xr,x))+xr)/(2*xr)*(w-pad.l-pad.r),yy=y=>h-pad.b-Math.min(yr,y)/yr*(h-pad.b-pad.t);
  const clipped=pts.filter(x=>Math.abs(x.x)>xr||x.y>yr).length;
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" class="${mobile?'is-mobile':''}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${comparisonNames[state.contrast]} 蛋白丰度火山图"><rect x="${pad.l}" y="${pad.t}" width="${w-pad.l-pad.r}" height="${h-pad.t-pad.b}" fill="#fcfdff"/>`;
  for(let i=0;i<=5;i++){const y=yr*i/5;svg+=`<line x1="${pad.l}" y1="${yy(y)}" x2="${w-pad.r}" y2="${yy(y)}" stroke="#e7edf5"/><text class="chart-axis" x="${pad.l-12}" y="${yy(y)+4}" text-anchor="end">${number(y,1)}</text>`;const x=-xr+2*xr*i/5;svg+=`<text class="chart-axis" x="${xx(x)}" y="${h-pad.b+24}" text-anchor="middle">${number(x,1)}</text>`;}
  svg+=`<line x1="${xx(-1)}" y1="${pad.t}" x2="${xx(-1)}" y2="${h-pad.b}" stroke="#a9b7cc" stroke-dasharray="5 5"/><line x1="${xx(1)}" y1="${pad.t}" x2="${xx(1)}" y2="${h-pad.b}" stroke="#a9b7cc" stroke-dasharray="5 5"/><line x1="${pad.l}" y1="${yy(-Math.log10(.05))}" x2="${w-pad.r}" y2="${yy(-Math.log10(.05))}" stroke="#a9b7cc" stroke-dasharray="5 5"/>`;
  const order=[...pts].sort((a,b)=>(callOf(a.c)==='none'?0:1)-(callOf(b.c)==='none'?0:1));
  svg+=order.map(({p,c,x,y})=>{const call=callOf(c),color=call==='up'?'#d86b58':call==='down'?'#0b9e92':'#bdc8db',label=`${shortName(p)} · ${p.shortId}；FC ${fcFormat(c.fc)}；校正后 p ${scientific(c.q)}`;return `<circle cx="${xx(x)}" cy="${yy(y)}" r="${call==='none'?2.3:3.8}" fill="${color}" fill-opacity="${call==='none'?'.45':'.82'}" data-protein="${esc(p.id)}" data-point-label="${esc(label)}" class="volcano-point" tabindex="0" role="button" aria-label="${esc(label)}"><title>${esc(label)}</title></circle>`;}).join('');
  svg+=`<text class="chart-axis axis-title" x="${(w+pad.l-pad.r)/2}" y="${h-15}" text-anchor="middle">log₂ Fold Change（丰度倍数变化）</text><text class="chart-axis axis-title" transform="translate(20 ${h/2}) rotate(-90)" text-anchor="middle">−log₁₀ 校正后 p</text></svg>`;
  $('#volcano-chart').innerHTML=svg;$('#volcano-note').innerHTML=`<span>图表说明 ${help('虚线标记两倍变化与校正后 p = 0.05。颜色沿用作者差异判断。图中数据来自同一批群体样本，不是融合时间序列。','图表说明')}</span>${clipped?`<span>${clipped} 个点超出当前坐标范围，显示在边界；实际值保留在提示与详情中。</span>`:''}`;
}

function renderCompare() {
  updateCounts();$('#compare-tray').hidden=true;
  const list=state.compare.map(id=>proteinMap.get(id)).filter(Boolean);
  if(!list.length){$('#comparison-content').innerHTML='<div class="empty-state"><h3>先选几个想放在一起看的蛋白</h3><p>在搜索结果中点“＋”，最多添加 4 个。</p><button class="primary-btn" data-view="explore">去检索蛋白 →</button></div>';return;}
  const header=list.map(p=>`<th><button class="icon-btn compare-remove" data-compare="${esc(p.id)}" aria-label="移除 ${esc(shortName(p))}">×</button><button class="protein-link" data-protein="${esc(p.id)}"><span class="protein-name">${esc(shortName(p))}</span><span class="protein-id">${esc(p.shortId)}</span></button></th>`).join('');
  $('#comparison-content').innerHTML=`<div id="candidate-evidence-comparison"></div><div class="table-scroll comparison-table-wrap"><table class="compare-table"><thead><tr><th>同一标准，并排阅读</th>${header}</tr></thead><tbody><tr><th>证据</th>${list.map(p=>`<td>${badge(p)}</td>`).join('')}</tr><tr><th>序列长度</th>${list.map(p=>`<td>${number(p.length,0)} aa</td>`).join('')}</tr>${['CW','CT','TW'].map(key=>`<tr><th>${comparisonNames[key]}<small>丰度比 / 校正后 p</small></th>${list.map(p=>{const c=comparison(p,key);return `<td><strong>${fcFormat(c?.fc)}</strong><small>校正后 p = ${scientific(c?.q)}</small>${statusBadge(c)}</td>`;}).join('')}</tr>`).join('')}<tr><th>样本分布<small>各面板独立纵轴</small></th>${list.map(p=>`<td>${quant[p.id]?sampleChart(p,quant[p.id],true):'<span class="muted">无定量样本</span>'}</td>`).join('')}</tr><tr><th>HNE 记录</th>${list.map(p=>`<td>${hneRecord(p)?`${hneRecord(p).sites?.length||0} 条鉴定记录`:'没有导入的对应记录'}</td>`).join('')}</tr></tbody></table></div><div class="compact-help-line">图表说明 ${help('不同蛋白的质谱响应不同。这里比较各自的组间变化，不把不同蛋白的信号大小当成绝对分子数量。','图表说明')}</div>`;
  window.AtlasCandidateCompare?.render($('#candidate-evidence-comparison'),list);
}
function renderSaved() {
  const list=[...state.favorites].map(id=>proteinMap.get(id)).filter(Boolean);$('#export-saved').disabled=!list.length;
  $('#saved-content').innerHTML=list.length?`<div class="favorite-grid">${list.map(p=>`<article class="favorite-card"><div class="favorite-card-top">${badge(p)}${favoriteButton(p)}</div><button class="protein-link" data-protein="${esc(p.id)}"><span class="protein-name">${esc(shortName(p))}</span><span class="protein-id">${esc(p.shortId)}</span></button><div class="favorite-card-bottom"><span>${number(p.length,0)} aa</span><button class="text-btn" data-compare="${esc(p.id)}">${state.compare.includes(p.id)?'✓ 已加入比较':'+ 加入比较'}</button></div></article>`).join('')}</div>`:'<div class="empty-state"><h3>这里还没有收藏</h3><p>在蛋白旁点 ☆，下次回来继续读。</p><button class="primary-btn" data-view="explore">浏览蛋白 →</button></div>';
}
function sourceCard(s){return `<article class="source-card"><div class="tiny-label">${esc(s.year||'REFERENCE')} · ${esc(s.id||'')}</div><h3>${esc(s.title)}</h3><p>${esc(s.description||'')}</p><a href="${safeURL(s.url||(s.doi?'https://doi.org/'+s.doi:'#'))}" target="_blank" rel="noopener">查看原始来源 ↗</a>${s.doi?`<div class="source-doi">DOI: ${esc(s.doi)}</div>`:''}</article>`;}
function renderSources() {
  const s=manifest.stats||{};
  $('#sources-content').innerHTML=`<div class="info-box"><h3>这是一份研究数据资料库</h3><p>连接作者公开的处理结果、样本丰度、蛋白鉴定、氨基酸序列与修饰证据。原始仪器文件与大型分析工程保留公开存档入口；下载清单会明确哪些文件已包含在资料包内。</p></div><div class="section-title"><h2>已经整理的内容</h2><span>版本 ${esc(manifest.version||'—')}</span></div><div class="stats-grid">${[['reference','参考蛋白'],['identified','已鉴定蛋白'],['quantified','已定量蛋白'],['samples','生物样本'],['hneProteins','有 HNE 记录的蛋白'],['hneSites','HNE 唯一位点']].map(([k,l])=>`<div class="stat-card" data-stat="${esc(k)}"><div class="stat-value">${number(s[k],0)}</div><div class="stat-label">${l}</div></div>`).join('')}</div><div class="section-title"><h2>下载与复用</h2></div><div class="downloads-grid">${(manifest.downloads||[]).map(d=>`<a class="download-card" href="${safeURL(d.url)}" ${String(d.url).startsWith('http')?'target="_blank" rel="noopener"':'download'}><span class="download-icon">↓</span><span><strong>${esc(d.label)}</strong><small>${esc(d.description||'')}</small></span><span aria-hidden="true">↗</span></a>`).join('')}</div><div class="section-title"><h2>研究与参考来源</h2></div><div class="source-grid">${(manifest.sources||[]).map(sourceCard).join('')}</div><div class="section-title"><h2>正确理解数据</h2></div><div class="source-grid"><div class="source-card"><h3>三个群体，不是三个时间点</h3>${['C','W','T'].map(id=>{const g=groupInfo(id);return `<p><strong>${id}</strong>：${esc(g.label)}，n = ${number(g.n,0)}</p>`;}).join('')}<p>动物采集于 2022 年夏末；2023 年是质谱采集时期。实验室培养约一年，不表示每个个员都活了一年。</p></div><div class="source-card"><h3>两篇论文共享原始样本</h3><p>2025 年 HNE 研究重新分析同一批原始质谱资料，不能把两篇论文当成两次独立的生物学重复。</p><p>野外样本的芽生周期不同步；没有融合接触前后的时间点分组。</p></div><div class="source-card"><h3>序列版本是一部分证据</h3><p>默认显示与本研究对应的 ANISEED Botznik2013 序列。修饰位置绑定这一版本。新 RefSeq 只有经过验证的对应关系才单独列出。</p></div><div class="source-card"><h3>统计标准与证据层级</h3><p>2024 丰度比较使用校正后 p 和倍数变化共同判断。HNE 修饰比较使用另一套分析，不能混淆其 p 值。</p><p>参考序列、被质谱鉴定、可定量、显著变化，四者不是同一件事。</p></div></div>${manifest.notes?.length?`<details class="compact-details source-audit"><summary>数据核对与方法</summary><ul>${manifest.notes.map(n=>`<li>${esc(readableNote(n))}</li>`).join('')}</ul></details>`:''}<p class="small-note">资料库生成时间：${esc(manifest.generatedAt||'未提供')}。收藏和比较清单保存在当前浏览器，不会自动跨设备同步。</p>`;
  renderDomainLibrarySource();renderPeptideSharingSource();
  const literatureHost=document.createElement('section');literatureHost.dataset.i18nIgnore='';$('#sources-content').appendChild(literatureHost);window.AtlasLiterature?.renderLibrary(literatureHost);
  $('#sources-content').insertAdjacentHTML('beforeend','<div class="section-title"><h2>照片来源</h2></div><div class="source-card"><h3>Baruch Rinkevich, 2025 · Figure 4c</h3><p>照片参考：Baruch Rinkevich（2025），Figure 4c。图片来自另一篇异体识别论文，不是蛋白组采样照片。</p><a href="specimen.html" target="_blank" rel="noopener">查看显微照片与出处 ↗</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></div>');
}

function renderPeptideSharingSource(){
  const m=window.AtlasPeptideSharing?.getManifest();if(!m)return;
  window.AtlasI18n?.register([['肽段参考匹配','Peptide reference matches','התאמות פפטידים למאגר הייחוס'],['不同肽段序列','Distinct peptide sequences','רצפי פפטידים שונים'],['匹配方法与验证','Matching methods & validation','שיטת ההתאמה ובדיקות האימות'],['下载匹配索引 JSON.gz','Download match index JSON.gz','הורדת אינדקס ההתאמות JSON.gz']]);
  $('#sources-content').insertAdjacentHTML('beforeend',`<div class="section-title"><h2>肽段参考匹配</h2>${help(window.AtlasPeptideSharing.helpText,'肽段参考匹配')}</div><div class="source-card"><h3>${number(m.counts.distinctPeptides,0)} <small>不同肽段序列</small></h3><p>ANISEED Botznik2013 · ${number(m.counts.referenceProteins,0)} <span>参考蛋白</span></p><a href="data/peptide-sharing/manifest.json" target="_blank" rel="noopener">匹配方法与验证 ↗</a> · <a href="data/peptide-sharing/index.json.gz" download>下载匹配索引 JSON.gz</a></div>`);
}

function renderDomainLibrarySource(){const m=window.AtlasDomains?.getManifest();if(!m)return;$('#sources-content').insertAdjacentHTML('beforeend',`<div class="section-title"><h2>InterPro 归档注释</h2></div><div class="info-box soft"><h3>${number(m.counts.proteinsWithAnnotations,0)} / ${number(m.counts.referenceProteins,0)}</h3><p>有归档注释的蛋白 / 全部参考蛋白</p><p>匹配位置来自 ANISEED 的 2018-04-27 归档；条目名称与类型来自 InterPro 111.0。这不是重新运行的最新 InterProScan 结果。</p><p>没有归档记录，不代表没有结构域。</p><p><a href="data/domains/ANISEED_Boschl_InterPro_2018.zip" download>下载原始注释归档 ZIP</a> · <a href="data/domains/manifest.json" download>下载注释来源与验证记录</a></p></div>`);}
function csvCell(v){return '"'+String(v??'').replaceAll('"','""')+'"';}
function exportRecords(records,name){const rows=[['Protein ID','Annotation','Evidence','Length aa','Comparison','Fold Change','Adjusted P','Raw P','Author call','S2 row','Study DOI']];records.forEach(p=>{['CW','CT','TW'].forEach(key=>{const c=comparison(p,key);rows.push([p.id,shortName(p),p.evidence,p.length,key,c?.fc??'',c?.q??'',c?.p??'',c?.call??'no quantitative result',c?.row??'','10.1002/pmic.202300628']);});});downloadText('\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),name,'text/csv;charset=utf-8');}
function exportSamples(id){const p=proteinMap.get(id),q=quant[id];if(!p||!q)return;const rows=[['Protein ID','Sample','Group','Relative protein abundance','Source']];(manifest.samples||[]).forEach((s,i)=>rows.push([id,s.id,s.group,q.abundance?.[i]??'','2024 Table S3']));downloadText('\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),`${p.shortId}_samples.csv`,'text/csv;charset=utf-8');}
function exportChartSVG(kind){
  if(kind==='sample') {const p=proteinMap.get(state.detailId),q=quant[state.detailId];if(p&&q)window.AtlasPublicationPlot.exportSVG(p,q,manifest,downloadText);return;}

  const svg=kind==='volcano'?$('#volcano-chart svg'):$('#detail-content svg.sample-chart');if(!svg)return;
  const clone=svg.cloneNode(true);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('dir','ltr');
  const style=document.createElementNS('http://www.w3.org/2000/svg','style');style.textContent='text{font:14px Arial,sans-serif;fill:#596b85}.chart-axis{stroke:none;fill:#596b85}.axis-title{font-size:16px}.is-mobile text{font-size:16px}';clone.prepend(style);
  downloadText(new XMLSerializer().serializeToString(clone),kind==='volcano'?`Botryllus_${state.contrast}_volcano.svg`:`${proteinMap.get(state.detailId)?.shortId||'protein'}_abundance.svg`,'image/svg+xml');
}
function downloadText(text,name,type){const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);}
async function copyText(text,message){try{await navigator.clipboard.writeText(text);toast(message);}catch{const el=document.createElement('textarea');el.value=text;el.style.position='fixed';el.style.opacity='0';document.body.appendChild(el);el.select();const ok=document.execCommand('copy');el.remove();toast(ok?message:'复制未成功，请手动选择文本。');}}

document.addEventListener('click',e=>{
  if(e.target.closest('[data-research-open]')){window.AtlasResearch?.open();return;}
  const researchAdd=e.target.closest('[data-research-add]');if(researchAdd){window.AtlasResearch?.addProtein(researchAdd.dataset.researchAdd,{open:true});return;}
  const view=e.target.closest('[data-view]');if(view){if($('#protein-dialog').open)$('#protein-dialog').close('navigate');setView(view.dataset.view);updateCounts();return;}
  const favorite=e.target.closest('[data-favorite]');if(favorite){toggleFavorite(favorite.dataset.favorite);return;}
  const comp=e.target.closest('[data-compare]');if(comp){toggleCompare(comp.dataset.compare);return;}
  const protein=e.target.closest('[data-protein]');if(protein){openProtein(protein.dataset.protein);if(protein.dataset.openTab){state.detailTab=protein.dataset.openTab;renderDetail();}return;}
  const tab=e.target.closest('[data-detail-tab]');if(tab){state.detailTab=tab.dataset.detailTab;renderDetail();return;}
  const evidence=e.target.closest('[data-evidence]');if(evidence){state.evidence=evidence.dataset.evidence;state.page=0;renderExplore();return;}
  const sort=e.target.closest('[data-sort]');if(sort){state.ascending=state.sort===sort.dataset.sort?!state.ascending:true;state.sort=sort.dataset.sort;renderExplore();return;}
  const topic=e.target.closest('[data-topic]');if(topic){const c=state.topics[Number(topic.dataset.topic)];state.evidence='all';state.category='all';state.diff='all';state.page=0;state.topicIds=c.ids?.length?c.ids:null;state.query=c.ids?.length?'':c.query||c.title;renderExplore();return;}
  const exportChart=e.target.closest('[data-export-chart]');if(exportChart){exportChartSVG(exportChart.dataset.exportChart);return;}
  const exportSample=e.target.closest('[data-export-samples]');if(exportSample){exportSamples(exportSample.dataset.exportSamples);return;}
  const copy=e.target.closest('[data-copy-link]');if(copy){copyText(location.origin+location.pathname+'#protein='+encodeURIComponent(copy.dataset.copyLink),'蛋白详情链接已复制');return;}
  if(e.target.closest('#retry-sequence'))renderDetail();
  const point=e.target.closest('[data-point-label]');if(point)toast(point.dataset.pointLabel);
});
let searchTimer;$('#search-input').addEventListener('input',e=>{clearTimeout(searchTimer);const val=e.target.value;if(val.trim()&&!state.query.trim()&&state.evidence==='quantified'){state.evidence='all';toast('搜索范围已扩展到全部参考蛋白，可点“已定量”缩小范围。');}state.query=val;state.topicIds=null;state.page=0;saveWorkspace();searchTimer=setTimeout(renderExplore,180);});
$('#category-filter').addEventListener('change',e=>{state.category=e.target.value;state.topicIds=null;state.page=0;renderExplore();});
$('#domain-filter').addEventListener('change',e=>{state.domainScope=e.target.value;state.page=0;renderExplore();});
$('#contrast-filter').addEventListener('change',e=>{state.contrast=e.target.value;state.page=0;renderExplore();});
$('#difference-filter').addEventListener('change',e=>{state.diff=e.target.value;state.page=0;renderExplore();});
$('#clear-filters').addEventListener('click',resetFilters);$('#reset-empty').addEventListener('click',resetFilters);
$('#prev-page').addEventListener('click',()=>{state.page--;renderExplore();});$('#next-page').addEventListener('click',()=>{state.page++;renderExplore();});
$('#export-results').addEventListener('click',()=>exportRecords(currentResults,'Botryllus_filtered_proteins.csv'));
$('#export-saved').addEventListener('click',()=>exportRecords([...state.favorites].map(id=>proteinMap.get(id)),'Botryllus_saved_proteins.csv'));
const clearCompare=()=>{state.compare=[];saveLocal();updateCounts();document.dispatchEvent(new Event('atlas-compare-change'));if(state.view==='compare')renderCompare();if(state.view==='explore')renderExplore();};$('#clear-compare').addEventListener('click',clearCompare);$('#tray-clear').addEventListener('click',clearCompare);
$('#close-detail').addEventListener('click',()=>$('#protein-dialog').close());$('#protein-dialog').addEventListener('click',e=>{if(e.target===$('#protein-dialog'))$('#protein-dialog').close();});$('#protein-dialog').addEventListener('close',()=>{const origin=detailOrigin,navigated=$('#protein-dialog').returnValue==='navigate';detailOrigin=null;state.detailId=null;detailRenderToken++;if(origin&&!navigated){Object.assign(state,origin.workspace);if(state.view==='explore')renderExplore();else if(state.view==='saved')renderSaved();else if(state.view==='compare')renderCompare();requestAnimationFrame(()=>window.scrollTo({top:origin.scrollY,behavior:'auto'}));}saveWorkspace();history.replaceState(null,'',`#view=${state.view}`);});
$('#volcano-contrast').addEventListener('change',e=>{state.contrast=e.target.value;renderVolcano();renderExplore();});$('#volcano-range').addEventListener('change',e=>{state.plotRange=e.target.value;renderVolcano();});
$('#reload-btn').addEventListener('click',()=>location.reload());
document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)&&!document.querySelector('dialog[open]')){e.preventDefault();setView('explore');$('#search-input').focus();}if((e.key==='Enter'||e.key===' ')&&e.target.matches('circle[data-protein]')){e.preventDefault();openProtein(e.target.dataset.protein);}else if(e.key==='Enter'&&e.target.matches('[data-point-label]'))toast(e.target.dataset.pointLabel);});
let chartResizeTimer;window.addEventListener('resize',()=>{clearTimeout(chartResizeTimer);chartResizeTimer=setTimeout(()=>{if(!manifest)return;if(state.view==='volcano')renderVolcano();if(state.detailId&&state.detailTab==='overview')renderDetail();},180);});
window.addEventListener('hashchange',()=>{if(manifest)readHash();});
document.addEventListener('atlas-blast-results',()=>{if(state.view==='compare')renderCompare();});
document.addEventListener('atlas-peptide-sharing-ready',()=>{if(state.view==='sources')renderSources();});
document.addEventListener('atlas-domains-ready',()=>{indexDomainAnnotations();if(manifest&&!$('#workspace').hidden)renderExplore();});
document.addEventListener('pointerover',e=>{const p=e.target.closest('[data-point-label]');if(!p)return;const tip=$('#plot-tooltip');tip.textContent=p.dataset.pointLabel;tip.hidden=false;tip.style.left=Math.min(window.innerWidth-300,Math.max(8,e.clientX+12))+'px';tip.style.top=Math.max(8,e.clientY-55)+'px';});document.addEventListener('pointerout',e=>{if(e.target.closest('[data-point-label]'))$('#plot-tooltip').hidden=true;});
init();

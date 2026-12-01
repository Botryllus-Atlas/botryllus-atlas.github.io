/* Exact peptide sharing in the complete, versioned study reference proteome. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasPeptideSharing=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const BASE='data/peptide-sharing/';
  const METHOD='在全部 46,519 条研究参考序列中精确查找完整肽段；异构体分别计数。同一序列的不同修饰形式合并，I 与 L 在主要分析中区分。这不是作者的蛋白推断唯一肽段归属，也不代表质谱可以区分 I/L。';
  const IL_HELP='此肽段在将 I（异亮氨酸）与 L（亮氨酸）视为相同后，还可匹配其他参考条目。这里仅比较序列，不判断质谱能否区分这些候选。';
  const translations=[
    ['参考匹配','Reference matches','התאמות לרצפי הייחוס'],
    ['参考库唯一','Reference-unique','ייחודי במאגר הייחוס'],
    ['多个条目共享','Shared','משותף'],
    ['未评估','Not assessed','לא נבדק'],
    ['无精确匹配','No exact match','אין התאמה מדויקת'],
    ['正在核对肽段共享…','Checking peptide sharing…','בדיקת שיתוף פפטידים…'],
    ['共享信息暂不可用','Sharing unavailable','נתוני השיתוף אינם זמינים'],
    ['重试共享分析','Retry sharing lookup','ניסיון טעינה נוסף'],
    ['其他精确匹配','Other exact matches','התאמות מדויקות נוספות'],
    ['I/L 等价匹配','I/L-equivalent matches','התאמות כש־I ו־L נחשבות זהות'],
    ['不同参考条目','reference entries','רצפי ייחוס'],
    ['当前条目','Current entry','הרשומה הנוכחית'],
    ['共享分析方法','Sharing methods','שיטת בדיקת השיתוף'],
    ['下载共享索引 JSON.gz','Download sharing index JSON.gz','הורדת אינדקס השיתוף JSON.gz'],
    ['在当前参考条目中没有精确匹配。','No exact match in the current reference entry.','אין התאמה מדויקת ברצף הייחוס הנוכחי.'],
    ['此肽段含不明确或非标准氨基酸，未作唯一性判断。','Ambiguous or nonstandard amino acids: uniqueness was not assessed.','הרצף מכיל חומצות אמינו לא מוגדרות או לא תקניות; הייחודיות לא נבדקה.'],
    ['此序列不在本次预计算的肽段集合中。','This sequence is outside the precomputed peptide set.','הרצף אינו נכלל בקבוצת הפפטידים שנבדקה.'],
    [METHOD,'Exact full-peptide matching across all 46,519 study reference sequences. Isoforms count separately; modified forms of the same peptide are combined. I and L remain distinct in the primary analysis. This is not the authors’ protein-inference assignment and does not establish MS discrimination of I/L.','חיפוש מדויק של רצף הפפטיד המלא בכל 46,519 רצפי הייחוס של המחקר. איזופורמים נספרים בנפרד, ורצפים זהים מאוחדים גם כשיש להם מודיפיקציות שונות. בבדיקה הראשית מבחינים בין I ל־L. התוצאה אינה קביעת השיוך לחלבון של מחברי המחקר ואינה מעידה על יכולת להבחין בין I ל־L בספקטרומטריית מסות.'],
    [IL_HELP,'When I (isoleucine) and L (leucine) are treated as equivalent, this peptide matches additional reference entries. This compares sequences only; it does not assess whether the mass spectra distinguish the candidates.','כאשר מתייחסים ל־I (איזולאוצין) ול־L (לאוצין) כאותה חומצת אמינו, הפפטיד מתאים לרצפי ייחוס נוספים. זו השוואת רצפים בלבד; היא אינה קובעת אם ספקטרומי המסות מבחינים בין המועמדים.']
  ];
  if(typeof window!=='undefined')window.AtlasI18n?.register(translations);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const help=(text,label)=>typeof window!=='undefined'?window.AtlasHelp?.button(text,label)||'':'';
  let database=null,manifest=null,loading=null,lastError=null,openProtein=null;
  let proteinMap=new Map();
  async function json(path){
    if(typeof DecompressionStream!=='undefined')try{const r=await fetch(path+'.gz');if(!r.ok)throw new Error(`HTTP ${r.status}`);return JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text());}catch(_){/* Retry the uncompressed file. */}
    const r=await fetch(path);if(!r.ok)throw new Error(`HTTP ${r.status}`);return r.json();
  }
  function validate(data,metadata){
    if(data?.schemaVersion!==1||metadata?.schemaVersion!==1||!Array.isArray(data.proteinIds)||!data.peptides||!data.byProtein||data.proteinIds.length!==metadata.counts.referenceProteins)throw new Error('Invalid peptide-sharing dataset.');
    if(data.proteinIds.length!==new Set(data.proteinIds).size)throw new Error('Duplicate reference entries in peptide-sharing dataset.');
    for(const row of Object.values(data.peptides)){if(!Array.isArray(row.matches)||row.matches.some(i=>!Number.isInteger(i)||i<0||i>=data.proteinIds.length)||row.ilMatches?.some(i=>!Number.isInteger(i)||i<0||i>=data.proteinIds.length))throw new Error('Invalid peptide-sharing match index.');}
  }
  function init(options={}){
    if(options.proteins)proteinMap=new Map(options.proteins.map(p=>[p.id,p]));
    if(options.openProtein)openProtein=options.openProtein;
    if(database)return Promise.resolve(manifest);
    if(loading)return loading;
    lastError=null;
    loading=Promise.all([json(BASE+'manifest.json'),json(BASE+'index.json')]).then(([m,d])=>{
      validate(d,m);manifest=m;database=d;
      if(typeof document!=='undefined')document.dispatchEvent(new CustomEvent('atlas-peptide-sharing-ready'));
      return manifest;
    }).catch(error=>{lastError=error;loading=null;throw error;});
    return loading;
  }
  function classifySequence(sequence,data){
    const peptide=String(sequence??'');
    if(!data)return{status:'unavailable',count:null,proteinIds:[],ilCount:null,ilProteinIds:[],reason:'not_loaded'};
    if(!/^[ACDEFGHIKLMNPQRSTVWY]+$/.test(peptide))return{status:'not_assessed',count:null,proteinIds:[],ilCount:null,ilProteinIds:[],reason:'ambiguous_or_nonstandard_residues'};
    const row=data.peptides[peptide];
    if(!row)return{status:'not_assessed',count:null,proteinIds:[],ilCount:null,ilProteinIds:[],reason:data.notAssessed?.[peptide]||'not_in_index'};
    const proteinIds=row.matches.map(i=>data.proteinIds[i]),ilProteinIds=(row.ilMatches||row.matches).map(i=>data.proteinIds[i]);
    return{status:proteinIds.length===1?'reference_unique':proteinIds.length>1?'shared':'no_exact_match',count:proteinIds.length,proteinIds,ilCount:ilProteinIds.length,ilProteinIds,reason:null};
  }
  function get(sequence){return classifySequence(sequence,database);}
  function summarizeProtein(id,options={},data){
    const summary={status:data?'ready':'unavailable',total:0,referenceUnique:0,shared:0,noExactMatch:0,notAssessed:0,unmappedToProtein:0,ilAmbiguous:0};
    if(!data)return summary;
    const record=data.byProtein[typeof id==='object'?id.id:id]||{},kind=options.kind||'library';
    const peptides=new Set(kind==='all'?[...(record.library||[]),...(record.hne||[])]:record[kind]||[]);
    const pid=typeof id==='object'?id.id:id;
    summary.total=peptides.size;
    for(const peptide of peptides){const result=classifySequence(peptide,data);const key={reference_unique:'referenceUnique',shared:'shared',no_exact_match:'noExactMatch',not_assessed:'notAssessed'}[result.status];if(key)summary[key]++;if(result.count>0&&!result.proteinIds.includes(pid))summary.unmappedToProtein++;if(result.ilCount>result.count)summary.ilAmbiguous++;}
    return summary;
  }
  function summaryForProtein(id,options={}){return summarizeProtein(id,options,database);}
  function badge(sequence){
    const r=get(sequence),label={reference_unique:'参考库唯一',shared:'多个条目共享',no_exact_match:'无精确匹配',not_assessed:'未评估',unavailable:lastError?'共享信息暂不可用':'正在核对肽段共享…'}[r.status];
    return `<span class="peptide-sharing-badge is-${r.status}"${r.status==='unavailable'?` aria-label="${esc(label)}"`:''}><span>${r.status==='unavailable'?'—':esc(label)}</span>${r.status==='shared'?` <b dir="ltr">· ${r.count}</b>`:''}</span>${r.ilCount>r.count?`<span class="peptide-il-chip" dir="ltr">I/L · ${r.ilCount}</span>`:''}`;
  }
  function proteinList(ids,currentId){return `<ul class="peptide-alternative-list">${ids.map(id=>{const p=proteinMap.get(id);return `<li><button type="button" data-sharing-protein="${esc(id)}"><span dir="ltr">${esc(p?.shortId||id)}</span><small>${esc(p?.name||'')}</small></button>${id===currentId?'<span class="peptide-current-entry">当前条目</span>':''}</li>`;}).join('')}</ul>`;}
  function details(sequence,currentId){
    const r=get(sequence);
    let html=`<div class="peptide-sharing-detail"><div class="peptide-sharing-heading"><span>参考匹配</span> ${help(METHOD,'参考匹配')} ${badge(sequence)}</div>`;
    if(r.status==='unavailable')return html+`${lastError?'<button type="button" class="text-btn" data-sharing-retry>重试共享分析</button>':''}</div>`;
    if(r.status==='not_assessed')html+=`<p>${r.reason==='ambiguous_or_nonstandard_residues'?'此肽段含不明确或非标准氨基酸，未作唯一性判断。':'此序列不在本次预计算的肽段集合中。'}</p>`;
    const alternatives=r.proteinIds.filter(id=>id!==currentId);
    if(alternatives.length)html+=`<details class="peptide-alternatives"><summary><span>其他精确匹配</span> <b>${alternatives.length}</b></summary>${proteinList(alternatives,currentId)}</details>`;
    if(r.count>0&&!r.proteinIds.includes(currentId))html+='<p class="peptide-assignment-note">在当前参考条目中没有精确匹配。</p>';
    if(r.ilCount>r.count)html+=`<details class="peptide-alternatives"><summary><span>I/L 等价匹配</span> <b>${r.ilCount}</b>${help(IL_HELP,'I/L 等价匹配')}</summary>${proteinList(r.ilProteinIds,currentId)}</details>`;
    return html+`<div class="peptide-sharing-source"><a href="${BASE}manifest.json" target="_blank" rel="noopener">共享分析方法 ↗</a><a href="${BASE}index.json.gz" download>下载共享索引 JSON.gz</a></div></div>`;
  }
  function exportValues(sequence){const r=get(sequence);return[r.status,r.count??'',r.proteinIds.join(';'),r.ilCount??'',r.ilProteinIds.join(';'),'ANISEED Botznik2013','Exact full peptide sequence; I/L distinct in primary analysis',r.reason||''];}
  if(typeof document!=='undefined')document.addEventListener('click',event=>{const target=event.target.closest('[data-sharing-protein]');if(target&&openProtein){event.preventDefault();openProtein(target.dataset.sharingProtein);}});
  return{init,isReady:()=>!!database,getManifest:()=>manifest,getError:()=>lastError,get,summaryForProtein,badge,details,helpText:METHOD,ilHelpText:IL_HELP,exportValues,classifySequence,summarizeProtein};
});

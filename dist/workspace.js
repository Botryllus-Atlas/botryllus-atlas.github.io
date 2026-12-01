/* Portable, validated Atlas workspaces. Files contain research state, never code. */
(function () {
  'use strict';
  const FORMAT = 'botryllus-atlas-workspace';
  const REFERENCE = 'ANISEED-Botznik2013';
  const MAX_BYTES = 20 * 1024 * 1024;
  const D = {
    title:['Workspace','研究进度','סביבת עבודה'], save:['Save workspace','保存研究进度','שמירת סביבת העבודה'], open:['Open workspace','打开研究进度','פתיחת סביבת עבודה'],
    hint:['Save a file to continue on another device. Includes research lists, notes, filters, favorites, candidates and completed BLAST results.','保存为文件，在另一台设备打开后继续。包含研究清单、笔记、筛选、收藏、候选和已完成的 BLAST 结果。','אפשר לשמור קובץ ולפתוח אותו במכשיר אחר. הקובץ כולל רשימות מחקר, הערות, מסננים, מועדפים, מועמדים ותוצאות BLAST שהושלמו.'],
    research:['Research lists','研究清单','רשימות מחקר'],
    researchReplaces:['Research lists and notes in this file replace the current lists.','此文件中的研究清单和笔记将替换当前清单。','רשימות המחקר וההערות שבקובץ יחליפו את הרשימות הנוכחיות.'],
    researchKept:['This older file has no research lists; your current lists and notes will be kept.','此旧版文件不含研究清单；当前清单和笔记将保留。','בקובץ הישן אין רשימות מחקר; הרשימות וההערות הנוכחיות יישמרו.'],
    preview:['Open this workspace?','打开这份研究进度？','לפתוח את סביבת העבודה הזו?'],
    replaces:['This replaces the current filters, favorites, comparison and BLAST view. No search will run automatically.','这将替换当前筛选、收藏、比较和 BLAST 页面状态，不会自动运行搜索。','הפתיחה תחליף את המסננים, המועדפים, ההשוואה ותצוגת BLAST הנוכחיים. החיפוש לא יופעל אוטומטית.'],
    cancel:['Cancel','取消','ביטול'], confirm:['Open','打开','פתיחה'], created:['Saved','保存时间','מועד השמירה'], favorites:['Favorites','收藏','מועדפים'], candidates:['Candidates','候选蛋白','מועמדים'], queries:['Completed queries','已完成的查询','חיפושים שהושלמו'], hits:['BLAST segments','BLAST 比对区段','מקטעי יישור BLAST'], filters:['Protein search','蛋白检索','חיפוש חלבונים'], all:['No search text','无搜索词','ללא מילות חיפוש'], saved:['Workspace downloaded.','研究进度已下载。','קובץ סביבת העבודה הורד.'], opened:['Workspace restored.','研究进度已恢复。','סביבת העבודה שוחזרה.'],
    invalid:['This is not a valid Atlas workspace file. The current workspace was kept.','这不是有效的 Atlas 研究进度文件，当前进度已保留。','קובץ סביבת העבודה אינו תקין. סביבת העבודה הנוכחית נשמרה.'],
    tooLarge:['Choose a workspace file smaller than 20 MB.','请选择小于 20 MB 的研究进度文件。','יש לבחור קובץ סביבת עבודה שגודלו קטן מ־20 MB.'],
    wrongReference:['This file uses a different protein reference. The current workspace was kept.','文件使用不同的蛋白参考库，当前进度已保留。','הקובץ מבוסס על מאגר רצפי ייחוס אחר. סביבת העבודה הנוכחית נשמרה.'],
    busy:['Wait for the current BLAST operation to finish, or cancel it first.','请等待当前 BLAST 操作完成，或先取消操作。','יש להמתין לסיום הפעולה ב־BLAST, או לבטל אותה תחילה.'],
    saveError:['The workspace could not be saved. Check the BLAST settings and try again.','无法保存研究进度，请检查 BLAST 参数后重试。','לא ניתן לשמור את סביבת העבודה. יש לבדוק את הגדרות BLAST ולנסות שוב.'],
    restoreError:['The workspace could not be opened. The previous workspace was kept.','无法打开这份研究进度，原有进度已保留。','לא ניתן לפתוח את הקובץ. סביבת העבודה הקודמת נשמרה.'],
    versionNote:['Saved with another Atlas data version. Imported BLAST provenance is retained; current protein records use this site’s data.','文件来自另一个 Atlas 数据版本。导入的 BLAST 来源记录将保留，蛋白条目使用本网站当前数据。','הקובץ נשמר בגרסה אחרת של נתוני Atlas. פרטי המקור של תוצאות BLAST יישמרו; רשומות החלבון יוצגו לפי נתוני האתר הנוכחיים.'],
    none:['No completed BLAST results','没有已完成的 BLAST 结果','אין תוצאות מחיפושי BLAST שהושלמו']
  };
  let api = {}, ids = new Set(), proteinLengths = new Map(), host, menu, fileInput, dialog, pending = null, applying = false;
  const lang = () => window.AtlasI18n?.getLanguage?.() || 'en';
  const tr = key => (D[key] || [key,key,key])[{en:0,zh:1,he:2}[lang()] ?? 0];
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fail = (code='invalid') => { const error = new Error(code); error.code = code; throw error; };
  const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const text = (value,max=4096) => { if(typeof value !== 'string'||value.length>max||value.includes('\0'))fail(); return value; };
  const finite = (value,min,max,integer=false) => { if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value)))fail(); return value; };
  const choice = (value,values) => { if(!values.includes(value))fail();return value; };
  const bool = value => {if(typeof value!=='boolean')fail();return value;};
  const optional = (value,fallback,fn) => value === undefined ? fallback : fn(value);
  const canonical = value => value !== null && typeof value === 'object' ? Array.isArray(value) ? '['+value.map(canonical).join(',')+']' : '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+canonical(value[key])).join(',')+'}' : JSON.stringify(value);
  function safeClone(value) {
    let nodes=0;
    const visit=(x,depth)=>{if(++nodes>2000000||depth>32)fail();if(x===null||typeof x==='boolean')return x;if(typeof x==='number'){if(!Number.isFinite(x))fail();return x;}if(typeof x==='string')return text(x,8*1024*1024);if(Array.isArray(x)){if(x.length>200000)fail();return x.map(y=>visit(y,depth+1));}if(!plain(x))fail();const out={};for(const key of Object.keys(x)){if(['__proto__','prototype','constructor'].includes(key))fail();if(x[key]===undefined)continue;out[key]=visit(x[key],depth+1);}return out;};
    return visit(value,0);
  }
  function validateSource(value){if(value===null)return null;if(!plain(value))fail();text(value.label,4096);if(value.url!==undefined){text(value.url,4096);let url;try{url=new URL(value.url);}catch{fail();}if(!['http:','https:'].includes(url.protocol))fail();}if(value.length!==undefined)finite(value.length,0,20000,true);return value;}
  function validateIds(values,max,known){if(!Array.isArray(values)||values.length>max)fail();const seen=new Set();return values.map(id=>{text(id,200);if(!id||seen.has(id)||(known?.size&&!known.has(id)))fail();seen.add(id);return id;});}
  function validateAtlas(a,known){
    if(!plain(a))fail();
    return {
      view:choice(a.view,['explore','volcano','blast','compare','saved','sources']),query:text(a.query,10000),category:choice(a.category,['all','recognition','adhesion','junction','membrane','cytoskeleton','ecm','metabolism','immune','uncharacterized']),
      evidence:choice(a.evidence,['quantified','identified','hne','all']),diff:choice(a.diff,['all','significant','up','down','none']),contrast:choice(a.contrast,['CW','CT','TW']),sort:choice(a.sort,['name','evidence','fc','q']),ascending:bool(a.ascending),page:finite(a.page,0,100000,true),
      topicIds:a.topicIds==null?null:validateIds(a.topicIds,50000,known),plotRange:choice(a.plotRange,['6','12','all']),domainScope:choice(a.domainScope,['all','annotated','unannotated']),favorites:validateIds(a.favorites,50000,known),compare:validateIds(a.compare,4,known),
      detailId:a.detailId==null?null:validateIds([a.detailId],1,known)[0],detailTab:choice(a.detailTab,['overview','peptides','sequence','domains','hne','evidence']),sequenceQuery:text(a.sequenceQuery||'',20000)
    };
  }
  function validateOptions(o){if(!plain(o))fail();finite(o.evalue,1e-100,100);choice(o.maxTargetSeqs,[25,50,100]);choice(o.matrix,['BLOSUM45','BLOSUM62','BLOSUM80']);choice(o.wordSize,[2,3]);choice(o.seg,['yes','no']);choice(o.compBasedStats,[0,2]);return o;}
  function validateRequest(r){
    if(r===null)return null;if(!plain(r))fail();choice(r.program,['blastp']);text(r.queryFasta,120000);if(!Array.isArray(r.queries)||r.queries.length<1||r.queries.length>5)fail();
    const qmap=new Map();let total=0;r.queries.forEach(q=>{if(!plain(q))fail();text(q.id,200);text(q.title,4096);finite(q.length,10,20000,true);if(qmap.has(q.id))fail();qmap.set(q.id,q);total+=q.length;});if(total>20000)fail();
    const records=[];let current;for(const line of r.queryFasta.trim().split(/\r?\n/)){if(line.startsWith('>')){current={id:line.slice(1).trim().split(/\s+/)[0],sequence:''};records.push(current);}else if(line.trim()){if(!current)fail();current.sequence+=line.replace(/\s+/g,'').toUpperCase();}}
    if(records.length!==qmap.size)fail();const found=new Set();records.forEach(q=>{if(found.has(q.id)||!qmap.has(q.id)||q.sequence.length!==qmap.get(q.id).length||!/^[ABCDEFGHIKLMNPQRSTVWXYZUO]+$/.test(q.sequence))fail();found.add(q.id);});
    validateOptions(r.options);validateSource(r.querySource);text(r.submittedAt,100);return r;
  }
  function validateBlast(b,known,lengths){
    if(b===null)return null;if(!plain(b))fail();
    const clean={text:text(b.text,2*1024*1024),accession:text(b.accession,200),program:choice(b.program,['blastp']),evalue:text(b.evalue,100),maxTargetSeqs:choice(b.maxTargetSeqs,[25,50,100]),matrix:choice(b.matrix,['BLOSUM45','BLOSUM62','BLOSUM80']),wordSize:choice(b.wordSize,[2,3]),seg:bool(b.seg),compBasedStats:bool(b.compBasedStats),minCoverage:finite(b.minCoverage,0,100),minIdentity:finite(b.minIdentity,0,100),source:validateSource(b.source),result:b.result,request:validateRequest(b.request),selected:b.selected==null?null:text(b.selected,500),hsp:finite(b.hsp,0,50000,true),advancedOpen:optional(b.advancedOpen,false,bool),elapsed:finite(b.elapsed,0,31536000)};
    const e=Number(clean.evalue);if(!clean.evalue.trim()||!Number.isFinite(e)||e<1e-100||e>100)fail();
    if(clean.result===null)return clean;
    const r=clean.result;if(!plain(r)||!clean.request)fail();if(!Array.isArray(r.hits)||r.hits.length>50000)fail();
    if(r.request!==undefined){validateRequest(r.request);if(canonical(r.request)!==canonical(clean.request))fail();}
    if(r.parameters!==undefined){validateOptions(r.parameters);if(canonical(r.parameters)!==canonical(clean.request.options))fail();}
    const qmap=new Map(clean.request.queries.map(q=>[q.id,q])), groups=new Map();
    for(const h of r.hits){if(!plain(h))fail();text(h.queryId,200);text(h.subjectId,200);const target=h.subjectId.replace(/^lcl\|/,'').replace(/^gnl\|[^|]+\|/,'');const query=qmap.get(h.queryId);if(!query||(known?.size&&!known.has(target)))fail();finite(h.qlen,10,20000,true);if(h.qlen!==query.length)fail();finite(h.slen,1,1000000,true);if(lengths?.has(target)&&lengths.get(target)!==h.slen)fail('wrongReference');
      for(const key of ['qstart','qend'])finite(h[key],1,h.qlen,true);for(const key of ['sstart','send'])finite(h[key],1,h.slen,true);finite(h.length,1,1000000,true);finite(h.pident,0,100);finite(h.bitscore,0,1e9);finite(h.evalue,0,1e100);text(h.qseq,1000000);text(h.sseq,1000000);if(h.qseq.length!==h.sseq.length||h.qseq.length!==h.length||!/^[-ABCDEFGHIKLMNPQRSTVWXYZUO]+$/.test(h.qseq)||!/^[-ABCDEFGHIKLMNPQRSTVWXYZUO]+$/.test(h.sseq))fail();if(h.qseq.replace(/-/g,'').length!==Math.abs(h.qend-h.qstart)+1||h.sseq.replace(/-/g,'').length!==Math.abs(h.send-h.sstart)+1)fail();
      const key=h.queryId+'\n'+target;groups.set(key,(groups.get(key)||0)+1);
    }
    if(clean.selected!==null&&(!groups.has(clean.selected)||clean.hsp>=groups.get(clean.selected)))fail();
    if(r.warnings!==undefined&&(!Array.isArray(r.warnings)||r.warnings.some(w=>typeof w!=='string')))fail();if(r.completedAt!==undefined)text(r.completedAt,100);
    return clean;
  }
  function validateCandidateCompare(value,blast){
    if(value===undefined||value===null)return {queryId:null,allTypes:false};if(!plain(value))fail();const out={queryId:value.queryId===null?null:text(value.queryId,200),allTypes:bool(value.allTypes)};
    if(out.queryId!==null&&blast?.result&&!blast.request.queries.some(q=>q.id===out.queryId))fail();return out;
  }
  function validateSnapshot(value,context={}) {
    const v=safeClone(value);if(!plain(v)||v.format!==FORMAT||v.schemaVersion!==1)fail();text(v.createdAt,100);if(!Number.isFinite(Date.parse(v.createdAt)))fail();
    if(!plain(v.reference)||v.reference.id!==REFERENCE||v.reference.organism!=='Botryllus schlosseri')fail('wrongReference');finite(v.reference.proteinCount,1,1000000,true);text(v.reference.dataVersion,100);if(context.proteinCount&&v.reference.proteinCount!==context.proteinCount)fail('wrongReference');
    const known=context.ids||null,lengths=context.proteinLengths||null;
    let research;
    if(v.research!==undefined){if(!window.AtlasResearch?.validateSnapshot)fail();try{research=window.AtlasResearch.validateSnapshot(v.research,{ids:known});}catch{fail();}}
    const blast=validateBlast(v.blast,known,lengths);return {format:FORMAT,schemaVersion:1,createdAt:v.createdAt,reference:v.reference,atlas:validateAtlas(v.atlas,known),blast,candidateCompare:validateCandidateCompare(v.candidateCompare,blast),...(research!==undefined?{research}:{})};
  }
  function context(){return {ids,proteinLengths,proteinCount:api.proteins?.length||0};}
  function buildSnapshot(snapshot,manifest={},createdAt=new Date().toISOString()){
    return {format:FORMAT,schemaVersion:1,createdAt,reference:{id:REFERENCE,organism:'Botryllus schlosseri',proteinCount:api.proteins?.length||manifest.stats?.reference||46519,dataVersion:String(manifest.version||'unknown')},atlas:snapshot.atlas,blast:snapshot.blast??null,candidateCompare:snapshot.candidateCompare??{queryId:null,allTypes:false},...(snapshot.research!==undefined?{research:snapshot.research}:{})};
  }
  function parseSnapshot(raw,ctx=context()) {if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_BYTES)fail('tooLarge');let value;try{value=JSON.parse(raw);}catch{fail();}return validateSnapshot(value,ctx);}
  function notify(key){api.toast?.(tr(key));}
  function busy(){return applying||!!api.isBusy?.();}
  async function save(){menu?.removeAttribute('open');if(busy()){notify('busy');return;}try{const raw=api.getSnapshot();const validated=validateSnapshot(buildSnapshot(raw,api.manifest),context());const output=JSON.stringify(validated,null,2)+'\n';if(new TextEncoder().encode(output).length>MAX_BYTES)fail('tooLarge');api.downloadText(output,`Botryllus_workspace_${validated.createdAt.slice(0,10)}.json`,'application/json;charset=utf-8');notify('saved');}catch(error){notify(error.code==='tooLarge'?'tooLarge':'saveError');}}
  async function chooseFile(file){if(!file)return;if(busy()){notify('busy');return;}if(file.size>MAX_BYTES){notify('tooLarge');return;}try{const snapshot=parseSnapshot(await file.text());pending={snapshot,name:file.name};renderPreview();dialog.showModal();}catch(error){pending=null;notify(error.code==='wrongReference'?'wrongReference':error.code==='tooLarge'?'tooLarge':'invalid');}}
  function renderPreview(){if(!pending||!dialog)return;const {snapshot:s,name}=pending;const r=s.blast?.result;const rows=[['created',new Date(s.createdAt).toLocaleString(lang()==='zh'?'zh-CN':lang())],['favorites',s.atlas.favorites.length],['research',s.research?.lists.length??'—'],['candidates',s.atlas.compare.length],['queries',r?s.blast.request.queries.length:0],['hits',r?.hits?.length||0],['filters',s.atlas.query||tr('all')]];
    dialog.dir=lang()==='he'?'rtl':'ltr';dialog.innerHTML=`<form method="dialog" class="workspace-review"><div class="workspace-review-heading"><h2>${tr('preview')}</h2><button type="submit" value="cancel" class="icon-btn" aria-label="${esc(tr('cancel'))}">×</button></div><p class="workspace-file-name" dir="auto">${esc(name)}</p><dl>${rows.map(([key,value])=>`<div><dt>${tr(key)}</dt><dd dir="auto">${esc(value)}</dd></div>`).join('')}</dl>${!r?`<p class="workspace-muted">${tr('none')}</p>`:''}${s.reference.dataVersion!==String(api.manifest?.version||'unknown')?`<p class="workspace-version-note">${tr('versionNote')}</p>`:''}<p class="workspace-replace-note">${tr('replaces')}</p><p class="workspace-replace-note">${tr(s.research===undefined?'researchKept':'researchReplaces')}</p><div class="workspace-review-actions"><button type="submit" value="cancel" class="outline-btn">${tr('cancel')}</button><button type="button" class="primary-btn" id="workspace-confirm">${tr('confirm')}</button></div></form>`;
    dialog.querySelector('#workspace-confirm').addEventListener('click',applyPending);
  }
  async function applyPending(){if(!pending)return;if(busy()){notify('busy');return;}const snapshot=pending.snapshot;applying=true;dialog.querySelector('#workspace-confirm').disabled=true;try{await api.applySnapshot({atlas:snapshot.atlas,blast:snapshot.blast,candidateCompare:snapshot.candidateCompare,...(snapshot.research!==undefined?{research:snapshot.research}:{})});dialog.close('opened');pending=null;notify('opened');}catch{notify('restoreError');if(dialog.open)dialog.querySelector('#workspace-confirm').disabled=false;}finally{applying=false;}}
  function menuPosition(anchor,panelWidth,panelHeight,viewportWidth,viewportHeight,rtl=false){
    const margin=12,width=Math.min(panelWidth,Math.max(1,viewportWidth-margin*2)),height=Math.min(panelHeight,Math.max(1,viewportHeight-margin*2));
    const desired=rtl?anchor.left:anchor.right-width;
    const left=Math.max(margin,Math.min(desired,viewportWidth-width-margin));
    const below=anchor.bottom+8,above=anchor.top-height-8;
    const top=Math.max(margin,Math.min(below+height<=viewportHeight-margin?below:above>=margin?above:below,viewportHeight-height-margin));
    return {left,top,maxWidth:Math.max(1,viewportWidth-margin*2),maxHeight:Math.max(1,viewportHeight-top-margin)};
  }
  function placeMenu(){if(!menu?.open)return;const panel=menu.querySelector('.workspace-menu-panel'),anchor=menu.querySelector('summary');if(!panel||!anchor)return;const vw=window.innerWidth||document.documentElement.clientWidth,vh=window.innerHeight||document.documentElement.clientHeight;panel.style.maxWidth=Math.max(1,vw-24)+'px';const rect=panel.getBoundingClientRect(),p=menuPosition(anchor.getBoundingClientRect(),rect.width,rect.height,vw,vh,lang()==='he');panel.style.left=p.left+'px';panel.style.top=p.top+'px';panel.style.maxHeight=p.maxHeight+'px';}
  function renderMenu(){if(!host)return;host.dir=lang()==='he'?'rtl':'ltr';host.innerHTML=`<details class="workspace-menu"><summary class="quiet-btn" aria-label="${esc(tr('title'))}"><svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2.5 5.5h6l1.5 2h7.5v9h-15z"/><path d="M2.5 5.5v-2h6l1.5 2h7.5v2"/></svg><span>${tr('title')}</span><span aria-hidden="true">⌄</span></summary><div class="workspace-menu-panel"><button type="button" data-workspace-save>${tr('save')} <span aria-hidden="true">↓</span></button><button type="button" data-workspace-open>${tr('open')} <span aria-hidden="true">↑</span></button><p>${tr('hint')}</p></div></details><input type="file" accept=".json,application/json" class="sr-only" data-workspace-file aria-label="${esc(tr('open'))}">`;
    menu=host.querySelector('details');menu.addEventListener('toggle',placeMenu);fileInput=host.querySelector('input');host.querySelector('[data-workspace-save]').addEventListener('click',save);host.querySelector('[data-workspace-open]').addEventListener('click',()=>{menu.removeAttribute('open');if(busy()){notify('busy');return;}fileInput.value='';fileInput.click();});fileInput.addEventListener('change',event=>chooseFile(event.target.files?.[0]));
  }
  function configure(next){api=next||{};ids=new Set((api.proteins||[]).map(p=>p.id));proteinLengths=new Map((api.proteins||[]).map(p=>[p.id,p.length]));const target=typeof api.host==='string'?document.querySelector(api.host):api.host;if(!target)return;
    host=document.getElementById('atlas-workspace-controls');if(!host){host=document.createElement('div');host.id='atlas-workspace-controls';host.className='workspace-controls';host.dataset.i18nIgnore='';target.prepend(host);}dialog=document.getElementById('atlas-workspace-dialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='atlas-workspace-dialog';dialog.className='workspace-dialog';dialog.dataset.i18nIgnore='';document.body.appendChild(dialog);dialog.addEventListener('close',()=>{pending=null;});dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close('cancel');});}renderMenu();}
  document.addEventListener('atlas-language-change',()=>{renderMenu();if(dialog?.open)renderPreview();});
  document.addEventListener('click',event=>{if(menu?.open&&!host.contains(event.target))menu.removeAttribute('open');});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu?.open){menu.removeAttribute('open');host.querySelector('summary')?.focus();}});
  window.addEventListener?.('resize',placeMenu);window.addEventListener?.('scroll',placeMenu,true);
  window.AtlasWorkspace={configure,validateSnapshot,buildSnapshot,parseSnapshot,save,chooseFile,menuPosition,MAX_BYTES,FORMAT,REFERENCE};
})();

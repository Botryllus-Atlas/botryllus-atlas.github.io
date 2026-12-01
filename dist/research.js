/* Named, browser-local candidate lists and portable, self-contained research reports. */
(function () {
  'use strict';
  const STORAGE_KEY='botryllus-atlas-research-v1', MAX_BYTES=2*1024*1024;
  const DECISIONS=['unresolved','keep','reject'];
  const D={
    title:['Research lists','研究清单','רשימות מחקר'], close:['Close','关闭','סגירה'], new:['New list','新建清单','רשימה חדשה'], create:['Create','创建','יצירה'], name:['List name','清单名称','שם הרשימה'], default:['My research shortlist','我的研究候选清单','רשימת המועמדים שלי'],
    intro:['Keep separate questions in named lists. Decisions and notes are your interpretation, not published findings.','不同问题可分成独立清单。决定与笔记是您的判断，不是已发表的结论。','אפשר להפריד שאלות לרשימות. ההחלטות וההערות הן הפרשנות שלכם, ולא ממצאים שפורסמו.'],
    local:['Saved in this browser. Use Workspace → Save workspace to keep a backup or continue on another device.','清单保存在此浏览器。请用“研究进度 → 保存研究进度”备份或在另一台设备继续。','נשמר בדפדפן הזה. לשמירת גיבוי או להמשך במכשיר אחר, בחרו בסביבת עבודה ← שמירה.'],
    notes:['Research question / list notes','研究问题 / 清单笔记','שאלת מחקר / הערות לרשימה'], note:['Reason / next step','理由 / 下一步','נימוק / הצעד הבא'], decision:['Your decision','您的判断','ההחלטה שלכם'], unresolved:['Unresolved','待判断','טרם הוחלט'], keep:['Keep','保留','לשמור'], reject:['Reject','排除','לדחות'],
    rename:['Rename','重命名','שינוי שם'], remove:['Remove from list','从此清单移除','הסרה מהרשימה'], delete:['Delete list','删除清单','מחיקת רשימה'], deleteAsk:['Delete this list and its notes? Other lists are unchanged.','删除此清单及其笔记？其他清单不变。','למחוק את הרשימה ואת ההערות שלה? רשימות אחרות לא ישתנו.'],
    empty:['No proteins yet. Open a protein and choose “Add to research list”, or add your favorites below.','清单中暂无蛋白。打开蛋白后点击“加入研究清单”，或添加下方的收藏。','אין עדיין חלבונים. פתחו חלבון ובחרו בהוספה לרשימת מחקר, או הוסיפו את המועדפים.'],
    noLists:['Create a list for a research question, such as “Candidate adhesion proteins”.','为一个研究问题创建清单，例如“黏附相关候选蛋白”。','צרו רשימה לשאלת מחקר, למשל “חלבונים מועמדים להיצמדות”.'],
    favorites:['Add favorites to this list','将收藏加入此清单','הוספת מועדפים לרשימה'], report:['Download report','下载报告','הורדת דוח'], print:['Print / Save PDF','打印 / 保存 PDF','הדפסה / שמירה כ־PDF'], reportHint:['The report is one HTML file with plots, notes and paper links. Open it in a browser to read or save as PDF. Notes are included in the exported file.','报告为单个 HTML 文件，含图表、笔记与论文链接。用浏览器打开即可阅读或另存为 PDF。导出的文件包含您的笔记。','הדוח הוא קובץ HTML אחד עם תרשימים, הערות וקישורים למאמרים. אפשר לפתוח אותו בדפדפן או לשמור כ־PDF. ההערות ייכללו בקובץ.'],
    added:['Added to','已加入','נוסף אל'], already:['Already in','已在此清单','כבר נמצא ברשימה'], saved:['Saved','已保存','נשמר'], browse:['Open protein','打开蛋白','פתיחת חלבון'], count:['proteins','个蛋白','חלבונים'], countOne:['protein','个蛋白','חלבון'],
    invalid:['The research lists are invalid. Your current lists were kept.','研究清单无效，已保留当前清单。','רשימות המחקר אינן תקינות. הרשימות הנוכחיות נשמרו.'], limit:['This list or note is too large. Shorten it or use another list.','清单或笔记过长。请缩短内容或使用另一份清单。','הרשימה או ההערה ארוכה מדי. קצרו אותה או השתמשו ברשימה אחרת.'],
    storage:['Browser storage is unavailable or full. Your edits remain in this session; save a Workspace file now to keep them.','浏览器存储不可用或已满。编辑仅保留在当前会话中；请立即保存研究进度文件。','האחסון בדפדפן אינו זמין או מלא. השינויים נשמרים רק בהפעלה הנוכחית; שמרו כעת קובץ סביבת עבודה.'],
    loadError:['Saved research lists could not be read. They have not been overwritten. Import your Workspace backup to recover them.','无法读取已保存的研究清单，尚未覆盖原数据。可导入研究进度备份恢复。','לא ניתן לקרוא את רשימות המחקר השמורות. הן לא נדרסו. ניתן לשחזר מגיבוי סביבת העבודה.'],
    popup:['Allow the report window, or download the report and use its Print / Save PDF button.','请允许报告窗口弹出，或下载报告后点击其中的“打印 / 保存 PDF”。','אפשרו את פתיחת חלון הדוח, או הורידו את הדוח והשתמשו בכפתור ההדפסה שבו.'],
    renameHint:['Edit list name','编辑清单名称','עריכת שם הרשימה'], noFavorites:['No saved favorites to add.','没有可加入的收藏。','אין מועדפים להוספה.']
  };
  let api={},known=new Set(),state=empty(),dialog=null,storageWarning=false;
  const lang=()=>window.AtlasI18n?.getLanguage?.()||'en';
  const tr=k=>(D[k]||[k,k,k])[{en:0,zh:1,he:2}[lang()]??0];
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone=v=>JSON.parse(JSON.stringify(v));
  const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const fail=(code='invalid')=>{const e=new Error(code);e.code=code;throw e;};
  function empty(){return {schemaVersion:1,activeListId:null,lists:[]};}
  function string(v,max,nonempty=false){if(typeof v!=='string'||v.length>max||v.includes('\0')||(nonempty&&!v.trim()))fail();return v;}
  function date(v){string(v,40);if(!/^\d{4}-\d{2}-\d{2}T/.test(v)||!Number.isFinite(Date.parse(v)))fail();return v;}
  function validateSnapshot(value,context={}){
    if(!plain(value)||value.schemaVersion!==1||!Array.isArray(value.lists)||value.lists.length>30)fail();
    let raw;try{raw=JSON.stringify(value);}catch{fail();}if(new TextEncoder().encode(raw).length>MAX_BYTES)fail('limit');
    const ids=context.ids||known,listIds=new Set();let total=0;
    const lists=value.lists.map(list=>{
      if(!plain(list)||!Array.isArray(list.items)||list.items.length>200||(total+=list.items.length)>1000)fail('limit');
      const id=string(list.id,100,true);if(!/^[a-zA-Z0-9_-]+$/.test(id)||listIds.has(id))fail();listIds.add(id);
      const seen=new Set(),items=list.items.map(item=>{
        if(!plain(item))fail();const proteinId=string(item.proteinId,200,true);
        if((ids?.size&&!ids.has(proteinId))||seen.has(proteinId)||!DECISIONS.includes(item.decision))fail();seen.add(proteinId);
        return {proteinId,decision:item.decision,note:string(item.note,8000),addedAt:date(item.addedAt)};
      });
      return {id,name:string(list.name,120,true),notes:string(list.notes,16000),createdAt:date(list.createdAt),updatedAt:date(list.updatedAt),items};
    });
    if(value.activeListId!==null&&(!listIds.has(value.activeListId)||typeof value.activeListId!=='string'))fail();
    if(lists.length&&value.activeListId===null)fail();
    return {schemaVersion:1,activeListId:value.activeListId,lists};
  }
  function notify(text){api.toast?.(text);}
  function persist(){
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));storageWarning=false;}
    catch{if(!storageWarning)notify(tr('storage'));storageWarning=true;}
    document.dispatchEvent(new Event('atlas-research-change'));
  }
  function commit(next){state=validateSnapshot(next);persist();return getSnapshot();}
  function getSnapshot(){return clone(state);}
  function restore(value){const next=validateSnapshot(value);state=next;persist();render();return getSnapshot();}
  function active(){return state.lists.find(x=>x.id===state.activeListId)||null;}
  function create(name){
    const now=new Date().toISOString(),next=getSnapshot();
    let id='list_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,9);while(next.lists.some(l=>l.id===id))id+='x';
    next.lists.push({id,name:string(name,120,true).trim(),notes:'',createdAt:now,updatedAt:now,items:[]});next.activeListId=id;commit(next);render();return id;
  }
  function select(id){if(!state.lists.some(l=>l.id===id))fail();const next=getSnapshot();next.activeListId=id;commit(next);render();}
  function updateList(id,patch){const next=getSnapshot(),list=next.lists.find(l=>l.id===id);if(!list)fail();if(patch.name!==undefined)list.name=string(patch.name,120,true).trim();if(patch.notes!==undefined)list.notes=string(patch.notes,16000);list.updatedAt=new Date().toISOString();commit(next);}
  function updateItem(listId,proteinId,patch){const next=getSnapshot(),list=next.lists.find(l=>l.id===listId),item=list?.items.find(i=>i.proteinId===proteinId);if(!item)fail();if(patch.note!==undefined)item.note=string(patch.note,8000);if(patch.decision!==undefined){if(!DECISIONS.includes(patch.decision))fail();item.decision=patch.decision;}list.updatedAt=new Date().toISOString();commit(next);}
  function removeItem(listId,proteinId){const next=getSnapshot(),list=next.lists.find(l=>l.id===listId);if(!list)fail();list.items=list.items.filter(i=>i.proteinId!==proteinId);list.updatedAt=new Date().toISOString();commit(next);render();}
  function deleteList(id){const next=getSnapshot();if(!next.lists.some(l=>l.id===id))fail();next.lists=next.lists.filter(l=>l.id!==id);if(next.activeListId===id)next.activeListId=next.lists[0]?.id||null;commit(next);render();}
  function addProtein(proteinId,options={}){
    try{
      if(!known.has(proteinId))fail();if(!state.lists.length)create(tr('default'));
      const next=getSnapshot(),list=next.lists.find(l=>l.id===(options.listId||next.activeListId));if(!list)fail();
      const exists=list.items.some(i=>i.proteinId===proteinId),selectionChanged=next.activeListId!==list.id;
      if(!exists){const now=new Date().toISOString();list.items.push({proteinId,decision:'unresolved',note:'',addedAt:now});list.updatedAt=now;}
      next.activeListId=list.id;if(!exists||selectionChanged)commit(next);
      notify(`${tr(exists?'already':'added')}: ${list.name}`);if(options.open!==false)open();else render();return list.id;
    }catch(error){notify(tr(error.code==='limit'?'limit':'invalid'));return null;}
  }
  function addFavorites(){const favorites=api.getFavorites?.()||[];if(!favorites.length){notify(tr('noFavorites'));return;}if(!active())return;
    const next=getSnapshot(),list=next.lists.find(l=>l.id===next.activeListId),seen=new Set(list.items.map(i=>i.proteinId)),now=new Date().toISOString();
    for(const id of favorites){if(!seen.has(id)&&known.has(id)){list.items.push({proteinId:id,decision:'unresolved',note:'',addedAt:now});seen.add(id);}}
    list.updatedAt=now;commit(next);render();
  }
  function protein(id){return api.getProtein?.(id)||(api.proteins||[]).find(p=>p.id===id)||{id,name:id,evidence:'reference'};}
  function safeURL(value){try{const url=new URL(String(value));return ['https:','http:'].includes(url.protocol)?url.href:null;}catch{return null;}}
  function evidenceFor(id){const data=api.getEvidence?.(id)||[];return Array.isArray(data)?data.filter(e=>plain(e)).slice(0,30):[];}
  const evidenceLabel=p=>({quantified:'Quantified in the study',identified:'MS-identified, not quantified',reference:'Reference sequence only'}[p.evidence]||'Evidence status not available');
  function buildReport(listId=state.activeListId){
    const list=state.lists.find(l=>l.id===listId);if(!list)fail();const manifest=api.manifest||{},created=new Date().toISOString();
    const articles=list.items.map((item,index)=>{
      const p=protein(item.proteinId),q=api.getQuant?.(item.proteinId),refs=evidenceFor(item.proteinId);let plot='';
      if(q&&window.AtlasPublicationPlot?.buildSvg){const figure=window.AtlasPublicationPlot.buildSvg(p,q,manifest,{width:180,summary:'iqr',palette:'color',title:false});if(figure.points?.length)plot=`<figure>${figure.svg}<figcaption>${esc(figure.caption)}</figcaption></figure>`;}
      const comparisons=['CW','CT','TW'].flatMap(key=>{const c=q?.comparisons?.[key];if(!c)return[];return [`<tr><th scope="row">${{CW:'C / W',CT:'C / T',TW:'T / W'}[key]}</th><td>${number(c.fc)}</td><td>${number(c.q)}</td><td>${esc(c.call==='up'?'Higher (authors’ criteria)':c.call==='down'?'Lower (authors’ criteria)':'Does not meet the authors’ difference criteria')}</td></tr>`];}).join('');
      const live='https://botryllus-atlas.github.io/#protein='+encodeURIComponent(p.id);
      return `<article id="protein-${index+1}"><header><p class="eyebrow">CANDIDATE ${index+1} · ${esc(evidenceLabel(p))}</p><h2>${esc(p.name||p.shortId||p.id)}</h2><a href="${esc(live)}" class="identifier">${esc(p.id)}</a></header><dl class="candidate-meta"><div><dt>My decision</dt><dd>${esc({keep:'Keep',reject:'Reject',unresolved:'Unresolved'}[item.decision])}</dd></div><div><dt>Sequence length</dt><dd>${Number.isFinite(p.length)?esc(p.length)+' aa':'Not available'}</dd></div></dl><h3>My reasoning / next step</h3><p class="user-note" dir="auto">${esc(item.note||'No note recorded.')}</p>${plot||'<p class="notice">No positive sample abundance values are available for this record. Missing quantitative evidence does not establish absence.</p>'}${comparisons?`<h3>Published differential abundance</h3><table><thead><tr><th>Comparison</th><th>Fold change</th><th>Adjusted p-value</th><th>Published call</th></tr></thead><tbody>${comparisons}</tbody></table>`:''}<h3>Paper-linked evidence</h3>${refs.length?'<ul class="references">'+refs.map(r=>{const url=safeURL(r.url);return `<li><strong>${url?`<a href="${esc(url)}">${esc(r.title||'Source paper')}</a>`:esc(r.title||'Source paper')}</strong>${r.species?`<p><i>${esc(Array.isArray(r.species)?r.species.join('; '):r.species)}</i></p>`:''}<p class="relationship">${esc(r.relationship||'Context only; protein identity and function not validated')}</p><p>${esc(r.summary||'')}</p></li>`;}).join('')+'</ul>':'<p>No curated paper link is assigned to this record. This does not establish that no relevant literature exists.</p>'}</article>`;
    }).join('');
    const rows=list.items.map((item,i)=>{const p=protein(item.proteinId);return `<tr><td><a href="#protein-${i+1}">${esc(p.name||p.shortId||p.id)}</a><br><span class="small">${esc(p.id)}</span></td><td>${esc({keep:'Keep',reject:'Reject',unresolved:'Unresolved'}[item.decision])}</td><td>${esc(evidenceLabel(p))}</td></tr>`;}).join('');
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${esc(list.name)} · Botryllus Atlas report</title><style>${REPORT_CSS}</style></head><body><main><div class="print-control"><button onclick="window.print()">Print / Save PDF</button><p>A self-contained report. Choose “Save as PDF” in the print destination menu.</p></div><header class="report-title"><p class="eyebrow">BOTRYLLUS ATLAS · RESEARCH REPORT</p><h1 dir="auto">${esc(list.name)}</h1><p><i>Botryllus schlosseri</i> · ${list.items.length} ${list.items.length===1?'candidate':'candidates'} · Generated ${esc(created.slice(0,10))}</p><p class="small">Atlas application 2.0 · Data release ${esc(manifest.version||'unknown')} · ANISEED Botznik2013 reference</p></header><h2>Research question / notes</h2><p class="user-note" dir="auto">${esc(list.notes||'No research question recorded.')}</p><aside class="context"><h2>What these data can tell us</h2><p>The 2024 proteomics study compares 44 biological samples: C, a laboratory population originating from Santa Barbara (12); W, wild Santa Barbara (12); and T, wild Des Moines, Washington (20). These are cohorts, not fusion stages or a time course. The 2025 HNE study reanalyses these same samples; it is not an independent replication.</p><p>Reference sequences, mass-spectrometry detection, abundance differences and experimental evidence of protein function are separate evidence levels. A similar name, domain or sequence does not establish orthology or a role in colony fusion. “Keep”, “Reject” and notes are the report author’s decisions.</p><p>Sample plots use author-processed relative abundances, log2-transformed for display. Missing, non-positive and invalid values are omitted without imputation. Fold changes and adjusted p-values below retain the authors’ analysis; descriptive plots do not recalculate significance.</p></aside>${rows?`<h2>Candidate overview</h2><table><thead><tr><th>Protein</th><th>My decision</th><th>Dataset evidence</th></tr></thead><tbody>${rows}</tbody></table>`:'<p>No candidates were included in this list.</p>'}${articles}<section class="dataset-sources"><h2>Dataset sources</h2><ol><li>Deep quantitative proteomics of North American Pacific coast star tunicate (2024). <a href="https://doi.org/10.1002/pmic.202300628">doi:10.1002/pmic.202300628</a>. Abundance plots: Table S3; differential abundance: Table S2.</li><li>Proteome-Wide 4-Hydroxy-2-Nonenal Signature of Oxidative Stress in <i>Botryllus schlosseri</i> (2025). <a href="https://doi.org/10.1002/pmic.70032">doi:10.1002/pmic.70032</a>. Same 44 samples as the 2024 study.</li></ol><p>Explore the public atlas: <a href="https://botryllus-atlas.github.io/">https://botryllus-atlas.github.io/</a>. The exported report contains the notes shown above; editing or deleting browser lists does not change an already exported copy.</p></section></main></body></html>`;
  }
  function number(value){if(typeof value!=='number'||!Number.isFinite(value))return '—';return value!==0&&(Math.abs(value)<.001||Math.abs(value)>=10000)?value.toExponential(3):Number(value.toPrecision(5)).toString();}
  function filename(){return (active()?.name||'Research_report').replace(/[^a-zA-Z0-9\u4e00-\u9fff\u0590-\u05ff_-]+/g,'_').slice(0,80)+'_Botryllus_Atlas.html';}
  function downloadReport(){const html=buildReport();if(api.downloadText)api.downloadText(html,filename(),'text/html;charset=utf-8');else{const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=filename();a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}
  function printReport(){const html=buildReport(),report=window.open('','_blank');if(!report){notify(tr('popup'));return;}report.opener=null;report.document.open();report.document.write(html);report.document.close();report.focus();setTimeout(()=>{try{report.print();}catch{}},250);}
  function guarded(action){try{return action();}catch(error){notify(tr(error.code==='limit'?'limit':'invalid'));}}
  function render(){
    if(!dialog)return;const list=active();dialog.dir=lang()==='he'?'rtl':'ltr';dialog.setAttribute('data-i18n-ignore','');
    dialog.innerHTML=`<div class="research-shell"><header class="research-heading"><div><p class="research-eyebrow">BOTRYLLUS ATLAS · 2.0</p><h2 id="research-title">${tr('title')}</h2></div><button type="button" class="icon-btn" data-research-close aria-label="${esc(tr('close'))}">×</button></header><p class="research-intro">${tr('intro')}</p><div class="research-toolbar">${list?`<label class="research-select-label"><span>${tr('title')}</span><select data-research-select>${state.lists.map(l=>`<option value="${esc(l.id)}"${l.id===list.id?' selected':''}>${esc(l.name)} (${l.items.length})</option>`).join('')}</select></label>`:''}<form class="research-create"><label class="sr-only" for="research-new-name">${tr('name')}</label><input id="research-new-name" name="list-name" maxlength="120" required placeholder="${esc(tr('name'))}"><button type="submit" class="outline-btn">${tr('new')}</button></form></div>${list?`<div class="research-list-meta"><label>${tr('renameHint')}<input data-research-name value="${esc(list.name)}" maxlength="120" required></label><label>${tr('notes')}<textarea data-research-notes maxlength="16000" rows="3" dir="auto">${esc(list.notes)}</textarea></label></div><div class="research-actions"><button type="button" class="outline-btn" data-research-favorites>${tr('favorites')}</button><span class="research-count">${list.items.length} ${tr(list.items.length===1?'countOne':'count')}</span><button type="button" class="research-delete" data-research-delete>${tr('delete')}</button></div><div class="research-items">${list.items.length?list.items.map((item,index)=>{const p=protein(item.proteinId);return `<article class="research-card"><div class="research-card-heading"><div><button type="button" class="research-protein-link" data-research-protein="${esc(p.id)}">${esc(p.name||p.shortId||p.id)}</button><p dir="ltr">${esc(p.id)}</p></div><button type="button" class="research-remove" data-research-remove="${esc(p.id)}">${tr('remove')}</button></div><div class="research-card-fields"><label for="research-decision-${index}">${tr('decision')}<select id="research-decision-${index}" data-research-decision="${esc(p.id)}">${DECISIONS.map(d=>`<option value="${d}"${item.decision===d?' selected':''}>${tr(d)}</option>`).join('')}</select></label><label for="research-note-${index}">${tr('note')}<textarea id="research-note-${index}" data-research-note="${esc(p.id)}" maxlength="8000" rows="3" dir="auto">${esc(item.note)}</textarea></label></div></article>`;}).join(''):`<p class="research-empty">${tr('empty')}</p>`}</div><footer class="research-export"><div><button type="button" class="primary-btn" data-research-download>${tr('report')}</button><button type="button" class="outline-btn" data-research-print>${tr('print')}</button></div><p>${tr('reportHint')}</p></footer>`:`<p class="research-empty">${tr('noLists')}</p>`}<p class="research-local" role="status">${tr(storageWarning?'storage':'local')}</p></div>`;
    dialog.querySelector('[data-research-close]').addEventListener('click',()=>dialog.close());
    dialog.querySelector('.research-create').addEventListener('submit',event=>{event.preventDefault();guarded(()=>create(dialog.querySelector('#research-new-name').value));});
    if(!list)return;
    dialog.querySelector('[data-research-select]').addEventListener('change',e=>guarded(()=>select(e.target.value)));
    dialog.querySelector('[data-research-name]').addEventListener('input',e=>guarded(()=>{
      if(!e.target.value.trim())return;
      updateList(list.id,{name:e.target.value});
      const updated=state.lists.find(l=>l.id===list.id),option=dialog.querySelector('[data-research-select]').selectedOptions[0];
      option.textContent=`${updated.name} (${updated.items.length})`;
    }));
    dialog.querySelector('[data-research-name]').addEventListener('change',e=>{e.target.value=state.lists.find(l=>l.id===list.id).name;});
    dialog.querySelector('[data-research-notes]').addEventListener('input',e=>guarded(()=>updateList(list.id,{notes:e.target.value})));
    dialog.querySelector('[data-research-favorites]').addEventListener('click',()=>guarded(addFavorites));
    dialog.querySelector('[data-research-delete]').addEventListener('click',()=>{if(window.confirm(tr('deleteAsk')))guarded(()=>deleteList(list.id));});
    dialog.querySelector('[data-research-download]').addEventListener('click',()=>guarded(downloadReport));
    dialog.querySelector('[data-research-print]').addEventListener('click',()=>guarded(printReport));
    dialog.querySelectorAll('[data-research-note]').forEach(el=>el.addEventListener('input',()=>guarded(()=>updateItem(list.id,el.dataset.researchNote,{note:el.value}))));
    dialog.querySelectorAll('[data-research-decision]').forEach(el=>el.addEventListener('change',()=>guarded(()=>updateItem(list.id,el.dataset.researchDecision,{decision:el.value}))));
    dialog.querySelectorAll('[data-research-remove]').forEach(el=>el.addEventListener('click',()=>guarded(()=>removeItem(list.id,el.dataset.researchRemove))));
    dialog.querySelectorAll('[data-research-protein]').forEach(el=>el.addEventListener('click',()=>{dialog.close();api.openProtein?.(el.dataset.researchProtein);}));
  }
  function open(){if(!dialog&&typeof document.createElement==='function'){dialog=document.createElement('dialog');dialog.className='research-dialog';dialog.setAttribute('aria-labelledby','research-title');document.body.append(dialog);}render();if(dialog&&!dialog.open)dialog.showModal();}
  function configure(next={}){
    api=next;known=new Set((api.proteins||[]).map(p=>p.id));
    try{const raw=localStorage.getItem(STORAGE_KEY);if(raw){if(new TextEncoder().encode(raw).length>MAX_BYTES)fail();state=validateSnapshot(JSON.parse(raw));}}catch{notify(tr('loadError'));}
    if(api.host){const host=typeof api.host==='string'?document.querySelector(api.host):api.host;if(host){const b=document.createElement('button');b.className='quiet-btn';b.type='button';b.textContent=tr('title');b.addEventListener('click',open);host.append(b);}}
    render();return getSnapshot();
  }
  document.addEventListener('atlas-language-change',()=>{if(dialog?.open)render();});
  const REPORT_CSS=`:root{font-family:Arial,Helvetica,sans-serif;color:#243b43;line-height:1.5;background:#eef3f2}*{box-sizing:border-box}body{margin:0}main{max-width:980px;margin:auto;padding:36px 48px;background:white}h1{font-size:32px;line-height:1.2;margin:10px 0 18px}h2{font-size:21px;line-height:1.3}h3{font-size:15px;margin:22px 0 8px}p,li{font-size:14px}a{color:#166857;overflow-wrap:anywhere}table{border-collapse:collapse;width:100%;font-size:12px;margin:18px 0 28px}th,td{padding:10px;text-align:left;vertical-align:top;border-bottom:1px solid #dbe6e1;overflow-wrap:anywhere}thead{background:#edf5f0}thead th{font-weight:700}.eyebrow{font-size:11px;letter-spacing:.11em;color:#54796d;font-weight:bold}.report-title{padding:26px 0;border-bottom:3px solid #207965}.small{font-size:11px;color:#5e706c}.context{padding:14px 22px;background:#f0f6f3;border-inline-start:3px solid #43836f;margin:28px 0}.context h2{font-size:16px}.context p{font-size:12px}.user-note{white-space:pre-wrap;overflow-wrap:anywhere;background:#fafaf6;padding:14px 16px;border-radius:5px}.identifier{font-size:11px}.candidate-meta{display:flex;flex-wrap:wrap;gap:30px;font-size:12px}.candidate-meta div{display:flex;gap:10px}.candidate-meta dt{color:#5d716c}.candidate-meta dd{margin:0;font-weight:bold}article{margin:36px 0;padding-top:22px;border-top:2px solid #bed5cc}article header h2{margin:6px 0}figure{margin:24px 0}svg{display:block;width:100%;height:auto;max-height:500px}figcaption{font-size:10px;color:#536760;line-height:1.5;margin-top:12px}.notice{padding:14px;background:#faf5e9;font-size:12px}.references{padding-left:22px}.references li{margin-bottom:16px}.references p{margin:4px 0;font-size:12px}.relationship{color:#755b22}.dataset-sources{padding-top:20px;border-top:2px solid #bed5cc}.dataset-sources li,.dataset-sources p{font-size:12px}.print-control{padding:14px;background:#e9f3ee;border-radius:8px}.print-control p{margin:8px 0 0;font-size:12px}button{background:#176b54;color:white;border:0;border-radius:5px;padding:10px 16px;font:inherit;cursor:pointer}@media(max-width:650px){main{padding:20px}h1{font-size:26px}th,td{padding:7px;font-size:11px}}@media print{@page{size:A4;margin:16mm}body,main{background:white}main{max-width:none;padding:0}.print-control{display:none}article{break-before:page}h2,h3{break-after:avoid}figure,table,li,.candidate-meta{break-inside:avoid}thead{display:table-header-group}a{color:#174a3c;text-decoration:none}p{orphans:3;widows:3}.context{padding:10px 15px}svg{max-height:110mm}.user-note{background:#f6f6f3}h1{font-size:27px}}`;
  window.AtlasResearch={configure,open,create,select,addProtein,updateList,updateItem,removeItem,deleteList,getSnapshot,validateSnapshot,restore,buildReport,downloadReport,printReport,MAX_BYTES,STORAGE_KEY};
})();

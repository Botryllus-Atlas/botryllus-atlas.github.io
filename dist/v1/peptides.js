/* Protein peptide evidence viewer. All coordinates are validated against the study sequence. */
(function(global){
  'use strict';
  const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const external=u=>{try{const x=new URL(u);return x.protocol==='https:'?x.href:'#';}catch{return '#';}};
  const HNE_SOURCE='https://pmc.ncbi.nlm.nih.gov/articles/PMC12491926/';
  const help=(text,label)=>global.AtlasHelp?.button(text,label)||'';
  const sharing=()=>global.AtlasPeptideSharing;
  const sharingBadge=sequence=>sharing()?.badge(sequence)||'<span class="peptide-sharing-badge is-unavailable">—</span>';
  const sharingHelp=()=>help(sharing()?.helpText||'','参考匹配');
  global.AtlasI18n?.register([
    ['匹配肽段','Peptide matches','התאמות פפטידים'],
    ['谱库肽段','Library peptides','פפטידים בספרייה'],
    ['肽段来源','Peptide source','מקור הפפטידים'],
    ['计数说明','About these counts','הסבר על הספירה'],
    ['覆盖图说明','About the coverage map','הסבר על מפת הכיסוי'],
    ['没有可列出的谱库肽段。','No library peptides available.','אין פפטידים זמינים בספרייה.'],
    ['没有 HNE 肽段鉴定记录。','No HNE peptide identifications.','אין נתוני זיהוי של פפטידי HNE.'],
    ['按氨基酸序列去重；同一序列的不同修饰形式只计一次。','Counts distinct amino-acid sequences; modified forms of the same sequence count once.','נספרים רצפי חומצות אמינו שונים; צורות שונות של אותו רצף נספרות פעם אחת.'],
    ['覆盖率按经过序列核验的肽段区间并集计算。重叠区域只计一次，不代表每个样本都检测到这些肽段。','Coverage uses the union of sequence-validated peptide intervals. Overlaps count once; this does not imply detection in every sample.','הכיסוי מחושב מאיחוד מקטעי הפפטידים שאומתו מול הרצף. אזורים חופפים נספרים פעם אחת; אין בכך עדות לזיהוי בכל דגימה.'],
    ['点击肽段或横条查看序列位置。位置从 1 开始，包含首尾；图中最多显示当前筛选的前 24 条记录。','Select a peptide or bar to inspect its position. Coordinates are 1-based and inclusive. The map displays up to 24 filtered records.','לחיצה על פפטיד או על פס מציגה את מיקומו ברצף. המספור מתחיל ב־1 וכולל את שני הקצוות. במפה מוצגות עד 24 רשומות מהתוצאות המסוננות.']
  ]);
  function normalizeHits(peptides,seq){return (peptides||[]).map((r,i)=>({...r,index:i,key:'library-'+i,kind:'library',sequence:String(r.sequence||''),modifiedSequence:String(r.modifiedSequence||r.sequence||''),valid:Number.isInteger(r.start)&&Number.isInteger(r.end)&&r.start>=0&&r.end>r.start&&r.end<=seq.length&&seq.slice(r.start,r.end)===r.sequence}));}
  function normalizeHNESites(sites,seq){return(sites||[]).map((r,i)=>{const modified=String(r.peptide||'');const core=modified.replace(/^[A-Z-]\./,'').replace(/\.[A-Z-]$/,'');const sequence=core.replace(/\([^)]*\)|\[[^\]]*\]/g,'').replace(/[^A-Z]/g,'');const start=Number(r.position)-Number(r.peptidePosition),end=start+sequence.length;const valid=Number.isInteger(r.position)&&Number.isInteger(r.peptidePosition)&&r.peptidePosition>0&&start>=0&&end<=seq.length&&sequence.length>0&&seq.slice(start,end)===sequence&&seq[r.position-1]===r.residue;return {...r,index:i,key:'hne-'+i,kind:'hne',sequence,modifiedSequence:modified,start,end,valid,study:'2025',sourceUrl:HNE_SOURCE};});}
  function coverageFor(rows){const covered=new Set();rows.filter(r=>r.valid).forEach(r=>{for(let i=r.start;i<r.end;i++)covered.add(i);});return covered;}
  function download(text,name,type){const u=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);}
  const csvCell=s=>'"'+String(s??'').replace(/"/g,'""')+'"';
  function render(options){
    const {container,p,seq='',peptides=[],hneRecord=null}=options;
    if(!container)return;
    const hits=normalizeHits(peptides,seq),hne=normalizeHNESites(hneRecord?.sites,seq),coverage=coverageFor(hits);
    const state={query:'',study:'all',page:0,hnePage:0,selected:null,pageSize:20};
    const writeDownload=options.downloadText||download;
    const unique=new Set(hits.map(x=>x.sequence));
    container.innerHTML=`<section class="peptide-workspace">
      <div class="section-title"><h3>匹配肽段 ${help('这里列出公开定量谱库中实际保存的肽段序列。点击肽段，查看它在论文参考蛋白中的匹配位置。','匹配肽段')}</h3><span class="peptide-protein-id" dir="ltr">${h(p.shortId||p.id)}</span></div>
      <div class="peptide-stat-grid">
        <div><strong>${hits.length}</strong><span>谱库记录 ${help('一行是一个公开谱库记录，不代表一次独立质谱鉴定；不同修饰形式和不同研究的记录分别保留。','计数说明')}</span></div>
        <div><strong>${unique.size}</strong><span>不同肽段序列 ${help('按氨基酸序列去重；同一序列的不同修饰形式只计一次。','不同肽段序列')}</span></div>
        <div><strong>${hits.length&&seq.length?(100*coverage.size/seq.length).toFixed(1)+'%':'—'}</strong><span>谱库肽段覆盖 ${help('覆盖率按经过序列核验的肽段区间并集计算。重叠区域只计一次，不代表每个样本都检测到这些肽段。','谱库肽段覆盖')}</span></div>
        <div><strong>${hne.length}</strong><span>HNE 鉴定记录</span></div>
      </div>
      <div class="peptide-evidence-note">${p.discovery?`<span>DDA 鉴定表报告</span> <strong>${Number(p.discovery.peptides)||0}</strong> <span>条肽段</span> · <strong>${Number(p.discovery.spectra)||0}</strong> <span>条谱图</span> ${help('这些鉴定统计与下方定量谱库的记录范围不同，不能把两者当成同一个肽段计数。','计数说明')}`:'<span>这个条目没有导入 DDA 鉴定统计。</span>'}</div>
      <div class="section-title"><h3>肽段覆盖图 ${help('点击肽段或横条查看序列位置。位置从 1 开始，包含首尾；图中最多显示当前筛选的前 24 条记录。','覆盖图说明')}</h3><span>位置从 1 开始</span></div>
      <div class="peptide-map"></div><div class="peptide-selection" aria-live="polite" hidden></div>
      <div class="section-title"><h3>谱库肽段 ${help('这些是可下载的序列及谱库记录，不是本站重新计算的 PSM、打分或 MS/MS 碎片谱。原始谱库页面可通过每行来源链接打开。','肽段来源')}</h3><button class="outline-btn" data-pep-export aria-label="导出当前肽段 CSV ↓">CSV ↓</button></div>
      <div class="peptide-controls"><label><span>查找肽段序列</span><input class="peptide-search" type="search" placeholder="输入氨基酸片段或修饰质量" spellcheck="false" dir="ltr"></label><label><span>研究来源</span><select class="peptide-study"><option value="all">全部研究</option><option value="2024">2024</option><option value="2025">2025</option></select></label></div>
      <div class="peptide-result-row"><div class="peptide-result-count" aria-live="polite"></div><span class="peptide-sharing-status" aria-live="polite"></span></div><div class="peptide-hits-table"></div><div class="peptide-pager"></div>
      <section class="peptide-hne-section"><div class="section-title"><h3>HNE 修饰肽段 ${help('以下来自 2025 补充表 S1，单独显示修饰肽段、残基位置和定位分数；没有强行连接到修饰定量比较行。','HNE 修饰肽段')}</h3><button class="outline-btn" data-hne-export aria-label="导出 HNE 肽段 CSV ↓" ${hne.length?'':'disabled'}>CSV ↓</button></div><div class="peptide-hne-table"></div><div class="peptide-hne-pager"></div></section>
    </section>`;
    const $=s=>container.querySelector(s);
    const filtered=()=>hits.filter(r=>(state.study==='all'||r.study===state.study)&&(!state.query||(r.sequence+' '+r.modifiedSequence).toUpperCase().includes(state.query.toUpperCase())));
    function refreshLanguage(){global.AtlasI18n?.refresh?.(container);}
    function selection(row){state.selected=row?.key||null;drawMap();$('.peptide-selection').hidden=!row;if(!row){$('.peptide-selection').innerHTML='';refreshLanguage();return;}const range=row.valid?`${row.start+1}–${row.end}`:'—';const flank=24,start=row.valid?Math.max(0,row.start-flank):0,end=row.valid?Math.min(seq.length,row.end+flank):0;const context=row.valid?`<div class="peptide-fragment" dir="ltr"><span class="peptide-context-position">${start+1}</span> <code>${h(seq.slice(start,row.start))}<mark>${h(seq.slice(row.start,row.end))}</mark>${h(seq.slice(row.end,end))}</code> <span class="peptide-context-position">${end}</span></div>`:'';$('.peptide-selection').innerHTML=`<div class="peptide-selection-heading"><strong>所选肽段</strong><span dir="ltr">${range} · ${row.sequence.length} aa</span></div><div class="peptide-selected-aa" dir="ltr">${h(row.sequence)}</div>${row.modifiedSequence!==row.sequence?`<p><span>修饰形式</span>: <code dir="ltr">${h(row.modifiedSequence)}</code></p>`:''}${context}${row.valid?'':'<p>这条记录的坐标未通过序列核验，因此不显示位置高亮。</p>'}${sharing()?.details(row.sequence,p.id)||''}`;drawTables();refreshLanguage();}
    function drawMap(){
      const rows=filtered().filter(x=>x.valid);const shown=rows.slice(0,24),w=640,left=48,right=48,barWidth=w-left-right,rowH=21,height=82+shown.length*rowH;
      const x=i=>left+(i/Math.max(1,seq.length))*barWidth;let svg=`<svg class="peptide-coverage-svg" viewBox="0 0 ${w} ${height}" role="img" aria-label="肽段在参考蛋白中的匹配位置" dir="ltr"><line x1="${left}" x2="${w-right}" y1="28" y2="28" class="peptide-axis"/><text x="${left}" y="16" text-anchor="start">1</text><text x="${w-right}" y="16" text-anchor="end">${seq.length} aa</text>`;
      // Merge covered intervals for a faithful union coverage track.
      const intervals=rows.map(r=>[r.start,r.end]).sort((a,b)=>a[0]-b[0]),merged=[];for(const r of intervals){const last=merged[merged.length-1];if(last&&r[0]<=last[1])last[1]=Math.max(last[1],r[1]);else merged.push(r.slice());}
      svg+=merged.map(([a,b])=>`<rect x="${x(a)}" y="23" width="${Math.max(1,x(b)-x(a))}" height="10" class="peptide-union"/>`).join('');
      shown.forEach((r,i)=>{const y=55+i*rowH;svg+=`<text x="${left-12}" y="${y+9}" text-anchor="end">${i+1}</text><g role="button" tabindex="0" data-pep-select="${r.key}" aria-label="${h(r.sequence)} ${r.start+1}–${r.end}"><rect x="${left}" y="${y-2}" width="${barWidth}" height="17" class="peptide-click-track"/><rect x="${x(r.start)}" y="${y}" width="${Math.max(3,x(r.end)-x(r.start))}" height="12" rx="2" class="peptide-hit ${r.study==='2025'?'peptide-hit-2025':''} ${state.selected===r.key?'peptide-hit-selected':''}"/><title>${h(r.sequence)} · ${r.start+1}–${r.end} · ${h(r.study)}</title></g><text x="${w-right+8}" y="${y+10}">${h(r.study)}</text>`;});
      const selected=[...hits,...hne].find(r=>r.key===state.selected);if(selected?.valid)svg+=`<rect x="${x(selected.start)}" y="21" width="${Math.max(2,x(selected.end)-x(selected.start))}" height="14" class="peptide-selected-outline"/>`;
      svg+='</svg>';$('.peptide-map').innerHTML=(rows.length||selected?.valid)?`<div class="peptide-map-scroll">${svg}</div><div class="peptide-map-legend"><span><i class="peptide-key"></i>2024</span><span><i class="peptide-key peptide-key-2025"></i>2025</span><span><i class="peptide-key peptide-key-selected"></i>所选肽段</span></div>`:`<div class="peptide-empty">${hits.length?'当前筛选没有可绘制的肽段。':'没有导入这个条目的定量谱库肽段序列。'}</div>`;
    }
    function drawTables(){
      const rows=filtered(),pages=Math.max(1,Math.ceil(rows.length/state.pageSize));state.page=Math.min(state.page,pages-1);const visible=rows.slice(state.page*state.pageSize,(state.page+1)*state.pageSize);
      $('.peptide-result-count').innerHTML=`<strong>${rows.length}</strong> <span>条匹配记录</span>`;
      $('.peptide-sharing-status').innerHTML=sharing()?.isReady()?'':sharing()?.getError()?'<span>共享信息暂不可用</span> <button class="text-btn" data-sharing-retry>重试共享分析</button>':'正在核对肽段共享…';
      $('.peptide-hits-table').innerHTML=rows.length?`<div class="table-scroll"><table class="evidence-table peptide-table"><thead><tr><th>匹配肽段及修饰形式 ${help('起止位置包含两端残基。修饰形式沿用公开记录；质量增量不自动等于已验证的生物学修饰。','修饰形式')}</th><th>位置</th><th>长度</th><th>参考匹配 ${sharingHelp()}</th><th>研究与原始记录</th><th>复制</th></tr></thead><tbody>${visible.map(r=>`<tr class="${state.selected===r.key?'peptide-row-selected':''}"><td><button class="peptide-sequence-button" dir="ltr" data-pep-select="${r.key}">${h(r.sequence)}</button>${r.modifiedSequence!==r.sequence?`<code class="peptide-modified" dir="ltr">${h(r.modifiedSequence)}</code>`:''}</td><td class="peptide-coordinates" dir="ltr">${r.valid?`${r.start+1}–${r.end}`:'—'}</td><td dir="ltr">${r.sequence.length} aa</td><td class="peptide-sharing-cell">${sharingBadge(r.sequence)}</td><td><span>${h(r.study)}</span><a href="${external(r.sourceUrl)}" target="_blank" rel="noopener">Panorama ↗</a></td><td><button class="text-btn" data-pep-copy="${r.key}">复制肽段</button></td></tr>`).join('')}</tbody></table></div>`:`<div class="peptide-empty">${hits.length?'当前筛选没有匹配肽段。':`没有可列出的谱库肽段。 ${help('这个条目没有导入可列出的定量谱库肽段序列。DDA 表中的肽段数仍保留在上方；不根据计数补造序列。','肽段来源')}`}</div>`;
      $('.peptide-pager').innerHTML=pages>1?`<button class="outline-btn" data-pep-page="-1" ${state.page===0?'disabled':''}>上一页</button><span dir="ltr">${state.page+1} / ${pages}</span><button class="outline-btn" data-pep-page="1" ${state.page>=pages-1?'disabled':''}>下一页</button>`:'';
      $('[data-pep-export]').disabled=rows.length===0;
      const hp=Math.max(1,Math.ceil(hne.length/state.pageSize));state.hnePage=Math.min(state.hnePage,hp-1);const hr=hne.slice(state.hnePage*state.pageSize,(state.hnePage+1)*state.pageSize);
      $('.peptide-hne-table').innerHTML=hne.length?`<div class="table-scroll"><table class="evidence-table peptide-table"><thead><tr><th>HNE 修饰肽段</th><th>肽段位置</th><th>修饰残基</th><th>定位分数</th><th>参考匹配 ${sharingHelp()}</th><th>来源行</th></tr></thead><tbody>${hr.map(r=>`<tr class="${state.selected===r.key?'peptide-row-selected':''}"><td><button class="peptide-sequence-button" dir="ltr" data-pep-select="${r.key}">${h(r.modifiedSequence)}</button></td><td dir="ltr">${r.valid?`${r.start+1}–${r.end}`:'—'}</td><td dir="ltr">${h(r.residue)}${h(r.position)}</td><td>${h(r.score??'—')}</td><td class="peptide-sharing-cell">${sharingBadge(r.sequence)}</td><td><a href="${HNE_SOURCE}" target="_blank" rel="noopener">S1 · ${h(r.sourceRow)} ↗</a></td></tr>`).join('')}</tbody></table></div>`:'<div class="peptide-empty">没有 HNE 肽段鉴定记录。</div>';
      $('.peptide-hne-pager').innerHTML=hp>1?`<button class="outline-btn" data-hne-page="-1" ${state.hnePage===0?'disabled':''}>上一页</button><span dir="ltr">${state.hnePage+1} / ${hp}</span><button class="outline-btn" data-hne-page="1" ${state.hnePage>=hp-1?'disabled':''}>下一页</button>`:'';
    }
    function redraw(){drawMap();drawTables();refreshLanguage();}
    function exportRows(rows,type){const header=type==='hne'?['Protein ID','Peptide sequence','Source modified peptide','Peptide start (1-based inclusive)','Peptide end (1-based inclusive)','HNE residue','HNE position (1-based)','Localization score','Source table','Source row','Source URL']:['Protein ID','Peptide sequence','Source modified sequence','Start (1-based inclusive)','End (1-based inclusive)','Length','Study','Sequence mapping verified','Source URL'];header.push('Exact reference sharing status','Exact matching reference entries','Exact matching protein IDs','I/L-equivalent reference entries','I/L-equivalent protein IDs','Sharing reference version','Sharing method','Sharing assessment note');const body=rows.map(r=>type==='hne'?[p.id,r.sequence,r.modifiedSequence,r.valid?r.start+1:'',r.valid?r.end:'',r.residue,r.position,r.score,r.sourceTable,r.sourceRow,r.sourceUrl]:[p.id,r.sequence,r.modifiedSequence,r.valid?r.start+1:'',r.valid?r.end:'',r.sequence.length,r.study,r.valid,r.sourceUrl]).map((values,i)=>[...values,...(sharing()?.exportValues(rows[i].sequence)||['unavailable','','','','','ANISEED Botznik2013','','not_loaded'])]);writeDownload('\uFEFF'+[header,...body].map(r=>r.map(csvCell).join(',')).join('\r\n'),`${p.shortId||p.id}_${type==='hne'?'HNE_peptides':'peptide_hits'}.csv`,'text/csv;charset=utf-8');}
    $('.peptide-search').addEventListener('input',e=>{state.query=e.target.value.trim();state.page=0;redraw();});$('.peptide-study').addEventListener('change',e=>{state.study=e.target.value;state.page=0;redraw();});
    container.addEventListener('click',onClick);
    function onClick(e){if(e.target.closest('[data-sharing-retry]')){loadSharing();return;}const select=e.target.closest('[data-pep-select]');if(select&&container.contains(select)){selection([...hits,...hne].find(r=>r.key===select.dataset.pepSelect));return;}const cp=e.target.closest('[data-pep-copy]');if(cp&&container.contains(cp)){const row=hits.find(r=>r.key===cp.dataset.pepCopy);if(row)copy(row.sequence,cp);return;}const page=e.target.closest('[data-pep-page]');if(page){state.page+=Number(page.dataset.pepPage);drawTables();refreshLanguage();return;}const hpage=e.target.closest('[data-hne-page]');if(hpage){state.hnePage+=Number(hpage.dataset.hnePage);drawTables();refreshLanguage();return;}if(e.target.closest('[data-pep-export]'))exportRows(filtered(),'library');if(e.target.closest('[data-hne-export]'))exportRows(hne,'hne');}
    $('.peptide-workspace').addEventListener('keydown',e=>{const t=e.target.closest('[data-pep-select]');if(t&&t.tagName.toLowerCase()==='g'&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selection([...hits,...hne].find(r=>r.key===t.dataset.pepSelect));}});
    async function copy(text,button){try{await navigator.clipboard.writeText(text);button.textContent='已复制';}catch{const input=document.createElement('textarea');input.value=text;input.style.position='fixed';input.style.opacity='0';container.append(input);input.select();const ok=document.execCommand('copy');input.remove();button.textContent=ok?'已复制':'请手动复制';}refreshLanguage();}
    // Keep listeners on this newly-created section, rather than accumulating handlers on the shared detail container.
    const section=$('.peptide-workspace');container.removeEventListener('click',onClick);section.addEventListener('click',onClick);
    redraw();selection(null);
    function loadSharing(){const api=sharing();if(!api)return;const task=api.init();drawTables();refreshLanguage();task.then(()=>{if(!section.isConnected)return;const row=[...hits,...hne].find(r=>r.key===state.selected);if(row)selection(row);else{drawTables();refreshLanguage();}}).catch(()=>{if(!section.isConnected)return;drawTables();const row=[...hits,...hne].find(r=>r.key===state.selected);if(row)selection(row);refreshLanguage();});}
    loadSharing();
    return {hits,hne,coverage:coverage.size,refresh:redraw};
  }
  global.AtlasPeptides={render,normalizeHits,normalizeHNESites};
})(window);

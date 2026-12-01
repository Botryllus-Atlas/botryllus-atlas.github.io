/* Publication figures: user-space units are typographic points (72 per inch). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtlasPublicationPlot = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const GROUPS = ['C', 'W', 'T'];
  const LABELS = {C:['Laboratory','Santa Barbara'],W:['Wild','Santa Barbara'],T:['Wild','Des Moines']};
  const COLORS = {C:'#009E73',W:'#CC79A7',T:'#E69F00'};
  const DEFAULTS = {width:85, summary:'iqr', palette:'color', title:false};
  const registry = new Map();
  let memorySettings = null;
  const xml = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const help = (text,label) => typeof window !== 'undefined' ? window.AtlasHelp?.button(text,label)||'' : '';
  const round = v => Number(v.toFixed(4));
  const positive = v => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) && Number(v) > 0;
  function normalize(o={}) {return {width:Number(o.width)===180?180:85,summary:['iqr','median','points'].includes(o.summary)?o.summary:'iqr',palette:o.palette==='mono'?'mono':'color',title:o.title===true};}
  function settings() {if(memorySettings)return {...memorySettings};try{return normalize({...DEFAULTS,...JSON.parse(localStorage.getItem('botryllus-atlas-publication-plot')||'{}')});}catch(_){return {...DEFAULTS};}}
  function quantile(sorted,p) {if(!sorted.length)return null;const index=(sorted.length-1)*p,lo=Math.floor(index),fraction=index-lo;return sorted[lo]+fraction*((sorted[lo+1]??sorted[lo])-sorted[lo]);}
  function values(q,manifest) {return (manifest.samples||[]).flatMap((sample,i)=>GROUPS.includes(sample.group)&&positive(q.abundance?.[i])?[{sample:sample.id,group:sample.group,value:Number(q.abundance[i]),log2:Math.log2(Number(q.abundance[i]))}]:[]);}
  function niceDomain(data) {
    let min=Math.min(...data.map(d=>d.log2)),max=Math.max(...data.map(d=>d.log2));
    if(min===max){min-=.5;max+=.5;}
    const raw=(max-min)/4,power=10**Math.floor(Math.log10(raw)),fraction=raw/power;
    const step=(fraction<=1?1:fraction<=2?2:fraction<=2.5?2.5:fraction<=5?5:10)*power;
    let lo=Math.floor((min-(max-min)*.06)/step)*step,hi=Math.ceil((max+(max-min)*.06)/step)*step;
    const ticks=[];for(let v=lo;v<=hi+step*.01;v+=step)ticks.push(round(v));
    const stepText=step.toFixed(8).replace(/0+$/,'');const digits=stepText.includes('.')?stepText.split('.')[1].length:0;
    return {lo,hi,step,ticks,format:v=>v.toFixed(Math.min(4,digits)).replace(/^-0(?:\.0+)?$/,'0')};
  }
  function stats(data) {return GROUPS.map(group=>{const selected=data.filter(d=>d.group===group),sorted=selected.map(d=>d.log2).sort((a,b)=>a-b);return {group,n:sorted.length,median:quantile(sorted,.5),q1:quantile(sorted,.25),q3:quantile(sorted,.75)};});}
  function caption(p,q,manifest,o) {
    o=normalize(o);const data=values(q,manifest),summary=stats(data),excluded=(manifest.samples||[]).length-data.length;
    const marks=o.summary==='iqr'?'Boxes show the 25th–75th percentiles (IQR), and horizontal lines show medians; no whiskers are drawn.':o.summary==='median'?'Horizontal lines show group medians.':'Only individual sample values are shown; no summary statistic is overlaid.';
    return `${p.name||p.shortId||p.id} (${p.id}). Relative protein abundance in Botryllus schlosseri, plotted on a log2 scale. Each point represents one biological sample; horizontal displacement only separates points. ${marks} Quartiles, where shown, use linear interpolation on log2-transformed values (R type 7). Groups: C, laboratory population originating from Santa Barbara (n = ${summary[0].n}); W, wild Santa Barbara population (n = ${summary[1].n}); T, wild Des Moines, Washington population (n = ${summary[2].n}). Only finite positive abundances are plotted; ${excluded} missing, non-positive or invalid value${excluded===1?' was':'s were'} excluded, without imputation. Values are author-processed relative abundances from 2024 Table S3 (DOI: 10.1002/pmic.202300628${q.sourceRows?.S3?.sheet?`; worksheet: ${q.sourceRows.S3.sheet}`:''}${q.sourceRows?.S3?.row?`; source row: ${q.sourceRows.S3.row}`:''}). Group summaries are descriptive; published fold changes and adjusted p-values are provided separately in the atlas and are not recomputed from this plot. SVG width ${o.width} mm; Arial/Helvetica, 8–9 pt; editable vector elements.`;
  }
  function buildSvg(p,q,manifest,options={}) {
    const o=normalize(options),data=values(q,manifest),summary=stats(data),widthMm=o.width,heightMm=o.width===180?88:78+(o.title?7:0),width=widthMm*72/25.4,height=heightMm*72/25.4;
    const result={widthMm,heightMm,points:data,statistics:summary,excluded:(manifest.samples||[]).length-data.length,caption:caption(p,q,manifest,o)};
    if(!data.length)return {...result,svg:''};
    const pad={left:42,right:10,top:o.title?31:12,bottom:53},plotWidth=width-pad.left-pad.right,plotHeight=height-pad.top-pad.bottom,domain=niceDomain(data);
    const y=v=>height-pad.bottom-(v-domain.lo)/(domain.hi-domain.lo)*plotHeight,x=g=>pad.left+(GROUPS.indexOf(g)+.5)*plotWidth/3;
    const txt=(text,tx,ty,extra='')=>`<text x="${round(tx)}" y="${round(ty)}" style="font-family:Arial,Helvetica,sans-serif;font-size:8.5px;fill:#111111;font-weight:400;letter-spacing:0" ${extra}>${xml(text)}</text>`;
    const line=(x1,y1,x2,y2,extra='')=>`<line x1="${round(x1)}" y1="${round(y1)}" x2="${round(x2)}" y2="${round(y2)}" stroke="#171717" stroke-width="0.6" ${extra}/>`;
    let out=`<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${round(width)} ${round(height)}" class="sample-chart publication-svg" role="img" aria-label="${xml(p.name||p.id)}: sample relative protein abundance" direction="ltr" data-no-i18n="true"><title>${xml(p.name||p.id)} — sample abundance</title><desc>${xml(result.caption)}</desc><metadata>${xml(JSON.stringify({generator:'Botryllus Atlas publication plot',proteinId:p.id,studyDOI:'10.1002/pmic.202300628',sourceTable:'2024 Table S3',sourceRow:q.sourceRows?.S3||null,transform:'log2',summary:o.summary,quantileMethod:'linear interpolation / R type 7',options:o,statistics:summary,values:data}))}</metadata><rect width="${round(width)}" height="${round(height)}" fill="#ffffff"/>`;
    if(o.title){const title=(p.name||p.shortId||p.id).length>(o.width===180?90:40)?(p.shortId||p.id):(p.name||p.shortId||p.id);out+=txt(title,pad.left,13,'font-weight="700"');}
    domain.ticks.forEach(t=>{const yy=y(t);out+=line(pad.left-3,yy,pad.left,yy)+txt(domain.format(t),pad.left-6,yy+2.8,'text-anchor="end"');});
    out+=line(pad.left,pad.top,pad.left,height-pad.bottom)+line(pad.left,height-pad.bottom,width-pad.right,height-pad.bottom);
    out+=`<text transform="translate(12 ${round(pad.top+plotHeight/2)}) rotate(-90)" text-anchor="middle" style="font-family:Arial,Helvetica,sans-serif;font-size:9px;fill:#111111;font-weight:400;letter-spacing:0">log₂ relative protein abundance</text>`;
    for(const group of GROUPS){
      const color=o.palette==='mono'?'#444444':COLORS[group],s=summary.find(t=>t.group===group),center=x(group),boxWidth=o.width===180?30:21;
      if(s.n && o.summary==='iqr')out+=`<rect data-summary="iqr" x="${round(center-boxWidth/2)}" y="${round(y(s.q3))}" width="${boxWidth}" height="${round(Math.max(.3,y(s.q1)-y(s.q3)))}" fill="${color}" fill-opacity="0.12" stroke="${color}" stroke-width="0.7"/>`;
      const placed=[],radius=o.width===180?2.1:1.9,minDistance=radius*2+.8,maxOffset=Math.min(plotWidth/3*.34, o.width===180?35:21);
      const points=data.filter(d=>d.group===group).sort((a,b)=>a.log2-b.log2||a.sample.localeCompare(b.sample));
      points.forEach((d,index)=>{
        const py=y(d.log2),candidates=[0];for(let offset=minDistance;offset<=maxOffset;offset+=minDistance)candidates.push(offset,-offset);
        if(index%2)candidates.reverse();
        let selected=0,best=Infinity;
        candidates.sort((a,b)=>Math.abs(a)-Math.abs(b));
        for(const offset of candidates){const collision=placed.reduce((score,prev)=>score+Math.max(0,minDistance-Math.hypot(offset-prev.dx,py-prev.y)),0);if(collision<best){best=collision;selected=offset;}if(collision===0)break;}
        placed.push({dx:selected,y:py});
        const px=center+selected,label=`${d.sample} · ${LABELS[group].join(' · ')}; relative abundance ${d.value}; log₂ ${d.log2.toFixed(4)}`;
        out+=`<circle data-sample="${xml(d.sample)}" data-point-label="${xml(label)}" cx="${round(px)}" cy="${round(py)}" r="${radius}" fill="${color}" fill-opacity="0.88" stroke="#ffffff" stroke-width="0.35" tabindex="0"><title>${xml(label)}</title></circle>`;
      });
      if(s.n && o.summary!=='points')out+=line(center-boxWidth/2-1,y(s.median),center+boxWidth/2+1,y(s.median),'data-summary="median" style="stroke-width:1.1"');
      out+=line(center,height-pad.bottom,center,height-pad.bottom+3);
      const baseline=height-pad.bottom;
      out+=txt(`${group} · ${LABELS[group][0]}`,center,baseline+14,'text-anchor="middle"')+txt(LABELS[group][1],center,baseline+25,'text-anchor="middle"')+txt(`n = ${s.n}`,center,baseline+39,'text-anchor="middle"');
    }
    result.svg=out+'</svg>';return result;
  }
  function explanation(summary) {return summary==='iqr'?'每个点是一份生物样本。浅色方框表示四分位距，黑线表示中位数。缺失值不填零；组间显著性仍以作者统计为准。':summary==='median'?'每个点是一份生物样本，黑线表示中位数。缺失值不填零。':'每个点是一份生物样本，没有叠加摘要统计。缺失值不填零。';}
  function controls(o) {
    return `<div class="publication-controls"><label><span>图宽</span><select data-pub-control="width" aria-label="图宽"><option value="85"${o.width===85?' selected':''}>85 mm · 单栏</option><option value="180"${o.width===180?' selected':''}>180 mm · 双栏</option></select></label><label><span>数据摘要</span><select data-pub-control="summary" aria-label="数据摘要"><option value="iqr"${o.summary==='iqr'?' selected':''}>样本点 + 中位数与四分位距</option><option value="median"${o.summary==='median'?' selected':''}>样本点 + 中位数</option><option value="points"${o.summary==='points'?' selected':''}>仅样本点</option></select></label><label><span>配色</span><select data-pub-control="palette" aria-label="配色"><option value="color"${o.palette==='color'?' selected':''}>色觉友好</option><option value="mono"${o.palette==='mono'?' selected':''}>黑白</option></select></label><label class="publication-title-toggle"><input type="checkbox" data-pub-control="title"${o.title?' checked':''}><span>包含蛋白标题</span></label></div>`;
  }
  function render(p,q,manifest,compact=false) {
    registry.set(p.id,{p,q,manifest});const o=compact?{...settings(),width:85,title:false}:settings(),figure=buildSvg(p,q,manifest,o);
    if(!figure.svg)return '<div class="no-data">此条目没有可显示的正值样本丰度。</div>';
    return `<div class="publication-plot-wrapper${compact?' is-compact':''}" data-publication-protein="${xml(p.id)}">${compact?'':controls(o)}<div class="publication-figure-scroll" data-no-i18n="true"><div class="publication-paper" style="--figure-width:${o.width}mm">${figure.svg}</div></div>${compact?'':`<div class="publication-footer"><span class="publication-reading-key"><span>图示说明</span>${help(explanation(o.summary),'图示说明')}</span><span class="publication-export-note">SVG · 8–9 pt ${help('可编辑 SVG · 英文标注 · 8–9 pt 字体','导出格式')}</span><button class="text-btn" data-publication-caption="${xml(p.id)}">下载图注</button></div>`}</div>`;
  }
  function download(text,name,type) {const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);}
  function exportSVG(p,q,manifest,downloadFn=download) {const o=settings(),figure=buildSvg(p,q,manifest,o);if(figure.svg)downloadFn('<?xml version="1.0" encoding="UTF-8"?>\n'+figure.svg,`${p.shortId||p.id}_abundance_${o.width}mm.svg`,'image/svg+xml;charset=utf-8');}
  if(typeof document!=='undefined'){
    const translations=[
      ['图宽','Figure width','רוחב התרשים'],['85 mm · 单栏','85 mm · Single column','85 מ״מ · טור יחיד'],['180 mm · 双栏','180 mm · Double column','180 מ״מ · שני טורים'],
      ['数据摘要','Summary','סיכום הנתונים'],['样本点 + 中位数与四分位距','Points + median & IQR','נקודות + חציון וטווח בין־רבעוני'],['样本点 + 中位数','Points + median','נקודות + חציון'],['仅样本点','Points only','נקודות בלבד'],
      ['配色','Palette','צבעים'],['色觉友好','Colorblind-friendly','מותאם לעיוורון צבעים'],['黑白','Monochrome','שחור־לבן'],['包含蛋白标题','Include protein title','הצגת כותרת החלבון'],
      ['可编辑 SVG · 英文标注 · 8–9 pt 字体','Editable SVG · English labels · 8–9 pt type','קובץ SVG לעריכה, עם כיתובים באנגלית בגודל 8–9 נקודות.'],['下载图注','Download caption','הורדת הסבר לאיור'],
      ['图示说明','Plot guide','מקרא התרשים'],['导出格式','Export format','פורמט הייצוא'],
      ['此条目没有可显示的正值样本丰度。','No positive sample values available.','אין ערכים חיוביים להצגה עבור חלבון זה.'],
      ['每个点是一份生物样本。浅色方框表示四分位距，黑线表示中位数。缺失值不填零；组间显著性仍以作者统计为准。','Each point is one biological sample. Shaded boxes show the IQR; black lines show medians. Missing values are not filled with zero. Group significance remains the authors’ published analysis.','כל נקודה היא דגימה ביולוגית. תיבות בהירות מציגות טווח בין־רבעוני וקווים שחורים מציגים חציון. ערכים חסרים אינם מוחלפים באפס. המובהקות בין הקבוצות מבוססת על הניתוח שפורסם.'],
      ['每个点是一份生物样本，黑线表示中位数。缺失值不填零。','Each point is one biological sample; black lines show medians. Missing values are not filled with zero.','כל נקודה היא דגימה ביולוגית וקווים שחורים מציגים חציון. ערכים חסרים אינם מוחלפים באפס.'],
      ['每个点是一份生物样本，没有叠加摘要统计。缺失值不填零。','Each point is one biological sample, without summary statistics. Missing values are not filled with zero.','כל נקודה היא דגימה ביולוגית, ללא סיכום סטטיסטי. ערכים חסרים אינם מוחלפים באפס.']
    ];
    window.AtlasI18n?.register(translations);
    document.addEventListener('change',event=>{
      const control=event.target.closest('[data-pub-control]');if(!control)return;
      const wrapper=control.closest('.publication-plot-wrapper'),record=registry.get(wrapper?.dataset.publicationProtein);if(!record)return;
      const o=settings();wrapper.querySelectorAll('[data-pub-control]').forEach(c=>o[c.dataset.pubControl]=c.type==='checkbox'?c.checked:c.value);const normalized=normalize(o);memorySettings=normalized;
      try{localStorage.setItem('botryllus-atlas-publication-plot',JSON.stringify(normalized));}catch(_){}
      const figure=buildSvg(record.p,record.q,record.manifest,normalized),paper=wrapper.querySelector('.publication-paper');paper.style.setProperty('--figure-width',`${normalized.width}mm`);paper.innerHTML=figure.svg;
      wrapper.querySelector('.publication-reading-key').innerHTML=`<span>图示说明</span>${help(explanation(normalized.summary),'图示说明')}`;
      window.AtlasI18n?.refresh(wrapper);
    });
    document.addEventListener('click',event=>{const button=event.target.closest('[data-publication-caption]');if(!button)return;const record=registry.get(button.dataset.publicationCaption);if(record)download(caption(record.p,record.q,record.manifest,settings()),`${record.p.shortId||record.p.id}_figure_caption.txt`,'text/plain;charset=utf-8');});
  }
  return {buildSvg,render,exportSVG,caption,values,stats,quantile,niceDomain,normalize};
});

'use strict';
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q));
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let zh=false;
try{zh=(localStorage.getItem('inside-lang')||localStorage.getItem('botryllus-atlas-language'))==='zh'}catch{}
const T=(s,z)=>zh?z:s;
const byN=n=>records.find(r=>r.n===+n), code=r=>r.id.split('.').at(-1),nm=r=>zh?r.cn:r.name;
const external=(href,label,cls='')=>`<a class="${cls}" href="${safe(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const doi=(id,label)=>external('https://doi.org/'+id,label);
const proteomicsSource=()=>doi('10.1002/pmic.202300628',T('Kültz et al. (2024)','Kültz 等（2024）'))+' · '+external('https://proteomecentral.proteomexchange.org/cgi/GetDataset?ID=PXD043046','PXD043046');
const proteomicsCredit=()=>`<p class="note">${T('Original proteomics data','原始蛋白质组数据')} · ${proteomicsSource()}</p>`;
const cellAtlasSource=()=>doi('10.1038/s41467-026-76441-3',T('Lebel et al. (2026)','Lebel 等（2026）'));
const injurySource=()=>doi('10.3389/fcell.2022.843775',T('Ricci et al. (2022)','Ricci 等（2022）'));
const icon=(type,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" fill="none">${({
 flow:'<path d="M2 6q2-2 5 0t5 0t5 0t5 0M2 12q2-2 5 0t5 0t5 0t5 0M2 18q2-2 5 0t5 0t5 0t5 0"/>',
 compass:'<circle cx="12" cy="12" r="9.5"/><path d="m16.7 7.3-2.9 6.5-6.5 2.9 2.9-6.5z"/>',
 lens:'<circle cx="10.5" cy="10.5" r="6.75"/><path d="m16 16 5 5"/>',
 scope:'<path d="M3 21h18M6 21a5 5 0 0 1 5-5h3a6 6 0 0 0 0-12M7 16h6"/><path transform="rotate(30 11 7)" d="M8 2h6v10H8zM11 12v2"/>',
 cross:'<path d="M5 5l14 14M5 19 19 5"/>',menu:'<path d="M2 5h20M2 12h20M2 19h20"/>',
 book:'<path d="M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14"/>',
 globe:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.2" ry="10"/><path d="M2 12h20"/>',
 add:'<path d="M5 12h14m-7-7v14"/>', zoom:'<circle cx="10" cy="10" r="7.5"/><path d="M15.5 15.5 21 21M6.5 10h7M10 6.5v7"/>',
 copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H3v13h2"/>',
 save:'<path d="M3 15v5h18v-5M12 3v12M7 10l5 5 5-5"/>',pin:'<path d="M6 3h12v18l-6-4-6 4z"/>',
 check:'<path d="M4 12l5 5 11-11"/>',hide:'<circle cx="12" cy="12" r="3"/><path d="M2 12q10-15 20 0Q12 27 2 12Z"/>',
 expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>'
 })[type]}</svg>`;
const atlas='../',BLAST='https://blast.ncbi.nlm.nih.gov/Blast.cgi?PAGE=Proteins';
const btn=(act,label,c='btn')=>`<button type="button" data-act="${act}" class="${c}">${label}</button>`;
const go=(to,txt,cls='')=>`<a class="${cls}" href="#${to}">${txt}</a>`;
let current='',dialogPage='',oldFocus=null, lastToast, guided=0,photoIndex=0,met=0,filter={},qseq='',worker=null,runid='all';
const dlg=$('#modal');
function notice(msg){const root=dlg.open?dlg:document.body;let el=root.querySelector(':scope > .toast');if(!el){el=document.createElement('div');el.className='toast';el.setAttribute('role','status');root.appendChild(el)}document.querySelectorAll('.toast.on').forEach(x=>x.classList.remove('on'));el.textContent=msg;el.classList.add('on');clearTimeout(lastToast);lastToast=setTimeout(()=>el.classList.remove('on'),2900)}
function pop(id,title,html,cls=''){
 if(!dlg.open)oldFocus=document.activeElement;
 dialogPage=id;
 dlg.className=cls;dlg.innerHTML=`<div class="dhead"><span class="tag" id="modalTitle">${title}</span><button class="close" data-act="close" aria-label="${T('Close','关闭')}">${icon('cross')}</button></div><div class="dbody">${html}</div>`;
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0;dlg.querySelector('.close').focus({preventScroll:true})
}
function dismiss(){if(dlg.open)dlg.close();dialogPage=''}
dlg.addEventListener('close',()=>{dialogPage='';if(oldFocus?.isConnected)oldFocus.focus({preventScroll:true})});
dlg.addEventListener('click',e=>{if(e.target===dlg){const b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss()}});
const bar=(r,sub)=>btn('gene:'+r,`<span><strong>${code(byN(r))}</strong> · ${safe(nm(byN(r)))}</span>${sub?`<small>${sub}</small>`:''}`,'record');
function chrome(){
 const links=[['colony','Colony','群体'],['contact','Fusion & rejection','融合与排斥'],['proteins','Proteins','蛋白质'],['genomes','2013 vs 2025','新旧参考比较'],['tools','Sequence tools','序列工具']];
 $('#header').innerHTML=`<div class="wrap nav"><a class="brand" href="#colony"><img src="art/rosette.svg" alt="">Botryllid Atlas</a><nav id="nav">${links.map(([key,en,ch])=>go(key,T(en,ch),current===key?'active':'')).join('')}</nav><div class="actions">${btn('lang',icon('globe',17)+T('中文','EN'),'language')}${btn('search',icon('lens',21),'searchbtn')}${btn('menu',icon('menu'),'hamb')}</div></div>`;
 $('.searchbtn').setAttribute('aria-label',T('Search proteins','搜索蛋白质'));$('.hamb').setAttribute('aria-label',T('Navigation','导航'));$('.hamb').setAttribute('aria-expanded','false');
 $('footer').innerHTML=`<div class="wrap foot"><div>${T('Inside Botryllus','走进星海鞘')} · <i>Botryllus schlosseri</i></div>${btn('method',T('Methods & sources','方法与来源'),'plain')}${external(atlas+'anatomy/',T('Anatomy guide','解剖图谱'))}${external(atlas,T('Open original atlas','打开原图谱'))}</div>`;
}
function dl(name,data,kind='text/plain'){
 const u=URL.createObjectURL(new Blob([data],{type:kind+';charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)
}
async function clip(s){try{await navigator.clipboard.writeText(s);notice(T('Copied to clipboard','已复制'))}catch{pop('manual',T('Select and copy','请选中后复制'),`<textarea id="manual" readonly>${safe(s)}</textarea>`);$('#manual').select()}}
const science=(en,cn)=>`<p class="note">${T(en,cn)}</p>`;

function openPop(id){
 const [a,x]=id.split(':');if(a==='part')field(+x);if(a==='photo')photo(+x);if(a==='method')method();if(a==='gene')gene(+x);
 if(a==='enlarge')pop('enlarge',T('Illustration · select a structure','示意图 · 选择结构'),plate(),'bigmap')
}
function render(stay=false){
 let route=location.hash.slice(1);
 const linkedGene=/^g[0-9]+$/.test(route)?records.find(r=>code(r)===route):null;
 const linkedView=route==='bud-or-ampulla'?'part:1':linkedGene?'gene:'+linkedGene.n:'';
 if(linkedGene)route='proteins';
 if(!['contact','colony','proteins','tools','genomes'].includes(route))route='colony';
 endSearch();
 current=route;document.documentElement.lang=zh?'zh-Hans':'en';document.title=T('Inside Botryllus','走进星海鞘')+' · Botryllid Atlas';
 chrome();$('#main').innerHTML=({contact,colony:home,proteins:browse,genomes:comp,tools:toolsPage})[current]();
 if(current==='proteins')showList();
 if(current==='tools')lengthInfo();
 if(!stay)window.scrollTo(0,0);
 if(!stay && linkedView)openPop(linkedView)
}
function jump(key){dismiss();if(location.hash==='#'+key)render();else location.hash=key}
function toggleLang(){
 let d=dialogPage;zh=!zh;try{localStorage.setItem('inside-lang',zh?'zh':'en')}catch{}
 render(true);if(d)openPop(d)
}
document.addEventListener('input',e=>{if(e.target.id==='query'){filter.q=e.target.value;page=0;showList()}if(e.target.id==='qseq'){qseq=e.target.value;lengthInfo();endSearch();$('#out').innerHTML=''}});
document.addEventListener('change',e=>{
 const k=e.target.id;if(k==='sort'||k==='pick'){filter[k]=e.target.value;page=0;showList()}
 if(k==='runid'){runid=e.target.value;render(true);$('#runid').focus({preventScroll:true})}
});
window.addEventListener('hashchange',()=>{if(dlg.open && !/^#(g[0-9]+|bud-or-ampulla)$/.test(location.hash))dismiss();render()});
dlg.addEventListener('close',()=>{
 if(!dlg.open && /^#(g[0-9]+|bud-or-ampulla)$/.test(location.hash))history.replaceState(null,'','#'+current)
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('nav').classList.remove('open');$('.hamb').setAttribute('aria-expanded','false')}});
document.addEventListener('click',e=>{
 const a=e.target.closest('a');if(a&&a.getAttribute('href').startsWith('#')){dismiss();$('nav').classList.remove('open');$('.hamb').setAttribute('aria-expanded','false');if(a.hash===location.hash)window.scrollTo(0,0);return}
 const b=e.target.closest('[data-act]');if(!b)return;
 let id=b.dataset.act,[act,val]=id.split(':'),n=+val;
 const handle={
 close:dismiss,lang:toggleLang,menu:()=>{$('.hamb').setAttribute('aria-expanded',$('nav').classList.toggle('open'))},
 search:()=>{page=0;filter={};jump('proteins');setTimeout(()=>$('#query')?.focus({preventScroll:true}),80)},
 labels:()=>{let isOff=$('.map').classList.toggle('off');b.innerHTML=icon('hide',17)+(isOff?T('Show labels','显示标注'):T('Hide labels','隐藏标注'));$('.map').inert=isOff},
 mag:()=>b.parentElement.classList.toggle('magnify'),
 meet:()=>{met=n;render(true);$('[data-act="meet:'+n+'"]').focus({preventScroll:true})},
 pin:()=>{if(saved.has(n))saved.delete(n);else saved.add(n);try{localStorage.setItem('botryllus-pins',JSON.stringify([...saved]))}catch{notice(T('Bookmarks will last until you close this page.','收藏仅保留至关闭页面。'))}b.outerHTML=pinButton(n);if(current==='proteins')showList()},
 filter:()=>{filter={pick:val};page=0;jump('proteins')},
 prev:()=>{page--;showList();$('.filters').scrollIntoView()},next:()=>{page++;showList();$('.filters').scrollIntoView()},reset:()=>{page=0;filter={};render(true)},
 tsv:exportTSV,fasta:()=>dl('Botryllus_filtered.fasta',fasta(shown)),download:()=>dl(byN(n).transcript+'.fasta',fasta([byN(n)])),
 copy:()=>clip(fasta([byN(n)])),peptide:()=>clip(val),allseq:()=>dl('Botryllus_339.fasta',fasta(records)),
 align:()=>{qseq=fasta([byN(n)]);jump('tools')},
 example:()=>{qseq=$('#qseq').value='GQDAATGDNIGYITFVLTPR';lengthInfo();alignNow()},
 clear:()=>{qseq='';render(true);$('#qseq').focus()},stop:()=>{endSearch();$('#out').textContent=T('Search cancelled.','已取消。')},
 copyq:()=>qseq.trim()?clip(qseq):notice(T('Enter a sequence first.','请先输入序列。')),compare:alignNow,
 runs:()=>dl('Botryllus_nine_DDA.tsv',[Object.keys(runs[0]).join('\t'),...runs.map(r=>Object.values(r).join('\t'))].join('\n')+'\n','text/tab-separated-values')};
 if(handle[act])handle[act]();else openPop(id)
});
render();

function gallery(){return plates.map(r=>[r.file,T(r.label,r.zlabel),r.source,r.doi,r.license,T(r.en,r.zh)])}
function credit(i){let r=plates[i];return doi(r.doi,r.source)+' · '+external(r.license_url,r.license)}
function photo(i){
 const a=gallery()[i];photoIndex=i;
 pop('photo:'+i,T('Published figures','发表图版'),`<div class="tabs">${gallery().map(([file,s],n)=>btn('photo:'+n,s,n===i?'chosen':'')).join('')}</div><h2>${a[1]}</h2><p>${a[5]}</p><div class="imagebox"><button data-act="mag" aria-label="${T('Toggle magnification','切换缩放')}"><img src="art/${a[0]}" alt="${a[1]}"></button></div><p class="note">${credit(i)} · ${T('Select the figure to magnify.','点击图版放大。')}</p>`,'wide')
}
function home(){
 return `<section class="sea"><div class="wrap hero">
 <div class="intro"><div class="eyebrow">Botryllus schlosseri</div>
 <h1>${T('Inside a<br><em>star ascidian</em>','走进星海鞘<br><em>的群体世界</em>')}</h1>
 <p>${T('Each golden star is a group of tiny animals. Water enters through the openings around each star and leaves through a shared outlet at its center.','每颗金色的星星都由许多个员组成。海水从每颗星外围的入水孔进入，再从中央的共同出水孔排出。')}</p>
 <div class="bar">${btn('part:0',icon('compass')+T('Explore anatomy','探索解剖结构'),'btn gold')}${btn('photo:0',icon('scope')+T('Microscopy','显微图像'),'bare')}</div></div>
 <div class="map">${plate()}<div class="mobilekeys">${parts().map((a,n)=>btn('part:'+n,a.title,'bare')).join('')}</div></div>
 <div class="figuretools">${btn('part:1',T('Bud or ampulla?','芽体还是壶腹？'),'bare comparebud')}${btn('part:0',icon('flow',17)+T('Water flow','水流方向'),'bare')}${btn('labels',icon('hide',17)+T('Hide labels','隐藏标注'),'bare')}${btn('enlarge',icon('expand',17)+T('Enlarge','放大'),'bare')}</div>
 </div></section>
 <section class="wrap chapter"><div class="spread"><div class="teaser"><div class="eyebrow">${T('Published observations','文献观察')}</div><h2>${T('What happens when two colonies meet?','当两个群体相遇时，会发生什么？')}</h2>
 <p>${T('Blood vessels end in small swellings called ampullae, just inside the clear tunic. When two colonies meet here, their vessels can join. A rejection reaction can instead leave a dark spot at the boundary.','在群体边缘的透明被囊内，血管末端膨大成壶腹。两个群体的壶腹接触后，有时血管会接通，有时接触面会留下深色斑点。')}</p>${go('contact',T('Compare the two outcomes','比较两种结果'),'btn')}</div>
 <figure><button class="photo" data-act="photo:3"><img src="art/immune1200.png" alt="${gallery()[3][5]}">${icon('zoom')}</button><figcaption>${credit(3)}</figcaption></figure></div></section>
 <section class="tint"><div class="wrap chapter"><div class="eyebrow">${T('Public data reanalysis · 44 colonies','公开数据再分析 · 44 个群体')}</div><h2>${T('What did the new reference reveal?','换用新版参考库后，结果有何变化？')}</h2>${proteomicsCredit()}<p class="prose">${T('The atlas compared the same spectra against two protein references. In all nine colonies, the 2025 reference yielded more distinct peptides. Across the nine colonies, the total rose from 42,149 to 56,113.','对 9 个群体的同一批质谱数据分别检索两个蛋白质库，每个群体用 2025 版都能匹配到更多不同肽段。合并去重后，肽段数从 42,149 条增加到 56,113 条。')}</p>
 <p class="prose">${T('The reanalysis identified 339 candidate genes in one colony. For 113, the same two peptide signals recurred in two further screens of the published data. This supports parts of the predicted sequences. The original study did not test fusion.','本图谱对公开数据进行再分析，从一个群体中筛出 339 个候选基因。其中，有 113 个在同一研究的两轮后续筛查中都重复检出了同一对肽段的信号。这为部分预测序列提供了支持。原研究没有检验融合过程。')}</p>
 <div class="bar">${go('genomes',T('Compare the references','比较新旧参考库'),'btn')}${btn('filter:pass',T('Explore the 113 candidates','查看 113 个候选基因'),'outline')}</div>
 <div class="study"><div class="eyebrow">${T('Working hypotheses','待验证的假设')}</div><h2>${T('Where would you look first?','先从哪些细胞找起？')}</h2>
 <p class="prose">${T('The bars show RNA detection rates calculated from a separate single-cell study. Select a gene to explore the evidence for each hypothesis.','下图的 RNA 检出率根据另一项单细胞研究的数据计算。点击基因，查看各项假设的依据。')} ${cellAtlasSource()}</p>
 <div class="stories">${[64,72,16].map((id,i)=>spotlight(id,[0,3,0][i])).join('')}</div><div class="bar">${btn('filter:review',T('All featured genes','所有重点基因'),'btn')}${btn('filter:all',T('All 339 candidates','全部 339 个候选基因'),'outline')}</div></div></div></section>`
}
function spotlight(n,k){
 let r=byN(n),a=r.cell[k];return btn('gene:'+n,`<span class="kicker">${code(r)}</span><h3>${n===64?T('A vessel marker?','血管壁标志物？'):n===72?T('A blood cell type?','某类血细胞？'):T('Shared across tissues?','两类组织共有？')}</h3>${twobars(a)}<p>${lead(n)}</p><span class="textlink">${T('View evidence','查看证据')}</span>`,'story')
}

function parts(){return [
 ['Zooid','个员',1154,391,1380,99,'M1154 391 L1360 99 H1370',0,0,[33,4],
 'Each golden animal is a zooid. Water enters through its oral siphon at the outer end of the star. After filtering, each zooid releases water through its atrial siphon into a shared space. Water leaves the star through one common cloacal opening at the center.',
 '每个金色的个体称为个员。海水从星形系统外围各个员的入水孔进入。过滤后，水经各个员的围鳃腔孔汇入共同的腔隙，最后从星形系统中央的共同出水孔排出。',
 'The turquoise rings mark individual oral siphons. The gold arrow points to the shared outlet.','蓝绿色圆圈标出各个员的入水孔，金色箭头指向中央的共同出水孔。',
 'Two genes had higher RNA detection in gill slit cells before adjusting for detection depth. Whether either contributes to feeding remains unknown.','未匹配测序深度时，鳃裂细胞中这两个基因的 RNA 检出率高于其他细胞。它们是否参与滤食尚不清楚。'],
 ['Bud','芽体',397,777,129,935,'M397 777 L196 935 H160',1,4,[16,103],
 'A primary bud grows on the side of a zooid and develops its own organs. A smaller secondary bud can already be growing on it.','初级芽体在成体侧面发育，逐渐形成自己的器官。其表面还可以长出更小的次级芽体。',
 'Look for the smaller bud growing on the primary bud.','观察初级芽体上的次级芽体。',
 'g10502 RNA appears often in both bud epidermis and vessel lining. This limits its value for distinguishing them.','芽体表皮和血管壁细胞中均常见 g10502 的 RNA，很难据此区分两种组织。'],
 ['Blood vessel','血管',1185,647,1330,851,'M1185 647 L1290 851 H1316',0,1,[64,137,285],
 'The two stars share a network of blood vessels that runs through the colony’s transparent covering, called the tunic. A layer of living cells forms the vessel wall.','两个星形系统共用分支状血管网。血管穿行于透明的被囊中，管壁由一层活细胞组成。',
 'Trace one branch toward the colony edge.','沿着血管分支一直看到群体边缘。',
 'In this atlas, g19960 RNA was more common in the vessel lining than in pooled bud epidermis. Some bud cells also showed a strong signal.','血管壁细胞的 g19960 RNA 检出率高于合并后的芽体表皮。有一群芽体细胞的检出率也很高。'],
 ['Blood cells','血细胞',864,657,1020,977,'M864 657 L978 977 H1003',0,2,[72,5,53],
 'Many different cells circulate through the vessels. Some collect where two colonies meet. Appearance alone rarely reveals which proteins a cell makes.','血管中有多种血细胞。有些会聚集在两个群体接触的地方。仅凭外观通常无法判断细胞合成了哪些蛋白质。',
 'The dots represent blood cells. See the electron micrograph for real examples.','小点代表血细胞。可对照电镜图观察真实细胞。',
 'g2811 and g16907 point to two different blood-cell groups. A third group is provisionally identified as morula cells.','g2811 和 g16907 分别指向两个不同的血细胞群。另有一群细胞被初步标注为桑椹细胞。'],
 ['Ampullae','壶腹',327,260,166,82,'M327 260 L225 82 H184',1,1,[64],
 'Ampullae are the closed, swollen ends of blood vessels. They lie inside the clear, jelly-like tunic at the colony margin. The tunic fills the spaces between the tips and continues just beyond them.','壶腹是群体边缘血管膨大的盲端，埋在透明的胶状被囊中。被囊填充壶腹之间的空隙，并一直延伸到壶腹顶端外侧。',
 'Follow the smooth outer edge of the tunic above the row of ampullae.','沿着这排壶腹向外看，可以看到被囊连续的外缘。',
 'The RNA data group vascular cells together. They cannot establish whether the g19960 protein occurs at the tips.','RNA 数据把血管细胞归为一类，无法判断壶腹顶端是否存在 g19960 蛋白。']
 ].map(([en,cn,x,y,l,t,path,right,photo,ids,s,z,a,b,c,d])=>({title:T(en,cn),x,y,l,t,path,right,photo,ids,text:T(s,z),look:T(a,b),note:T(c,d)}))}
function plate(){
 const pts=[[1307,174],[226,911],[1260,793],[941,875],[264,150]];
 return `<div class="plate"><img src="art/colony.svg" alt="${T('Two stars of zooids inside a single translucent tunic. Each star has peripheral water inlets and one shared outlet at its center. The tunic encloses the ampullae.','两个星形系统嵌在同一被囊中。每个系统的外围是各个员的入水孔，中央是共同出水孔。被囊包裹着边缘的壶腹。')}" width="1536" height="1024" fetchpriority="high"><svg class="leaders" viewBox="0 0 1536 1024" aria-hidden="true">${parts().map((a,i)=>`<path data-line="${i}" d="${a.path}"/>`).join('')}<circle cx="327" cy="260" r="23" stroke-width="3"/><circle cx="397" cy="777" r="26" stroke-width="3"/></svg>${parts().map((a,i)=>`<button class="pin" tabindex="-1" aria-hidden="true" data-act="part:${i}" aria-label="${a.title}" style="left:${pts[i][0]/15.36}%;top:${pts[i][1]/10.24}%"><i>${icon('add',16)}</i></button><button class="lab ${a.right?'rt':''}" style="left:${a.l/15.36}%;top:${a.t/10.24}%" data-act="part:${i}">${a.title}</button>`).join('')}</div>`
}
function structureDetail(i,a){
 const flow=i===0;
 if(!flow&&i!==4&&i!==1)return `<div class="closeup" style="background-position:${a.x/15.36}% ${a.y/10.24}%"></div>`;
 const light='#93ffef', warm='#ffcf80';
 function tag(x,y,w,label,color){
  return `<g transform="translate(${x} ${y})"><rect width="${w}" height="65" rx="15" fill="#041b20" fill-opacity=".97" stroke="${color}" stroke-width="2"/><text x="${w/2}" y="44" font-size="35" font-weight="700" font-family="DM, system-ui, sans-serif" fill="${color}" text-anchor="middle">${label}</text></g>`
 }
 function line(d,color){
  return `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${d}" stroke="#002022" stroke-opacity=".85" stroke-width="10"/><path d="${d}" stroke="${color}" stroke-width="5"/></g>`
 }
 let rings=[[515,351],[711,483],[694,718],[482,822],[286,690],[303,455]];
 const body=flow?
 `${rings.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="32" stroke="#032222" stroke-width="8" fill="none"/><circle cx="${x}" cy="${y}" r="32" stroke="${light}" stroke-width="5" fill="none"/>`).join('')}
 ${line('M490 333 L405 254 H303',light)}
 ${tag(118,221,195,T('Water in','海水进入'),light)}
 ${line('M499 586 L624 638 H698 M501 611 L499 586 L523 579',warm)}
 ${tag(666,606,213,T('Water out','海水排出'),warm)}` :

 `${line('M327 260 L270 153 H208',light)}${tag(145,120,92,'am',light)}
 ${line('M382 402 L284 360 H190','#ffb4b5')}${tag(130,330,81,'pb','#ffb4b5')}
 ${line('M397 367 L448 287 H513',warm)}${tag(493,257,77,'sb',warm)}`;
 return `<svg class="detail-plate" viewBox="${flow?'90 184 815 745':'95 88 509 388'}" role="img" aria-label="${flow?T('Six outer inlets surround one shared central outlet.','六个入水孔环绕中央的共同出水孔。'):T('The secondary bud grows on the primary bud beside an adult. Ampullae line the colony margin.','次级芽体长在初级芽体上，壶腹在群体边缘成排分布。')}"><image href="art/colony.svg" width="1536" height="1024"/>${body}</svg>`
}

function evidenceTag(k){
 const label={pub:T('Published anatomy','文献中的解剖结构'),obs:T('Atlas reanalysis','图谱再分析'),idea:T('Hypothesis','待验证的假设'),limit:T('Limitations & alternatives','局限与其他解释'),fig:T('Published figure','论文原图'),diagram:T('Atlas drawing','图谱示意图')};
 return `<span class="source-label ${k}">${label[k]}</span>`
}
function field(i){
 const a=parts()[i];guided=i;
 const pair=i===1||i===4;
 const tabs=`<div class="tabs">${parts().map((p,n)=>btn('part:'+n,p.title,i===n?'chosen':'')).join('')}</div>`;
 const legend=[
 ['pb',T('Primary bud','初级芽体'),T('Grows on the side of an adult.','长在成体侧面。')],
 ['sb',T('Secondary bud','次级芽体'),T('Grows on the primary bud.','长在初级芽体上。')],
 ['am',T('Ampulla','壶腹'),T('Forms the closed end of a blood vessel inside the tunic.','被囊内血管的膨大盲端。')]
 ];
 const comparison=`<h2>${T('Bud or ampulla?','芽体还是壶腹？')}</h2>
 <p>${T('Follow the connection. A bud grows on the side of an adult or another bud. An ampulla ends a blood vessel just inside the colony edge.','顺着连接处看。两代芽体和成体相连，边缘的一排壶腹则连着血管。')}</p>
 <div class="platepair"><figure>${evidenceTag('diagram')}${structureDetail(i,a)}<figcaption>${T('Schematic of the colony margin. Color, size and spacing are illustrative.','群体边缘示意图。颜色、大小和间距仅用于说明。')}</figcaption></figure>
 <figure>${evidenceTag('fig')}<button class="refcrop" data-act="photo:4" aria-label="${T('Open the full published figure','打开完整论文图版')}"><img src="art/buki-fission-2022.webp" alt="${T('Published labels for primary bud, secondary bud and ampulla.','原图标注的初级芽体、次级芽体和壶腹。')}">${icon('zoom')}</button>
 <figcaption>${T('Detail of panel a, photograph with drawings.','图 a 局部，照片上叠加了解剖示意。')} ${credit(4)}</figcaption></figure></div>
 <div class="anatomy-key">${legend.map(([ab,name,what])=>`<div><strong><b>${ab}</b> ${name}</strong>${what}</div>`).join('')}</div>`;
 const anatomy=`<div>${evidenceTag('pub')}<h3>${a.title}</h3><p>${a.text}</p><div class="note">${credit(a.photo)}</div></div>`;
 const notes=`<div>${evidenceTag('obs')}<p>${a.note}</p><p class="note">${T('Single-cell data','单细胞数据')} · ${cellAtlasSource()}</p><div class="stack">${a.ids.map(id=>bar(id)).join('')}</div></div>`;
 const detail=`<div>${evidenceTag('diagram')}${structureDetail(i,a)}<p class="note">${a.look}</p>${btn('photo:'+a.photo,icon('scope')+T('See published figure','查看论文原图'),'outline')}</div>`;
 const content=pair?comparison+`<div class="partgrid">${anatomy}${notes}</div>`:`<div class="partgrid">${detail}<div>${anatomy}<div class="after-note">${notes}</div></div></div>`;
 pop('part:'+i,T('Colony anatomy','群体解剖'),tabs+content+`<div class="bar end">${i===4?go('contact',T('Explore colony contact','了解群体接触'),'btn'):btn('part:'+(i+1),T('Next · ','下一处 · ')+parts()[i+1].title)}</div>`,'wide')
}

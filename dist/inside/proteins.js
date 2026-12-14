let saved=new Set();
try{saved=new Set(JSON.parse(localStorage.getItem('botryllus-pins')||'[]'))}catch{}
const cellNames=()=>[T('Vessel lining','血管壁'),T('Putative morula cells','推定的桑椹细胞'),T('Hemocyte group 21','血细胞第 21 簇'),T('Hemocyte group 34','血细胞第 34 簇')];
function twobars(a){
 return `<div class="plot">${[cellNames()[[11,16,21,34].indexOf(a[4])],a[4]===11?T('Bud epidermis','芽体表皮'):T('Other hemocytes','其他血细胞')].map((s,i)=>`<div class="pct"><span>${s}</span><b>${a[i].toFixed(1)}%</b><div><i style="width:${a[i]}%"></i></div></div>`).join('')}</div>`
}
function lead(n){return ({
 64:T('One bud group also reached 65.5%. The protein’s location is still unknown.','一群芽体细胞的检出率也达到 65.5%。蛋白质的位置仍不清楚。'),
 72:T('RNA is more common in hemocyte group 34 than in other blood cells. Its function is unknown.','RNA 在第 34 簇血细胞中更常见。功能尚不清楚。'),
 5:T('The RNA pattern points to group 21. Enzyme activity and a role in rejection remain untested.','RNA 分布指向第 21 簇。酶活性及其是否参与排斥仍待验证。'),
 16:T('One bud group had higher RNA detection than the matched vessel cells.','单看其中一群芽体细胞，其 RNA 检出率高于匹配的血管壁细胞。'),
 53:T('RNA is common in putative morula cells, but it also occurs in other hemocytes.','推定的桑椹细胞中常见其 RNA，其他血细胞中也有检出。'),
 137:T('A vessel lining candidate. Its RNA fell after injury in a separate study. Only two test colonies passed the DIA rule.','血管壁候选基因。在另一项研究中，其 RNA 在损伤后减少。只有两个检验群体通过 DIA 筛查。'),
 285:T('The name comes from a similar protein. Here the RNA stands out in vessel lining cells.','名称源自相似蛋白。在这里，RNA 在血管壁细胞中较为突出。'),
 109:T('A peptide crosses the boundary of two older protein alignments. This supports the revised sequence.','一条肽段跨越旧版两个蛋白质比对区间的交界，为修订后的序列提供支持。')
})[n]}
const methodLabel=b=>({'Domains only':'仅结构域','RefSeq prediction':'RefSeq 预测','Swiss-Prot family':'Swiss-Prot 家族','Unresolved':'功能未定','eggNOG lead only':'仅有 eggNOG 线索'}[b]||b);
const namesZH=['早期鳃区与围鳃区','吞噬细胞','芽体鳃区与围鳃区','减数分裂前生殖细胞','芽体表皮','血细胞','tgf-b_f 阳性','早期体肌','血细胞','鳃裂','晚期体肌','血管壁','内柱邻近细胞','tgf-b_f 阳性','tgf-b_f 阳性','内柱','推定的桑椹细胞','神经元','消化道','血细胞','晚期芽体围鳃区与芽柄','','','','心脏','','','','','','','水管表皮','芽体表皮','','','BHF 阳性'];
function topLabel(r){return zh?(namesZH[+r.top_cluster]||'血细胞'):(r.top_label==='hemocytes'?'Hemocytes':r.top_label.replace(/^./,s=>s.toUpperCase()).replace('peribanchial','peribranchial'))}
let shown=[],page=0;
function getList(){
 const q=(filter.q||'').toLowerCase().trim().split(/\s+/);
 const v=filter.pick||'all', sort=filter.sort||'guide';
 let res=records.filter(r=>{
 const search=[r.id,r.name,r.cn,r.domains,r.refseq,r.transcript,r.top_label,topLabel(r),namesZH[+r.top_cluster]||'血细胞',+r.top_cluster===11?'vessel lining':r.top_label==='hemocytes'?'blood cells':'',r.pf.flatMap(hit=>hit.slice(2)).join(' '),r.seq].join(' ').toLowerCase()
 return q.every(s=>search.includes(s))&&({all:true,pass:+r.DIA_34>=2,ten:+r.DIA_34>=10,dda:!!r.DDA_A,none:!r.DDA_A,keep:saved.has(r.n),review:!!reading(r.n),vess:+r.top_cluster===11,bud:['4','32'].includes(r.top_cluster),blood:r.top_label==='hemocytes'||+r.top_cluster===16,inj:!!r.inj}[v])
 });
 const priorities=[64,72,16,5,53,137,109,285,33,4,103],pr=r=>priorities.indexOf(r.n)<0?r.n+50:priorities.indexOf(r.n);
 const val=r=>sort==='guide'?-pr(r):sort==='rank'?-r.n:sort==='dia'?(r.DIA_34===''?-1:+r.DIA_34):sort==='dda'?+r.DDA_pair_8:sort==='size'?r.seq.length:r.cell[+sort][0]-r.cell[+sort][1];
 return res.sort((a,b)=>val(b)-val(a)||a.n-b.n)
}
function pickOpt(opts,k){return Object.entries(opts).map(([v,s])=>`<option value="${v}" ${filter[k]===v?'selected':''}>${s}</option>`).join('')}
function browse(){
 return `<section class="wrap chapter page searchpage">
 <div class="eyebrow">${T('Protein explorer · Atlas reanalysis','蛋白质检索 · 图谱再分析')}</div>
 <div class="bar spreadBar"><h1>${T('339 candidate proteins','339 个候选蛋白')}</h1>${btn('method',icon('book')+T('Read the methods','查看分析方法'),'plain')}</div>${proteomicsCredit()}
 <p class="prose">${T('The atlas identified these candidates by searching published spectra against the 2025 reference. Select a gene to see its predicted domains, peptides and RNA patterns. Bookmarks stay on this device.','本图谱将公开质谱数据与 2025 版参考库比对，筛选出这些候选蛋白。选择基因可查看预测结构域、肽段和 RNA 分布。书签保存在本设备上。')}</p>
 <div class="filters"><label class="inputwrap">${icon('lens')}<input type="search" autocapitalize="off" id="query" value="${safe(filter.q)}" placeholder="${T('Gene, name, domain or peptide','基因、注释、结构域或肽段')}" aria-label="${T('Search','搜索')}"></label>
 <select id="pick" aria-label="${T('Show','筛选')}">${pickOpt({all:T('All candidates','所有候选'),keep:T('Bookmarks','收藏'),review:T('Featured genes','重点基因'),pass:T('DIA in 2+ colonies','DIA ≥ 2 个群体'),ten:T('DIA in 10+ colonies','DIA ≥ 10 个群体'),dda:T('Repeated DDA pair','DDA 重复检出肽对'),none:T('No fixed DDA pair','无固定 DDA 肽对'),vess:T('RNA peak · vessel lining','RNA 差异最大 · 血管壁'),blood:T('RNA peak · blood cells','RNA 差异最大 · 血细胞'),bud:T('RNA peak · bud epidermis','RNA 差异最大 · 芽体表皮'),inj:T('Injury RNA match','有损伤 RNA 匹配')},'pick')}</select>
 <select id="sort" aria-label="${T('Sort','排序')}">${[['guide',T('Featured first','重点优先')],['rank',T('Original T15 order','T15 原始顺序')],['dia',T('Most DIA colonies','DIA 群体数')],['dda',T('Most DDA colonies','DDA 群体数')],['size',T('Longest protein','蛋白长度')],...cellNames().map((v,i)=>[String(i),T('RNA gap · ','RNA 差值 · ')+v])].map(([k,s])=>`<option value="${k}" ${filter.sort===k?'selected':''}>${s}</option>`).join('')}</select></div>
 <div class="bar spreadBar"><div id="resultcount" role="status"></div><div class="bar smallgap">${btn('reset',T('Reset','重置'),'plain')}${btn('tsv',icon('save',17)+'TSV','outline compact')}${btn('fasta',icon('save',17)+'FASTA','outline compact')}</div></div>
 <div id="listing"></div>
 <details class="explain"><summary>${T('What do these columns mean?','如何理解各列？')}</summary>
 <p>${T('DDA counts additional discovery runs with the same pair of peptide regions. DIA counts other colonies where both fragment signals passed the exploratory screen. A dash means no single pair qualified for this comparison. A zero means no colony passed. Neither establishes absence.','DDA 为额外重复检出同一肽对的群体数。DIA 为两条肽段的碎片信号同时通过探索性筛查的其他群体数。横线表示没有符合条件的肽对，零表示没有群体通过筛查。两者均不能证明不存在。')}</p>
 <p>${T('The RNA column shows the atlas cluster with the largest difference in detection versus all remaining cells. It can still be a small difference. RNA gap sorting uses matched comparisons with related cells.','RNA 列表示与其余所有细胞相比，检出率差异最大的细胞簇。该差异可能很小。按 RNA 差值排序则采用与相关细胞匹配后的数据。')}</p></details></section>`
}
function pinButton(n){let f=saved.has(n),l=T(f?'Remove bookmark':'Bookmark',f?'取消收藏':'收藏');return `<button data-act="pin:${n}" aria-label="${l} ${code(byN(n))}" aria-pressed="${f}" title="${l}" class="pinbtn ${f?'pinned':''}">${icon('pin')}</button>`}
function showList(){
 shown=getList();const l=shown.length, max=Math.max(1,Math.ceil(l/15));page=Math.min(Math.max(0,page),max-1);
 $('#resultcount').textContent=zh?`共 ${l} 个候选 · 收藏 ${saved.size} 个`:`${l} ${l===1?'candidate':'candidates'} · ${saved.size} saved`;
 $('#listing').innerHTML=l?`<div class="tbl"><div class="line heading"><span>${T('Gene model','基因模型')}</span><span>${T('Predicted protein','预测蛋白质')}</span><span>${T('Top RNA cluster','RNA 差异最大的细胞簇')}</span><span>DDA / 8</span><span>DIA / 34</span></div>
 ${shown.slice(page*15,page*15+15).map(r=>`<div class="item"><button class="line" data-act="gene:${r.n}"><strong>${code(r)}<small>${r.id.split('.')[1]}</small></strong><span>${safe(nm(r))}</span><span>${safe(topLabel(r))} · ${zh?'第 '+r.top_cluster+' 簇':'cluster '+r.top_cluster}</span><span><i>DDA </i>${r.DDA_pair_8||'—'}</span><span class="heat" style="--fill:${r.DIA_34/34*100}%"><i>DIA </i>${r.DIA_34||'—'}</span></button>${pinButton(r.n)}</div>`).join('')}</div>
 <div class="bar pages">${btn('prev',T('Previous','上一页'),'outline compact')}<span>${page+1} / ${max}</span>${btn('next',T('Next','下一页'),'outline compact')}</div>`:`<div class="empty">${T('No matches. Try another filter or a shorter sequence.','没有匹配结果，请更换筛选条件或缩短序列。')}</div>`;
 for(let k of ['tsv','fasta'])$('button[data-act="'+k+'"]').disabled=!l;
 if(l){$('[data-act="prev"]').disabled=!page;$('[data-act="next"]').disabled=page===max-1}
}
function fasta(rs){return rs.map(r=>'>'+r.transcript+' '+r.name+'\n'+r.seq.match(/.{1,70}/g).join('\n')).join('\n')+'\n'}
function exportTSV(){let cols=['id','transcript','name','cn','basis','refseq','domains','DDA_A','DDA_B','DDA_ids','DDA_pair_8','DIA_34','DIA_34_colonies','DIA_T15_peptides','DIA_T15','top_ties','tie_min','tie_max','top_label','top_cluster'];let data=[cols.concat([11,16,21,34].flatMap(n=>['cluster_'+n+'_matched_pct','cluster_'+n+'_other_pct']),[4,32].flatMap(n=>['vessel_vs_bud_'+n+'_pct','bud_'+n+'_pct','vessel_higher_n_'+n,'eligible_n_'+n])),...shown.map(r=>cols.map(k=>r[k]).concat(r.cell.flatMap(a=>a.slice(0,2)),r.sub.flat()))];dl('Botryllus_candidates.tsv','\ufeff'+data.map(row=>row.join('\t')).join('\n')+'\n','text/tab-separated-values')}
function domains(r){
 let colors=['#147971','#ba6a35','#607dac','#8f709a','#8b9547','#49768a'],keys=[...new Set(r.pf.map(d=>d[2]))];
 function stripe(a,b,c,title){return `<span title="${safe(title)}" style="left:${(a-1)*100/r.seq.length}%;width:${(b-a+1)*100/r.seq.length}%;background:${c}"></span>`}
 return `<div class="axis"><small>1</small><small>${r.seq.length} aa</small></div><div class="track">${r.pf.map(([a,b,v])=>stripe(a,b,colors[keys.indexOf(v)%6],v+' '+a+'–'+b)).join('')}</div><div class="track pep">${r.pep.map(([a,b,p])=>stripe(a,b,r.DDA_A===p||r.DDA_B===p?'#c55122':'#829a9d',p+' '+a+'–'+b)).join('')}</div><p class="note">${T('Top · Pfam domains. Below · T15 peptides. Orange marks the selected pair.','上方为 Pfam 结构域，下方为 T15 肽段。橙色表示选中的肽对。')}</p>
 <div class="keys">${keys.map((k,i)=>`<span><i style="background:${colors[i%6]}"></i>${k}</span>`).join('')||T('No assigned domain','暂无结构域注释')}</div>
 ${r.pf.length?`<details><summary>${T('Domain positions','结构域位置')} · ${r.pf.length}</summary>${r.pf.map(([a,b,v,ac])=>`<div class="pairrow"><span>${external('https://www.ebi.ac.uk/interpro/entry/pfam/'+ac+'/',v+' · '+ac)}</span><span>${a}–${b}</span></div>`).join('')}</details>`:''}
 <details><summary>${T('All selected T15 regions','全部入选的 T15 肽段')} · ${r.pep.length}</summary>${r.pep.map(([a,b,p])=>`<div class="pairrow"><code>${p}</code><span>${a}–${b}</span></div>`).join('')}</details>`
}
function pairText(r){return !r.DDA_A?T('No single peptide pair recurred in two of the other eight DDA samples. The fixed-pair DIA comparison is unassessed.','其余 8 个 DDA 群体中，没有一对肽段在至少两个群体中共同出现。未进行固定肽对的 DIA 对比。'):`<p>${T('These two regions recurred together in','这两个区域共同出现在')} <strong>${r.DDA_pair_8}/8</strong> ${T('other DDA colonies. Both fragment signals passed the screen in','个其他 DDA 群体中。两个碎片信号共同通过筛查的有')} <strong>${r.DIA_34}/34</strong> ${T('additional DIA colonies.','个额外 DIA 群体。')}</p>
 <div class="peps">${[r.DDA_A,r.DDA_B].map(p=>`<div class="pairrow"><code>${p}</code>${btn('peptide:'+p,icon('copy',16)+T('Copy','复制'),'plain')}</div>`).join('')}</div>
 <div class="tiles">${holdouts.map(s=>`<span class="${r.DIA_34_colonies.split(',').includes(s)?'hit':''}">${s}${r.DIA_34_colonies.split(',').includes(s)?' ✓':''}</span>`).join('')}</div>
 <p class="note">${T('✓ Both signals passed. Gray means the pair did not meet the screen threshold. C and W are laboratory and field colonies from Santa Barbara. T are field colonies from Washington.','✓ 表示两条信号均通过，灰色表示未达到筛查标准。C 和 W 分别来自圣巴巴拉的实验室和野外群体，T 来自华盛顿州野外群体。')}</p>
 <details><summary>${T('DDA colonies and alternative checks','DDA 群体及其他核查')}</summary><p>DDA · ${r.DDA_ids.replaceAll(',',', ')}</p>${+r.top_ties>1?`<p>${T('Tied DDA pairs','DDA 并列肽对')} · ${r.top_ties}. ${T('DIA range','DIA 范围')} · ${r.tie_min}–${r.tie_max} / 34. ${T('Non-nested pairs took priority. Alphabetical order resolved remaining ties.','优先选择非嵌套肽对，再按字母排序。')}</p>`:''}
 <p>${T('Other records containing both exact sequences','包含两条完全相同肽段的其他记录')}</p>
 <p class="note">RefSeq · ${r.match[0].split(',').join(', ')||T('No pair found','未找到肽对')}<br>GSE193805 · ${r.match[1].split(',').join(', ')||T('No pair found','未找到肽对')}</p>
 ${r.conserved_A?`<p>${T('A separate conserved peptide pair in the older Skyline data','旧版 Skyline 数据中另一对保守肽段')} · <code>${r.conserved_A}</code> / <code>${r.conserved_B}</code>. ${T('All four signals together','四条信号共同检出')} · ${r.both_types_same_colonies_34}/34.</p>`:''}</details>`}
function gene(n){
 const r=byN(n);if(!r)return;
 pop('gene:'+n,T('Protein evidence','蛋白质证据'),`<div class="bar spreadBar"><span class="kicker">${r.id}</span>${pinButton(n)}</div><h2>${safe(nm(r))}</h2>
 <p class="note">${zh?safe(r.name)+' · ':''}${zh?methodLabel(r.basis):r.basis} · ${r.transcript} · ${r.seq.length} aa</p>${interpretation(r)}
 <h3>${T('Where was RNA detected?','哪些细胞中检出了 RNA？')}</h3>
 <p class="note">${T('The bars show RNA detection rates calculated after matching cells by detection depth. The protein itself may be elsewhere.','下图根据单细胞数据匹配检出深度后计算 RNA 检出率，不能确定蛋白质位置。')} ${cellAtlasSource()}</p>
 <div class="plots">${r.cell.map(a=>`<div>${twobars(a)}<small>${T('Higher in','前者检出率较高的样本数')} ${a[2]}/${a[3]} ${T('samples','')}</small></div>`).join('')}</div>
 ${subgroup(r)}
 <h3>${T('Do both peptides reappear?','两条肽段能否重复检出？')}</h3>${proteomicsCredit()}${pairText(r)}${discoveryCheck(r)}
 <h3>${T('Protein sequence and domains','蛋白质序列与结构域')}</h3>${domains(r)}
 <details><summary>${T('Amino acid sequence','氨基酸序列')}</summary><code class="seq">${r.seq}</code></details>
 <div class="bar smallgap">${btn('copy:'+n,icon('copy',16)+T('Copy FASTA','复制 FASTA'),'outline compact')}${btn('download:'+n,icon('save',16)+'FASTA','outline compact')}${btn('align:'+n,T('Find similar proteins','寻找相似蛋白'),'outline compact')}</div>
 ${r.inj?`<details><summary>${T('RNA after injury','损伤后 RNA 变化')}</summary><p>${T('RNA change relative to immediately after surgery. This comparison did not involve colony contact.','与术后即刻相比的 RNA 变化。此实验未涉及群体接触。')} ${injurySource()} · ${external('https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE193805','GSE193805')}</p><p><code>${r.inj[0]}</code></p><table><tr><th>${T('Time','时间')}</th><th>log₂ FC</th><th>${T('Adjusted P','校正 P 值')}</th></tr>${r.inj.slice(1).map(([fc,p],i)=>`<tr><td>${[6,18,24][i]} h</td><td>${fc.toFixed(2)}</td><td>${p.toPrecision(3)}</td></tr>`).join('')}</table></details>`:''}
 <p class="note">${T('Exploratory evidence. Protein location and any role in fusion remain unconfirmed.','探索性证据。蛋白质定位和在融合中的作用尚未证实。')}</p><div class="bar">${btn('method',T('Methods & sources','方法与来源'),'plain')}${r.refseq?external('https://www.ncbi.nlm.nih.gov/protein/'+r.refseq,T('RefSeq comparison','RefSeq 对照')+' · '+r.refseq):''}</div>`)
}

function reading(n){
 return ({
 64:[
 T('After matching, RNA detection averaged 91.5% in vessel lining cells and 37.3% in pooled bud epidermal cells. Detection was higher in vessel lining cells in all eight single-cell samples.','RNA 在血管壁细胞中的检出率为 91.5%，合并芽体表皮为 37.3%。8 个图谱样本中均是血管壁更高。'),
 T('g19960 could help identify cells lining the vessels.','g19960 有可能帮助辨认血管壁细胞。'),
 T('One bud group also reached 65.5%. Both tissues may share an epithelial feature. In T15, neither peptide cleared the separate DIA screen. The data do not establish that the protein occurs at ampulla tips or contributes to fusion.','一群芽体表皮细胞的检出率也达到 65.5%，可能反映两类上皮共有的特征。T15 的另一轮 DIA 筛查中两条肽段均未达标。现有证据无法把蛋白定位到壶腹顶端，也无法说明它参与融合。')],
 72:[
 T('Group 34 had 74.6% RNA detection versus 5.5% in other blood cells. The difference held in all eight atlas samples.','第 34 簇血细胞的 RNA 检出率为 74.6%，其余血细胞为 5.5%。8 个样本中均有这一趋势。'),
 T('g2811 could help distinguish this blood cell population.','g2811 或可用于辨认这群血细胞。'),
 T('A temporary cell state could produce the same pattern. The cluster label alone reveals little about protein function.','暂时的细胞状态也可能造成这种分布。仅凭聚类标签无法推断蛋白功能。')],
 5:[
 T('RNA detection was 60.7% in blood cell group 21 and 1.5% in other blood cells. The predicted protein contains a tyrosinase domain.','第 21 簇血细胞的 RNA 检出率为 60.7%，其余血细胞为 1.5%。预测蛋白含有酪氨酸酶结构域。'),
 T('g16907 may mark group 21 cells with a role in pigment chemistry.','g16907 可能标记一群与色素代谢有关的第 21 簇细胞。'),
 T('The gene could simply mark group identity. No enzyme activity or response to rejection was measured. Ten equally frequent DDA pairs yielded very different DIA counts, from 2 to 31 of 34.','它也可能仅反映细胞身份。实验没有测量酶活性或排斥反应。10 对 DDA 共现次数相同的肽段在 34 个 DIA 群体中分别有 2 到 31 个通过，差异很大。')],
 16:[
 T('All three tied peptide pairs passed in 34 of 34 DIA colonies. RNA detection was high in both the vessel lining (93.1%) and pooled bud epidermis (87.3%).','3 对并列肽段均在全部 34 个 DIA 群体中通过。血管壁与合并芽体表皮的 RNA 检出率都很高，分别为 93.1% 和 87.3%。'),
 T('g10502 may reflect a feature shared by both epithelia.','g10502 可能反映两类上皮共有的特征。'),
 T('The direction reversed in all five samples eligible for group 32. Bud cells reached 98.1% versus 87.9% in matched vessel cells. Pooling hides this difference. It is a poor choice for distinguishing the tissues.','单看第 32 簇，5 个合格样本中的趋势全部反转。芽体细胞的检出率为 98.1%，匹配的血管壁细胞为 87.9%。合并后这个差异被掩盖了，用它区分两类组织并不可靠。')],
 53:[
 T('RNA detection reached 95.5% in putative morula cells and 50.5% in other blood cells.','推定的桑椹细胞中，RNA 检出率为 95.5%，其他血细胞为 50.5%。'),
 T('g21450 could help characterize the putative morula cell group.','g21450 可能有助于描述这群推定的桑椹细胞。'),
 T('Around half of the other blood cells also contained its RNA. A shared blood cell state could explain the pattern, and the cell identity remains provisional.','其他血细胞中也有约一半检出了 RNA。这可能反映多类血细胞共有的状态，且该簇细胞身份仍待确认。')],
 137:[
 T('Vessel lining cells had higher RNA detection than pooled bud cells. In a separate study, a matching transcript declined 18 hours after surgery relative to the immediate postoperative sample.','血管壁细胞的 RNA 检出率高于合并芽体表皮。另一项研究中，匹配的转录本在术后 18 小时低于术后即刻。'),
 T('g11604 may change as the vascular tissue recovers from injury.','g11604 的表达可能随血管组织的损伤恢复而改变。'),
 T('Surgery changes the mixture of tissues sampled. Only W4 and W11 passed the DIA rule, both from the same field group. Neither experiment tested a colony encounter.','手术也会改变取样组织的组成。仅同一野外组的 W4 和 W11 达到 DIA 标准，刚好过线。两项实验均未测试群体接触。')],
 285:[
 T('Vessel lining cells had 66.0% RNA detection versus 32.5% in pooled bud epidermis. Only two peptide regions qualified in T15, and that pair recurred in two other DDA colonies.','血管壁和合并芽体表皮的 RNA 检出率分别为 66.0% 和 32.5%。T15 仅有两个肽段区域符合条件，这对肽段在另外两个 DDA 群体中重复出现。'),
 T('The vessel lining is one place to look for g17639 protein.','血管壁是值得优先寻找 g17639 蛋白的位置之一。'),
 T('The name “neuronal pentraxin-1-like” comes from sequence similarity. The protein could also occur in other tissues. Neither neuronal identity nor a specific site is established.','名称中的“神经元正五聚蛋白 1 样”来自序列相似性。其他组织也可能有这种蛋白，无法据此确定神经元身份或特定位置。')],
 109:[
 T('A peptide at residues 210–229 crosses residue 224, where two older alignments meet. A RefSeq model and a translated RNA sequence also contain the four mapped peptides.','第 210–229 位的肽段跨过旧版两段比对相接的第 224 位。一个 RefSeq 模型和一个转录本翻译序列也包含这四条肽段。'),
 T('The newer model may correctly join two previously separated protein segments.','新模型可能正确连接了旧版分开的两段蛋白质序列。'),
 T('One splice form could account for this peptide. It supports continuity in this region, leaving the rest of the full-length protein and other isoforms unresolved.','一种剪接形式就可能产生这条肽段。证据支持该区域连续，全长蛋白及其他异构体仍待核实。')],
 33:[
 T('Before depth matching, 3.4% of gill slit cells and 0.16% of all other cells had detectable RNA.','未匹配测序深度时，鳃裂细胞的 RNA 检出率为 3.4%，其余细胞为 0.16%。'),
 T('g18747 may occur in a small subset of gill slit cells.','g18747 可能出现在少数鳃裂细胞中。'),
 T('Few cells had a signal. Differences in detection depth could drive the contrast. The two tied pairs passed in 11 and 28 DIA colonies. A role in filtering water remains untested.','检出信号的细胞很少，测序深度差异也可能造成这种反差。两对并列肽段分别在 11 和 28 个 DIA 群体中通过。尚未检验其是否参与滤水。')],
 4:[
 T('Before depth matching, RNA was detected in 98.7% of gill slit cells and 82.9% of other cells.','未匹配测序深度时，鳃裂细胞和其他细胞的 RNA 检出率分别为 98.7% 和 82.9%。'),
 T('The predicted enzyme could contribute to energy metabolism in the gill.','这种预测酶可能参与鳃部能量代谢。'),
 T('The RNA is widespread. General cellular metabolism could explain the pattern, and sequence similarity alone cannot establish a feeding function.','其 RNA 分布广泛，基础代谢就可能解释这一现象。仅凭序列相似性无法确定它是否参与滤食。')],
 103:[
 T('RNA detection was almost equal in the vessel lining (74.8%) and pooled bud epidermis (74.5%).','血管壁与合并芽体表皮的 RNA 检出率接近，分别为 74.8% 和 74.5%。'),
 T('g12611 may be shared across these epithelia.','两类上皮可能都表达 g12611。'),
 T('Comparing bud group 32 alone gave 74.5% in buds and 56.2% in matched vessel cells. The mix of bud cells changes the comparison.','单看第 32 簇时，芽体中为 74.5%，匹配的血管壁细胞为 56.2%。芽体细胞组成会影响比较结果。')]
 })[n]
}
function interpretation(r){
 const read=reading(r.n);
 return read?`<div class="interpret">${read.map((s,i)=>`<section>${evidenceTag(['obs','idea','limit'][i])}<p>${s}</p></section>`).join('')}</div>`:`<div class="caution">${evidenceTag('obs')}<p>${T('These comparisons describe RNA detection and peptide evidence. The biological role remains unknown.','下方数据描述 RNA 检出率和肽段证据。尚未据此确定生物学功能。')}</p></div>`
}


function subgroup(r){
 return `<details class="subgroup" ${[16,64,103].includes(r.n)?'open':''}><summary>${T('Do the two bud groups tell the same story?','分开看两群芽体细胞，结果还一样吗？')}</summary>
 <p class="note">${T('Each row compares vascular cells with a different set of bud cells. Matching the groups changes the vessel percentage. The RNA samples come from a single genotype.','每一行都将血管壁细胞与不同范围的芽体表皮细胞重新匹配，因此血管壁的检出率也会改变。RNA 样本来自同一基因型。')}</p>
 <table><thead><tr><th>${T('Bud cells','芽体分组')}</th><th>${T('Vessel','血管壁')}</th><th>${T('Bud','芽体')}</th><th>${T('Vessel higher','血管壁较高')}</th></tr></thead>
 <tbody>${[r.cell[0],...r.sub].map(([v,b,h,s],i)=>`<tr><th scope="row">${[T('Pooled','合并'),T('Group 4','第 4 簇'),T('Group 32','第 32 簇')][i]}</th><td>${v.toFixed(1)}%</td><td>${b.toFixed(1)}%</td><td>${h}/${s}</td></tr>`).join('')}</tbody></table>
 <p class="note">${T('Last column counts samples with higher detection in the vessel lining out of all eligible samples. Only five had enough comparable cells for group 32.','末列为血管壁检出率较高的样本数与合格样本总数之比。只有 5 个样本有足够的第 32 簇细胞可供比较。')}</p></details>`
}
function discoveryCheck(r){
 if(!r.DDA_A)return '';
 return `<div class="recheck">${evidenceTag('obs')}<p><b>${T('T15 cross-check','T15 交叉核查')} · ${r.DIA_T15_peptides}/2</b> ${T('peptides passed in the discovery colony’s separate DIA measurement. This check was outside the 34-colony screen. Falling below threshold cannot establish absence.','条肽段在发现群体的另一份 DIA 数据中达标。该项核查单独列出，不计入 34 个群体的筛查。未达标不能证明不存在。')}</p>
 ${+r.top_ties>1?`<p><b>${T('Pair choice','肽对选择')} · </b>${zh?`有 ${r.top_ties} 对肽段在 DDA 中并列第一。不同肽对在 34 个 DIA 群体中的达标数${+r.tie_min===+r.tie_max?'均为 '+r.tie_min:'为 '+r.tie_min+' 至 '+r.tie_max}。`:`${r.top_ties} pairs tied for most DDA colonies. ${+r.tie_min===+r.tie_max?'All passed in '+r.tie_min:'Depending on the pair, counts ranged from '+r.tie_min+' to '+r.tie_max} of 34 DIA colonies.`}</p>`:''}</div>`
}

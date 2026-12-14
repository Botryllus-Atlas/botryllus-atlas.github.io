function comp(){
 const selected=runs.find(r=>r.sample===runid);
 let rows=[[T('Distinct peptides','不同肽段'),42149,56113,'peptides'],[T('Spectrum matches','匹配谱图'),236430,309801,'psms'],[T('Protein groups','蛋白质组群'),7310,6515,'groups']];
 const stats=rows.map(([s,u,v,k])=>{
 const a=selected?+selected[k+'_2013']:u,b=selected?+selected[k+'_2025']:v,m=Math.max(a,b);
 return `<div class="stat"><div class="spreadBar bar"><h4>${s}</h4><strong>${b>a?'+':''}${((b/a-1)*100).toFixed(1)}%</strong></div>${[a,b].map((v,i)=>`<div class="comparison"><span>${2013+12*i}</span><div><i style="width:${v/m*100}%"></i></div><b>${v.toLocaleString('en-US')}</b></div>`).join('')}</div>`
 }).join('');
 const hits=selected?+selected.scans_shared:211731,agree=selected?+selected.same_scan_sequence:204351;
 return `<section class="wrap chapter page"><div class="eyebrow">${T('Atlas reanalysis · 2013 vs 2025','图谱再分析 · 2013 版与 2025 版')}</div><h1>${T('The same spectra, a new reference','同一批质谱，换一个参考库')}</h1>${proteomicsCredit()}
 <p class="prose">${T('The atlas reanalyzed published spectra from nine colonies using the same search settings for both protein references. The 2025 reference yielded about a third more distinct peptides and fewer protein groups.','本图谱对已发表的 9 个群体的质谱数据进行再分析，用相同的检索参数分别比对两个版本的预测蛋白质序列库。新版检出的不同肽段多了约三分之一，推断的蛋白质组群却更少。')}</p>
 <div class="bar"><label for="runid">${T('Compare','比较范围')}</label><select id="runid"><option value="all">${T('All nine DDA colonies','全部 9 个 DDA 群体')}</option>${runs.map(r=>`<option ${r.sample===runid?'selected':''}>${r.sample}</option>`).join('')}</select>${btn('runs',icon('save',17)+T('Colony table','群体数据表'),'plain')}</div>
 <div class="stats">${stats}</div>
 <p class="note">${zh?`两个参考库都匹配到的 ${hits.toLocaleString('en-US')} 张谱图中，${agree.toLocaleString('en-US')} 张指向相同的肽段序列。每张图按该指标的最大值缩放。所有群体的不同肽段数已去重。`:`Of ${hits.toLocaleString('en-US')} scans matched in both searches, ${agree.toLocaleString('en-US')} had the same peptide sequence. Each chart has its own scale. The pooled peptide count removes duplicates across colonies.`}</p>
 <p class="prose">${T('All nine colonies showed the same direction of change, with 29.2% to 36.0% more distinct peptides per colony. The new reference helped explain more of the same spectra.','每个群体的不同肽段数都增加了，增幅为 29.2% 至 36.0%。换用新版参考库后，同一批样本中的更多谱图得到了解释。')}</p>
 <div class="study"><div class="eyebrow">${T('A closer look at g2932','以 g2932 为例')}</div><h2>${T('When two pieces fit one protein','两个片段如何拼成一个蛋白质？')}</h2><p class="prose">${T('Two short protein predictions in the 2013 reference align to adjoining regions of one 2025 model. One peptide stretches across the point where they meet, at residue 224.','2013 版中的两段较短预测序列分别与 2025 版同一蛋白质的相邻区间对齐。其中一条肽段恰好跨过第 224 位氨基酸附近的交界。')}</p>
 <figure class="genechart"><div class="chartsheet"><div class="chrow"><b>2013</b><div class="chtrack"><span style="left:23.8%;width:51.34%">g04520</span><span style="left:74.83%;width:22.82%">g04519</span><i></i></div></div><div class="chrow"><b>2025</b><div class="chtrack whole"><i></i>${[[66,78],[128,139],[210,229],[237,247]].map(([a,b],i)=>`<span style="left:${(a-1)/2.98}%;width:${(b-a+1)/2.98}%" class="c${i}" title="${a}–${b}"></span>`).join('')}</div></div><div class="chrow"><b></b><div class="axis"><small>1</small><small>298 aa</small></div></div>
 <div class="keys"><span><i></i>${T('2025-specific peptides','2025 版特有肽段')}</span><span><i></i>${T('Present in both references','两版共有肽段')}</span></div>
 <div class="bar"><strong>210–229</strong><code>GQDAATGDNIGYITFVLTPR</code>${btn('peptide:GQDAATGDNIGYITFVLTPR',icon('copy',16)+T('Copy','复制'),'plain')}</div></div>
 <figcaption>${T('Protein coordinates. The dashed line shows the alignment boundary, not a genomic splice site.','蛋白质坐标。虚线表示序列比对的交界，并不代表基因组剪接位点。')}</figcaption></figure>
 <p class="prose">${T('All four sequences also occur together in a RefSeq prediction and a separately translated RNA record. This supports the sequence near the junction. It leaves the complete protein and alternative splice forms unresolved. This example helps explain why the number of protein groups can fall as sequence coverage improves. The two databases do not use equivalent protein identifiers.','这四条序列还同时出现在一个 RefSeq 预测蛋白和另一项研究的转录本翻译序列中。这支持交界处的序列，全长蛋白和其他剪接形式仍待验证。这个例子有助于解释为何序列覆盖度提高，蛋白质组群数量却可能减少。两个参考库的蛋白编号也不能一一对应。')}</p>
 <div class="bar">${btn('gene:109',T('Inspect g2932','查看 g2932'))}${btn('method',T('Comparison methods','比较方法'),'plain')}</div></div>
 <div class="study">${evidenceTag("obs")}<h2>${T('Which pairs came back?','哪些肽对再次出现？')}</h2>
 ${[['all','339',T('T15 genes with at least two qualifying peptide regions','T15 中有至少两个合格肽段区域的基因')],['dda','233',T('Same pair in two or more of eight other DDA colonies','同一肽对在另 8 个 DDA 群体中至少 2 个再次出现')],['pass','113',T('Both signals in at least two of the 34 separate DIA colonies','两条信号在另 34 个 DIA 群体中至少 2 个共同出现')],['ten','59',T('Both signals in ten or more of those 34 colonies','两条信号在这 34 个群体中至少 10 个共同出现')]].map(([key,n,s])=>btn('filter:'+key,`<b>${n}</b><span>${s}</span>${icon('lens')}`,'funnel')).join('')}
 <p class="note">${T('Each row opens the corresponding genes. The exploratory screen supports specific sequence regions. It cannot demonstrate the discovery of 113 new genes.','选择任一行即可打开相应的候选列表。探索性筛查支持特定序列区域，不能据此断言发现了 113 个新基因。')}</p>
 <div class="interpret"><section>${evidenceTag('limit')}<p>${T('Fifty genes had several equally frequent DDA pairs. Requiring every tied pair to pass gives 104 candidates. Allowing any tied pair gives 122. The stated rule gives 113.','有 50 个基因存在多对 DDA 共现次数并列第一的肽段。要求并列肽对全部通过时有 104 个候选，任一对通过即可时有 122 个，按本页的选择规则则为 113 个。')}</p>
 <p>${T('For 39 of those 113, the selected pair fell short in T15’s own DIA measurement. This check did not affect selection. The 113 are leads from one study with no calibrated gene-level false discovery rate.','这 113 个候选中有 39 个在 T15 自身的 DIA 数据中未达到双肽段标准。此项核查单独报告。这些线索来自同一研究，尚无经校准的基因层面错误发现率。')}</p></section>
 <section>${evidenceTag('idea')}<p>${T('Some updated models may recover missing parts of proteins, as the g2932 example suggests. The original laboratory and field study never compared fusion with rejection.','部分新模型可能补全了旧版遗漏的蛋白质片段，g2932 就是一个例子。原研究考察实验室与野外群体，没有比较融合与排斥。')}</p></section></div></div></section>`
}
function toolsPage(){
 return `<section class="page wrap chapter"><div class="eyebrow">${T('Sequence tools','序列工具')}</div><h1>${T('Find a similar protein','查找相似蛋白')}</h1><p class="note">${T('Protein models','蛋白质模型')} · ${doi('10.1093/gigascience/giaf097','De Thier et al. (2025)')}<br>${T('Candidate selection based on reanalysis of','候选蛋白筛选依据为以下公开数据的再分析')} · ${proteomicsSource()}</p><div class="toolgrid"><div><p>${T('Paste an amino acid sequence to compare it with the 339 candidate proteins. This search runs entirely in your browser.','输入氨基酸序列，与 339 个候选蛋白进行比对。计算完全在你的浏览器中进行。')}</p>
 <div class="bar spreadBar"><label for="qseq">${T('Protein sequence','蛋白质序列')}</label>${btn('example',T('Try the g2932 peptide','使用 g2932 肽段示例'),'plain')}</div><textarea id="qseq" spellcheck="false" rows="6" placeholder="${T('One FASTA record or a plain protein sequence','一条 FASTA 记录或氨基酸序列')}">${safe(qseq)}</textarea>
 <div class="bar">${btn('compare',icon('lens',17)+T('Search 339 proteins','比对 339 个蛋白'))}${btn('clear',T('Clear','清空'),'plain')}<span id="len" class="note"></span></div>
 <p class="note">${T('Smith–Waterman local alignment · BLOSUM62 · gap open 11, extension 1. Up to 6,000 residues. Raw scores rank similarity within this panel only.','Smith–Waterman 局部比对 · BLOSUM62 · 空位起始罚分 11，延伸罚分 1。最多 6,000 个残基。原始分数仅用于本候选集内的相似度排序。')}</p></div>
 <aside><h3>NCBI BLASTp</h3><p>${T('For a broader database search, copy your sequence and paste it into NCBI. The link opens a blank search in a new tab. No sequence is sent automatically.','如需搜索更大的数据库，请复制序列后粘贴至 NCBI。链接在新标签页打开空白搜索界面，本站不会自动发送序列。')}</p><div class="bar">${btn('copyq',icon('copy',16)+T('Copy','复制'),'outline compact')}${external(BLAST,T('Open BLASTp','打开 BLASTp'),'textlink')}</div>
 <hr><h4>${T('Download the panel','下载候选序列集')}</h4>${btn('allseq',icon('save',17)+T('All 339 sequences · FASTA','全部 339 条序列 · FASTA'),'plain')}</aside></div><div id="out" aria-live="polite"></div></section>`
}
function lengthInfo(){const n=qseq.replace(/^>.*/gm,'').replace(/\s/g,'').replace(/\*$/,'').length;$('#len').textContent=n.toLocaleString('en-US')+' aa'}
function endSearch(){if(worker)worker.terminate();worker=null}
function alignNow(){
 endSearch();let out=$('#out');out.innerHTML=`<div class="bar"><progress max="100" value="0"></progress>${btn('stop',T('Cancel','取消'),'plain')}</div>`;
 const fail=e=>{endSearch();out.innerHTML=`<p class="highlight">${safe(e)}</p>`};
 const error=T('This browser blocked the local search worker. Try a current desktop browser.','浏览器阻止了本地比对线程，请使用新版桌面浏览器。');
 try{
 worker=new Worker('align.js');
 worker.onerror=()=>fail(error);worker.onmessage=e=>{
 let {hits,error,progress}=e.data;
 if(progress!=null){$('progress').value=progress;return}
 if(error)return fail(zh?'请输入一条 1 至 6,000 个残基的蛋白质序列，使用标准氨基酸字母或 B、Z、X。请移除空位与内部终止符。':error);
 endSearch();
 if(!hits.length){out.textContent=T('No positive alignment scores.','没有正分比对结果。');return}
 out.innerHTML=`<h2>${T('Closest local matches','局部比对结果')}</h2><p>${T('Showing up to ten matches. A short match can occur by chance. Open a row to see the aligned residues.','最多显示前十个匹配。短序列可能偶然匹配。展开可查看比对序列。')}</p>${hits.map((hit,i)=>{
 const r=records.find(x=>x.transcript===hit.id);return `<details ${i===0?'open':''}><summary>${code(r)} · ${safe(nm(r))} · ${T('score','得分')} ${hit.score} · ${hit.identity.toFixed(1)}% ${T('identity','一致性')} · ${hit.length} aa</summary>
 <p>${T('Query','查询序列')} ${hit.qStart}–${hit.qEnd} / ${hit.qLen} · ${r.transcript} ${hit.tStart}–${hit.tEnd} / ${hit.tLen}</p>
 <pre>${Array.from({length:Math.ceil(hit.length/60)},(_,j)=>[hit.qAln,hit.mid,hit.tAln].map((s,k)=>['Q  ','   ','T  '][k]+safe(s.slice(j*60,j*60+60))).join('\n')).join('\n\n')}</pre>${btn('gene:'+r.n,T('Open protein record','打开蛋白质记录'),'outline compact')}</details>`}).join('')}`;out.scrollIntoView({block:'nearest'})
 };worker.postMessage({q:qseq,db:records.map(r=>({id:r.transcript,seq:r.seq})),progress:true})
 }catch{fail(error)}
}

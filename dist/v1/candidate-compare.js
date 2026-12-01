/* Candidate evidence comparison. Coordinates remain those of the study reference. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtlasCandidateCompare = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  const D = {
    title: ['Sequence evidence', '序列证据', 'נתונים ברמת הרצף'],
    loading: ['Loading candidate evidence…', '正在载入候选蛋白证据…', 'טעינת הנתונים על החלבונים…'],
    retry: ['Reload evidence', '重新载入证据', 'טעינת הנתונים מחדש'],
    scope: ['All tracks use one amino-acid scale. Each sequence starts at residue 1; matching x positions do not imply an alignment. BLAST regions are shown separately on query and target sequences. Domain colors identify InterPro entries across candidates.', '全部轨道共用氨基酸长度刻度。每条序列都从第 1 位开始；横坐标相同不表示已做多序列比对。BLAST 分别标出查询与目标序列上的区段。同一 InterPro 条目在不同候选中颜色相同。', 'כל המסלולים מוצגים באותו קנה מידה של חומצות אמינו. כל רצף מתחיל במיקום 1; מיקום אופקי זהה אינו מעיד על יישור רצפים. אזורי BLAST מסומנים בנפרד ברצף השאילתה וברצף המטרה. צבעי הדומיינים עקביים לפי רשומת InterPro.'],
    axis: ['Amino-acid position', '氨基酸位置', 'מיקום ברצף'],
    scale: ['Shared amino-acid scale', '统一氨基酸刻度', 'קנה מידה משותף לחומצות אמינו'],
    query: ['Query', '查询序列', 'רצף השאילתה'],
    target: ['Target', '目标序列', 'רצף המטרה'],
    peptides: ['Peptides', '肽段', 'פפטידים'],
    domains: ['Domains / repeats', '结构域 / 重复', 'דומיינים / חזרות'],
    allTypes: ['All annotation types', '全部注释类型', 'כל סוגי האנוטציות'],
    annotationType: ['Annotations', '注释', 'אנוטציות'],
    protein: ['Protein', '蛋白', 'חלבון'],
    blast: ['BLAST coverage', 'BLAST 覆盖', 'כיסוי BLAST'],
    peptideCoverage: ['Peptide coverage', '肽段覆盖', 'כיסוי פפטידים'],
    specificity: ['Reference specificity', '参考序列特异性', 'ייחודיות במאגר הייחוס'],
    noBlast: ['No BLAST result in this workspace', '此工作区尚无 BLAST 结果', 'אין תוצאת BLAST בסביבת העבודה'],
    noHit: ['No returned hit', '没有返回匹配', 'לא התקבלה התאמה'],
    noHitHelp: ['No hit was returned for this protein and query with this search’s parameters and result limit. This does not establish absence of homology.', '该查询在当前搜索参数与结果数量限制下没有返回此蛋白；这不能证明不存在同源关系。', 'לא התקבלה התאמה לחלבון זה עבור השאילתה, לפי הפרמטרים ומגבלת התוצאות של החיפוש. אין בכך הוכחה להיעדר הומולוגיה.'],
    coverageHelp: ['Q: union coverage of the query. T: union coverage of the target. Overlapping HSPs count once. Identity is from the highest-bit-score HSP. A local sequence match does not establish orthology or a role in fusion.', 'Q：查询序列覆盖；T：目标序列覆盖。按全部 HSP 区段并集计算，重叠位置只计一次。Identity 取最高 bit score 的 HSP。局部序列匹配不证明直系同源关系或融合功能。', 'Q: כיסוי רצף השאילתה. T: כיסוי רצף המטרה. חפיפות בין מקטעי HSP נספרות פעם אחת. אחוז הזהות נלקח מהמקטע בעל ציון הביטים הגבוה ביותר. התאמה מקומית אינה מוכיחה אורתולוגיה או תפקיד באיחוי.'],
    peptideHelp: ['Coverage is the union of imported library peptide intervals verified against the study sequence. It is not sample-specific detection. No imported sequence is not evidence that the protein is absent.', '覆盖率由已导入谱库中、通过参考序列核验的肽段区间并集计算，不表示每个样本都检测到。没有导入肽段序列不代表蛋白不存在。', 'הכיסוי מחושב מאיחוד מיקומי הפפטידים המיובאים מהספרייה, לאחר בדיקת התאמה לרצף המחקר. הוא אינו מציין זיהוי בכל דגימה. היעדר רצפי פפטידים מיובאים אינו מעיד על היעדר החלבון.'],
    domainHelp: ['Archived ANISEED matches (27 Apr 2018), with current InterPro names and types. One source method per entry is shown, preferring Pfam; overlapping methods are not extra domain copies. No archived record does not mean no domains.', 'ANISEED 2018-04-27 归档匹配，配合更新的 InterPro 名称与类型。每个条目显示一种来源方法，优先 Pfam；不同方法重叠不算额外拷贝。没有归档记录不代表没有结构域。', 'התאמות מארכיון ANISEED מ־27 באפריל 2018, עם שמות וסוגי רשומות מעודכנים מ־InterPro. מוצג מאגר מקור אחד לכל רשומה, בעדיפות ל־Pfam; חפיפות בין מאגרים אינן עותקים נוספים. היעדר רשומה בארכיון אינו מעיד על היעדר דומיינים.'],
    specificityHelp: ['Counts distinct imported library peptide sequences. “Reference-unique” matches one entry in this study reference; “shared” matches more than one. This is exact sequence matching, not the authors’ protein-inference assignment. I and L are treated as different residues.', '统计不同的已导入谱库肽段序列。“参考唯一”表示只匹配该研究参考库的一个条目；“共享”表示匹配多个条目。这是精确序列匹配，不是原作者的蛋白归属推断；I 与 L 分开处理。', 'נספרים רצפי פפטידים שונים מהספרייה המיובאת. רצף ייחודי במאגר מתאים לרשומה אחת במאגר הייחוס של המחקר; רצף משותף מתאים ליותר מאחת. זו התאמת רצפים מדויקת, ולא שיוך החלבונים של מחברי המחקר. I ו־L נחשבים לשיירים שונים.'],
    noPeptides: ['No imported peptide sequences', '没有导入的肽段序列', 'אין רצפי פפטידים מיובאים'],
    noDomains: ['No archived annotation', '无归档注释', 'אין אנוטציה בארכיון'],
    noStructural: ['No archived domain/repeat matches', '无归档结构域／重复匹配', 'אין התאמות לדומיינים או לחזרות בארכיון'],
    error: ['Could not load', '载入失败', 'הטעינה נכשלה'],
    invalid: ['Some peptide coordinates failed sequence verification and are excluded from coverage.', '部分肽段坐标未通过序列核验，未计入覆盖率。', 'חלק ממיקומי הפפטידים לא עברו בדיקת התאמה לרצף, ולכן אינם נכללים בכיסוי.'],
    distinct: ['distinct sequences', '种不同序列', 'רצפים שונים'],
    unique: ['reference-unique', '参考唯一', 'ייחודיים במאגר'],
    shared: ['shared', '共享', 'משותפים'],
    ilAlternatives: ['with I/L alternatives', '条有 I/L 替代匹配', 'עם התאמות נוספות בחישוב I/L'],
    unassessed: ['not assessed', '未评估', 'לא נבדקו'],
    noExact: ['without exact match', '无精确匹配', 'ללא התאמה מדויקת'],
    entries: ['entries', '个条目', 'רשומות'],
    record: ['Open record', '打开条目', 'פתיחת הרשומה'],
    svg: ['Map SVG', '位置图 SVG', 'מפה כ־SVG'],
    tsv: ['Evidence TSV', '证据 TSV', 'נתונים כ־TSV'],
    source: ['Study reference: ANISEED Botznik2013', '研究参考：ANISEED Botznik2013', 'מאגר רצפי הייחוס של המחקר: ANISEED Botznik2013'],
    alignment: ['BLAST regions', 'BLAST 区段', 'אזורי BLAST'],
    latest: ['Latest completed search', '最近完成的搜索', 'החיפוש האחרון שהושלם'],
    empty: ['Add proteins to compare their sequence evidence.', '添加蛋白后可比较序列证据。', 'הוסיפו חלבונים להשוואת הנתונים ברמת הרצף.']
  };
  let hooks = {};
  const preferences = {queryId:'',allTypes:false};
  const contexts = new Set(), tokens = new WeakMap();
  const palette = ['#087f8c', '#b45d42', '#7352a2', '#426eaa', '#7c8229', '#ab527f', '#1a8064', '#9d702b'];
  const language = () => root.AtlasI18n?.getLanguage?.() || 'en';
  const t = (key, lang = language()) => (D[key] || [key, key, key])[{en: 0, zh: 1, he: 2}[lang] ?? 0];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const pct = value => Number.isFinite(value) ? `${value.toFixed(1)}%` : '—';
  const short = p => p.shortId || String(p.id).replace(/^Boschl\.CG\.Botznik2013\./, '');
  const name = p => p.name && p.name !== '-' ? p.name : short(p);
  const help = key => root.AtlasHelp?.button?.(t(key), t('title')) || '';
  function configure(options = {}) { hooks = {...hooks, ...options}; }
  function getState() { return {...preferences}; }
  function restoreState(value = {}) {
    preferences.queryId=typeof value.queryId==='string'?value.queryId:'';
    preferences.allTypes=value.allTypes===true;
    for(const ctx of contexts){if(!ctx.panel.isConnected){contexts.delete(ctx);continue;}ctx.queryId=ctx.blast.queries.some(q=>q.id===preferences.queryId)?preferences.queryId:ctx.blast.queries[0]?.id||'';ctx.allTypes=preferences.allTypes;draw(ctx);}
  }

  // All internal intervals are 1-based inclusive. Invalid intervals are rejected, not clipped.
  function unionIntervals(ranges, length) {
    const ordered = (ranges || []).map(r => [Number(r.start), Number(r.end)])
      .filter(([a,b]) => Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a && b <= length)
      .sort((a,b) => a[0] - b[0] || a[1] - b[1]);
    const merged = [];
    for (const [start,end] of ordered) {
      const last = merged[merged.length - 1];
      if (last && start <= last.end + 1) last.end = Math.max(last.end, end);
      else merged.push({start,end});
    }
    return merged;
  }
  function coveredLength(ranges) { return ranges.reduce((sum,r) => sum + r.end - r.start + 1, 0); }
  function peptideEvidence(sequence, rows) {
    const seq = String(sequence || ''), records = Array.isArray(rows) ? rows : [];
    const valid = records.filter(r => typeof r.sequence === 'string' && r.sequence.length > 0 && Number.isInteger(r.start) && Number.isInteger(r.end) && r.start >= 0 && r.end > r.start && r.end <= seq.length && seq.slice(r.start, r.end) === r.sequence);
    const ranges = unionIntervals(valid.map(r => ({start:r.start + 1, end:r.end})), seq.length);
    return {status:'ready', total:records.length, distinct:new Set(records.map(r => r.sequence).filter(Boolean)).size, verified:valid.length, excluded:records.length - valid.length, ranges, covered:coveredLength(ranges), coverage:records.length && seq.length ? 100 * coveredLength(ranges) / seq.length : null};
  }
  function normalizeId(value) { return String(value || '').replace(/^lcl\|/, '').replace(/^gnl\|[^|]+\|/, ''); }
  function blastEvidence(result) {
    const groups = new Map(), queries = (result?.request?.queries || []).map(q => ({...q, id:String(q.id), length:Number(q.length)}));
    for (const row of result?.hits || result?.rows || []) {
      const queryId = String(row.queryId ?? row.qseqid ?? 'query_1'), subjectId = normalizeId(row.subjectId ?? row.sseqid ?? row.targetId ?? row.id);
      if (!subjectId) continue;
      const h = {...row, qlen:Number(row.qlen), slen:Number(row.slen), qstart:Number(row.qstart), qend:Number(row.qend), sstart:Number(row.sstart), send:Number(row.send), evalue:Number(row.evalue), bitscore:Number(row.bitscore ?? row.bitScore), pident:Number(row.pident ?? row.identity)};
      if (![h.qlen,h.slen,h.qstart,h.qend,h.sstart,h.send,h.evalue,h.bitscore,h.pident].every(Number.isFinite) || h.qlen <= 0 || h.slen <= 0) continue;
      if (!queries.some(q => q.id === queryId)) queries.push({id:queryId, title:queryId, length:h.qlen});
      const key = queryId + '\n' + subjectId;
      if (!groups.has(key)) groups.set(key, {queryId, subjectId, hsps:[]});
      groups.get(key).hsps.push(h);
    }
    for (const g of groups.values()) {
      g.hsps.sort((a,b) => b.bitscore - a.bitscore || a.evalue - b.evalue);
      g.best = g.hsps[0];
      g.queryRanges = unionIntervals(g.hsps.map(h => ({start:Math.min(h.qstart,h.qend),end:Math.max(h.qstart,h.qend)})), g.best.qlen);
      g.targetRanges = unionIntervals(g.hsps.map(h => ({start:Math.min(h.sstart,h.send),end:Math.max(h.sstart,h.send)})), g.best.slen);
      g.queryCoverage = 100 * coveredLength(g.queryRanges) / g.best.qlen;
      g.targetCoverage = 100 * coveredLength(g.targetRanges) / g.best.slen;
      g.evalue = Math.min(...g.hsps.map(h => h.evalue));
    }
    return {available:!!result, queries, groups, result};
  }
  function matchFor(blast, queryId, p) {
    return blast.groups.get(queryId + '\n' + p.id) || blast.groups.get(queryId + '\n' + short(p)) || null;
  }
  function colorFor(id) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return palette[h % palette.length]; }
  function groupsFor(record, allTypes) { return (record.domainGroups || []).filter(g => allTypes || g.type === 'Domain' || g.type === 'Repeat'); }

  function buildMap(records, options = {}) {
    const lang = options.language || 'en', blast = options.blast || blastEvidence(null), queryId = options.queryId || blast.queries[0]?.id || '';
    const query = blast.queries.find(q => q.id === queryId), width = 1120, left = 274, right = 34, span = width - left - right;
    const maxLength = Math.max(1, ...records.map(r => Number(r.protein.length) || 1), Number(query?.length) || 0);
    const x = residue => left + (residue - 1) / maxLength * span;
    const f = v => Number(v.toFixed(3)), elements = [];
    const text = (value, xx, yy, extra = '') => `<text x="${f(xx)}" y="${f(yy)}" ${extra}>${esc(value)}</text>`;
    const line = (length,y) => `<line x1="${left}" x2="${f(left + length / maxLength * span)}" y1="${y}" y2="${y}" stroke="#d4dde8" stroke-width="5"/>`;
    const bars = (ranges,y,color,title) => ranges.map(r => `<rect x="${f(x(r.start))}" y="${y-5}" width="${f(Math.max(.8,(r.end-r.start+1)/maxLength*span))}" height="10" rx="2" fill="${color}"><title>${esc(title)} · ${r.start}–${r.end} aa</title></rect>`).join('');
    let y = 74;
    for (const r of records) {
      const p = r.protein, length = Number(p.length) || 1, g = matchFor(blast,queryId,p), dgs = groupsFor(r,options.allTypes);
      elements.push(text(name(p).length > 90 ? name(p).slice(0,87) + '…' : name(p), 12, y, 'class="cc-svg-title"'));
      elements.push(text(short(p) + ' · ' + length + ' aa', 12, y + 19, 'class="cc-svg-id"'));
      y += 45;
      elements.push(text(t('target',lang),12,y+4),line(length,y));
      if (g) elements.push(bars(g.targetRanges,y,'#6653b8',t('alignment',lang)));
      y += 27;
      if (query) {
        elements.push(text(t('query',lang),12,y+4),line(Number(query.length)||g?.best.qlen||1,y));
        if (g) elements.push(bars(g.queryRanges,y,'#6653b8',t('alignment',lang)));
        else elements.push(text(t('noHit',lang),left+8,y+4,'class="cc-svg-empty"'));
        y += 27;
      }
      elements.push(text(t('peptides',lang),12,y+4),line(length,y));
      if (r.peptides.status !== 'ready') elements.push(text(t('error',lang),left+8,y+4,'class="cc-svg-empty"'));
      else if (r.peptides.total) elements.push(bars(r.peptides.ranges,y,'#117c72',t('peptides',lang)));
      else elements.push(text(t('noPeptides',lang),left+8,y+4,'class="cc-svg-empty"'));
      y += 29;
      if (r.domainStatus !== 'ready') {
        elements.push(text(t('domains',lang),12,y+4),text(t('error',lang),left+8,y+4,'class="cc-svg-empty"')); y+=25;
      } else if (!dgs.length) {
        elements.push(text(t('domains',lang),12,y+4),text(t(r.domainGroups?.length ? 'noStructural' : 'noDomains',lang),left+8,y+4,'class="cc-svg-empty"')); y+=25;
      } else {
        for (const domain of dgs) {
          const label = domain.id + ' · ' + domain.name;
          elements.push(`<g><title>${esc(label + ' · ' + domain.type + ' · ' + domain.method)}</title>${text(label.length > 27 ? label.slice(0,25)+'…' : label,12,y+4,'class="cc-svg-domain"')}${line(length,y)}${bars(unionIntervals(domain.regions,length),y,colorFor(domain.id),label)}</g>`); y+=26;
        }
      }
      y += 13;
      elements.push(`<line x1="12" x2="${width-12}" y1="${y}" y2="${y}" stroke="#e6ebf2"/>`); y+=37;
    }
    const height = Math.max(130,y-15), grid = [];
    for (let i=0;i<=4;i++) {
      const value = i === 0 ? 1 : Math.max(1,Math.round(maxLength*i/4));
      const xx = i === 4 ? left + span : x(value);
      grid.push(`<line x1="${f(xx)}" x2="${f(xx)}" y1="39" y2="${height-12}" stroke="#edf0f5" stroke-dasharray="2 5"/>`);
      grid.push(text(value.toLocaleString('en-US') + (i === 4 ? ' aa' : ''),xx,26,`text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}" class="cc-svg-axis"`));
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180mm" height="${f(height*180/width)}mm" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(t('title',lang))}" direction="ltr"><title>${esc(t('title',lang))}</title><desc>${esc(t('scope',lang))}</desc><style>text{font:18px Arial,Helvetica,sans-serif;fill:#425570}.cc-svg-title{font-size:22px;font-weight:700;fill:#203752}.cc-svg-id,.cc-svg-domain{font-size:18px}.cc-svg-axis,.cc-svg-empty{font-size:18px;fill:#6c7b8f}.cc-svg-empty{paint-order:stroke;stroke:white;stroke-width:5px;stroke-linejoin:round}</style><rect width="${width}" height="${height}" fill="white"/>${grid.join('')}${text(t('axis',lang),12,26,'class="cc-svg-axis"')}${elements.join('')}</svg>`;
    return {svg,width,height,maxLength,queryId};
  }

  async function loadRecord(protein) {
    const [domains,sequence,peptides] = await Promise.allSettled([
      root.AtlasDomains?.getRecord ? root.AtlasDomains.getRecord(protein) : Promise.reject(new Error('Domains unavailable')),
      hooks.getSequence ? hooks.getSequence(protein) : Promise.reject(new Error('Sequence unavailable')),
      hooks.getPeptides ? hooks.getPeptides(protein) : Promise.reject(new Error('Peptides unavailable'))
    ]);
    const domainReady = domains.status === 'fulfilled';
    const seqReady = sequence.status === 'fulfilled' && typeof sequence.value === 'string' && sequence.value.length === Number(protein.length);
    return {protein, domainStatus:domainReady?'ready':'error', domainGroups:domainReady ? root.AtlasDomains.mapGroups(domains.value.annotations,domains.value.entries) : [], domainManifest:domainReady ? domains.value.manifest : null,
      peptides:seqReady && peptides.status === 'fulfilled' ? peptideEvidence(sequence.value,peptides.value) : {status:'error',ranges:[]}};
  }
  function sharingFor(id) { return root.AtlasPeptideSharing?.summaryForProtein?.(id,{kind:'library'}) || {status:'unavailable'}; }
  function sharingText(value, lang = language()) {
    if (value.status !== 'ready') return '—';
    const parts = [`${value.referenceUnique || 0} ${t('unique',lang)}`, `${value.shared || 0} ${t('shared',lang)}`];
    if (value.noExactMatch) parts.push(`${value.noExactMatch} ${t('noExact',lang)}`);
    if (value.ilAmbiguous) parts.push(`${value.ilAmbiguous} ${t('ilAlternatives',lang)}`);
    if (value.notAssessed) parts.push(`${value.notAssessed} ${t('unassessed',lang)}`);
    return parts.join(' · ');
  }
  function evidenceTSV(ctx) {
    const columns = ['protein_id','protein_length_aa','domain_load_status','archived_interpro_entries','archived_domain_repeat_entries','peptide_load_status','library_records','distinct_library_peptide_sequences','sequence_verified_records','excluded_peptide_records','library_peptide_coverage_percent','reference_unique_library_sequences','shared_library_sequences','not_assessed_library_sequences','no_exact_match_library_sequences','il_ambiguous_library_sequences','blast_query_id','blast_status','blast_evalue','blast_identity_percent_best_hsp','blast_query_coverage_percent','blast_target_coverage_percent','query_regions_1based_inclusive','target_regions_1based_inclusive'];
    const rows = ctx.records.map(r => {
      const g = matchFor(ctx.blast,ctx.queryId,r.protein), s = sharingFor(r.protein.id), ready = r.peptides.status === 'ready';
      return [r.protein.id,r.protein.length,r.domainStatus,r.domainStatus==='ready'?r.domainGroups.length:'',r.domainStatus==='ready'?groupsFor(r,false).length:'',r.peptides.status,ready?r.peptides.total:'',ready?r.peptides.distinct:'',ready?r.peptides.verified:'',ready?r.peptides.excluded:'',ready?r.peptides.coverage:'',s.status==='ready'?s.referenceUnique:'',s.status==='ready'?s.shared:'',s.status==='ready'?s.notAssessed:'',s.status==='ready'?s.noExactMatch:'',s.status==='ready'?s.ilAmbiguous:'',ctx.queryId,ctx.blast.available?(g?'returned_hit':'no_returned_hit'):'not_searched',g?.evalue,g?.best.pident,g?.queryCoverage,g?.targetCoverage,g?.queryRanges.map(v=>`${v.start}-${v.end}`).join(';'),g?.targetRanges.map(v=>`${v.start}-${v.end}`).join(';')];
    });
    const meta = ['# Reference: ANISEED Botznik2013', '# Domain coordinates: ANISEED archive 2018-04-27; one member method per InterPro entry, Pfam preferred', '# Peptide coverage: exact-verified imported library intervals; union coverage, not sample-specific detection', '# Peptide specificity: exact match across the study reference entries; I/L distinct; not author protein inference', '# No archived annotation / no imported peptide / no returned BLAST hit does not establish absence', '# Query: '+JSON.stringify(ctx.blast.queries.find(q=>q.id===ctx.queryId)||null), '# BLAST provenance: '+JSON.stringify(ctx.blast.result ? {request:ctx.blast.result.request,engine:ctx.blast.result.engine,database:ctx.blast.result.database,completedAt:ctx.blast.result.completedAt}:null)];
    return meta.join('\n')+'\n'+[columns,...rows].map(row=>row.map(value=>String(value??'').replace(/[\t\r\n]+/g,' ')).join('\t')).join('\n')+'\n';
  }
  function download(content,filename,mime) {
    if (hooks.downloadText) return hooks.downloadText(content,filename,mime);
    const url = URL.createObjectURL(new Blob([content],{type:mime})), a = document.createElement('a'); a.href=url; a.download=filename; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function draw(ctx) {
    if (!ctx.panel.isConnected) return;
    const {panel,records,blast} = ctx, lang=language(); panel.dir=lang==='he'?'rtl':'ltr';
    const map=buildMap(records,{blast,queryId:ctx.queryId,allTypes:ctx.allTypes,language:lang});
    const anyError=records.some(r=>r.peptides.status==='error'||r.domainStatus==='error');
    panel.innerHTML=`<div class="cc-heading"><div><h3>${t('title')} ${help('scope')}</h3><span class="cc-subtitle">${t('source')}</span></div><div class="cc-actions"><button class="outline-btn" data-cc-action="svg">${t('svg')} ↓</button><button class="outline-btn" data-cc-action="tsv">${t('tsv')} ↓</button>${anyError?`<button class="outline-btn" data-cc-action="retry">${t('retry')}</button>`:''}</div></div>
      <div class="cc-controls">${blast.queries.length?`<label>${t('query')}<select data-cc-query dir="ltr">${blast.queries.map(q=>`<option value="${esc(q.id)}"${q.id===ctx.queryId?' selected':''}>${esc(q.title||q.id)} · ${q.length} aa</option>`).join('')}</select></label>`:`<span class="cc-no-blast">${t('noBlast')}</span>`}<label>${t('annotationType')}<select data-cc-types><option value="structural"${!ctx.allTypes?' selected':''}>${t('domains')}</option><option value="all"${ctx.allTypes?' selected':''}>${t('allTypes')}</option></select></label></div>
      <div class="cc-legend"><span><i class="cc-key-blast"></i>${t('alignment')}</span><span><i class="cc-key-peptide"></i>${t('peptides')}</span><span>${t('scale')} ${help('scope')}</span></div>
      <div class="cc-map-scroll" tabindex="0" role="region" aria-label="${esc(t('title'))}">${map.svg}</div>
      <div class="cc-table-scroll"><table class="cc-evidence-table"><thead><tr><th>${t('protein')}</th><th>${t('blast')} ${help('coverageHelp')}</th><th>${t('peptideCoverage')} ${help('peptideHelp')}</th><th>${t('specificity')} ${help('specificityHelp')}</th><th>${t('annotationType')} ${help('domainHelp')}</th></tr></thead><tbody>${records.map(r=>{
        const p=r.protein,g=matchFor(blast,ctx.queryId,p),pep=r.peptides,s=sharingFor(p.id);
        const bs=g?`<strong dir="ltr">Q ${pct(g.queryCoverage)} · T ${pct(g.targetCoverage)}</strong><small dir="ltr">E ${g.evalue.toExponential(2)} · ${g.best.pident.toFixed(1)}% identity</small>`:`<span class="cc-empty">${t(blast.available?'noHit':'noBlast')}</span>${blast.available?help('noHitHelp'):''}`;
        const ps=pep.status!=='ready'?`<span class="cc-error">${t('error')}</span>`:pep.total?`<strong>${pct(pep.coverage)}</strong><small>${pep.distinct} ${t('distinct')}${pep.excluded?' '+help('invalid'):''}</small>`:`<span class="cc-empty">${t('noPeptides')}</span>`;
        const ds=r.domainStatus!=='ready'?`<span class="cc-error">${t('error')}</span>`:r.domainGroups.length?`<strong>${groupsFor(r,false).length} ${t('domains')}</strong><small>${r.domainGroups.length} InterPro ${t('entries')}</small>`:`<span class="cc-empty">${t('noDomains')}</span>`;
        return `<tr><th><button type="button" class="cc-protein" data-cc-open="${esc(p.id)}" aria-label="${esc(t('record')+' · '+short(p))}">${esc(name(p))}</button><small dir="ltr">${esc(short(p))}</small></th><td>${bs}</td><td>${ps}</td><td><span class="cc-sharing">${esc(sharingText(s))}</span></td><td>${ds}</td></tr>`;
      }).join('')}</tbody></table></div>`;
  }
  async function render(container, proteins = []) {
    if (!container) return;
    for (const old of contexts) if (!old.panel.isConnected || old.container===container) contexts.delete(old);
    const token={}, panel=document.createElement('section'); tokens.set(container,token); panel.className='candidate-evidence'; panel.dataset.i18nIgnore=''; container.replaceChildren(panel);
    const list=proteins.slice(0,4); if (!list.length) {panel.textContent=t('empty');return;}
    panel.innerHTML=`<div class="cc-loading" role="status">${t('loading')}</div>`;
    const records=await Promise.all(list.map(loadRecord)); if(tokens.get(container)!==token||!panel.isConnected)return;
    const blast=blastEvidence(hooks.getBlastResult?.()||null),queryId=blast.queries.some(q=>q.id===preferences.queryId)?preferences.queryId:blast.queries[0]?.id||'',ctx={container,panel,records,blast,queryId,allTypes:preferences.allTypes}; preferences.queryId=queryId; contexts.add(ctx);
    panel.addEventListener('click',e=>{
      const button=e.target.closest('[data-cc-action]'),open=e.target.closest('[data-cc-open]');
      if(open)hooks.openProteinTab?.(open.dataset.ccOpen,'overview');
      if(!button)return;
      if(button.dataset.ccAction==='retry')render(container,list);
      if(button.dataset.ccAction==='svg')download('<?xml version="1.0" encoding="UTF-8"?>\n'+buildMap(records,{blast:ctx.blast,queryId:ctx.queryId,allTypes:ctx.allTypes,language:'en'}).svg,'Botryllus_candidate_sequence_evidence.svg','image/svg+xml;charset=utf-8');
      if(button.dataset.ccAction==='tsv')download(evidenceTSV(ctx),'Botryllus_candidate_evidence.tsv','text/tab-separated-values;charset=utf-8');
    });
    panel.addEventListener('change',e=>{if(e.target.matches('[data-cc-query]'))ctx.queryId=e.target.value;else if(e.target.matches('[data-cc-types]'))ctx.allTypes=e.target.value==='all';else return;preferences.queryId=ctx.queryId;preferences.allTypes=ctx.allTypes;draw(ctx);});
    draw(ctx); return ctx;
  }
  if(typeof document!=='undefined')for(const event of ['atlas-language-change','atlas-peptide-sharing-ready'])document.addEventListener(event,()=>{for(const ctx of contexts){if(!ctx.panel.isConnected)contexts.delete(ctx);else draw(ctx);}});
  return {configure,render,getState,restoreState,unionIntervals,coveredLength,peptideEvidence,blastEvidence,buildMap,evidenceTSV,colorFor};
});

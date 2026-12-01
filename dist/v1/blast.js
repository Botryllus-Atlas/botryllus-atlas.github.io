/* Botryllus Atlas · local, genuine BLAST search interface. */
(function () {
  'use strict';
  const D = {
    title:["Sequence search","序列搜索","חיפוש רצפים"],
    intro:["Find similar proteins in the study reference proteome. Open a hit to inspect domains, peptide evidence and abundance.","在本研究参考蛋白组中查找相似序列，再查看结构域、肽段证据和丰度。","חיפוש חלבונים דומים בפרוטאום הייחוס של המחקר. בכל תוצאה אפשר לבדוק דומיינים, פפטידים ורמות חלבון."],
    kicker:['SEQUENCE SEARCH','序列搜索','חיפוש רצפים'],
    query:["Protein sequence","蛋白序列","רצף החלבון"],
    program:["Method","搜索方法","שיטת החיפוש"],
    protein:['BLASTP · protein → protein','BLASTP · 蛋白 → 蛋白','BLASTP · חלבון ← חלבון'],
    nucleotide:['BLASTX · DNA/RNA → protein','BLASTX · DNA/RNA → 蛋白','BLASTX · DNA/RNA ← חלבון'],
    fasta:["Sequence / FASTA","序列 / FASTA","רצף / FASTA"],
    placeholder:["Paste a protein sequence or FASTA…\n>my_protein\nM…","粘贴蛋白序列或 FASTA…\n>my_protein\nM…","הדביקו רצף חלבון או FASTA…\n>my_protein\nM…"],
    fastaHelp:["Search up to 5 protein sequences at once. Use amino-acid sequences, not gene names or DNA/RNA. Start with the full protein; short conserved domains may match several related proteins.","每次最多搜索 5 条蛋白序列。请输入氨基酸序列，而非基因名称或 DNA/RNA。建议先用完整蛋白；短保守结构域可能匹配多个相关蛋白。","אפשר לחפש עד 5 רצפי חלבון בכל פעם. יש להזין רצפי חומצות אמינו, ולא שמות גנים או DNA/RNA. מומלץ להתחיל ברצף החלבון המלא; דומיין שמור קצר עשוי להתאים לכמה חלבונים קרובים."],
    upload:['Upload FASTA','上传 FASTA','העלאת FASTA'],
    example:["Staccato example","Staccato 示例","דוגמה: Staccato"],
    uniprot:['Load from UniProt','从 UniProt 载入','טעינה מ־UniProt'],
    accession:['UniProt accession','UniProt 蛋白编号','מזהה UniProt'],
    load:['Load sequence','载入序列','טעינת רצף'],
    accessionHelp:['Enter a protein accession (for example Q9VBY8), including an isoform suffix if needed.','输入蛋白编号（如 Q9VBY8）；可附加 isoform 编号。','הזינו מזהה חלבון (למשל Q9VBY8), עם סיומת איזופורם לפי הצורך.'],
    advanced:["Advanced settings","高级设置","הגדרות מתקדמות"],
    evalue:['E-value cutoff','E-value 阈值','סף E-value'],
    maxHits:["Max. hits per query","每条查询最多命中数","מספר תוצאות מרבי לרצף"],
    matrix:['Scoring matrix','评分矩阵','מטריצת ניקוד'],
    word:["Word size","种子长度","אורך מקטע התחלתי"],
    seg:["Low-complexity masking (SEG)","低复杂度屏蔽（SEG）","מיסוך אזורים במורכבות נמוכה (SEG)"],
    comp:["Composition adjustment","组成统计校正","תיקון להרכב חומצות האמינו"],
    compHelp:["Composition adjustment corrects alignment statistics for amino-acid composition. Gap penalties use the native BLAST defaults.","根据氨基酸组成校正比对统计；缺口罚分使用 BLAST 默认值。","התיקון מתחשב בהרכב חומצות האמינו בחישוב מובהקות ההתאמה. עלויות הפערים הן ברירות המחדל של BLAST."],
    run:['Run BLAST','运行 BLAST','הפעלת BLAST'],
    cancel:['Cancel','取消','ביטול'],
    ready:['Ready to search','可以开始搜索','מוכן לחיפוש'],
    local:["On-device search","本机搜索","חיפוש במכשיר שלך"],
    localHelp:["The search runs in this browser. The first search downloads the engine and reference database; keep the tab open while it runs.","搜索在当前浏览器中运行；首次需要下载计算引擎和参考数据库。运行时请保持页面打开。","החיפוש מתבצע בדפדפן. בחיפוש הראשון יורדו מנוע החיפוש ומאגר הייחוס; יש להשאיר את הלשונית פתוחה עד לסיום."],
    database:["Reference database","参考数据库","מאגר הייחוס"],
    dbName:['Botryllus schlosseri','Botryllus schlosseri','Botryllus schlosseri'],
    dbInfo:['46,519 reference proteins · ANISEED Botznik2013. The same sequence version used throughout this atlas.','46,519 条参考蛋白 · ANISEED Botznik2013，与本资料库各处使用的序列版本一致。','46,519 חלבוני ייחוס · ANISEED Botznik2013. אותה גרסת רצף המשמשת בכל האטלס.'],
    notNr:["Searches all 46,519 ANISEED Botznik2013 reference proteins, including proteins without mass-spectrometry evidence. This is the sequence version used in the proteomics study.","搜索全部 46,519 条 ANISEED Botznik2013 参考蛋白，包括没有质谱证据的条目。这是原蛋白组学研究采用的序列版本。","החיפוש כולל את כל 46,519 חלבוני הייחוס של ANISEED Botznik2013, גם ללא זיהוי בספקטרומטריית מסות. זו גרסת הרצפים ששימשה במחקר הפרוטאומי."],
    meaning:["Candidate matches","候选匹配","התאמות אפשריות"],
    meaningHelp:["A sequence match identifies a candidate. Similarity alone does not establish orthology or a role in fusion. Compare coverage, domains and alternative hits.","序列匹配提供候选线索；相似性本身不能确认直系同源关系或融合功能。请结合覆盖度、结构域和其他命中判断。","התאמת רצף מצביעה על חלבון מועמד, אך אינה מוכיחה אורתולוגיה או תפקיד באיחוי. כדאי להשוות כיסוי, דומיינים ותוצאות נוספות."],
    noResult:["Ready for your sequence","等待查询序列","מוכן לחיפוש"],
    noResultHelp:["Run a search to inspect alignments, open protein records and download results.","运行搜索后，可检查比对、打开蛋白条目并下载结果。","לאחר החיפוש אפשר לבדוק יישורי רצפים, לפתוח רשומות חלבון ולהוריד תוצאות."],
    results:['Search results','搜索结果','תוצאות החיפוש'],
    filter:["Filters","筛选","סינון"],
    queryCoverage:["Query coverage ≥ (%)","查询覆盖度 ≥（%）","כיסוי השאילתה ≥ (%)"],
    identity:["Identity ≥ (%)","一致性 ≥（%）","זהות ≥ (%)"],
    postFilter:["These filters only change the displayed results; they do not rerun BLAST. Identity uses the best-scoring HSP. Query coverage combines all aligned intervals for each target.","筛选只改变显示结果，不重新运行 BLAST。一致性取最佳 HSP；查询覆盖度合并每个目标的全部比对区段。","הסינון משנה רק את התוצאות המוצגות ואינו מפעיל את BLAST מחדש. הזהות מחושבת לפי ה־HSP בעל הציון הגבוה ביותר; הכיסוי כולל את כל המקטעים המיושרים לכל חלבון מטרה."],
    exportTsv:['Download TSV','下载 TSV','הורדת TSV'],
    exportJson:['Download full JSON','下载完整 JSON','הורדת JSON מלא'],
    exportFasta:['Download hit FASTA','下载命中 FASTA','הורדת FASTA של ההתאמות'],
    hit:["Protein","蛋白","חלבון"],
    evidence:["Evidence","证据","נתונים זמינים"],
    identityHead:['Identity','一致性','זהות'],
    coverageHead:['Query cover','查询覆盖','כיסוי שאילתה'],
    targetCover:['Target cover','目标覆盖','כיסוי מטרה'],
    bitscore:['Bit score','Bit score','ציון ביטים'],
    evalueHead:['E-value','E-value','E-value'],
    bestHsp:["Identity and bit score refer to the best-scoring HSP (local alignment). The target E-value is the lowest among its HSPs.","一致性和 bit score 取最佳局部比对（HSP）；目标 E-value 为其全部 HSP 中的最小值。","הזהות וציון הביטים מתייחסים למקטע היישור (HSP) בעל הציון הגבוה ביותר. ערך ה־E של החלבון הוא הנמוך ביותר מבין המקטעים שלו."],
    open:['Open protein record','打开蛋白条目','פתיחת רשומת חלבון'],
    viewDomains:['View domains','查看结构域','הצגת דומיינים'],
    targetDomains:["Target domains","目标结构域","דומיינים בחלבון המטרה"],
    domainRange:["The shaded region marks the selected BLAST alignment on the target protein.","阴影标示当前 BLAST 区段在目标蛋白中的位置。","הרקע המודגש מסמן את מקטע ה־BLAST שנבחר ברצף חלבון המטרה."],
    domainLoading:['Loading archived domain annotations…','正在载入存档结构域注释…','טוען אנוטציות דומיינים מהארכיון…'],
    domainUnavailable:["Domain annotations unavailable. This does not mean the protein lacks domains.","结构域注释暂不可用，不代表该蛋白没有结构域。","האנוטציות אינן זמינות כרגע. אין בכך עדות להיעדר דומיינים."],
    inspect:['Inspect alignment','查看比对','בדיקת היישור'],
    alignment:["Alignment","序列比对","יישור רצפים"],
    hsp:['Aligned segment (HSP)','比对区段（HSP）','מקטע מיושר (HSP)'],
    qLabel:['Query','查询','שאילתה'],
    sLabel:['Target','目标','מטרה'],
    alignHelp:['Positions are 1-based amino-acid coordinates. | marks identical amino acids; – marks a gap.','位置是从 1 开始的氨基酸坐标。| 表示相同氨基酸，– 表示缺口。','מספור חומצות האמינו מתחיל ב־1. | מציין חומצות אמינו זהות; – מציין פער.'],
    noHits:['No hits passed this search’s threshold.','没有命中通过本次搜索阈值。','לא נמצאו התאמות שעברו את סף החיפוש.'],
    noHitsHelp:['This does not prove the gene is absent. Try another isoform, a conserved domain or a less stringent E-value cutoff.','这不能证明基因不存在。可以更换 isoform、查询保守结构域，或放宽 E-value 阈值。','אין בכך הוכחה שהגן חסר. אפשר לנסות איזופורם אחר, דומיין שמור או סף E-value פחות מחמיר.'],
    filteredEmpty:['No returned hits pass these display filters.','已返回命中均未通过当前显示筛选。','אף התאמה שהוחזרה אינה עוברת את מסנני התצוגה.'],
    engineLoading:['Loading the BLAST engine and reference database…','正在载入 BLAST 引擎和参考数据库…','טוען את מנוע BLAST ואת מסד הייחוס…'],
    searching:['Searching all 46,519 reference proteins…','正在搜索全部 46,519 条参考蛋白…','מחפש בכל 46,519 חלבוני הייחוס…'],
    warnings:['Engine messages','引擎信息','הודעות המנוע'],
    preparing:['Preparing the search…','正在准备搜索…','מכין את החיפוש…'],
    canceled:['Search cancelled. You can start another query.','搜索已取消，可以开始新的查询。','החיפוש בוטל. אפשר להתחיל שאילתה חדשה.'],
    complete:['Search complete','搜索完成','החיפוש הושלם'],
    loading:['Loading sequence…','正在载入序列…','טוען רצף…'],
    source:["Sequence source","序列来源","מקור הרצף"],
    parameters:["Methods & provenance","方法与来源","שיטות ומקורות"],
    reference:["Reference only","仅参考序列","רצף ייחוס בלבד"],
    identified:['Identified','已鉴定','זוהה'],
    quantified:['Quantified','已定量','כומת'],
    seconds:["s elapsed","秒","שניות"],
    error:['Search could not finish','搜索未能完成','החיפוש לא הושלם'],
    fetchError:['Could not load this accession from UniProt. Check the accession, or paste/upload its FASTA.','无法从 UniProt 载入该编号。请检查编号，或直接粘贴／上传 FASTA。','לא ניתן לטעון מזהה זה מ־UniProt. בדקו את המזהה או הדביקו/העלו FASTA.'],
    fileError:['Please upload a text FASTA file no larger than 2 MB.','请上传不超过 2 MB 的文本 FASTA 文件。','העלו קובץ FASTA טקסטואלי בגודל עד 2 MB.'],
    inputEmpty:['Paste a sequence or load an example first.','请先粘贴序列或载入示例。','הדביקו רצף או טענו דוגמה תחילה.'],
    inputMany:['Please search at most 5 sequences at a time.','每次最多搜索 5 条序列。','ניתן לחפש עד 5 רצפים בכל פעם.'],
    inputShort:['A query must contain at least 10 amino acids, or 60 nucleotides for BLASTX.','查询至少需要 10 个氨基酸，或 BLASTX 所需的 60 个核苷酸。','נדרשות לפחות 10 חומצות אמינו, או 60 נוקלאוטידים ל־BLASTX.'],
    inputLarge:['This browser search accepts up to 20,000 amino acids or 90,000 nucleotides in total.','网页搜索最多接受合计 20,000 个氨基酸，或 90,000 个核苷酸。','חיפוש בדפדפן תומך בעד 20,000 חומצות אמינו או 90,000 נוקלאוטידים בסך הכול.'],
    inputInvalid:['The sequence contains invalid characters. Use FASTA headers for names and sequence letters only on sequence lines.','序列含有无效字符。名称请放在 FASTA 标题行，序列行仅保留序列字母。','הרצף מכיל תווים לא תקינים. שמות יש לכתוב בכותרות FASTA ושורות רצף צריכות להכיל אותיות רצף בלבד.'],
    dnaProtein:['This looks like a nucleotide sequence. This tool runs BLASTP: use the translated protein FASTA or load its UniProt accession.','这看起来是核酸序列。本工具运行 BLASTP：请使用翻译后的蛋白 FASTA，或载入对应 UniProt 编号。','נראה שזה רצף נוקלאוטידים. כלי זה מפעיל BLASTP: השתמשו ב־FASTA של החלבון המתורגם או טענו את מזהה UniProt שלו.'],
    badAccession:['Enter a UniProt accession such as Q9VBY8 or Q9VBY8-1.','请输入 UniProt 编号，如 Q9VBY8 或 Q9VBY8-1。','הזינו מזהה UniProt כגון Q9VBY8 או Q9VBY8-1.'],
    badEvalue:['E-value must be a positive number between 1e-100 and 100.','E-value 必须是 1e-100 到 100 之间的正数。','E-value חייב להיות מספר חיובי בין 1e-100 ל־100.'],
    queryNumber:["query","查询","רצף"],
    queries:["queries","条查询","רצפים"],
    targets:["proteins","个蛋白","חלבונים"],
    shown:["shown","个显示","מוצגות"],
    returned:["returned","个返回","תוצאות"],
    frame:["Query frame","查询阅读框","מסגרת הקריאה"],
    sourceUser:['Pasted / uploaded sequence','粘贴／上传的序列','רצף שהודבק / הועלה'],
    runtime:['Engine','计算引擎','מנוע'],
    actual:["Search parameters","搜索参数","פרמטרים לחיפוש"],
    databaseHash:['Database SHA-256','数据库 SHA-256','SHA-256 של מסד הנתונים'],
    evalueZero:['BLAST reports 0 at its numerical precision; this is not a literal zero probability.','BLAST 在数值精度下报告为 0；不表示字面意义的零概率。','BLAST מדווח 0 בגבולות הדיוק המספרי; אין זו הסתברות אפס מילולית.'],
    queryHelp:['Tip: use the full protein first. Short conserved domains can also match unrelated members of the same family.','提示：先用完整蛋白搜索；短保守结构域也可能匹配同一超家族中的其他成员。','טיפ: התחילו עם החלבון המלא. דומיינים שמורים קצרים עלולים להתאים גם לחברים אחרים באותה משפחה.'],
    sequenceLimit:["Up to 5 sequences","最多 5 条序列","עד 5 רצפים"],
    residues:["Residue alignment","残基比对","יישור חומצות האמינו"],
    evalueHelp:["Expected number of chance matches at this score in this search database. Lower values indicate stronger evidence of sequence similarity; an E-value is not a probability of biological function.","在当前数据库中，达到该得分的随机匹配预期数。越小表示序列相似性的证据越强；它不是生物学功能的概率。","מספר ההתאמות ברמת הציון הזו הצפויות באקראי במאגר. ערך נמוך יותר תומך בדמיון ברצף; הוא אינו הסתברות לתפקיד ביולוגי."],
    bitsHelp:["Normalized alignment score for the best HSP. Higher scores indicate stronger sequence similarity.","最佳 HSP 的标准化比对得分；越高表示序列相似性越强。","ציון יישור מנורמל של ה־HSP הטוב ביותר. ציון גבוה יותר מעיד על התאמה חזקה יותר בין הרצפים."],
    identityHelp:["Percentage of identical amino acids within the best-scoring local alignment, including gaps in the alignment length.","最佳局部比对中相同氨基酸所占百分比；分母包含缺口位置。","אחוז חומצות האמינו הזהות במקטע היישור בעל הציון הגבוה ביותר. אורך היישור כולל גם פערים."],
    queryCoverHelp:["Percentage of the full query covered by the union of all aligned intervals for this target. Overlapping intervals are counted once.","同一目标的全部比对区段合并后，占完整查询序列的百分比；重叠区段只计一次。","אחוז רצף השאילתה המכוסה בכלל מקטעי היישור לחלבון הזה. אזורים חופפים נספרים פעם אחת."],
    targetCoverHelp:["Percentage of the full target protein covered by all aligned intervals. Coverage can be high for a short or partial reference protein.","全部比对区段覆盖完整目标蛋白的百分比。较短或不完整的参考蛋白也可能具有很高的覆盖度。","אחוז רצף חלבון המטרה המכוסה בכלל מקטעי היישור. גם חלבון ייחוס קצר או חלקי עשוי לקבל כיסוי גבוה."],
    hspHelp:["HSP: a high-scoring local alignment segment. One query–target pair may have several HSPs.","HSP 为高分局部比对区段；同一查询和目标之间可能有多个区段。","HSP הוא מקטע יישור מקומי בעל ציון גבוה. בין שני רצפים יכולים להיות כמה מקטעים כאלה."],
    evidenceHelp:["Quantified: abundance data available. Identified: detected by mass spectrometry, without quantitative comparisons here. Reference only: a reference sequence without matching proteomics evidence in the imported tables.","已定量：有丰度数据。已鉴定：有质谱检测证据，但此处没有定量比较。仅参考序列：导入表格中没有对应蛋白组学证据。","כומת: קיימים נתוני רמת חלבון. זוהה: זוהה בספקטרומטריית מסות, ללא השוואה כמותית כאן. רצף ייחוס בלבד: אין זיהוי תואם בטבלאות הפרוטאומיקה שיובאו."],
    matrixHelp:["BLOSUM62 is the default substitution matrix. Other matrices change how amino-acid substitutions are scored.","默认使用 BLOSUM62；不同矩阵改变氨基酸替换的评分方式。","BLOSUM62 היא מטריצת ההחלפות המוגדרת כברירת מחדל. בחירת מטריצה אחרת משנה את הניקוד להחלפות בין חומצות אמינו."],
    wordHelp:["Length of initial matching words used to seed alignments. A smaller word size may find weaker matches but can take longer.","用于启动比对的初始匹配长度。较短的种子可能找到更弱的匹配，但耗时更长。","אורך מקטע ההתאמה ההתחלתי שממנו נבנה היישור. מקטע קצר יותר עשוי לזהות התאמות חלשות יותר, אך להאריך את זמן החיפוש."],
    segHelp:["SEG masks compositionally simple regions during seeding to reduce misleading matches from low-complexity sequence.","SEG 在搜索起始匹配时屏蔽组成简单的区段，以减少低复杂度序列造成的误导性匹配。","SEG ממסך אזורים בעלי הרכב פשוט בשלב האיתור הראשוני, כדי לצמצם התאמות מטעות באזורים במורכבות נמוכה."],
  };
  Object.assign(D,{addCompare:['Add to comparison','加入比较','הוספה להשוואה'],inCompare:['In comparison','已加入比较','נוסף להשוואה'],compare:['Compare','比较','השוואה']});
  const state = { text:'', accession:'Q9VBY8',program:'blastp',evalue:'1e-5',maxTargetSeqs:50,matrix:'BLOSUM62',wordSize:3,seg:true,compBasedStats:true,minCoverage:0,minIdentity:0,source:null,result:null,groups:[],selected:null,hsp:0,running:false,loading:false,status:'ready',error:'',worker:null,controller:null,started:0,elapsed:0,timer:null,request:null};
  let api = {}, proteinMap = new Map(), mounted = false;
  const lang=()=>window.AtlasI18n?.getLanguage?.()||'en';
  const tr=k=>(D[k]||[k,k,k])[{en:0,zh:1,he:2}[lang()]??0];
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const help=(text,label)=>window.AtlasHelp?.button(text,label)||'';
  const queryCount=n=>n===1?({en:'1 query',zh:'1 条查询',he:'רצף אחד'}[lang()]):`${num(n,0)} ${tr('queries')}`;
  const targetCount=n=>n===1?({en:'1 protein',zh:'1 个蛋白',he:'חלבון אחד'}[lang()]):`${num(n,0)} ${tr('targets')}`;
  const root=()=>document.getElementById('blast-content');
  const $=s=>root()?.querySelector(s);
  const num=(n,d=1)=>Number.isFinite(Number(n))?Number(n).toLocaleString('en-US',{maximumFractionDigits:d}):'—';
  const ev=n=>Number(n)===0?'0':Number.isFinite(Number(n))?Number(n).toExponential(2):'—';
  const stamp=()=>new Date().toISOString();
  function parseQueries(text,program='blastp') {
    const raw=String(text||'').replace(/^\uFEFF/,'').trim(); if(!raw)throw new Error('inputEmpty');
    const records=[]; let current=null;
    for(const line of raw.split(/\r?\n/)){const l=line.trim();if(!l)continue;if(l.startsWith('>')){current={title:l.slice(1).trim()||`query_${records.length+1}`,sequence:''};records.push(current);}else{if(!current){current={title:'query_1',sequence:''};records.push(current);}current.sequence+=l.replace(/\s/g,'').toUpperCase();}}
    if(records.length>5)throw new Error('inputMany');
    let total=0;
    records.forEach((r,i)=>{r.id=`query_${i+1}`;r.sequence=r.sequence.replace(/\*$/,'');const isNt=program==='blastx';if(!(isNt?/^[ACGTURYSWKMBDHVN]+$/:/^[ABCDEFGHIKLMNPQRSTVWXYZUO]+$/).test(r.sequence))throw new Error('inputInvalid');if(r.sequence.length<(isNt?60:10))throw new Error('inputShort');if(!isNt&&r.sequence.length>=30&&/^[ACGTUN]+$/.test(r.sequence))throw new Error('dnaProtein');total+=r.sequence.length;});
    if(total>(program==='blastx'?90000:20000))throw new Error('inputLarge');
    return {records,total,fasta:records.map(r=>`>${r.id}\n${r.sequence.match(/.{1,80}/g).join('\n')}`).join('\n')+'\n'};
  }
  function configure(next){api=next||{};proteinMap=new Map((api.proteins||[]).flatMap(p=>[[p.id,p],[p.shortId,p]]));}
  function render(){const el=root();if(!el)return;const focused=el.contains(document.activeElement)?document.activeElement:null;const focusState=focused?.id?{id:focused.id,start:focused.selectionStart,end:focused.selectionEnd}:null;el.dataset.i18nIgnore='';el.classList.add('blast-workspace');el.dir=lang()==='he'?'rtl':'ltr';el.innerHTML=`
    <div class="page-heading blast-heading"><div class="blast-title-line"><h1>${tr('title')}</h1>${help(tr('intro'),tr('title'))}</div><span class="blast-engine-badge">BLASTP 2.14</span></div>
    <div class="blast-layout"><section class="blast-query-panel"><div class="blast-panel-heading"><h2>${tr('query')}</h2><span class="blast-local-dot">${tr('local')}${help(tr('localHelp'),tr('local'))}</span></div>
      <form id="blast-form"><fieldset ${state.running?'disabled':''}>
      <label class="blast-label">${tr('program')}<select id="blast-program" aria-label="${esc(tr('program'))}"><option value="blastp" ${state.program==='blastp'?'selected':''}>${tr('protein')}</option></select></label>
      <div class="blast-sequence-heading"><div class="blast-inline-label"><label for="blast-fasta">${tr('fasta')}</label>${help(tr('fastaHelp'),tr('fasta'))}</div><div><label class="blast-upload outline-btn" for="blast-file">${tr('upload')}<input id="blast-file" aria-label="${esc(tr('upload'))}" type="file" accept=".fa,.faa,.fasta,.fna,.txt,text/plain" class="sr-only"></label><button type="button" class="text-btn" id="blast-example" ${state.loading?'disabled':''}>${tr('example')}</button></div></div>
      <textarea id="blast-fasta" aria-label="${esc(tr('fasta'))}" rows="7" dir="ltr" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="${esc(tr('placeholder'))}">${esc(state.text)}</textarea>
      <div class="blast-sequence-meta"><span id="blast-input-count"></span><span>${tr('sequenceLimit')}</span></div>
      <div id="blast-query-source" class="blast-query-source">${sourceHTML()}</div>
      <div class="blast-accession"><label class="blast-label"><span class="blast-inline-label">${tr('accession')}${help(tr('accessionHelp'),tr('accession'))}</span><input id="blast-accession" aria-label="${esc(tr('accession'))}" dir="ltr" value="${esc(state.accession)}" placeholder="Q9VBY8" autocomplete="off" spellcheck="false"></label><button type="button" id="blast-load-accession" class="outline-btn" ${state.loading?'disabled':''}>${tr('load')}</button></div>
      <details class="blast-settings" ${state.advancedOpen?'open':''}><summary>${tr('advanced')} <span>BLASTP</span></summary><div class="blast-settings-grid"><label class="blast-label"><span class="blast-inline-label">${tr('evalue')}${help(tr('evalueHelp'),tr('evalueHead'))}</span><input id="blast-evalue" aria-label="${esc(tr('evalue'))}" dir="ltr" value="${esc(state.evalue)}" inputmode="text" required></label><label class="blast-label">${tr('maxHits')}<select id="blast-max-hits" aria-label="${esc(tr('maxHits'))}">${[25,50,100].map(n=>`<option value="${n}" ${Number(state.maxTargetSeqs)===n?'selected':''}>${n}</option>`).join('')}</select></label><label class="blast-label"><span class="blast-inline-label">${tr('matrix')}${help(tr('matrixHelp'),tr('matrix'))}</span><select id="blast-matrix" aria-label="${esc(tr('matrix'))}">${['BLOSUM45','BLOSUM62','BLOSUM80'].map(s=>`<option ${state.matrix===s?'selected':''}>${s}</option>`).join('')}</select></label><label class="blast-label"><span class="blast-inline-label">${tr('word')}${help(tr('wordHelp'),tr('word'))}</span><select id="blast-word" aria-label="${esc(tr('word'))}">${[2,3].map(n=>`<option value="${n}" ${Number(state.wordSize)===n?'selected':''}>${n}</option>`).join('')}</select></label></div><div class="blast-checks"><label><input id="blast-seg" aria-label="${esc(tr('seg'))}" type="checkbox" ${state.seg?'checked':''}>${tr('seg')}${help(tr('segHelp'),tr('seg'))}</label><label><input id="blast-comp" aria-label="${esc(tr('comp'))}" type="checkbox" ${state.compBasedStats?'checked':''}>${tr('comp')}${help(tr('compHelp'),tr('comp'))}</label></div></details>
      </fieldset><div class="blast-run-row"><button type="submit" class="primary-btn" id="blast-run" ${state.running||state.loading?'disabled':''}>${state.running?tr('preparing'):tr('run')}<span aria-hidden="true">→</span></button><button type="button" class="outline-btn" id="blast-cancel" ${!state.running&&!state.loading?'hidden':''}>${tr('cancel')}</button><span id="blast-elapsed">${state.running?num(state.elapsed,0)+' '+tr('seconds'):''}</span></div>
      </form><div id="blast-status" class="blast-status" role="status" aria-live="polite"></div><div id="blast-error" class="blast-error" role="alert" ${state.error?'':'hidden'}>${esc(state.error)}</div>
    </section><aside class="blast-context"><div class="blast-database-card"><div class="blast-inline-label tiny-label">${tr('database')}${help(tr('notNr'),tr('database'))}</div><h3><i>${tr('dbName')}</i></h3><div class="blast-db-count">46,519 <span>${tr('targets')}</span></div><p class="blast-reference-version" dir="ltr">ANISEED · Botznik2013</p><div class="blast-db-line"></div><div class="blast-inline-label blast-candidate-note"><strong>${tr('meaning')}</strong>${help(tr('meaningHelp'),tr('meaning'))}</div></div></aside></div>
    <section id="blast-results" class="blast-results" aria-live="polite"></section>`;
    bind();renderStatus();renderResults();updateInputCount();mounted=true;if(focusState){const target=document.getElementById(focusState.id);if(target&&!target.disabled){target.focus({preventScroll:true});if(typeof focusState.start==='number'&&target.setSelectionRange)try{target.setSelectionRange(focusState.start,focusState.end);}catch{}}}
  }
  function sourceHTML(){if(!state.source)return '';const s=state.source;return `<span>${tr('source')}: </span>${s.url?`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`:esc(s.label)}${s.length?` <span>· ${s.length} aa</span>`:''}${s.isoform?` <span>· ${esc(s.isoform)}</span>`:''}`;}
  function updateInputCount(){const out=$('#blast-input-count');if(!out)return;try{const q=parseQueries(state.text,state.program);out.textContent=`${queryCount(q.records.length)} · ${num(q.total,0)} ${state.program==='blastx'?'nt':'aa'}`;}catch{out.textContent=state.text.trim()?`${num(state.text.replace(/^>.*$/gm,'').replace(/\s/g,'').length,0)} ${state.program==='blastx'?'nt':'aa'}`:'';}}
  function renderStatus(){const el=$('#blast-status');if(!el)return;const message=D[state.status]?tr(state.status):state.status;el.classList.toggle('is-running',state.running||state.loading);el.innerHTML=`${state.running||state.loading?'<span class="blast-spinner" aria-hidden="true"></span>':'<span class="blast-ready" aria-hidden="true"></span>'}<span>${esc(message)}</span>`;}
  function setError(message){state.error=message;const el=$('#blast-error');if(el){el.hidden=!message;el.textContent=message;}}
  function setStatus(message){state.status=message;renderStatus();}
  function bind(){
    $('#blast-form').addEventListener('submit',event=>{event.preventDefault();run();});
    $('#blast-fasta').addEventListener('input',e=>{state.text=e.target.value;state.source=null;$('#blast-query-source').innerHTML='';updateInputCount();});
    $('#blast-accession').addEventListener('input',e=>state.accession=e.target.value);
    $('#blast-program').addEventListener('change',e=>{state.program=e.target.value;updateInputCount();});
    $('#blast-evalue').addEventListener('input',e=>state.evalue=e.target.value);
    $('#blast-max-hits').addEventListener('change',e=>state.maxTargetSeqs=Number(e.target.value));
    $('#blast-matrix').addEventListener('change',e=>state.matrix=e.target.value);
    $('#blast-word').addEventListener('change',e=>state.wordSize=Number(e.target.value));
    $('#blast-seg').addEventListener('change',e=>state.seg=e.target.checked);
    $('#blast-comp').addEventListener('change',e=>state.compBasedStats=e.target.checked);
    $('.blast-settings').addEventListener('toggle',e=>state.advancedOpen=e.target.open);
    $('#blast-example').addEventListener('click',loadExample);$('#blast-load-accession').addEventListener('click',loadAccession);$('#blast-cancel').addEventListener('click',cancel);
    $('#blast-file').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>2*1024*1024){setError(tr('fileError'));return;}try{const text=await file.text();if(text.includes('\0'))throw Error();state.text=text;state.source={label:file.name};setError('');render();}catch{setError(tr('fileError'));}});
    $('#blast-results').addEventListener('click',resultClick);
    $('#blast-results').addEventListener('input',e=>{if(e.target.id==='blast-min-coverage'||e.target.id==='blast-min-identity'){const n=Math.min(100,Math.max(0,Number(e.target.value)||0));state[e.target.id==='blast-min-coverage'?'minCoverage':'minIdentity']=n;renderHitArea();}});
    $('#blast-results').addEventListener('change',e=>{if(e.target.id==='blast-hsp'){state.hsp=Number(e.target.value);renderAlignment();}});
  }
  async function loadExample(){if(state.running||state.loading)return;state.loading=true;state.controller=new AbortController();setError('');setStatus('loading');render();try{const response=await fetch('data/examples/staccato.json',{signal:state.controller.signal});if(!response.ok)throw Error();const item=await response.json();state.text=item.fasta||`>${item.accession}\n${item.sequence}`;state.program='blastp';state.source={label:`${item.accession} · ${item.name}`,url:item.sources.uniprot,length:item.length,isoform:item.isoform,sequenceSha256:item.sequenceSha256,retrievedAt:item.retrievedAt};state.status='ready';}catch(error){if(error.name!=='AbortError')state.error=tr('fetchError');}finally{state.loading=false;state.controller=null;render();}}
  async function loadAccession(){if(state.running||state.loading)return;const acc=state.accession.trim().toUpperCase();if(!/^(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})(?:-\d+)?$/.test(acc)){setError(tr('badAccession'));return;}state.loading=true;state.controller=new AbortController();setError('');state.status='loading';render();try{const response=await fetch(`https://rest.uniprot.org/uniprotkb/${encodeURIComponent(acc)}.fasta`,{signal:state.controller.signal});if(!response.ok)throw Error();const text=await response.text();if(!text.startsWith('>'))throw Error();const parsed=parseQueries(text,'blastp');state.text=text;state.program='blastp';state.source={label:acc,url:`https://www.uniprot.org/uniprotkb/${encodeURIComponent(acc)}/entry`,length:parsed.total,retrievedAt:stamp()};state.status='ready';}catch(error){if(error.name!=='AbortError')state.error=tr('fetchError');}finally{state.loading=false;state.controller=null;render();}}
  async function run(){if(state.running||state.loading)return;let parsed;try{parsed=parseQueries(state.text,state.program);const e=Number(state.evalue);if(!Number.isFinite(e)||e<1e-100||e>100)throw Error('badEvalue');}catch(e){setError(D[e.message]?tr(e.message):e.message);return;}
    state.error='';state.running=true;state.status='preparing';state.elapsed=0;state.started=performance.now();state.result=null;state.groups=[];state.selected=null;state.hsp=0;
    const options={evalue:Number(state.evalue),maxTargetSeqs:Number(state.maxTargetSeqs),matrix:state.matrix,wordSize:Number(state.wordSize),seg:state.seg?'yes':'no',compBasedStats:state.compBasedStats?2:0};
    state.request={program:state.program,queryFasta:parsed.fasta,queries:parsed.records.map(r=>({id:r.id,title:r.title,length:r.sequence.length})),options,querySource:state.source||{label:tr('sourceUser')},submittedAt:stamp()};
    render();state.timer=setInterval(()=>{state.elapsed=Math.floor((performance.now()-state.started)/1000);const el=$('#blast-elapsed');if(el)el.textContent=`${state.elapsed} ${tr('seconds')}`;},1000);
    try{state.worker=new Worker('blast-worker.js');state.worker.onmessage=onMessage;state.worker.onerror=event=>finishError(event.message||'WebAssembly worker failed.');state.worker.postMessage({type:'search',queryFasta:parsed.fasta,program:state.program,options});}catch(e){finishError(e.message);}
  }
  function finish(){clearInterval(state.timer);state.timer=null;state.running=false;state.worker?.terminate();state.worker=null;state.elapsed=Math.round((performance.now()-state.started)/1000);}
  function finishError(message){finish();state.error=message||tr('error');state.status='error';render();}
  function onMessage(event){const m=event.data||{};if(m.type==='progress'||m.type==='status'){setStatus(m.stage==='searching'?'searching':m.stage==='loading'?'engineLoading':m.message||m.stage||'preparing');return;}if(m.type==='error'){finishError(m.message||m.error);return;}if(m.type==='result'||m.type==='results'){const result=m.result||m;finish();state.result={...result,request:state.request,completedAt:stamp(),elapsedSeconds:state.elapsed};state.groups=groupHits(result.hits||result.rows||[]);state.selected=state.groups[0]?.key||null;state.status='complete';state.error='';render();document.dispatchEvent(new Event('atlas-blast-results'));}}
  function cancel(){state.controller?.abort();state.controller=null;state.loading=false;if(state.running)finish();state.status='canceled';state.error='';render();}
  function normalizeId(value){return String(value||'').replace(/^lcl\|/,'').replace(/^gnl\|[^|]+\|/,'');}
  function lookup(id){const clean=normalizeId(id);return proteinMap.get(clean)||proteinMap.get(clean.replace(/^Boschl\.CG\.Botznik2013\./,''));}
  function intervalCoverage(hsps,start,end,length){if(!(length>0))return 0;const a=hsps.map(h=>[Math.min(Number(h[start]),Number(h[end])),Math.max(Number(h[start]),Number(h[end]))]).filter(x=>x.every(Number.isFinite)).sort((x,y)=>x[0]-y[0]);let sum=0,left=null,right=null;for(const x of a){if(left===null){[left,right]=x;}else if(x[0]<=right+1){right=Math.max(right,x[1]);}else{sum+=right-left+1;[left,right]=x;}}if(left!==null)sum+=right-left+1;return Math.min(100,100*sum/length);}
  function groupHits(hits){const map=new Map();for(const raw of hits){const h={...raw,queryId:String(raw.queryId??raw.qseqid??'query_1'),subjectId:normalizeId(raw.subjectId??raw.sseqid??raw.targetId??raw.id),pident:Number(raw.pident??raw.identity),bitscore:Number(raw.bitscore??raw.bitScore),evalue:Number(raw.evalue),qlen:Number(raw.qlen),slen:Number(raw.slen),qstart:Number(raw.qstart),qend:Number(raw.qend),sstart:Number(raw.sstart),send:Number(raw.send),length:Number(raw.length),qseq:String(raw.qseq||''),sseq:String(raw.sseq||'')};const key=h.queryId+'\n'+h.subjectId;if(!map.has(key))map.set(key,{key,queryId:h.queryId,subjectId:h.subjectId,hsps:[]});map.get(key).hsps.push(h);}
    return [...map.values()].map(g=>{g.hsps.sort((a,b)=>b.bitscore-a.bitscore||a.evalue-b.evalue);g.best=g.hsps[0];g.evalue=Math.min(...g.hsps.map(h=>h.evalue));g.queryCoverage=intervalCoverage(g.hsps,'qstart','qend',g.best.qlen);g.targetCoverage=intervalCoverage(g.hsps,'sstart','send',g.best.slen);g.protein=lookup(g.subjectId);g.query=state.request?.queries.find(q=>q.id===g.queryId);return g;}).sort((a,b)=>a.queryId.localeCompare(b.queryId)||a.evalue-b.evalue||b.best.bitscore-a.best.bitscore);
  }
  function filtered(){return state.groups.filter(g=>g.queryCoverage+1e-8>=state.minCoverage&&g.best.pident+1e-8>=state.minIdentity);}
  function renderResults(){const out=$('#blast-results');if(!out)return;if(!state.result){out.innerHTML=`<div class="blast-empty"><div class="blast-empty-mark" aria-hidden="true">≋</div><h2>${tr('noResult')}${help(tr('noResultHelp'),tr('results'))}</h2></div>`;return;}
    out.innerHTML=`<div class="blast-results-heading"><div><h2>${tr('results')}</h2><p class="blast-help">${queryCount(state.request.queries.length)} · ${targetCount(state.groups.length)} · ${state.elapsed} s</p></div><div class="blast-export-actions"><button class="outline-btn" data-blast-export="tsv">${tr('exportTsv')}</button><button class="outline-btn" data-blast-export="json">${tr('exportJson')}</button><button class="outline-btn" data-blast-export="fasta" ${!state.groups.length?'disabled':''}>${tr('exportFasta')}</button></div></div>
    <div class="blast-filter-bar"><strong class="blast-inline-label">${tr('filter')}${help(tr('postFilter'),tr('filter'))}</strong><label>${tr('queryCoverage')}<input id="blast-min-coverage" aria-label="${esc(tr('queryCoverage'))}" type="number" min="0" max="100" value="${state.minCoverage}"></label><label>${tr('identity')}<input id="blast-min-identity" aria-label="${esc(tr('identity'))}" type="number" min="0" max="100" value="${state.minIdentity}"></label><span id="blast-filter-count"></span></div><div id="blast-hit-area"></div><div id="blast-alignment"></div>${(state.result.warnings||[]).length?`<details class="blast-provenance"><summary>${tr('warnings')}</summary><pre>${esc(state.result.warnings.join('\n'))}</pre></details>`:''}<details class="blast-provenance"><summary>${tr('parameters')}</summary><dl><div><dt>${tr('runtime')}</dt><dd>${esc(typeof state.result.engine==='object'?JSON.stringify(state.result.engine):state.result.engine||'NCBI BLAST')}</dd></div><div><dt>${tr('database')}</dt><dd>${esc(typeof state.result.database==='object'?JSON.stringify(state.result.database):state.result.database||'ANISEED Botznik2013 · 46,519 proteins')}</dd></div><div><dt>${tr('actual')}</dt><dd><code>${esc(JSON.stringify(state.result.parameters||state.request.options))}</code></dd></div><div><dt>${tr('source')}</dt><dd>${esc(state.request.querySource.label)} · ${esc(state.result.completedAt)}</dd></div></dl></details>`;renderHitArea();}
  function renderHitArea(){const out=$('#blast-hit-area');if(!out)return;const list=filtered();const count=$('#blast-filter-count');if(count)count.textContent=`${list.length} ${tr('shown')} / ${state.groups.length} ${tr('returned')}`;if(!list.length){out.innerHTML=`<div class="blast-empty"><h3>${state.groups.length?tr('filteredEmpty'):tr('noHits')}</h3>${state.groups.length?'':`<div class="blast-inline-label blast-empty-hint">${help(tr('noHitsHelp'),tr('noHits'))}</div>`}</div>`;$('#blast-alignment').innerHTML='';return;}if(!list.some(g=>g.key===state.selected)){state.selected=list[0].key;state.hsp=0;}
    out.innerHTML=`<div class="blast-table-scroll"><table class="blast-hit-table"><thead><tr><th>#</th><th>${tr('compare')}</th><th>${tr('hit')}</th><th>${tr('evidence')}${help(tr('evidenceHelp'),tr('evidence'))}</th><th>${tr('evalueHead')}${help(tr('evalueHelp'),tr('evalueHead'))}</th><th>${tr('bitscore')}${help(tr('bitsHelp'),tr('bitscore'))}</th><th>${tr('identityHead')}${help(tr('identityHelp'),tr('identityHead'))}</th><th>${tr('coverageHead')}${help(tr('queryCoverHelp'),tr('coverageHead'))}</th><th>${tr('targetCover')}${help(tr('targetCoverHelp'),tr('targetCover'))}</th><th>HSP${help(tr('hspHelp'),'HSP')}</th></tr></thead><tbody>${list.map((g,i)=>`<tr class="${state.selected===g.key?'is-selected':''}"><td>${i+1}</td><td>${g.protein?compareButton(g.protein.id,true):'—'}</td><td><button type="button" class="blast-hit-link" data-blast-hit="${esc(g.key)}">${esc(g.protein?.name||g.subjectId)}</button><span class="blast-id" dir="ltr">${esc(g.protein?.shortId||g.subjectId)}</span>${state.request.queries.length>1?`<span class="blast-query-label">${esc(g.query?.title||g.queryId)}</span>`:''}</td><td><span class="blast-evidence ${esc(g.protein?.evidence||'reference')}">${tr(g.protein?.evidence||'reference')}</span></td><td class="blast-number" ${g.evalue===0?`title="${esc(tr('evalueZero'))}"`:""}>${ev(g.evalue)}</td><td class="blast-number">${num(g.best.bitscore)}</td><td class="blast-number">${num(g.best.pident)}%</td><td class="blast-number"><span class="blast-coverage-bar"><i style="width:${g.queryCoverage.toFixed(2)}%"></i></span>${num(g.queryCoverage)}%</td><td class="blast-number">${num(g.targetCoverage)}%</td><td class="blast-number">${g.hsps.length}</td></tr>`).join('')}</tbody></table></div>`;renderAlignment();}
  function coverageSVG(g,h){const width=780,left=92,right=35,range=width-left-right;const qlen=h.qlen,slen=h.slen;return `<svg class="blast-alignment-map" viewBox="0 0 780 135" role="img" aria-label="${esc(tr('alignment'))}" dir="ltr"><text x="0" y="37">${tr('qLabel')}</text><text x="0" y="94">${tr('sLabel')}</text><line x1="${left}" y1="32" x2="${width-right}" y2="32" class="blast-track"/><line x1="${left}" y1="89" x2="${width-right}" y2="89" class="blast-track"/>${g.hsps.map((x,i)=>{const qx=left+(Math.min(x.qstart,x.qend)-1)/qlen*range,qw=Math.max(2,(Math.abs(x.qend-x.qstart)+1)/qlen*range),sx=left+(Math.min(x.sstart,x.send)-1)/slen*range,sw=Math.max(2,(Math.abs(x.send-x.sstart)+1)/slen*range);return `<path d="M${qx},39 L${sx},82 L${sx+sw},82 L${qx+qw},39 Z" fill="${i===state.hsp?'#4763e8':'#c5cde2'}" opacity="${i===state.hsp?'.12':'.035'}"/><rect x="${qx}" y="25" width="${qw}" height="14" rx="2" fill="${i===state.hsp?'#4763e8':'#b4c0de'}"/><rect x="${sx}" y="82" width="${sw}" height="14" rx="2" fill="${i===state.hsp?'#0b9e92':'#b5dcd6'}"/>`;}).join('')}<text x="${left}" y="15">1</text><text x="${width-right}" y="15" text-anchor="end">${qlen} ${state.request.program==='blastx'?'nt':'aa'}</text><text x="${left}" y="117">1</text><text x="${width-right}" y="117" text-anchor="end">${slen} aa</text></svg>`;}
  function alignmentHTML(h,program){const blocks=[],qseq=h.qseq,sseq=h.sseq;let qp=h.qstart,sp=h.sstart;const qs=h.qend>=h.qstart?1:-1,ss=h.send>=h.sstart?1:-1,mul=program==='blastx'?3:1;for(let i=0;i<qseq.length;i+=60){const q=qseq.slice(i,i+60),s=sseq.slice(i,i+60),qc=q.replace(/-/g,'').length,sc=s.replace(/-/g,'').length,qe=qc?qp+qs*(qc*mul-1):qp,se=sc?sp+ss*(sc-1):sp;let qh='',sh='',mh='';for(let j=0;j<q.length;j++){const identical=q[j]===s[j]&&q[j]!=='-',gap=q[j]==='-'||s[j]==='-';qh+=`<span class="${identical?'is-identical':gap?'is-gap':'is-mismatch'}">${esc(q[j])}</span>`;sh+=`<span class="${identical?'is-identical':gap?'is-gap':'is-mismatch'}">${esc(s[j]||' ')}</span>`;mh+=identical?'|':' ';}blocks.push(`<div class="blast-alignment-block"><div><b>Query</b><em>${qp}</em><code>${qh}</code><em>${qe}</em></div><div class="blast-matchline"><b></b><em></em><code>${mh}</code><em></em></div><div><b>Target</b><em>${sp}</em><code>${sh}</code><em>${se}</em></div></div>`);qp+=qs*qc*mul;sp+=ss*sc;}
    return blocks.join('');}
  function renderAlignment(){const out=$('#blast-alignment');if(!out)return;const g=state.groups.find(x=>x.key===state.selected);if(!g){out.innerHTML='';return;}state.hsp=Math.min(state.hsp,g.hsps.length-1);const h=g.hsps[state.hsp];out.innerHTML=`<article class="blast-alignment-card"><div class="blast-alignment-heading"><div><div class="tiny-label">${tr('alignment')}</div><h3>${esc(g.protein?.name||g.subjectId)}</h3><span class="blast-id" dir="ltr">${esc(g.subjectId)}</span></div>${g.protein?`<div class="blast-record-actions">${compareButton(g.protein.id)}${api.openProteinTab?`<button class="outline-btn" data-blast-domains="${esc(g.protein.id)}">${tr('viewDomains')}</button>`:''}<button class="primary-btn" data-blast-open="${esc(g.protein.id)}">${tr('open')} →</button></div>`:''}</div><label class="blast-hsp-label"><span class="blast-inline-label">${tr('hsp')}${help(tr('hspHelp'),tr('hsp'))}</span><select id="blast-hsp" aria-label="${esc(tr('hsp'))}">${g.hsps.map((x,i)=>`<option value="${i}" ${i===state.hsp?'selected':''}>${i+1} · ${x.qstart}–${x.qend} → ${x.sstart}–${x.send} · ${num(x.bitscore)} bits</option>`).join('')}</select></label>${coverageSVG(g,h)}${g.protein?`<section class="blast-domain-section"><div class="blast-domain-heading"><h4 class="blast-inline-label">${tr('targetDomains')}${help(tr('domainRange'),tr('targetDomains'))}</h4><span class="blast-domain-range" dir="ltr">${Math.min(h.sstart,h.send)}–${Math.max(h.sstart,h.send)} aa</span></div><div class="blast-domain-summary" role="status">${tr('domainLoading')}</div></section>`:''}<div class="blast-hsp-stats"><span>${tr('evalueHead')}: <strong ${h.evalue===0?`title="${esc(tr('evalueZero'))}"`:""}>${ev(h.evalue)}</strong></span><span>${tr('bitscore')}: <strong>${num(h.bitscore)}</strong></span><span>${tr('identityHead')}: <strong>${num(h.pident)}%</strong></span><span>${num(h.length,0)} aa</span>${h.qframe?`<span>${tr('frame')}: ${esc(h.qframe)}</span>`:''}</div><div class="blast-inline-label blast-residue-heading">${tr('residues')}${help(tr('alignHelp'),tr('residues'))}</div><div class="blast-residue-scroll" dir="ltr">${alignmentHTML(h,state.request.program)}</div></article>`;const domainContainer=out.querySelector('.blast-domain-summary');if(domainContainer)renderTargetDomains(domainContainer,g.protein,h);}
  function renderTargetDomains(container,protein,hsp){
    if(!window.AtlasDomains?.renderSummary){container.textContent=tr('domainUnavailable');return;}
    const ranges=[{start:Math.min(hsp.sstart,hsp.send),end:Math.max(hsp.sstart,hsp.send)}];
    Promise.resolve().then(()=>window.AtlasDomains.renderSummary(container,protein,{ranges,compact:true})).catch(()=>{if(container.isConnected)container.textContent=tr('domainUnavailable');});
  }
  function compareButton(id,compact=false){const selected=!!api.isCompared?.(id);return `<button type="button" class="outline-btn blast-compare-button ${selected?'is-compared':''}" data-blast-compare="${esc(id)}" aria-pressed="${selected}" aria-label="${esc(tr(selected?'inCompare':'addCompare'))} · ${esc(id)}" title="${esc(tr(selected?'inCompare':'addCompare'))}">${compact?(selected?'✓':'+'):(selected?'✓ '+tr('inCompare'):'+ '+tr('addCompare'))}</button>`;}
  async function resultClick(e){const cmp=e.target.closest('[data-blast-compare]');if(cmp){api.toggleCompare?.(cmp.dataset.blastCompare);return;}const hit=e.target.closest('[data-blast-hit]');if(hit){state.selected=hit.dataset.blastHit;state.hsp=0;renderHitArea();return;}const domains=e.target.closest('[data-blast-domains]');if(domains){api.openProteinTab?.(domains.dataset.blastDomains,'domains');return;}const open=e.target.closest('[data-blast-open]');if(open){api.openProtein?.(open.dataset.blastOpen);return;}const exp=e.target.closest('[data-blast-export]');if(exp){const kind=exp.dataset.blastExport;if(kind==='json')download(JSON.stringify(state.result,null,2),'Botryllus_BLAST_results.json','application/json');if(kind==='tsv')download(exportTSV(),'Botryllus_BLAST_hits.tsv','text/tab-separated-values;charset=utf-8');if(kind==='fasta'){exp.disabled=true;try{const seen=new Set(),ps=filtered().map(g=>g.protein).filter(p=>p&&!seen.has(p.id)&&seen.add(p.id));const records=[];for(const p of ps){const seq=await api.getSequence(p);records.push(`>${p.id} ${p.name||''}\n${seq.match(/.{1,80}/g).join('\n')}`);}download(records.join('\n')+'\n','Botryllus_BLAST_hit_proteins.fasta','text/plain;charset=utf-8');}catch(e){api.toast?.(e.message);}finally{exp.disabled=false;}}}}
  const tsvCell=v=>String(v??'').replace(/[\t\r\n]+/g,' ');
  function exportTSV(){const fields=['query_id','query_title','target_id','target_annotation','atlas_evidence','evalue','bit_score','identity_percent_best_HSP','query_coverage_percent_all_HSPs','target_coverage_percent_all_HSPs','HSP_count','qstart_best','qend_best','sstart_best','send_best','query_length','target_length'];const rows=filtered().map(g=>[g.queryId,g.query?.title,g.subjectId,g.protein?.name||'',g.protein?.evidence||'reference',g.evalue,g.best.bitscore,g.best.pident,g.queryCoverage,g.targetCoverage,g.hsps.length,g.best.qstart,g.best.qend,g.best.sstart,g.best.send,g.best.qlen,g.best.slen]);const meta=[`# Program: ${state.request.program}`,`# Parameters: ${JSON.stringify(state.result.parameters||state.request.options)}`,`# Engine: ${JSON.stringify(state.result.engine||'NCBI BLAST')}`,`# Database: ${JSON.stringify(state.result.database||'ANISEED Botznik2013')}`,`# Completed: ${state.result.completedAt}`,`# Display filters: query_coverage >= ${state.minCoverage}%; best_HSP_identity >= ${state.minIdentity}%`];return meta.join('\n')+'\n'+[fields,...rows].map(r=>r.map(tsvCell).join('\t')).join('\n')+'\n';}
  function download(text,name,type){if(api.downloadText)return api.downloadText(text,name,type);const blob=new Blob([text],{type}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
  const sessionKeys=['text','accession','program','evalue','maxTargetSeqs','matrix','wordSize','seg','compBasedStats','minCoverage','minIdentity','source','result','request','selected','hsp','advancedOpen','elapsed'];
  function getSession(){const out={};sessionKeys.forEach(key=>out[key]=key==='advancedOpen'?!!state[key]:state[key]);return JSON.parse(JSON.stringify(out));}
  function restoreSession(snapshot){
    if(state.running||state.loading)throw new Error('Wait for the current search to finish.');
    const copy=JSON.parse(JSON.stringify(snapshot||emptySession));
    sessionKeys.forEach(key=>{if(Object.prototype.hasOwnProperty.call(copy,key))state[key]=copy[key];});
    state.request=state.result?.request||copy.request||null;
    state.groups=state.result?groupHits(state.result.hits||state.result.rows||[]):[];
    if(!state.groups.some(group=>group.key===state.selected)){state.selected=state.groups[0]?.key||null;state.hsp=0;}
    const selected=state.groups.find(group=>group.key===state.selected);state.hsp=selected?Math.max(0,Math.min(Number(state.hsp)||0,selected.hsps.length-1)):0;
    state.error='';state.status=state.result?'complete':'ready';
    if(mounted)render();
    document.dispatchEvent(new Event('atlas-blast-results'));
  }
  const emptySession=getSession();
  window.AtlasBlast={configure,render,cancel,parseQueries,intervalCoverage,groupHits,getSession,restoreSession,isBusy:()=>state.running||state.loading,getResult:()=>state.result};
  document.addEventListener('atlas-compare-change',()=>{if(mounted)renderHitArea();});
  document.addEventListener('atlas-language-change',()=>{if(mounted)render();});
})();

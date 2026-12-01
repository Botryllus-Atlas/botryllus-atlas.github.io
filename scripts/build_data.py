#!/usr/bin/env python3
"""Build the Atlas from published files, preserving author statistics and identifiers.

Usage: python build_data.py --source-dir PATH --output-dir PATH
Requires openpyxl. No network access is performed. Input checksums are retained.
"""
from __future__ import annotations
import argparse
import collections
import datetime as dt
import gzip
import hashlib
import json
import math
from pathlib import Path
import re
import shutil
import openpyxl

PREFIX = 'Boschl.CG.Botznik2013.'
COMP_SHEETS = {'CW':'Prot_Rel_Quant_C-vs-W','CT':'Prot_Rel_Quant_C-vs-T','TW':'Prot_Rel_Quant_T-vs-W'}

def load_json(path, default=None):
    return json.loads(path.read_text()) if path.exists() else default

def number(x):
    if x is None or isinstance(x, bool): return None
    try:
        v=float(x)
        return v if math.isfinite(v) else None
    except (TypeError,ValueError): return None

def dump(path, obj):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'),allow_nan=False))

def fasta(path):
    op=gzip.open if path.suffix=='.gz' else open
    records={}; descriptions={}; key=None; seq=[]
    with op(path,'rt') as f:
        for line in f:
            line=line.strip()
            if line.startswith('>'):
                if key is not None: records[key]=''.join(seq)
                header=line[1:]; key=header.split()[0]; seq=[]
                descriptions[key]=header[len(key):].strip()
            elif line: seq.append(line)
    if key is not None: records[key]=''.join(seq)
    return records,descriptions

def shard(pid): return f'{hashlib.md5(pid.encode()).digest()[0]%64:02x}'

def readable_annotation(value):
    if not value or value=='-':return 'Uncharacterized protein'
    return re.sub(r'^[A-Z][A-Z0-9_]*\.\d+(?=[A-Za-z])','',str(value)).strip()

TAG_RULES = {
 'recognition':r'fester|histocompatibility|\bfuhc\b|\bbhf\b',
 'adhesion':r'cadherin|catenin|integrin|adhesion|selectin|nectin',
 'junction':r'junction|scribble|polarity|\bZO-\d|zonula|claudin|occludin|multiple PDZ',
 'membrane':r'vesicle|vesicular|synapt|syntaxin|exocyst|endocyt|exocyt|SNAP|VAMP|Rab[- ]?\d|SNARE|sorting nexin|membrane fusion',
 'cytoskeleton':r'\bactin\b|\btubulin\b|\bmicrotubul|\bcytoskelet|\bmyosin\b|\bdynein\b|\bkinesin\b|\bgelsolin\b|\bcofilin\b|\bfilamin\b|\bspectrin\b|\bCDC42\b|\bRho[- ]?GTP',
 'ecm':r'collagen|fibrillin|fibronectin|laminin|extracellular matrix|proteoglycan|ADAMTS|metalloprote|collagenase',
 'metabolism':r'metaboli|dehydrogenase|oxidoreductase|glycoly|ATP synth|TCA cycle|mitochondri|aldolase',
 'immune':r'immun|complement|lectin|phenoloxidase|phenol oxidase|histocompatibility|fester|toll-like',
 'uncharacterized':r'uncharacterized|hypothetical|unknown function'
}
TAG_ZH={'recognition':['异体识别','融合识别','组织相容性','融合','排斥'], 'adhesion':['细胞黏附','黏附','粘附'], 'junction':['细胞连接','连接','上皮极性'], 'membrane':['膜运输','囊泡运输','膜融合','胞吞','胞吐'], 'cytoskeleton':['细胞骨架','骨架'], 'ecm':['细胞外基质','基质','被囊'], 'metabolism':['代谢','能量'], 'immune':['免疫'], 'uncharacterized':['未知','未表征']}
TERM_ZH=[('cadherin',['钙黏蛋白','钙粘蛋白']),('protocadherin',['原钙黏蛋白']),('catenin',['连环蛋白']),('integrin',['整合素']),('actin',['肌动蛋白']),('tubulin',['微管蛋白']),('collagen',['胶原蛋白']),('fibrillin',['原纤维蛋白']),('syntaxin',['突触融合蛋白']),('synaptosomal-associated protein 29',['SNAP29','突触小体相关蛋白29']),('vesicle-associated membrane protein 3',['VAMP3','囊泡相关膜蛋白3']),('tight junction protein ZO-2',['ZO2','紧密连接蛋白']),('hsp40',['热休克蛋白']),('dynamin',['发动蛋白']),('dynein',['动力蛋白'])]

CORE_ALIASES={
 'chrUn.g63115.01.p':('FuHC-sec-related histocompatibility ligand',['FuHC','FuHC-sec','分泌型组织相容性配体']),
 'chrUn.g45334.01.p':('FuHC-related fragment (legacy annotation)',['FuHC','旧注释片段']),
 'chrUn.g64823.01.p':('FuHC-tm-related histocompatibility ligand',['FuHC','FuHC-tm','膜型组织相容性配体']),
 'chrUn.g62994.01.p':('FuHC-tm-related histocompatibility ligand',['FuHC','FuHC-tm','膜型组织相容性配体']),
 'chrUn.g14872.01.p':('Secreted fester-related protein',['Fester','FF1','融合识别受体']),
 'chr7.g08790.01.p':('Uncle fester-related protein',['Uncle fester','FF3','排斥识别受体']),
 'chr5.g61869.01.p':('Fester-family-like candidate (low similarity)',['Fester family','低相似度家族候选']),
 'chr9.g57506.01.p':('BHF-related histocompatibility factor',['BHF','组织相容性因子']),
 'chrUn.g63111.01.p':('HSP40L-related protein',['HSP40L','融合识别']),
 'chrUn.g29794.01.p':('HSP40L-related protein',['HSP40L','融合识别']),
 'chrUn.g19800.01.p':('HSP40L-related fragment',['HSP40L','融合识别'])
}
CORE_NOTES={
 'chrUn.g45334.01.p':'旧注释写作膜型片段，但其同源参考主要匹配 FuHC-sec；不能据此认定检测到真正的 FuHC-tm。',
 'chr5.g61869.01.p':'作者注释与 Uncle fester 的平均相似度仅 45.84%；作为家族样候选保留，不认定为确切的 Uncle fester。',
 'chrUn.g63115.01.p':'与已知 FuHC-sec 参考蛋白的同源注释强匹配。S1 有鉴定证据，但未进入最终定量表；没有可用的组间倍数或 p 值。'
}

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--source-dir',type=Path,default=Path('/workspace/scratch/f384abb4cc3b'))
    ap.add_argument('--output-dir',type=Path,default=Path(__file__).resolve().parents[1]/'dist/data')
    args=ap.parse_args(); base=args.source_dir; out=args.output_dir; out.mkdir(parents=True,exist_ok=True)
    d24=base/'proteomics2024_supp'; inv=base/'proteomics_inventory'; ref=base/'reference_sequences'
    seqpath=ref/'botznik-proteins_ReduceWithoutTrmonoExon1kb_goodNomenclature.aa'
    seqs,_=fasta(seqpath); assert len(seqs)==46519
    current,current_desc=fasta(ref/'GCF_051294905.1_Bs_hap1_protein.faa.gz')
    matches=load_json(ref/'aniseed_to_refseq_exact_sequence_matches.json',{})
    w2=openpyxl.load_workbook(d24/'pmic13814-sup-0005-tables2.xlsx',read_only=True,data_only=True)
    annotations={}; ann_functions={}
    for rowno,r in enumerate(w2['Blast2Go'].iter_rows(values_only=True),1):
        pid=r[2] if len(r)>2 else None
        if pid not in seqs: continue
        assert pid not in annotations, pid
        annotations[pid]={'id':r[3] if r[3]!='-' else None,'description':r[4] if r[4]!='-' else None,'similarity':number(r[7]),'evalue':number(r[6]),'sourceRow':rowno}
        ann_functions[pid]=[str(r[i]) for i in [9,10,11,12,13,14,15] if r[i] not in (None,'-','')]
    assert set(annotations)==set(seqs)
    quant={}; anomalies=[]
    for comp,sheet in COMP_SHEETS.items():
        count=0
        for rowno,r in enumerate(w2[sheet].iter_rows(values_only=True),1):
            pid=r[0]
            if pid not in seqs: continue
            count+=1
            fc,q,p=number(r[1]),number(r[2]),number(r[3])
            author_call=r[9] if r[9] in ('up','down') else 'none'
            expected=('up' if fc>2 else 'down' if fc<0.5 else 'none') if fc is not None and q is not None and q<0.05 else 'none'
            if author_call!=expected:anomalies.append({'kind':'author_call_vs_rule','id':pid,'contrast':comp,'author':author_call,'computed':expected,'fc':fc,'q':q})
            entry=quant.setdefault(pid,{'comparisons':{},'abundance':[],'sourceRows':{'S2':{}}})
            entry['comparisons'][comp]={'fc':fc,'q':q,'p':p,'log2fc':number(r[6]),'call':author_call,'row':rowno}
            entry['sourceRows']['S2'][comp]=rowno
            if len(r)>12 and r[12]:ann_functions[pid].append(str(r[12]))
        assert count==3426,(comp,count)
    assert len(quant)==3426 and all(len(q['comparisons'])==3 for q in quant.values())
    # Resolve a truncated STRING node only if exactly one complete quantitative ID fits.
    string_nodes=set()
    for sh in w2:
        if not sh.title.startswith('STRING-'):continue
        it=sh.iter_rows(values_only=True); headers=next(it); starts=[i for i,v in enumerate(headers) if v=='#node']
        for r in it:
            for st in starts:
                node=r[st]
                if not isinstance(node,str) or not node.startswith(PREFIX):continue
                candidates=[pid for pid in quant if pid==node or pid.removesuffix('.p')==node]
                if not candidates:candidates=[pid for pid in quant if pid.startswith(node)]
                if len(candidates)!=1:
                    if len(candidates)>1:string_nodes.add((node,tuple(candidates)))
                    continue
                for offset in [4,6]:
                    val=r[st+offset]
                    if val:ann_functions[candidates[0]].append(str(val))
    w1=openpyxl.load_workbook(d24/'pmic13814-sup-0004-tables1.xlsx',read_only=True,data_only=True)
    discovery={}; lengths=[]
    for rowno,r in enumerate(w1.worksheets[0].iter_rows(values_only=True),1):
        pid=r[0]
        if pid not in seqs:continue
        discovery[pid]={'peptides':number(r[10]),'spectra':number(r[11]),'uniqueSpectra':number(r[12]),'sourceRow':rowno,'sourceSheet':w1.worksheets[0].title,'spectralCounts':dict(zip(['C2','C3','C5','T15','T21','T22','W10','W7','W9'],[number(v) for v in r[14:23]]))}
        if int(r[4])!=len(seqs[pid]):lengths.append(pid)
    assert len(discovery)==6612 and not lengths
    w3=openpyxl.load_workbook(d24/'pmic13814-sup-0006-tables3.xlsx',read_only=True,data_only=True)
    s3=w3.worksheets[0]; data=list(s3.iter_rows(values_only=True)); headers=data[2]; samples=[]
    for name in headers[2:46]:
        rawname=name.removesuffix(' Protein Abundance')
        m=re.match(r'(\d+)([CW])_',rawname)
        if m: group=m[2];sid=group+m[1]
        else: m=re.match(r'T(\d+)_',rawname);assert m;group='T';sid='T'+m[1]
        samples.append({'id':sid,'group':group,'sourceName':rawname})
    assert collections.Counter(s['group'] for s in samples)=={'C':12,'W':12,'T':20}
    missing=0; nonpositive=0; seen=set(); means_mismatch=[]
    for rowno,r in enumerate(data,1):
        pid=r[0]
        if pid not in quant:continue
        assert pid not in seen;seen.add(pid)
        values=[number(v) for v in r[2:46]]; assert len(values)==44
        missing+=sum(v is None for v in values);nonpositive+=sum(v is not None and v<=0 for v in values)
        quant[pid]['abundance']=values
        quant[pid]['sourceRows']['S3']={'sheet':s3.title,'row':rowno}
        quant[pid]['groupSummary']={g:{'mean':number(r[46+i]),'sd':number(r[49+i]),'cv':number(r[53+i])} for i,g in enumerate(['C','W','T'])}
        for i,g in enumerate(['C','W','T']):
            vs=[v for v,s in zip(values,samples) if v is not None and s['group']==g]
            stored=number(r[46+i])
            if stored is not None and vs and not math.isclose(sum(vs)/len(vs),stored,rel_tol=1e-8,abs_tol=1e-7):means_mismatch.append({'id':pid,'group':g,'calculated':sum(vs)/len(vs),'stored':stored})
    assert seen==set(quant)
    core=load_json(d24/'core_allorecognition_lookup.json',{})
    records=[]; sequence_shards=collections.defaultdict(dict)
    for pid,sequence in seqs.items():
        short=pid.removeprefix(PREFIX); ann=annotations[pid]
        name=readable_annotation(ann['description']);aliases=[];note=None
        if short in CORE_ALIASES:
            name,aliases=CORE_ALIASES[short]
            note=CORE_NOTES.get(short,'按作者同源注释对应到该识别系统；这不是对整个基因家族做过完整序列鉴定的结论。')
        functions=sorted(set(ann_functions.get(pid,[])))
        alltext=name+' '+(ann['description'] or '')+' '+' '.join(functions)
        tags=[tag for tag,pattern in TAG_RULES.items() if re.search(pattern,alltext,re.I)]
        if pid in core and 'recognition' not in tags:tags.append('recognition')
        for tag in tags:aliases.extend(TAG_ZH[tag])
        for term,zh in TERM_ZH:
            if re.search(r'(?<![a-z])'+re.escape(term)+r'(?![a-z])',alltext,re.I):aliases.extend(zh)
        if ann['id']:aliases.append(ann['id'])
        seqshard=shard(pid);sequence_shards[seqshard][pid]=sequence
        rec={'id':pid,'shortId':short,'name':name,'length':len(sequence),'evidence':'quantified' if pid in quant else 'identified' if pid in discovery else 'reference','tags':tags,'aliases':list(dict.fromkeys(aliases)),'seqShard':seqshard,'homolog':ann,'discovery':discovery.get(pid),'referenceMatch':[{'id':a,'description':current_desc.get(a,''),'source':'NCBI RefSeq GCF_051294905.1-RS_2026_02','match':'exact amino-acid sequence'} for a in matches.get(pid,[])],'functions':functions,'unknownResidues':sequence.count('X')}
        if note:rec['note']=note
        records.append(rec)
    records.sort(key=lambda r:({'quantified':0,'identified':1,'reference':2}[r['evidence']],r['name'].lower(),r['id']))
    dump(out/'proteins.json',records);dump(out/'quant.json',quant)
    for i in range(64):dump(out/'sequences'/f'{i:02x}.json',sequence_shards[f'{i:02x}'])
    peptide_shards=collections.defaultdict(lambda:collections.defaultdict(list));peptidecounts={};peptide_errors=[]
    for year in ['2024','2025']:
        rows=load_json(inv/f'peptides{year}_export.json',{}).get('rows',[]);endogenous=0;calibrants=0
        for r in rows:
            pid=r.get('PeptideGroupId/Label')
            if pid not in seqs:calibrants+=1;continue
            start,end=r.get('StartIndex'),r.get('EndIndex');seq=r.get('Sequence')
            if not isinstance(start,int) or not isinstance(end,int) or seqs[pid][start:end]!=seq:
                peptide_errors.append({'year':year,'id':pid,'peptide':seq,'start':start,'end':end});continue
            endogenous+=1
            peptide_shards[shard(pid)][pid].append({'sequence':seq,'modifiedSequence':r.get('PeptideModifiedSequence'),'start':start,'end':end,'study':year,'sourceUrl':'https://panoramaweb.org'+r.get('_labkeyurl_Sequence','')})
        peptidecounts[year]={'totalRows':len(rows),'endogenousForms':endogenous,'calibrantsOrUnmapped':calibrants}
    assert not peptide_errors
    for i in range(64):dump(out/'peptides'/f'{i:02x}.json',peptide_shards[f'{i:02x}'])
    hne=load_json(base/'proteomics2025_supp/hne_atlas.json',{'available':False,'notes':['HNE 补充表已下载，尚待完成位点与统计记录导入。'],'byProtein':{}})
    dump(out/'hne.json',hne)
    curated=[
      {'title':'融合识别','query':'融合识别','ids':[PREFIX+s for s in CORE_ALIASES],'description':'FuHC、Fester、BHF 与 HSP40L 的作者注释对应条目；识别证据与定量覆盖分开显示。'},
      {'title':'细胞黏附与连接','query':'cadherin','ids':[PREFIX+s for s in ['chrUn.g09243.01.p','chrUn.g54100.01.p','chr10.g39566.01.p','chr10.g26524.01.p','chr10.g06734.01.p','chr12.g01119.01.p','chrUn.g36107.02.p']],'description':'钙黏蛋白、连环蛋白、整合素及连接相关候选。功能注释不等于已验证的群体融合作用。'},
      {'title':'囊泡与膜运输','query':'膜运输','ids':[PREFIX+s for s in ['chr13.g08173.01.p','chrUn.g33735.01.p','chrUn.g48825.01.p','chrUn.g31563.01.p','chr12.g63476.01.p','chrUn.g16271.01.p']],'description':'SNARE 与 Rab 相关候选；囊泡膜融合和群体血管融合属于不同证据层次。'},
      {'title':'细胞外基质','query':'细胞外基质','ids':[PREFIX+s for s in ['chr10.g47385.01.p','chrUn.g59032.01.p','chrUn.g65546.01.p','chrUn.g61675.01.p']],'description':'胶原、原纤维蛋白、蛋白聚糖及基质重塑候选。'},
      {'title':'细胞骨架','query':'细胞骨架','ids':[],'description':'依据作者注释浏览肌动蛋白、微管、马达和相关调控蛋白。'}
    ];dump(out/'curated.json',curated)
    hcounts=hne.get('counts',{})
    manifest={'version':'1.0.0','generatedAt':dt.datetime.now(dt.timezone.utc).isoformat(),'organism':'Botryllus schlosseri','stats':{'reference':len(seqs),'identified':len(discovery),'quantified':len(quant),'samples':len(samples),'hneProteins':hcounts.get('proteins',len(hne.get('byProtein',{}))),'hneSites':hcounts.get('uniqueSites',0),'hneEvidenceRecords':hcounts.get('evidenceRows',0),'hneQuantMeasurements':hcounts.get('quantMeasurements',0),'hneQuantProteins':hcounts.get('quantProteins',0)},'groups':[{'id':'C','label':'实验室 · Santa Barbara','n':12,'color':'#267965'},{'id':'W','label':'野外 · Santa Barbara','n':12,'color':'#bd8a42'},{'id':'T','label':'野外 · Des Moines','n':20,'color':'#637ca6'}],'samples':samples,'comparisons':[{'id':'CW','label':'实验室 C / 圣巴巴拉野外 W','numerator':'C','denominator':'W'},{'id':'CT','label':'实验室 C / 华盛顿野外 T','numerator':'C','denominator':'T'},{'id':'TW','label':'华盛顿野外 T / 圣巴巴拉野外 W','numerator':'T','denominator':'W'}],'sources':[{'id':'2024','title':'Deep quantitative proteomics of North American Pacific coast star tunicate','year':2024,'doi':'10.1002/pmic.202300628','url':'https://doi.org/10.1002/pmic.202300628','description':'S1 鉴定证据；S2 作者统计与注释；S3 全部 44 个样本的相对蛋白丰度。'},{'id':'2025','title':'Proteome-Wide 4-Hydroxy-2-Nonenal Signature of Oxidative Stress in Botryllus schlosseri','year':2025,'doi':'10.1002/pmic.70032','url':'https://doi.org/10.1002/pmic.70032','description':'同一批原始质谱数据的 HNE 修饰再分析；导入 PMC 最终发表版补充表。'},{'id':'aniseed','title':'ANISEED · Botznik2013','year':2013,'doi':None,'url':'https://aniseed.fr/aniseed/download/download_data','description':'默认序列参考。所有 3,426 个沉积定量序列与 60 个 HNE 沉积序列逐字符验证一致。'},{'id':'refseq','title':'NCBI RefSeq · GCF_051294905.1-RS_2026_02','year':2026,'doi':None,'url':'https://www.ncbi.nlm.nih.gov/refseq/annotation_euk/Botryllus_schlosseri/GCF_051294905.1-RS_2026_02/','description':'单独保存的较新参考，29,009 条模型蛋白；仅对 346 个旧条目提供经过验证的精确序列交叉引用。'}],'downloads':[{'label':'完整可检索研究资料包','url':'downloads/Botryllus_Atlas_data.zip','description':'已处理数据、原始补充表、参考序列与来源说明；不含约 101 GB 原始仪器数据。'},{'label':'2024 全部原始补充材料','url':'downloads/proteomics2024-supplements.zip','description':'论文作者发布的 S1–S4 Excel 与补充图。'},{'label':'论文参考序列 FASTA · 46,519 条','url':'downloads/Botryllus_ANISEED_Botznik2013.fasta','description':'主键与论文一致，保留未知残基 X。'},{'label':'当前 NCBI RefSeq FASTA · 29,009 条','url':'downloads/GCF_051294905.1_Bs_hap1_protein.faa.gz','description':'2026 年参考版本，单独下载，不替换论文序列。'},{'label':'2024 原始质谱与 Skyline 文件','url':'https://panoramaweb.org/bosch01kl.url','description':'原始仪器数据远程存档；Skyline 文件约 16.67 GB。'},{'label':'2025 HNE 原始分析资源','url':'https://panoramaweb.org/bosch02kl.url','description':'HNE Skyline 文件约 753 MB；原始仪器文件与 2024 相同。'}],'notes':['两篇论文使用同一批 44 个生物样本与同一批原始质谱数据，不能当成 88 个独立样本。','生物采样在 2022 年夏末；2023-04-30 至 2023-05-09 为质谱采集日期，不是融合后时间点。','野外样本的芽生周期不同步；没有逐样本明确的发育阶段，也没有接触或融合时间序列。','S2 的倍数和校正后 p 值直接沿用作者结果；S3 为作者处理后的相对丰度。空白保留为缺失，不能当零。','显著差异使用作者标记：校正后 p<0.05 且变化超过两倍。未达到差异标准不等于证明相同。','HNE 修饰肽段/未修饰肽段的信号比值不是经校准的绝对位点占有率。','名称与功能来自作者同源注释；浏览标签是检索辅助，不代表已验证的 Botryllus 功能。','论文匹配序列保留完整 Botznik2013 ID 与异构体后缀。当前 RefSeq 单独标注版本；精确序列匹配不等于唯一基因对应。','蛋白全长中的 X 为原始参考的未知氨基酸，未删除或替换。'],'sequenceReference':load_json(ref/'reference_sequence_manifest.json'),'tagPolicy':'Annotation-keyword browsing tags; not experimental functional validation.','peptideCoordinates':'0-based, half-open [start,end); all endogenous intervals verified against exact study sequence.'}
    inventory=load_json(inv/'inventory.json',{})
    if inventory:
        dump(out/'raw-files.json',inventory)
        manifest['rawArchive']=inventory.get('summary',{})
        manifest['downloads'].append({'label':'全部原始文件清单与下载地址','url':'data/raw-files.json','description':'62 个原始/鉴定文件约 101.05 GB，另有两个完整 Skyline 包约 17.42 GB；清单已保存，巨型文件未重复下载。'})
        manifest['notes'].append('原始文件清单完整索引 62 个原始/鉴定文件（101,050,140,547 字节）及两个 Skyline 包（17,420,294,742 字节）；网页数据包包含已处理数据和参考序列，不包含这些巨型远程文件。')
    manifest['notes'].extend(hne.get('notes',[]));dump(out/'manifest.json',manifest)
    validation={'referenceCount':len(seqs),'referenceAnnotations':len(annotations),'identifiedCount':len(discovery),'quantifiedCount':len(quant),'sampleCount':len(samples),'abundanceCells':len(quant)*44,'missingAbundanceCells':missing,'nonpositiveAbundanceCells':nonpositive,'discoveryLengthMismatches':lengths,'authorMeanMismatches':means_mismatch,'statisticsFlagAnomalies':anomalies,'ambiguousStringPrefixes':[{'prefix':n,'candidates':list(c)} for n,c in sorted(string_nodes)],'peptides':peptidecounts,'peptideIntervalErrors':peptide_errors,'exactRefSeqOldIDs':len(matches),'sourceChecksums':{str(p.relative_to(base)):hashlib.sha256(p.read_bytes()).hexdigest() for p in [seqpath,*sorted(d24.glob('*.xlsx'))]},'spotChecks':{pid:quant[pid]['comparisons'] for pid in [PREFIX+s for s in ['chrUn.g09243.01.p','chrUn.g54100.01.p','chr10.g39566.01.p','chr10.g06734.01.p','chr12.g01119.01.p']]}}
    for year in ['2024','2025']:
        deposited=load_json(inv/f'proteins{year}_export.json',{}).get('rows',[])
        mismatches=[r['Label'] for r in deposited if seqs.get(r['Label'])!=r.get('SequenceId/ProtSequence')]
        validation[f'deposited{year}']={'count':len(deposited),'mismatches':mismatches};assert not mismatches
    hne_missing=[]; hne_site_errors=[]; hne_rows=0
    for pid,entry in hne.get('byProtein',{}).items():
        if pid not in seqs:hne_missing.append(pid);continue
        for site in entry.get('sites',[]):
            hne_rows+=1; pos=site.get('position'); aa=site.get('residue')
            if not isinstance(pos,int) or pos<1 or pos>len(seqs[pid]) or seqs[pid][pos-1]!=aa:
                hne_site_errors.append({'id':pid,'site':site})
    validation['hne']={'allProteinRecords':len(hne.get('byProtein',{})),'siteRows':hne_rows,'unknownProteinIds':hne_missing,'residuePositionErrors':hne_site_errors}
    assert not hne_missing and not hne_site_errors
    qa=load_json(base/'scientific_qa.json')
    if qa:
        dump(out/'scientific-qa.json',qa)
        validation['independentQA']='scientific-qa.json'
    dump(out/'validation.json',validation)
    # A .gz payload is explicitly decompressed in the frontend, not dependent on host headers.
    compressed={}
    for name in ['proteins.json','quant.json','hne.json']:
        raw=(out/name).read_bytes()
        with open(out/(name+'.gz'),'wb') as f:
            with gzip.GzipFile(filename='',mode='wb',fileobj=f,mtime=0,compresslevel=9) as z:z.write(raw)
        compressed[name]={'rawBytes':len(raw),'gzipBytes':(out/(name+'.gz')).stat().st_size}
    manifest['compressedData']=compressed;dump(out/'manifest.json',manifest)
    (out/'README.md').write_text('''# Botryllus Atlas 数据说明\n\n此包用于检索已有研究数据，不是新实验。默认参考是与原始沉积序列核对的 ANISEED Botznik2013。\n\n- proteins.json：46,519 条参考记录；名称为作者同源注释，检索标签为关键词辅助。\n- quant.json：3,426 个蛋白的三组作者统计，以及 44 个样本的作者处理相对丰度；空白保留 null。\n- sequences/：按完整蛋白 ID 分片的氨基酸序列；保留 X。\n- peptides/：已验证的肽段映射；start 从 0 开始，end 不包含在区间内。\n- hne.json：最终发表版补充表中的 HNE 证据与组间比较。缺少明确位点标识的定量行不会被强行分配到某个残基。\n- raw-files.json：62 个原始/鉴定文件约 101.05 GB，加两个 Skyline 包约 17.42 GB 的远程清单。巨型文件没有下载到此包。\n- validation.json、scientific-qa.json：导入、统计、序列、肽段与位点校验。\n\nC = 实验室 Santa Barbara（12）；W = 野外 Santa Barbara（12）；T = 野外 Des Moines（20）。CW = C/W，CT = C/T，TW = T/W。2024 与 2025 研究使用同一批原始质谱资料。\n\nS2 的倍数、校正后 p 值与作者差异标记原样保留。显著性标准为校正后 p<0.05 且变化超过两倍；S3 的样本丰度均值不应自行替代模型估计的倍数。HNE 比值不是绝对位点占有率；HNE 表中的 p 未自动当作多重检验校正结果。\n\n每个条目保留源文件工作表/行号。本文中的蛋白名称大多为同源注释，不等于功能验证。完整来源与版本见 manifest.json。\n''')
    print(json.dumps({'stats':manifest['stats'],'missingAbundanceCells':missing,'nonpositiveAbundanceCells':nonpositive,'authorMeanMismatches':len(means_mismatch),'statisticsFlagAnomalies':len(anomalies),'ambiguousStringPrefixes':len(string_nodes),'peptides':peptidecounts,'output':str(out)},ensure_ascii=False))

if __name__=='__main__':main()

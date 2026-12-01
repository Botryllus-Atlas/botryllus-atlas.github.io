#!/usr/bin/env python3
"""Export a portable SQLite research archive from the already validated Atlas files.

No network or site mutation. Requires only Python standard library. Original
supplements are retained unchanged. Huge raw-MS/Skyline files remain URL-indexed.
"""
from __future__ import annotations
import argparse
import collections
import datetime as dt
import hashlib
import json
from pathlib import Path
import sqlite3
import zipfile

def read(path): return json.loads(path.read_text())
def js(obj): return json.dumps(obj,ensure_ascii=False,separators=(',',':'),allow_nan=False)
def sha(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
    return h.hexdigest()

SCHEMA='''
PRAGMA foreign_keys=ON;
CREATE TABLE source (id TEXT PRIMARY KEY,title TEXT NOT NULL,year INTEGER,doi TEXT,url TEXT,description TEXT);
CREATE TABLE metadata (key TEXT PRIMARY KEY,value_json TEXT NOT NULL);
CREATE TABLE protein (
 id TEXT PRIMARY KEY,short_id TEXT NOT NULL,name TEXT NOT NULL,length_aa INTEGER NOT NULL,
 evidence TEXT NOT NULL CHECK(evidence IN ('reference','identified','quantified')),
 homolog_accession TEXT,homolog_description TEXT,homolog_similarity REAL,homolog_evalue REAL,
 annotation_source_row INTEGER,unknown_x_count INTEGER NOT NULL,note TEXT);
CREATE TABLE protein_sequence (
 protein_id TEXT PRIMARY KEY REFERENCES protein(id),aa_sequence TEXT NOT NULL,
 source_id TEXT NOT NULL REFERENCES source(id),release TEXT NOT NULL,sha256 TEXT NOT NULL);
CREATE TABLE protein_alias (protein_id TEXT REFERENCES protein(id),alias TEXT NOT NULL,PRIMARY KEY(protein_id,alias));
CREATE TABLE protein_tag (protein_id TEXT REFERENCES protein(id),tag TEXT NOT NULL,PRIMARY KEY(protein_id,tag));
CREATE TABLE protein_function (protein_id TEXT REFERENCES protein(id),description TEXT NOT NULL,PRIMARY KEY(protein_id,description));
CREATE TABLE reference_match (
 protein_id TEXT REFERENCES protein(id),reference_accession TEXT NOT NULL,
 description TEXT,match_method TEXT NOT NULL,source_id TEXT REFERENCES source(id),
 PRIMARY KEY(protein_id,reference_accession));
CREATE TABLE sample_group (id TEXT PRIMARY KEY,label TEXT NOT NULL,expected_n INTEGER NOT NULL);
CREATE TABLE sample (id TEXT PRIMARY KEY,group_id TEXT NOT NULL REFERENCES sample_group(id),source_name TEXT NOT NULL,array_index INTEGER UNIQUE NOT NULL);
CREATE TABLE contrast (id TEXT PRIMARY KEY,label TEXT NOT NULL,numerator TEXT REFERENCES sample_group(id),denominator TEXT REFERENCES sample_group(id));
CREATE TABLE protein_abundance (
 protein_id TEXT REFERENCES protein(id),sample_id TEXT REFERENCES sample(id),value REAL,
 source_id TEXT REFERENCES source(id),source_sheet TEXT NOT NULL,source_row INTEGER NOT NULL,
 PRIMARY KEY(protein_id,sample_id));
CREATE TABLE protein_comparison (
 protein_id TEXT REFERENCES protein(id),contrast_id TEXT REFERENCES contrast(id),fold_change REAL,
 adjusted_p REAL CHECK(adjusted_p IS NULL OR adjusted_p BETWEEN 0 AND 1),raw_p REAL,
 log2_fold_change REAL,author_call TEXT CHECK(author_call IN ('up','down','none')),
 source_id TEXT REFERENCES source(id),source_sheet TEXT NOT NULL,source_row INTEGER NOT NULL,
 PRIMARY KEY(protein_id,contrast_id));
CREATE TABLE protein_group_summary (
 protein_id TEXT REFERENCES protein(id),group_id TEXT REFERENCES sample_group(id),mean REAL,sd REAL,cv REAL,
 PRIMARY KEY(protein_id,group_id));
CREATE TABLE discovery_evidence (
 protein_id TEXT PRIMARY KEY REFERENCES protein(id),total_peptides INTEGER,spectral_count INTEGER,unique_spectral_count INTEGER,
 source_id TEXT REFERENCES source(id),source_sheet TEXT,source_row INTEGER);
CREATE TABLE discovery_spectra (
 protein_id TEXT REFERENCES discovery_evidence(protein_id),sample_id TEXT REFERENCES sample(id),spectral_count INTEGER,
 PRIMARY KEY(protein_id,sample_id));
CREATE TABLE hne_evidence (
 id INTEGER PRIMARY KEY,protein_id TEXT NOT NULL REFERENCES protein(id),position_1based INTEGER NOT NULL,
 residue TEXT NOT NULL,modified_peptide TEXT,localization_score REAL,sequence_window TEXT,
 protein_cluster_id INTEGER,peptide_position_1based INTEGER,source_id TEXT REFERENCES source(id),
 source_table TEXT NOT NULL,source_row INTEGER NOT NULL,UNIQUE(source_id,source_table,source_row));
CREATE TABLE hne_comparison (
 id INTEGER PRIMARY KEY,protein_id TEXT NOT NULL REFERENCES protein(id),label TEXT,contrast_id TEXT REFERENCES contrast(id),
 site_position_1based INTEGER,fold_change REAL,unadjusted_p REAL,log2_fold_change REAL,
 significant INTEGER CHECK(significant IN (0,1)),description TEXT,
 source_id TEXT REFERENCES source(id),source_table TEXT,source_row INTEGER,source_comparison TEXT,
 direction_converted INTEGER CHECK(direction_converted IN (0,1)),source_record_json TEXT NOT NULL,
 UNIQUE(source_id,source_table,contrast_id,source_row));
CREATE TABLE peptide (
 id INTEGER PRIMARY KEY,protein_id TEXT NOT NULL REFERENCES protein(id),source_id TEXT REFERENCES source(id),
 sequence TEXT NOT NULL,modified_sequence TEXT,start_0based INTEGER NOT NULL,end_exclusive INTEGER NOT NULL,
 source_url TEXT NOT NULL);
CREATE INDEX protein_name_index ON protein(name COLLATE NOCASE);
CREATE INDEX protein_shortid_index ON protein(short_id);
CREATE INDEX alias_text_index ON protein_alias(alias COLLATE NOCASE);
CREATE INDEX tag_index ON protein_tag(tag);
CREATE INDEX function_text_index ON protein_function(description);
CREATE INDEX comparison_filter_index ON protein_comparison(contrast_id,author_call,adjusted_p);
CREATE INDEX abundance_sample_index ON protein_abundance(sample_id);
CREATE INDEX hne_protein_index ON hne_evidence(protein_id,position_1based);
CREATE INDEX hne_comparison_protein_index ON hne_comparison(protein_id,contrast_id);
CREATE INDEX peptide_protein_index ON peptide(protein_id);
'''

README='''# Botryllus Atlas：可携带研究资料库 v1

这是一个基于**已发表数据**整理的研究资料包。打开 `Botryllus_Atlas.sqlite` 可用 DB Browser for SQLite、DBeaver、Python、R 等查询；原始 Excel、FASTA 与来源也同时保留。它与网站使用同一份经过核验的记录。

## 包含什么

- 46,519 条 ANISEED Botznik2013 参考蛋白及氨基酸序列。
- 6,612 个 DDA 鉴定条目；3,426 个 DIA 定量蛋白。
- 44 个样本、150,744 格相对丰度，其中 591 格缺失保留为 SQL NULL；不是零表达。
- 2024 年三组作者比较：10,278 条倍数、校正后 p 值和差异标记。
- 2025 年 HNE：1,849 条证据，1,825 个独立蛋白/残基位点、1,051 个证据蛋白；70 项定量测量对应 210 条独立组间比较。
- 21,736 条 2024 肽段形式与 147 条 2025 内源肽段形式；iRT 标准不混入蛋白肽段表。
- 独立存放的新 NCBI RefSeq 2026 参考（29,009 条蛋白），以及 346 个旧条目的精确序列交叉引用。
- 作者原始补充材料、原始公开 API 导出、文件校验和、导入验证与所有远程大文件的下载地址。

## 分组与数值

C：实验室 Santa Barbara，12 个样本；W：野外 Santa Barbara，12 个；T：野外 Des Moines，20 个。

`CW = C/W`，`CT = C/T`，`TW = T/W`。样本采集于 2022 年夏末；2023 年为仪器采集时间。2024 与 2025 年论文用了同一批原始质谱数据，不能把它们当成 88 个独立样本。没有融合后时间序列。

`protein_comparison` 原样保留 S2 作者统计。差异标记要求校正后 p<0.05 且变化超过两倍。`protein_abundance` 是 S3 中作者处理后的相对丰度，单位不是绝对浓度；样本均值之比不能代替作者模型估计的 fold change。未达显著标准不等于证明相同。

`hne_comparison.unadjusted_p` 是未经标为多重检验校正的 HNE 比较 p 值，不能与蛋白丰度的 adjusted_p 混用。原表没有明示位点的比较行，`site_position_1based` 保留 NULL；没有强行对应到某个 HNE 残基。S3 原来 W/T 的方向已转换成网站统一的 T/W，同时保留原始方向、原始数值与转换标记。HNE 修饰/未修饰肽段信号比值不是绝对位点占有率。

## 序列与注释

默认采用与沉积数据验证相同的 **ANISEED Botznik2013** 序列，而不把最新序列直接替换进旧的质谱结果。完整蛋白 ID 和异构体后缀保留为主键。全部 3,426 个 2024 沉积序列、60 个 2025 沉积序列逐字符一致；全体 6,612 个 S1 条目长度吻合。所有内源肽段位置及 1,849 条 HNE 证据的残基、肽段与上下文也经过核验。

蛋白氨基酸序列中的 X 是来源里的未知残基，未删除或猜补。HNE 位置从 1 开始；肽段覆盖使用 Python 风格 `[start_0based,end_exclusive)`。

蛋白名称和功能多数是作者的同源注释，不等于已在 Botryllus 中验证功能。`protein_tag` 是透明的关键词检索辅助，不能作为功能实验证据。`reference_match` 仅说明氨基酸序列完全相同，不等于唯一基因正交关系。

文献正文和最终补充表的部分 HNE 计数存在差异（正文 1,052 个蛋白、72 个定量位点；实际导入为 1,051 个证据蛋白、70 项 S3 测量）。保留来源计数并在 `provenance/hne.json` 及校验报告中说明，没有为凑数制造条目。

## 没有包含哪些巨型文件

`raw_file_inventory.json` 完整索引了 62 个原始/鉴定文件（101,050,140,547 字节）和两个完整 Skyline 包（17,420,294,742 字节）。**这些约 118.47 GB 的远程大文件没有下载进本包**。每个文件的原始 URL 和大小都保留，后续真正需要重分析质谱时再取对应文件。

## SQLite 查询例子

搜索钙黏蛋白名称：
```sql
SELECT id,name,evidence FROM protein WHERE name LIKE '%cadherin%';
```

查看实验室/圣巴巴拉野外的黏附相关蛋白：
```sql
SELECT p.id,p.name,c.fold_change,c.adjusted_p,c.author_call
FROM protein p JOIN protein_tag t ON t.protein_id=p.id
JOIN protein_comparison c ON c.protein_id=p.id
WHERE t.tag='adhesion' AND c.contrast_id='CW'
ORDER BY c.adjusted_p;
```

取一个条目的全部 44 个样本：
```sql
SELECT s.id,s.group_id,a.value
FROM protein_abundance a JOIN sample s ON s.id=a.sample_id
WHERE a.protein_id='Boschl.CG.Botznik2013.chrUn.g54100.01.p'
ORDER BY s.array_index;
```

获取该条目的氨基酸序列：
```sql
SELECT aa_sequence,release FROM protein_sequence
WHERE protein_id='Boschl.CG.Botznik2013.chrUn.g54100.01.p';
```

全部统计表保留来源工作表及 Excel 行号。`schema.sql` 可直接查看数据库结构；`archive_manifest.json` 有每个文件的 SHA256 校验和；`validation/sqlite_validation.json` 有完整性、外键、计数与数值核对结果。
'''

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--site-dir',type=Path,default=Path(__file__).resolve().parents[1])
    ap.add_argument('--source-dir',type=Path,default=Path('/workspace/scratch/f384abb4cc3b'))
    ap.add_argument('--output',type=Path,default=Path('/workspace/scratch/f384abb4cc3b/Botryllus_Atlas_data_v1.zip'))
    args=ap.parse_args(); data=args.site_dir/'dist/data'; base=args.source_dir
    work=args.output.parent/'atlas_library_export';work.mkdir(parents=True,exist_ok=True)
    db=work/'Botryllus_Atlas.sqlite'
    if db.exists():db.unlink()
    proteins=read(data/'proteins.json');quant=read(data/'quant.json');manifest=read(data/'manifest.json');hne=read(data/'hne.json')
    manifest['downloads']=[d for d in manifest['downloads'] if '完整可检索研究资料包' not in d.get('label','')]
    c=sqlite3.connect(db);c.executescript(SCHEMA)
    c.executemany('INSERT INTO source VALUES(?,?,?,?,?,?)',[(s['id'],s['title'],s.get('year'),s.get('doi'),s.get('url'),s.get('description')) for s in manifest['sources']])
    for key,val in [('manifest',manifest),('hne_counts',hne['counts']),('schema_version','1.0.0'),('value_units',{'protein_abundance':'author-processed relative intensity, arbitrary units','hne_comparison':'modified/unmodified signal ratio comparison; not calibrated occupancy'}),('dataset_scope','Processed data and references; giant raw-MS and Skyline files externally indexed.')]:
        c.execute('INSERT INTO metadata VALUES(?,?)',(key,js(val)))
    for p in proteins:
        h=p['homolog']
        c.execute('INSERT INTO protein VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',(p['id'],p['shortId'],p['name'],p['length'],p['evidence'],h.get('id'),h.get('description'),h.get('similarity'),h.get('evalue'),h.get('sourceRow'),p['unknownResidues'],p.get('note')))
        c.executemany('INSERT INTO protein_alias VALUES(?,?)',[(p['id'],a) for a in p['aliases']])
        c.executemany('INSERT INTO protein_tag VALUES(?,?)',[(p['id'],a) for a in p['tags']])
        c.executemany('INSERT INTO protein_function VALUES(?,?)',[(p['id'],a) for a in p['functions']])
        c.executemany('INSERT INTO reference_match VALUES(?,?,?,?,?)',[(p['id'],r['id'],r['description'],r['match'],'refseq') for r in p['referenceMatch']])
    c.executemany('INSERT INTO sample_group VALUES(?,?,?)',[(g['id'],g['label'],g['n']) for g in manifest['groups']])
    c.executemany('INSERT INTO sample VALUES(?,?,?,?)',[(s['id'],s['group'],s['sourceName'],i) for i,s in enumerate(manifest['samples'])])
    c.executemany('INSERT INTO contrast VALUES(?,?,?,?)',[(v['id'],v['label'],v['numerator'],v['denominator']) for v in manifest['comparisons']])
    allseq={}
    for file in sorted((data/'sequences').glob('*.json')):
        seqs=read(file);allseq.update(seqs)
        c.executemany('INSERT INTO protein_sequence VALUES(?,?,?,?,?)',[(pid,s,'aniseed','Botznik2013',hashlib.sha256(s.encode()).hexdigest()) for pid,s in seqs.items()])
    for p in proteins:
        d=p.get('discovery')
        if d:
            c.execute('INSERT INTO discovery_evidence VALUES(?,?,?,?,?,?,?)',(p['id'],d['peptides'],d['spectra'],d['uniqueSpectra'],'2024',d['sourceSheet'],d['sourceRow']))
            c.executemany('INSERT INTO discovery_spectra VALUES(?,?,?)',[(p['id'],sid,v) for sid,v in d['spectralCounts'].items()])
    for pid,q in quant.items():
        row=q['sourceRows']['S3']
        c.executemany('INSERT INTO protein_abundance VALUES(?,?,?,?,?,?)',[(pid,s['id'],value,'2024',row['sheet'],row['row']) for s,value in zip(manifest['samples'],q['abundance'])])
        for cid,v in q['comparisons'].items():
            sheet={'CW':'Prot_Rel_Quant_C-vs-W','CT':'Prot_Rel_Quant_C-vs-T','TW':'Prot_Rel_Quant_T-vs-W'}[cid]
            c.execute('INSERT INTO protein_comparison VALUES(?,?,?,?,?,?,?,?,?,?)',(pid,cid,v['fc'],v['q'],v['p'],v['log2fc'],v['call'],'2024',sheet,v['row']))
        c.executemany('INSERT INTO protein_group_summary VALUES(?,?,?,?,?)',[(pid,g,v['mean'],v['sd'],v['cv']) for g,v in q['groupSummary'].items()])
    for pid,p in hne['byProtein'].items():
        for s in p['sites']:
            c.execute('INSERT INTO hne_evidence(protein_id,position_1based,residue,modified_peptide,localization_score,sequence_window,protein_cluster_id,peptide_position_1based,source_id,source_table,source_row) VALUES(?,?,?,?,?,?,?,?,?,?,?)',(pid,s['position'],s['residue'],s.get('peptide'),s.get('score'),s.get('sequenceWindow'),s.get('proteinClusterId'),s.get('peptidePosition'),'2025',s.get('sourceTable','2025 Table S1'),s['sourceRow']))
        for r in p['quant']:
            for cid,v in r['comparisons'].items():
                c.execute('INSERT INTO hne_comparison(protein_id,label,contrast_id,site_position_1based,fold_change,unadjusted_p,log2_fold_change,significant,description,source_id,source_table,source_row,source_comparison,direction_converted,source_record_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',(pid,r['label'],cid,r.get('site'),v.get('fc'),v.get('p'),v.get('log2fc'),int(v.get('significant',False)),r.get('description'),'2025',v.get('sourceTable'),v.get('sourceRow'),v.get('sourceComparison'),int(v.get('directionConverted',False)),js(v)))
    for file in sorted((data/'peptides').glob('*.json')):
        for pid,rows in read(file).items():
            c.executemany('INSERT INTO peptide(protein_id,source_id,sequence,modified_sequence,start_0based,end_exclusive,source_url) VALUES(?,?,?,?,?,?,?)',[(pid,p['study'],p['sequence'],p['modifiedSequence'],p['start'],p['end'],p['sourceUrl']) for p in rows])
    c.commit();c.execute('VACUUM')
    integrity=c.execute('PRAGMA integrity_check').fetchone()[0]
    fk=c.execute('PRAGMA foreign_key_check').fetchall()
    tables=[r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
    counts={t:c.execute('SELECT count(*) FROM '+t).fetchone()[0] for t in tables}
    expected={'protein':46519,'protein_sequence':46519,'sample':44,'protein_abundance':150744,'protein_comparison':10278,'discovery_evidence':6612,'discovery_spectra':59508,'hne_evidence':1849,'hne_comparison':210,'peptide':21883}
    assert integrity=='ok' and not fk,(integrity,fk)
    for k,n in expected.items():assert counts[k]==n,(k,counts[k],n)
    assert c.execute('SELECT count(*) FROM protein_abundance WHERE value IS NULL').fetchone()[0]==591
    assert c.execute('SELECT count(*) FROM hne_comparison WHERE site_position_1based IS NOT NULL').fetchone()[0]==0
    checkids=['Boschl.CG.Botznik2013.'+s for s in ['chrUn.g09243.01.p','chrUn.g54100.01.p','chr10.g39566.01.p','chr10.g06734.01.p','chr12.g01119.01.p']]
    checks=[]
    for pid in checkids:
        for cid in ['CW','CT','TW']:
            value=c.execute('SELECT fold_change,adjusted_p,author_call FROM protein_comparison WHERE protein_id=? AND contrast_id=?',(pid,cid)).fetchone();q=quant[pid]['comparisons'][cid]
            assert value==(q['fc'],q['q'],q['call']);checks.append({'protein':pid,'contrast':cid,'fc':value[0],'q':value[1],'call':value[2]})
        assert c.execute('SELECT aa_sequence FROM protein_sequence WHERE protein_id=?',(pid,)).fetchone()[0]==allseq[pid]
    validation={'integrity':integrity,'foreignKeyErrors':fk,'counts':counts,'missingAbundances':591,'hneComparisonSitesIntentionallyUnassigned':210,'spotChecks':checks,'sqliteBytes':db.stat().st_size}
    c.close()
    (work/'sqlite_validation.json').write_text(json.dumps(validation,ensure_ascii=False,indent=2))
    (work/'README.md').write_text(README)
    (work/'schema.sql').write_text(SCHEMA)
    (work/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
    items=[(db,'Botryllus_Atlas.sqlite'),(work/'README.md','README.md'),(work/'schema.sql','schema.sql'),(work/'sqlite_validation.json','validation/sqlite_validation.json'),(work/'manifest.json','provenance/manifest.json')]
    items.extend([(base/'proteomics2024_supp.zip','original/proteomics2024-supplements.zip'),(args.site_dir/'dist/downloads/proteomics2025-supplements.zip','original/proteomics2025-supplements.zip'),(base/'reference_sequences/botznik-proteins_ReduceWithoutTrmonoExon1kb_goodNomenclature.aa','sequences/Botryllus_ANISEED_Botznik2013.fasta'),(base/'reference_sequences/GCF_051294905.1_Bs_hap1_protein.faa.gz','sequences/GCF_051294905.1_Bs_hap1_protein.faa.gz'),(base/'reference_sequences/GCF_051294905.1_Bs_hap1_feature_table.txt.gz','sequences/GCF_051294905.1_Bs_hap1_feature_table.txt.gz')])
    for filename in ['aniseed_to_refseq_exact_sequence_matches.json','reference_sequence_manifest.json','aniseed_reference_validation.json','refseq_reference_validation.json','aniseed_download_provenance.json','ncbi_download_provenance.json']:
        items.append((base/'reference_sequences'/filename,'provenance/'+filename))
    for filename in ['curated.json','hne.json','validation.json','scientific-qa.json']:
        items.append((data/filename,'provenance/'+filename))
    items.append((data/'raw-files.json','raw_file_inventory.json'))
    for filename in ['core_allorecognition_lookup.json','core_protein_references.json']:
        items.append((base/'proteomics2024_supp'/filename,'provenance/'+filename))
    for file in sorted((base/'proteomics_inventory').glob('*_export.json')):
        items.append((file,'original_api/2024_2025/'+file.name))
    for file in sorted((base/'proteomics2025_supp').glob('panorama_*.json')):
        items.append((file,'original_api/HNE/'+file.name))
    for filename in ['hne_provenance_manifest.json','PMC_metadata.json']:
        f=base/'proteomics2025_supp'/filename
        if f.exists():items.append((f,'provenance/'+filename))
    archive_manifest={'archiveVersion':'1.0.0','createdAt':dt.datetime.now(dt.timezone.utc).isoformat(),'scope':'Published processed data and reference sequences; raw MS/Skyline files are indexed externally, not included.','files':[{'path':arc,'bytes':f.stat().st_size,'sha256':sha(f)} for f,arc in items]}
    with zipfile.ZipFile(args.output,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for f,arc in items:z.write(f,arcname=arc)
        z.writestr('archive_manifest.json',json.dumps(archive_manifest,ensure_ascii=False,indent=2))
    with zipfile.ZipFile(args.output) as z:
        bad=z.testzip();assert bad is None,bad
    result={'archive':str(args.output),'bytes':args.output.stat().st_size,'MiB':args.output.stat().st_size/1024**2,'sha256':sha(args.output),'sqlite':str(db),'counts':counts,'zipIntegrity':'ok','foreignKeys':'ok'}
    (work/'export_result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
    print(json.dumps(result,ensure_ascii=False))

if __name__=='__main__':main()

/* Real-data and interval checks for the comparison; no browser or network required. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const C=require('../dist/candidate-compare.js');
const D=require('../dist/domains.js');
const root=path.resolve(__dirname,'../dist/data');
const json=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
let checks=0;
function check(name,fn){fn();checks++;console.log('PASS '+name);}

check('interval union counts overlapping and adjacent residues once',()=>{
  const ranges=C.unionIntervals([{start:1,end:10},{start:8,end:20},{start:21,end:25},{start:30,end:30}],50);
  assert.deepEqual(ranges,[{start:1,end:25},{start:30,end:30}]);assert.equal(C.coveredLength(ranges),26);
});
check('invalid coordinates are rejected, not silently clipped',()=>{
  assert.deepEqual(C.unionIntervals([{start:0,end:4},{start:4,end:51},{start:5,end:4},{start:1.5,end:2},{start:NaN,end:4}],50),[]);
});
check('peptide coverage verifies sequence and handles modified duplicate records',()=>{
  const e=C.peptideEvidence('ABCDEFGH',[{start:0,end:3,sequence:'ABC'},{start:0,end:3,sequence:'ABC',modifiedSequence:'A[+42]BC'},{start:2,end:5,sequence:'CDE'},{start:1,end:3,sequence:'XX'}]);
  assert.equal(e.total,4);assert.equal(e.distinct,3);assert.equal(e.verified,3);assert.equal(e.excluded,1);assert.equal(e.coverage,62.5);
});
check('missing imported peptides differs from imported but invalid intervals',()=>{
  assert.equal(C.peptideEvidence('ABCD',[]).coverage,null);
  const e=C.peptideEvidence('ABCD',[{start:0,end:2,sequence:'ZZ'}]);assert.equal(e.coverage,0);assert.equal(e.excluded,1);
});
const hsps=[
  {queryId:'query_1',subjectId:'target',qlen:100,slen:50,qstart:20,qend:40,sstart:1,send:21,evalue:1e-9,bitscore:80,pident:45},
  {queryId:'query_1',subjectId:'target',qlen:100,slen:50,qstart:35,qend:50,sstart:16,send:31,evalue:1e-7,bitscore:60,pident:70},
  {queryId:'query_2',subjectId:'target',qlen:200,slen:50,qstart:3,qend:8,sstart:5,send:10,evalue:1e-5,bitscore:30,pident:50}
];
const result={request:{queries:[{id:'query_1',title:'Reference protein',length:100},{id:'query_2',length:200}]},hits:hsps};
const blast=C.blastEvidence(result);
check('BLAST union coverage differs from sum and best-HSP-only coverage',()=>{
  const g=blast.groups.get('query_1\ntarget');assert.equal(g.queryCoverage,31);assert.equal(g.targetCoverage,62);assert.equal(g.best.pident,45);assert.equal(g.evalue,1e-9);
});
check('multi-query matches remain distinct',()=>{
  assert.equal(blast.groups.size,2);assert.equal(blast.groups.get('query_2\ntarget').queryCoverage,3);
});
check('all candidates and selected query share one amino-acid scale',()=>{
  const records=[{protein:{id:'target',name:'Target protein',length:50},domainStatus:'ready',domainGroups:[],peptides:C.peptideEvidence('A'.repeat(50),[])}];
  const first=C.buildMap(records,{blast,queryId:'query_1'}),second=C.buildMap(records,{blast,queryId:'query_2'});
  assert.equal(first.maxLength,100);assert.equal(second.maxLength,200);
  // 50-aa target occupies one quarter of the 812-unit span in the 200-aa plot.
  assert.match(second.svg,/x1="274" x2="477"/);
  assert.match(second.svg,/No archived annotation/);assert.match(second.svg,/No imported peptide sequences/);
});
check('entry colors remain identical across candidates',()=>{assert.equal(C.colorFor('IPR000008'),C.colorFor('IPR000008'));assert.match(C.colorFor('IPR000008'),/^#[0-9a-f]{6}$/);});
check('SVG text is escaped and has physical publication dimensions',()=>{
  const r={protein:{id:'x',name:'<script>alert(1)</script>',length:20},domainStatus:'ready',domainGroups:[],peptides:C.peptideEvidence('A'.repeat(20),[])};
  const svg=C.buildMap([r]).svg;assert.ok(!svg.includes('<script>'));assert.match(svg,/&lt;script&gt;/);assert.match(svg,/width="180mm"/);assert.match(svg,/font:18px Arial/);
});
check('comparison preferences survive rerender but reject wrong types',()=>{
  C.restoreState({queryId:'query_2',allTypes:true});assert.deepEqual(C.getState(),{queryId:'query_2',allTypes:true});
  C.restoreState({queryId:42,allTypes:'yes'});assert.deepEqual(C.getState(),{queryId:'',allTypes:false});
});
check('real library peptides and archived domains retain reference coordinates',()=>{
  const peptides=json('peptides/0d.json'),sequences=json('sequences/0d.json'),id=Object.keys(peptides)[0];
  const evidence=C.peptideEvidence(sequences[id],peptides[id]);
  assert.ok(evidence.total>0);assert.equal(evidence.excluded,0);assert.ok(evidence.coverage>0&&evidence.coverage<=100);
  const domainRows=json('domains/0d.json')[id],entries=json('domains/entries.json'),groups=D.mapGroups(domainRows,entries);
  assert.ok(groups.length>0);for(const g of groups)for(const r of g.regions)assert.ok(r.start>=1&&r.end<=sequences[id].length);
});
check('TSV keeps no-data values blank and search context explicit',()=>{
  const record={protein:{id:'target',length:50},domainStatus:'ready',domainGroups:[],peptides:C.peptideEvidence('A'.repeat(50),[])};
  const tsv=C.evidenceTSV({records:[record],blast,queryId:'query_1'});
  assert.match(tsv,/blast_query_coverage_percent/);assert.match(tsv,/returned_hit/);assert.match(tsv,/# Query:.*query_1/);assert.ok(!tsv.includes('undefined'));
});
console.log(`${checks} candidate-comparison checks passed.`);

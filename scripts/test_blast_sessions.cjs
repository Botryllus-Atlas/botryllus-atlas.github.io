'use strict';
// The real BLAST UI module, with only DOM/Worker transport replaced. No search is run.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist');
// Four recorded BLASTP 2.14.0+ HSPs from the bundled Staccato query: best target plus a three-HSP target.
const recordedHits=[
  {
    "hspIndex": 1,
    "queryId": "sp|Q9VBY8|UN13B_DROME",
    "subjectId": "Boschl.CG.Botznik2013.chrUn.g29847.01.p",
    "pident": 25.763,
    "length": 295,
    "qstart": 876,
    "qend": 1150,
    "sstart": 1,
    "send": 291,
    "evalue": 7.65e-12,
    "bitscore": 67.8,
    "qlen": 1153,
    "slen": 322,
    "qseq": "MMYLESSLATLYDTLNEINFQRILDGIWSELSIIMYDLIQSNLDKRR--PPAFFQNLNNTLQTMMDCFKMGNLQTSDIKILSS------IQSRLRLYSLETSDLIHQYYLERLENQKSQESSPYGQLTITAQLTD--TGLLLNILNARNLLPMDSNGSVDSFVKASFMPTSRFNDVPTVKTNVHNKSCFPLY-DQEFRINLSDHQRSEKNSLIVFSIKDKDLFGMSSQYIAESYISFADLEATPP-GEQIMMNLSRPEYTDSESLRALEYRL--------GDKQAKDFLKKLKNR",
    "sseq": "MNYLTTNIITLKEWLCDVNFHILLNILWR---VCVRCLREEVLTKQRNQRPEFFSLAKYILEDHLVGFFHAGGEGIEMDAMVSAEAYKAVELELKMKSASTEDLIRLFLCQMYDTQNSMQSSPFGTLNAKVWFNKNLNSLHVEVLSAKNLLPKDMNGLSDPFVEVTLMPKQLFPALAPMQTAQVKKTVNPAWSNQKFTFNVKPDIAHREGASIVFTVYDYDLIG-RNDVEGECVIPLISVEGLGKDGDTLARNLEMPLTQPTQTNFGLTREVSDSVLSSQGDAHSSTILDLLKSR",
    "qcovhsp": 24,
    "qcovs": 24,
    "nident": 76,
    "positive": 132,
    "gaps": 24,
    "subjectCoverage": 90.37267080745342
  },
  {
    "hspIndex": 9,
    "queryId": "sp|Q9VBY8|UN13B_DROME",
    "subjectId": "Boschl.CG.Botznik2013.chr10.g42715.03.p",
    "pident": 38.961,
    "length": 77,
    "qstart": 180,
    "qend": 255,
    "sstart": 98,
    "send": 169,
    "evalue": 2.06e-06,
    "bitscore": 52.4,
    "qlen": 1153,
    "slen": 2010,
    "qseq": "RLNVEIIKAENLMSKDSNGLSDPFVTLYLESNGSHRYNSSVKPATLNPIWE-EHFSLPITENARDEVLIVEVWDFDA",
    "sseq": "RLKVRLLSGQNLAARDKNGLSDPYVKFKL--HGSTVHKSHICYANLNPKWDREEFTVSVRKS--DE-MVVKVYDKDT",
    "qcovhsp": 7,
    "qcovs": 7,
    "nident": 30,
    "positive": 49,
    "gaps": 6,
    "subjectCoverage": 3.582089552238806
  },
  {
    "hspIndex": 10,
    "queryId": "sp|Q9VBY8|UN13B_DROME",
    "subjectId": "Boschl.CG.Botznik2013.chr10.g42715.03.p",
    "pident": 38.961,
    "length": 77,
    "qstart": 180,
    "qend": 255,
    "sstart": 775,
    "send": 846,
    "evalue": 2.06e-06,
    "bitscore": 52.4,
    "qlen": 1153,
    "slen": 2010,
    "qseq": "RLNVEIIKAENLMSKDSNGLSDPFVTLYLESNGSHRYNSSVKPATLNPIWE-EHFSLPITENARDEVLIVEVWDFDA",
    "sseq": "RLKVRLLSGQNLAARDKNGLSDPYVKFKL--HGSTVHKSHICYANLNPKWDREEFTVSVRKS--DE-MVVKVYDKDT",
    "qcovhsp": 7,
    "qcovs": 7,
    "nident": 30,
    "positive": 49,
    "gaps": 6,
    "subjectCoverage": 3.582089552238806
  },
  {
    "hspIndex": 11,
    "queryId": "sp|Q9VBY8|UN13B_DROME",
    "subjectId": "Boschl.CG.Botznik2013.chr10.g42715.03.p",
    "pident": 38.961,
    "length": 77,
    "qstart": 180,
    "qend": 255,
    "sstart": 1437,
    "send": 1508,
    "evalue": 2.06e-06,
    "bitscore": 52.4,
    "qlen": 1153,
    "slen": 2010,
    "qseq": "RLNVEIIKAENLMSKDSNGLSDPFVTLYLESNGSHRYNSSVKPATLNPIWE-EHFSLPITENARDEVLIVEVWDFDA",
    "sseq": "RLKVRLLSGQNLAARDKNGLSDPYVKFKL--HGSTVHKSHICYANLNPKWDREEFTVSVRKS--DE-MVVKVYDKDT",
    "qcovhsp": 7,
    "qcovs": 7,
    "nident": 30,
    "positive": 49,
    "gaps": 6,
    "subjectCoverage": 3.582089552238806
  }
];
let workerCount=0, rootAvailable=false;
class Element {
  constructor(id='',className=''){this.id=id;this.className=className;this.dataset={};this.listeners=new Map();this.children=[];this.parent=null;this._html='';this.classList={add(){},toggle(){}};}
  set innerHTML(html){this._html=html;this.children=[];for(const tag of html.matchAll(/<[^/!][^>]*>/g)){const id=/\bid="([^"]+)"/.exec(tag[0])?.[1],classes=/\bclass="([^"]+)"/.exec(tag[0])?.[1]||'';if(id||classes==='blast-settings'||classes==='blast-domain-summary'){const child=new Element(id||'',classes);child.parent=this;this.children.push(child);}}}
  get innerHTML(){return this._html;}
  querySelector(s){for(const child of this.children){if(s.startsWith('#')?child.id===s.slice(1):s.startsWith('.')&&child.className.split(' ').includes(s.slice(1)))return child;const result=child.querySelector(s);if(result)return result;}return null;}
  contains(el){for(;el;el=el.parent)if(el===this)return true;return false;}
  addEventListener(type,fn){const listeners=this.listeners.get(type)||[];listeners.push(fn);this.listeners.set(type,listeners);}
  closest(selector){if(selector==='[data-blast-compare]'&&this.dataset.blastCompare)return this;if(selector==='[data-blast-hit]'&&this.dataset.blastHit)return this;return null;}
  focus(){document.activeElement=this;}
}
const root=new Element('blast-content');
const document={activeElement:null,listeners:new Map(),events:[],getElementById:id=>rootAvailable?(id==='blast-content'?root:root.querySelector('#'+id)):null,addEventListener:Element.prototype.addEventListener,dispatchEvent(event){this.events.push(event.type);for(const fn of this.listeners.get(event.type)||[])fn(event);}};
class Event {constructor(type){this.type=type;}}
class Worker {constructor(){workerCount++;Worker.last=this;}postMessage(message){this.sent=message;}terminate(){this.terminated=true;}}
const context={window:{AtlasI18n:{getLanguage:()=> 'en'}},document,Event,Worker,performance:{now:()=>123000},setInterval:()=>1,clearInterval(){},setTimeout,clearTimeout,AbortController,console};
vm.runInNewContext(fs.readFileSync(path.join(dist,'blast.js'),'utf8'),context,{filename:'blast.js'});
const blast=context.window.AtlasBlast, clone=x=>JSON.parse(JSON.stringify(x));
const ids=[...new Set(recordedHits.map(h=>h.subjectId))];
const proteins=ids.map(id=>({id,shortId:id.replace('Boschl.CG.Botznik2013.',''),name:id===ids[0]?'UNC13 candidate':'Multiple C2 candidate',length:recordedHits.find(h=>h.subjectId===id).slen,evidence:'reference'}));
const compared=new Set(), downloads=[];
blast.configure({proteins,isCompared:id=>compared.has(id),toggleCompare(id){if(compared.has(id))compared.delete(id);else compared.add(id);document.dispatchEvent(new Event('atlas-compare-change'));},downloadText:(...args)=>downloads.push(args)});
const original=blast.parseQueries(fs.readFileSync(path.join(dist,'data/examples/Q9VBY8.fasta'),'utf8'));
const request={program:'blastp',queryFasta:original.fasta,queries:original.records.map(q=>({id:q.id,title:q.title,length:q.sequence.length})),options:{evalue:1e-5,maxTargetSeqs:50,matrix:'BLOSUM62',wordSize:3,seg:'yes',compBasedStats:2},querySource:{label:'Q9VBY8 · Staccato'},submittedAt:'2026-11-30T10:00:00Z'};
const hits=recordedHits.map(h=>({...h,queryId:'query_1'}));
const result={hits,request:clone(request),engine:{name:'NCBI BLAST+',version:'2.14.0+'},database:{sequenceCount:46519,residueCount:13344924},parameters:clone(request.options),completedAt:'2026-11-30T10:00:01Z',elapsedSeconds:1,warnings:[]};
const session={...blast.getSession(),text:'>new unsent draft\nMPEPTIDERESIDUES',evalue:'0.01',matrix:'BLOSUM80',source:{label:'Edited draft'},request:{...clone(request),querySource:{label:'This stale top-level request must lose to result.request'}},result,selected:'query_1\n'+ids[1],hsp:2,elapsed:1,minCoverage:0,minIdentity:0,advancedOpen:true};

// Restoring a completed result never starts a Worker or recomputes BLAST.
assert.equal(blast.isBusy(),false);blast.restoreSession(session);assert.equal(workerCount,0);
let saved=blast.getSession();assert.equal(saved.text,session.text);assert.equal(saved.matrix,'BLOSUM80');assert.equal(saved.evalue,'0.01');
assert.equal(saved.request.querySource.label,'Q9VBY8 · Staccato');assert.equal(saved.request.options.matrix,'BLOSUM62');assert.equal(saved.result.hits.length,4);
assert.equal(saved.selected,session.selected);assert.equal(saved.hsp,2);assert(document.events.includes('atlas-blast-results'));

// Input objects and returned snapshots must not retain mutable references into application state.
session.result.hits[0].bitscore=-999;session.text='changed after restore';saved.result.hits[0].qseq='changed snapshot';saved.request.options.matrix='BLOSUM45';
assert.equal(blast.getSession().result.hits[0].bitscore,67.8);assert.notEqual(blast.getSession().result.hits[0].qseq,'changed snapshot');assert.equal(blast.getSession().request.options.matrix,'BLOSUM62');

// Rebuilt groups use union coverage. Three identical query intervals do not count three times.
const groups=blast.groupHits(blast.getSession().result.hits);assert.equal(groups.length,2);
const first=groups.find(g=>g.subjectId===ids[0]), multi=groups.find(g=>g.subjectId===ids[1]);
assert(Math.abs(first.queryCoverage-100*275/1153)<1e-10);assert(Math.abs(first.targetCoverage-100*291/322)<1e-10);
assert.equal(multi.hsps.length,3);assert(Math.abs(multi.queryCoverage-100*76/1153)<1e-10);assert(Math.abs(multi.targetCoverage-100*216/2010)<1e-10);
assert.equal(first.protein,proteins[0]);assert.equal(multi.query.title,request.queries[0].title);

// Unmounted restoration recovers unknown selections and clamps a valid selection's HSP index.
const good=blast.getSession();blast.restoreSession({...good,selected:'missing target',hsp:99});assert.equal(blast.getSession().selected,'query_1\n'+ids[0]);assert.equal(blast.getSession().hsp,0);
blast.restoreSession({...good,hsp:99});assert.equal(blast.getSession().hsp,2);assert.equal(workerCount,0);

// Mount the actual UI and verify both comparison controls update through the shared event bridge.
rootAvailable=true;blast.render();
let table=root.querySelector('#blast-hit-area').innerHTML, alignment=root.querySelector('#blast-alignment').innerHTML;
assert(table.includes('data-blast-compare="'+ids[1]+'"'));assert(alignment.includes('data-blast-compare="'+ids[1]+'"'));assert(alignment.includes('aria-pressed="false"'));
function clickCompare(id){const button=new Element();button.dataset.blastCompare=id;for(const listener of root.querySelector('#blast-results').listeners.get('click')||[])listener({target:button});}
clickCompare(ids[1]);assert(compared.has(ids[1]));assert(root.querySelector('#blast-alignment').innerHTML.includes('aria-pressed="true"'));assert.equal(blast.getSession().selected,good.selected);
clickCompare(ids[1]);assert(!compared.has(ids[1]));assert(root.querySelector('#blast-alignment').innerHTML.includes('aria-pressed="false"'));

// Display filters select a visible target after restore, without changing original search provenance.
blast.restoreSession({...good,minCoverage:20});assert.equal(blast.getSession().selected,'query_1\n'+ids[0]);assert.equal(blast.getSession().hsp,0);assert(root.querySelector('#blast-filter-count').textContent.startsWith('1 '));assert.equal(workerCount,0);

// Editing the form leaves a completed search's recorded query/options intact.
const fasta=root.querySelector('#blast-fasta');fasta.value='>another draft\nMPEPTIDERESIDUES';for(const listener of fasta.listeners.get('input'))listener({target:fasta});
assert.equal(blast.getSession().text,fasta.value);assert.equal(blast.getSession().source,null);assert.equal(blast.getSession().result.request.queryFasta,request.queryFasta);

// A running worker blocks import; cancelling restores availability. The worker remains a stub.
const form=root.querySelector('#blast-form');for(const listener of form.listeners.get('submit'))listener({preventDefault(){}});
assert.equal(workerCount,1);assert.equal(blast.isBusy(),true);assert.throws(()=>blast.restoreSession(good),/finish/);blast.cancel();assert.equal(blast.isBusy(),false);assert(Worker.last.terminated);
blast.restoreSession(good);assert.equal(workerCount,1);assert.equal(blast.getResult().hits.length,4);

// Clearing a saved session also clears derived results and does not resurrect an old selection.
blast.restoreSession({...good,result:null,request:null,selected:null,hsp:0});assert.equal(blast.getResult(),null);assert.equal(blast.getSession().selected,null);assert.equal(workerCount,1);
console.log('BLAST session checks passed: preserved request vs draft, deep copies, union coverage, selection fallback, comparison buttons, filters, busy import guard, no search on restore.');

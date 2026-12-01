/* Real NCBI BLAST+ search of the exact Atlas reference proteome in this Web Worker.
   Runtime source and single-thread compatibility changes: vendor/blast/provenance.json. */
'use strict';
importScripts('vendor/blast/blastp.js');
const OUTPUT_FIELDS=['queryId','subjectId','pident','length','qstart','qend','sstart','send','evalue','bitscore','qlen','slen','qseq','sseq','qcovhsp','qcovs','nident','positive','gaps'];
const OUTFMT='6 qseqid sseqid pident length qstart qend sstart send evalue bitscore qlen slen qseq sseq qcovhsp qcovs nident positive gaps';
const NUMERIC_FIELDS=new Set(OUTPUT_FIELDS.filter(x=>!['queryId','subjectId','qseq','sseq'].includes(x)));
let running=false;
const send=(type,data={})=>self.postMessage({type,...data});
const progress=(stage,message,value)=>send('progress',{stage,message,progress:value});
async function asset(url){const r=await fetch(url);if(!r.ok)throw new Error(`Could not load search asset (${r.status}): ${url}`);return new Uint8Array(await r.arrayBuffer());}
function parseOptions(input={}){
 const o={evalue:Number(input.evalue??1e-5),maxTargetSeqs:Number(input.maxTargetSeqs??50),matrix:String(input.matrix||'BLOSUM62'),wordSize:Number(input.wordSize??3),seg:input.seg===false||input.seg==='no'?'no':'yes',compBasedStats:Number(input.compBasedStats??2)};
 if(!Number.isFinite(o.evalue)||o.evalue<=0||o.evalue>1000)throw new Error('E-value must be greater than 0 and no more than 1000.');
 if(!Number.isInteger(o.maxTargetSeqs)||o.maxTargetSeqs<1||o.maxTargetSeqs>500)throw new Error('Maximum target sequences must be an integer from 1 to 500.');
 if(!['BLOSUM45','BLOSUM50','BLOSUM62','BLOSUM80','BLOSUM90','PAM30','PAM70','PAM250'].includes(o.matrix))throw new Error('Unsupported scoring matrix.');
 if(!Number.isInteger(o.wordSize)||o.wordSize<2||o.wordSize>7)throw new Error('Word size must be an integer from 2 to 7.');
 if(![0,1,2,3].includes(o.compBasedStats))throw new Error('Composition-based statistics must be 0, 1, 2 or 3.');
 for(const key of ['gapOpen','gapExtend','maxHsps'])if(input[key]!==undefined&&input[key]!==null&&input[key]!==''){
   const n=Number(input[key]);if(!Number.isInteger(n)||n<0||n>100)throw new Error(`Invalid ${key}.`);if(key==='maxHsps'&&n<1)throw new Error('Maximum HSPs must be at least 1.');o[key]=n;
 }
 return o;
}
function validateFasta(raw){
 if(typeof raw!=='string'||raw.length>120000)throw new Error('Paste at most 5 protein sequences, with no more than 20,000 amino acids in total.');
 let text=raw.trim();if(!text.startsWith('>'))text='>query\n'+text;
 const records=[];let record=null;
 for(const line of text.split(/\r?\n/)){if(line.startsWith('>')){const title=line.slice(1).trim();if(!title)throw new Error('Each FASTA sequence needs a non-empty identifier.');record={id:title.split(/\s+/)[0],title,sequence:''};records.push(record);}else if(line.trim()){if(!record)throw new Error('Invalid FASTA input.');record.sequence+=line.replace(/\s+/g,'').toUpperCase();}}
 if(!records.length||records.length>5)throw new Error('Use 1 to 5 protein sequences per search.');
 const ids=new Set();let total=0;
 for(const r of records){r.sequence=r.sequence.replace(/\*$/,'');if(ids.has(r.id))throw new Error('FASTA identifiers must be unique.');ids.add(r.id);if(!/^[A-Z0-9_.|:\-]+$/i.test(r.id)||r.id.length>200)throw new Error('Use a short FASTA identifier made of letters, digits, dots, bars, colons or dashes.');if(!/^[ABCDEFGHIKLMNPQRSTVWXYZUO]+$/.test(r.sequence))throw new Error('Protein input must contain amino-acid letters only; internal stop symbols and gaps are not accepted.');if(r.sequence.length<10)throw new Error('Each protein query must contain at least 10 amino acids.');total+=r.sequence.length;}
 if(total>20000)throw new Error('Use no more than 20,000 amino acids across all query sequences.');
 return{fasta:records.map(r=>'>'+r.id+'\n'+r.sequence+'\n').join(''),queries:records.map(({sequence,...r})=>({...r,length:sequence.length})),total};
}
self.onmessage=async event=>{
 const msg=event.data||{};if(msg.type!=='search')return;
 if(running){send('error',{message:'A search is already running.'});return;}running=true;
 let module;
 try{
  if(msg.program&&msg.program!=='blastp')throw new Error('This version supports protein-to-protein BLASTP. Translate coding DNA to an amino-acid sequence before searching.');
  const input=validateFasta(msg.queryFasta),options=parseOptions(msg.options),start=performance.now();
  progress('loading','Loading the BLAST engine and reference database…',0);
  const manifestResponse=await fetch('data/blast/manifest.json');if(!manifestResponse.ok)throw new Error('The reference database manifest could not be loaded.');const database=await manifestResponse.json();
  const wasm=await asset('vendor/blast/blastp.wasm');progress('loading','BLAST engine downloaded. Loading the reference proteins…',20);
  const stdout=[],stderr=[];
  module=await createBlastpModule({noInitialRun:true,wasmBinary:wasm,print:s=>stdout.push(String(s)),printErr:s=>stderr.push(String(s))});
  let loaded=0;
  for(const f of database.files){const data=await asset('data/blast/'+f.name);if(data.byteLength!==f.bytes)throw new Error('A database file was incomplete. Reload and try again.');module.FS.writeFile('/'+f.name,data);loaded++;progress('loading',`Loading reference database (${loaded}/${database.files.length})…`,20+55*loaded/database.files.length);}
  module.FS.writeFile('/query.fasta',input.fasta);
  const args=['-query','/query.fasta','-db','/'+database.databasePrefix,'-out','/results.tsv','-outfmt',OUTFMT,'-evalue',String(options.evalue),'-max_target_seqs',String(options.maxTargetSeqs),'-matrix',options.matrix,'-word_size',String(options.wordSize),'-seg',options.seg,'-comp_based_stats',String(options.compBasedStats)];
  for(const [key,flag]of[['gapOpen','-gapopen'],['gapExtend','-gapextend'],['maxHsps','-max_hsps']])if(options[key]!==undefined)args.push(flag,String(options[key]));
  progress('searching','Searching all 46,519 reference proteins…',80);
  const searchStart=performance.now();let code;
  try{code=module.callMain(args);}catch(e){if(e&&e.name==='ExitStatus')code=e.status;else throw e;}
  if(code!==0){const detail=stderr.join('\n').split(/Error:/).slice(1).join('Error:').trim()||stderr.slice(-3).join('\n')||`BLAST exited with status ${code}`;throw new Error(detail);}
  const rawTsv=module.FS.readFile('/results.tsv',{encoding:'utf8'});
  const hits=rawTsv.trim()?rawTsv.trim().split(/\r?\n/).map((line,index)=>{const cols=line.split('\t');if(cols.length!==OUTPUT_FIELDS.length)throw new Error('Unexpected BLAST output format.');const h={hspIndex:index+1};OUTPUT_FIELDS.forEach((field,i)=>h[field]=NUMERIC_FIELDS.has(field)?Number(cols[i]):cols[i]);h.subjectCoverage=100*(Math.abs(h.send-h.sstart)+1)/h.slen;return h;}):[];
  send('result',{result:{hits,queries:input.queries,engine:{name:'NCBI BLAST+',version:'2.14.0+',program:'blastp',execution:'Browser WebAssembly; single-threaded'},database,parameters:options,rawTsv,tsvFields:OUTPUT_FIELDS,command:['blastp',...args],warnings:stderr.filter(Boolean),elapsedMs:Math.round(performance.now()-start),searchMs:Math.round(performance.now()-searchStart)}});
 }catch(e){send('error',{message:e?.message||String(e)});}finally{running=false;module=null;}
};

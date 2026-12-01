#!/usr/bin/env python3
"""Reproduce the pinned NCBI BLASTP browser port and the exact Atlas database.

Usage: python scripts/prepare_blast_assets.py [--html /path/to/publisher.html]
       python scripts/prepare_blast_assets.py --check-only --html /path/to/publisher.html
No search algorithm is implemented here: BLAST's own makeblastdb and blastp are used.
"""
from pathlib import Path
import argparse, ast, base64, hashlib, json, re, subprocess, tempfile, urllib.request
ROOT = Path(__file__).resolve().parents[1]
URL = 'https://www.antvaset.com/blast-wasm'
PINNED = {
    'blastp': ('38054', '4486', '6630697bd628c0266712380507666f93732e32d083e98aa4b318334ca6b5e730', 1938),
    'makeblastdb': ('38053', '38054', '576e0ad73493116bcbb0e0efcf46316971d84d62f49942eb27585d14e76e9a4d', 1461),
}
def sha(b): return hashlib.sha256(b).hexdigest()
def worker_literal(html):
    begin = html.index("new Blob(['const modules=") + len('new Blob([')
    end = begin + 1
    while end < len(html):
        if html[end] == '\\': end += 2; continue
        if html[end] == "'": break
        end += 1
    return ast.literal_eval(html[begin:end + 1])
def module_assets(source, name):
    module_id, next_id, expected_hash, offset = PINNED[name]
    marker = '"' + module_id + '":{require:(A,I,g)=>{'
    begin = source.index(marker) + len(marker)
    body = source[begin:source.index('}},"' + next_id + '":', begin)]
    match = re.search(r'data:application/octet-stream;base64,([A-Za-z0-9+/=]{100,})', body)
    if not match: raise ValueError(f'Embedded {name} module was not found')
    original = base64.b64decode(match[1]); assert sha(original) == expected_hash, 'Publisher binary changed; review the port before updating.'
    adapted = bytearray(original); assert adapted[offset] == 3
    adapted[offset] = 1  # memory-import limits: shared+maximum -> ordinary+maximum.
    body = body[:match.start()] + name + '.wasm' + body[match.end():]
    body = body.replace('shared:!0', 'shared:!1').replace('instanceof SharedArrayBuffer', 'instanceof ArrayBuffer').replace('"function"==typeof Atomics.waitAsync', 'false')
    factory = 'createBlastpModule' if name == 'blastp' else 'createMakeblastdbModule'
    js = '/* NCBI BLAST+ 2.14.0, single-thread browser port. See NOTICE.txt and provenance.json. */\nvar '+factory+'=(function(){var g={exports:{}};'+body+';return g.exports.default;})();\nif(typeof module!=="undefined"&&module.exports)module.exports='+factory+';\n'
    return js, bytes(adapted)
def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--html',type=Path); ap.add_argument('--check-only',action='store_true'); a=ap.parse_args()
    html=a.html.read_text() if a.html else urllib.request.urlopen(URL,timeout=60).read().decode()
    source=worker_literal(html); modules={name:module_assets(source,name) for name in PINNED}
    for name,(_,wasm) in modules.items(): print(name, 'adapted SHA-256', sha(wasm))
    if a.check_only: return
    vendor=ROOT/'dist/vendor/blast'; db=ROOT/'dist/data/blast'; vendor.mkdir(parents=True,exist_ok=True); db.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='atlas-blast-build-') as tmp_name:
        tmp=Path(tmp_name)
        for name,(js,wasm) in modules.items(): (tmp/(name+'.cjs')).write_text(js); (tmp/(name+'.wasm')).write_bytes(wasm)
        records={}
        for path in sorted((ROOT/'dist/data/sequences').glob('*.json')):
            shard=json.loads(path.read_text()); assert not records.keys() & shard.keys(); records.update(shard)
        fasta=''.join('>'+pid+'\n'+seq+'\n' for pid,seq in records.items()); (tmp/'database.fasta').write_text(fasta)
        generator='''const fs=require('fs'),path=require('path'),create=require('./makeblastdb.cjs');(async()=>{const m=await create({noInitialRun:true,wasmBinary:fs.readFileSync(path.join(__dirname,'makeblastdb.wasm'))});m.FS.writeFile('/db.fa',fs.readFileSync(path.join(__dirname,'database.fasta')));const code=m.callMain(['-in','/db.fa','-dbtype','prot','-blastdb_version','4','-out','/botryllus']);if(code!==0)throw Error('makeblastdb failed');for(const ext of ['pin','phr','psq'])fs.writeFileSync(path.join(process.argv[2],'botryllus.'+ext),m.FS.readFile('/botryllus.'+ext));})().catch(e=>{console.error(e);process.exitCode=1});'''
        (tmp/'build.cjs').write_text(generator); subprocess.run(['node',str(tmp/'build.cjs'),str(db)],check=True)
        files=[{'name':p.name,'bytes':p.stat().st_size,'sha256':sha(p.read_bytes())} for p in [db/'botryllus.pin',db/'botryllus.phr',db/'botryllus.psq']]
        manifest={'name':'ANISEED Botznik2013','organism':'Botryllus schlosseri','version':'Botznik2013','sequenceCount':len(records),'residueCount':sum(map(len,records.values())),'databaseFormat':4,'databasePrefix':'botryllus','source':'Atlas study reference sequences; all 64 source shards, exact amino-acid strings retained','sourceFastaSha256':sha(fasta.encode()),'createdAt':'2026-11-30','files':files}
        (db/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    js,wasm=modules['blastp']; (vendor/'blastp.js').write_text(js); (vendor/'blastp.wasm').write_bytes(wasm)
    print('Built',len(records),'reference proteins; run node --expose-gc scripts/test_blast_engine.cjs')
if __name__=='__main__': main()

'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const api=require('../dist/peptide-sharing.js');
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/data/peptide-sharing/index.json')));
assert.equal(api.get('AVLLIK').status,'unavailable');
let r=api.classifySequence('AVLLIK',data);assert.equal(r.status,'reference_unique');assert.equal(r.count,1);assert.equal(r.ilCount,9);
r=api.classifySequence('AAAISGDVK',data);assert.equal(r.status,'shared');assert.equal(r.count,2);
assert.equal(api.classifySequence('XXXK',data).status,'not_assessed');
assert.equal(api.classifySequence('ILILILILILILILILILILILILILILILILILILILILILILILILILILILK',data).reason,'not_in_index');
const synthetic={proteinIds:['a','b'],peptides:{PEPTIDE:{matches:[0,1]},ALK:{matches:[0],ilMatches:[0,1]},MISS:{matches:[]}},byProtein:{a:{library:['PEPTIDE','ALK','MISS','XXX'],hne:['ALK']}}};
assert.equal(api.classifySequence('MISS',synthetic).status,'no_exact_match');
assert.deepEqual(api.summarizeProtein('a',{kind:'library'},synthetic),{status:'ready',total:4,referenceUnique:1,shared:1,noExactMatch:1,notAssessed:1,unmappedToProtein:0,ilAmbiguous:1});
assert.equal(api.summarizeProtein('a',{kind:'all'},synthetic).total,4);
assert.equal(api.summarizeProtein('missing',{kind:'all'},data).total,0);
for(const id of Object.keys(data.byProtein))for(const kind of ['library','hne','all']){
 const s=api.summarizeProtein(id,{kind},data);assert.equal(s.total,s.referenceUnique+s.shared+s.noExactMatch+s.notAssessed);assert.equal(s.unmappedToProtein,0);
}
console.log('Peptide-sharing JS checks passed: unavailable vs not-assessed vs no-match, exact and I/L counts, deduplicated per-protein summaries.');

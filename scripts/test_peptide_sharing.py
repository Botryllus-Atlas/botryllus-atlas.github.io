#!/usr/bin/env python3
"""Validate index completeness against independent substring checks."""
import collections, gzip, hashlib, importlib.util, json, pathlib, random
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('sharing_builder',ROOT/'scripts/build_peptide_sharing.py')
builder=importlib.util.module_from_spec(spec);spec.loader.exec_module(builder)

# Suffix links, overlapping matches, repeated occurrences, absent strings, and
# duplicate sequence entries must preserve distinct-reference semantics.
assert builder.match_all(['A','AA','ABA','BA','ABA','Q'],['AABA','ABA','CCC']) == {
 'A':[0,1], 'AA':[0], 'ABA':[0,1], 'BA':[0,1], 'Q':[]}
assert builder.match_all(['IL','II'],['MILK','MIIK','ILIL'])=={'II':[1],'IL':[0,2]}
assert builder.match_all(['II'],[x.replace('L','I') for x in ['MILK','MIIK','ILIL']])=={'II':[0,1,2]}
assert builder.hne_sequence('K.EAIVEVEH(+156.12)C(+57.02)K.I')=='EAIVEVEHCK'

base=ROOT/'dist/data'; folder=base/'peptide-sharing'
index=json.loads((folder/'index.json').read_text());manifest=json.loads((folder/'manifest.json').read_text())
assert gzip.decompress((folder/'index.json.gz').read_bytes())==(folder/'index.json').read_bytes()
assert hashlib.sha256((folder/'index.json').read_bytes()).hexdigest()==manifest['dataSHA256']
for rel,sha in manifest['inputSHA256'].items():assert hashlib.sha256((base/rel).read_bytes()).hexdigest()==sha,rel
reference={}
for path in sorted((base/'sequences').glob('*.json')):
 for pid,value in json.loads(path.read_text()).items():reference[pid]=value if isinstance(value,str) else value['sequence']
ids=index['proteinIds'];sequences=[reference[x] for x in ids];il_sequences=[x.replace('L','I') for x in sequences]
assert len(ids)==46519 and set(ids)==set(reference)
assert sum(map(len,sequences))==13344924
counts=collections.Counter()
for peptide,row in index['peptides'].items():
 exact,il=row['matches'],row.get('ilMatches',row['matches'])
 assert exact==sorted(set(exact)) and il==sorted(set(il))
 assert all(peptide in sequences[i] for i in exact)
 assert all(peptide.replace('L','I') in il_sequences[i] for i in il)
 assert set(exact)<=set(il)
 counts['reference_unique' if len(exact)==1 else 'shared' if exact else 'no_exact_match']+=1
for k in ('reference_unique','shared','no_exact_match'):assert counts[k]==manifest['counts'][k]
# Independent full-proteome brute-force checks verify completeness, not merely
# positive-match validity. Include all I/L-changing sequences and a random sample.
check=set(random.Random(20261130).sample(sorted(index['peptides']),128))
check.update(p for p,r in index['peptides'].items() if 'ilMatches' in r)
for peptide in check:
 row=index['peptides'][peptide]
 assert row['matches']==[i for i,s in enumerate(sequences) if peptide in s],peptide
 assert row.get('ilMatches',row['matches'])==[i for i,s in enumerate(il_sequences) if peptide.replace('L','I') in s],peptide
for pid,row in index['byProtein'].items():
 for kind in ('library','hne'):
  assert row[kind]==sorted(set(row[kind]))
  assert all(p in index['peptides'] or p in index['notAssessed'] for p in row[kind])
  assert all(p in reference[pid] for p in row[kind] if p in index['peptides']),('Source peptide assignment is not an exact match',pid,kind)
assert len(index['peptides']['AVLLIK']['matches'])==1
assert len(index['peptides']['AVLLIK']['ilMatches'])==9
print(f'Peptide-sharing validation passed: all {len(index["peptides"]):,} peptides, all positive matches, {len(check)} independent exhaustive queries, all input hashes, gzip round-trip, distinct entries and I/L ambiguity.')

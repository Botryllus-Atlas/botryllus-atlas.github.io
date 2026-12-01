#!/usr/bin/env python3
"""Reproducible exact peptide sharing across the complete study reference proteome.

No digestion rules, peptide scores, spectra, or protein-inference assignments are
inferred. Repeated occurrences within one reference entry count once. I and L are
kept distinct in the primary analysis; a secondary analysis collapses L to I.
"""
from __future__ import annotations
import argparse, collections, gzip, hashlib, json, pathlib, re

AA20 = frozenset('ACDEFGHIKLMNPQRSTVWY')

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def hne_sequence(value):
    core = re.sub(r'^[A-Z-]\.', '', str(value or ''))
    core = re.sub(r'\.[A-Z-]$', '', core)
    return re.sub(r'[^A-Z]', '', re.sub(r'\([^)]*\)|\[[^\]]*\]', '', core))

def match_all(patterns, proteins):
    """Aho–Corasick; return distinct entry indices for each exact pattern."""
    patterns = sorted(set(patterns))
    trie, fail, out = [{}], [0], [[]]
    for pi, pattern in enumerate(patterns):
        state = 0
        for aa in pattern:
            if aa not in trie[state]:
                trie[state][aa] = len(trie)
                trie.append({}); fail.append(0); out.append([])
            state = trie[state][aa]
        out[state].append(pi)
    queue = collections.deque(trie[0].values())
    while queue:
        parent = queue.popleft()
        for aa, child in trie[parent].items():
            queue.append(child)
            f = fail[parent]
            while f and aa not in trie[f]: f = fail[f]
            fail[child] = trie[f].get(aa, 0)
            out[child].extend(out[fail[child]])
    result = [[] for _ in patterns]
    for protein_index, sequence in enumerate(proteins):
        state, seen = 0, set()
        for aa in sequence:
            while state and aa not in trie[state]: state = fail[state]
            state = trie[state].get(aa, 0)
            seen.update(out[state])
        for pi in seen: result[pi].append(protein_index)
    return dict(zip(patterns, result))

def write_json(path, value):
    raw = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
    path.write_bytes(raw)
    pathlib.Path(str(path)+'.gz').write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))

def build(base):
    source = base / 'dist/data'
    target = source / 'peptide-sharing'
    target.mkdir(exist_ok=True)
    records = json.loads((source / 'proteins.json').read_text())
    reference = {}
    hashes = {}
    for path in sorted((source / 'sequences').glob('*.json')):
        hashes[str(path.relative_to(source))] = digest(path)
        for pid, value in json.loads(path.read_text()).items():
            assert pid not in reference, ('duplicate reference entry', pid)
            reference[pid] = value if isinstance(value, str) else value['sequence']
    assert set(reference) == {p['id'] for p in records}
    assert len(reference) == 46519, 'Unexpected study reference size; review before regenerating.'
    for p in records: assert len(reference[p['id']]) == p['length']
    ids = sorted(reference)
    pid_index = {pid: i for i, pid in enumerate(ids)}
    associations = collections.defaultdict(lambda: {'library': set(), 'hne': set()})
    valid_assignments = set()
    library_rows = hne_rows = 0
    for path in sorted((source / 'peptides').glob('*.json')):
        hashes[str(path.relative_to(source))] = digest(path)
        for pid, rows in json.loads(path.read_text()).items():
            assert pid in reference
            for row in rows:
                peptide = str(row['sequence'])
                associations[pid]['library'].add(peptide)
                library_rows += 1
                a,b = row.get('start'),row.get('end')
                if isinstance(a,int) and isinstance(b,int) and 0<=a<b<=len(reference[pid]) and reference[pid][a:b]==peptide:
                    valid_assignments.add((pid,peptide))
    hne_path = source / 'hne.json'
    hashes['hne.json'] = digest(hne_path)
    for pid, row in json.loads(hne_path.read_text()).get('byProtein',{}).items():
        assert pid in reference
        for site in row.get('sites',[]):
            peptide = hne_sequence(site.get('peptide'))
            associations[pid]['hne'].add(peptide)
            hne_rows += 1
    all_peptides = set().union(*(v[k] for v in associations.values() for k in ('library','hne')))
    assessed = {p for p in all_peptides if p and set(p)<=AA20}
    unassessed = {p:'ambiguous_or_nonstandard_residues' if p else 'empty_sequence' for p in all_peptides-assessed}
    sequences = [reference[pid] for pid in ids]
    exact = match_all(assessed, sequences)
    il = match_all((p.replace('L','I') for p in assessed), (s.replace('L','I') for s in sequences))
    # Exact positive matches are independently checked using Python substring search.
    for peptide, matches in exact.items():
        assert matches == sorted(set(matches))
        assert all(peptide in sequences[index] for index in matches)
        assert set(matches)<=set(il[peptide.replace('L','I')])
    for pid,peptide in valid_assignments:
        if peptide in assessed: assert pid_index[pid] in exact[peptide]
    match_rows = {p: {'matches': exact[p], **({'ilMatches':il[p.replace('L','I')]} if il[p.replace('L','I')]!=exact[p] else {})} for p in sorted(assessed)}
    counts = collections.Counter('reference_unique' if len(v)==1 else 'shared' if len(v)>1 else 'no_exact_match' for v in exact.values())
    data = {'schemaVersion':1,'proteinIds':ids,'peptides':match_rows,'notAssessed':unassessed,
            'byProtein':{pid:{k:sorted(v[k]) for k in ('library','hne')} for pid,v in sorted(associations.items())}}
    reference_sha = hashlib.sha256(''.join(f'>{pid}\n{reference[pid]}\n' for pid in ids).encode()).hexdigest()
    manifest = {'schemaVersion':1,'reference':'ANISEED Botznik2013 study reference proteome',
       'sourceStudies':['10.1002/pmic.202300628','10.1002/pmic.70032'],
       'method':{'primary':'Exact full peptide substring in each complete reference protein sequence; no digestion constraints.',
                 'unit':'Distinct reference protein entries; isoforms and duplicate-sequence entries count separately; repeated occurrences in one entry count once.',
                 'peptideNormalization':'Library sequence fields are used unchanged. HNE flanking residues and modification notation are removed exactly as in the peptide viewer. Modified forms sharing a peptide sequence are deduplicated.',
                 'ambiguousResidues':'Only nonempty peptides consisting of the 20 standard amino-acid letters are assessed. Reference unknown residues are literal characters, never wildcards.',
                 'isoleucineLeucine':'Primary exact matching distinguishes I from L. Secondary matches replace L with I in both peptide and reference; these are sequence alternatives, not evidence of MS discrimination.',
                 'interpretation':'Reference uniqueness is not the authors\' protein-inference unique peptide assignment, not gene uniqueness, and not independent identification evidence. It applies only to sequences represented in this reference version.'},
       'counts':{'referenceProteins':len(ids),'referenceAminoAcids':sum(map(len,sequences)),'libraryRecords':library_rows,'hneRecords':hne_rows,'distinctPeptides':len(all_peptides),'assessedPeptides':len(assessed),'notAssessedPeptides':len(unassessed),**{k:counts[k] for k in ('reference_unique','shared','no_exact_match')},'ilDifferentPeptides':sum('ilMatches' in x for x in match_rows.values()),'referenceUniqueButILShared':sum(len(x['matches'])==1 and len(x.get('ilMatches',x['matches']))>1 for x in match_rows.values())},
       'referenceCanonicalFastaSHA256':reference_sha,'inputSHA256':hashes,'generator':'scripts/build_peptide_sharing.py','dataFile':'index.json'}
    write_json(target/'index.json',data)
    manifest['dataSHA256']=digest(target/'index.json')
    write_json(target/'manifest.json',manifest)
    print(json.dumps(manifest['counts'],indent=2))
    return manifest

if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=pathlib.Path,default=pathlib.Path(__file__).resolve().parents[1])
    args=parser.parse_args();build(args.root)

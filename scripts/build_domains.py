#!/usr/bin/env python3
"""Import archived ANISEED InterPro matches for the Atlas study reference.

The archive carries transcript IDs and amino-acid coordinates, not sequence
checksums or InterPro release numbers. This importer validates identifier
correspondence and coordinate bounds; it never transfers a homolog's domains.
Current InterPro entry names/types are a separately dated metadata layer.

Usage:
  python scripts/build_domains.py --archive PATH.zip --entry-metadata PATH.json
"""
from __future__ import annotations

import argparse
import collections
import datetime as dt
import gzip
import hashlib
import io
import csv
import json
from pathlib import Path
import shutil
import zipfile

SOURCE_URL = 'https://aniseed.fr/aniseed/download/?file=data%2Fboschl%2Fbotryllus_schlosseri_interpro.zip&module=aniseed&action=download:index'
EXPECTED_ARCHIVE_SHA = 'be00e3c2dc8c98afa22d683d658de5e5f566057ebca00724a0781eba2e33e00c'


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def dump(path, value, compress=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    data = json.dumps(value, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode()
    path.write_bytes(data)
    if compress:
        path.with_suffix(path.suffix+'.gz').write_bytes(gzip.compress(data, mtime=0))
    return len(data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive', type=Path, required=True)
    parser.add_argument('--entry-metadata', type=Path, required=True)
    parser.add_argument('--data-dir', type=Path, default=Path(__file__).resolve().parents[1]/'dist'/'data')
    args = parser.parse_args()
    raw_zip = args.archive.read_bytes()
    if sha256(raw_zip) != EXPECTED_ARCHIVE_SHA:
        raise SystemExit('Archive checksum differs from the reviewed ANISEED source; inspect before importing.')
    proteins = json.loads((args.data_dir/'proteins.json').read_text())
    protein_map = {p['id']:p for p in proteins}
    metadata = json.loads(args.entry_metadata.read_text())
    catalog = metadata['entries']
    with zipfile.ZipFile(io.BytesIO(raw_zip)) as z:
        raw_csv = z.read('Boschl_interpro.ipr')
    lines = raw_csv.decode('utf-8-sig').splitlines()
    assert lines[0].startswith('# File created on 27-04-18'), 'Unexpected annotation snapshot.'
    reader = csv.DictReader(lines[1:])
    expected = ['Gene ID','InterPro ID','Analysis','evalue','start position','stop position']
    if reader.fieldnames != expected:
        raise SystemExit(f'Unexpected input columns: {reader.fieldnames}')
    mapped = collections.defaultdict(dict)
    unmatched, invalid = [], []
    method_rows = collections.Counter()
    total_rows = 0
    for source_row, row in enumerate(reader, 3):
        total_rows += 1
        transcript = row['Gene ID']
        protein_id = transcript[:-2]+'.p' if transcript.endswith('.t') else transcript
        p = protein_map.get(protein_id)
        if not p:
            unmatched.append({'sourceRow':source_row, **row})
            continue
        start, end = int(row['start position']), int(row['stop position'])
        if not 1 <= start <= end <= p['length']:
            invalid.append({'sourceRow':source_row, 'proteinLength':p['length'], **row})
            continue
        key = (row['InterPro ID'], row['Analysis'], start, end, row['evalue'])
        method_rows[row['Analysis']] += 1
        if key not in mapped[protein_id]:
            mapped[protein_id][key] = {'interpro':key[0], 'analysis':key[1], 'start':start, 'end':end,
                                       'score':key[4], 'sourceRows':[]}
        mapped[protein_id][key]['sourceRows'].append(source_row)
    index, shards = {}, {f'{i:02x}':{} for i in range(64)}
    used_entries, total_unique = set(), 0
    evidence_counts, entry_type_records = collections.Counter(), collections.Counter()
    for pid in sorted(mapped):
        p = protein_map[pid]
        records = sorted(mapped[pid].values(), key=lambda r:(r['start'],r['end'],r['interpro'],r['analysis']))
        for r in records:
            r['duplicates'] = len(r['sourceRows']) - 1
            entry_type_records[catalog.get(r['interpro'],{}).get('type','Unknown')] += 1
        ids = sorted({r['interpro'] for r in records})
        used_entries.update(ids)
        index[pid] = {'entries':ids, 'count':len(records), 'sourceRows':sum(len(r['sourceRows']) for r in records),
                      'methods':sorted({r['analysis'] for r in records}), 'seqShard':p['seqShard']}
        shards[p['seqShard']][pid] = records
        total_unique += len(records)
        evidence_counts[p['evidence']] += 1
    entries = {}
    for ipr in sorted(used_entries):
        item = catalog.get(ipr)
        if item:
            entries[ipr] = dict(item)
            entries[ipr].setdefault('status','current')
        else:
            entries[ipr] = {'name':ipr, 'type':'Unknown', 'status':'not_in_current_catalog'}
    out = args.data_dir/'domains'
    out.mkdir(parents=True,exist_ok=True)
    dump(out/'index.json', index, True)
    dump(out/'entries.json', entries, True)
    for shard, records in shards.items():
        dump(out/(shard+'.json'), records, True)
    shutil.copyfile(args.archive, out/'ANISEED_Boschl_InterPro_2018.zip')
    # Preserve the exact entry metadata used so regeneration does not depend on
    # a future InterPro release changing names, entry types or obsoletions.
    dump(out/'entry-metadata-source.json', metadata, True)
    manifest = {
        'schemaVersion':1,
        'source':{'title':'ANISEED Botryllus schlosseri InterPro annotations',
                  'url':SOURCE_URL, 'downloadPage':'https://aniseed.fr/aniseed/download/download_data',
                  'archiveFile':'ANISEED_Boschl_InterPro_2018.zip', 'archiveSha256':sha256(raw_zip),
                  'member':'Boschl_interpro.ipr', 'memberSha256':sha256(raw_csv),
                  'createdAt':'2018-04-27T10:23:54', 'retrievedAt':'2026-11-30',
                  'reference':'ANISEED Botznik2013', 'columns':expected,
                  'sequenceChecksumProvided':False, 'interproReleaseProvided':False,
                  'memberDatabaseVersionsProvided':False},
        'entryMetadata':metadata.get('provenance',{}),
        'counts':{'referenceProteins':len(proteins), 'proteinsWithAnnotations':len(index),
                  'proteinsWithoutArchivedAnnotations':len(proteins)-len(index),
                  'sourceRows':total_rows, 'uniqueMatches':total_unique,
                  'exactDuplicateRows':total_rows-total_unique-len(unmatched)-len(invalid),
                  'interproEntries':len(entries), 'entryMetadataMissing':sum(x['status']=='not_in_current_catalog' for x in entries.values()),
                  'unmatchedRows':len(unmatched), 'invalidCoordinateRows':len(invalid),
                  'annotatedEvidence':dict(evidence_counts), 'sourceRowsByAnalysis':dict(method_rows),
                  'uniqueMatchesByEntryType':dict(entry_type_records)},
        'validation':{'identifierRule':'Archive transcript suffix .t maps to the same Botznik2013 identifier with protein suffix .p.',
                      'coordinates':'1-based inclusive amino-acid coordinates; all imported intervals satisfy 1 <= start <= end <= current study-reference sequence length.',
                      'sequenceScope':'Archive identifiers and coordinate bounds were checked. The source archive contains no sequence checksum, so exact historical sequence identity cannot be independently established from this file alone.',
                      'sourceRows':'1-based physical lines in Boschl_interpro.ipr; comment is line 1 and CSV header is line 2.',
                      'duplicates':'Only exactly identical source records are collapsed; all contributing source row numbers are retained.'},
        'notes':[
            'These are archived ANISEED matches, not a new InterProScan analysis and not the latest InterPro prediction set.',
            'Current entry names and types are a separate metadata layer. Historical match coordinates and source values are unchanged.',
            'The source column named evalue mixes method-specific scores. PROSITE Profiles values are scores; no cross-method numeric filtering was applied.',
            'Domain, family, homologous superfamily, repeat and site entries are distinct annotation types.',
            'The archive provides InterPro accessions and analysis names, but not member-database signature accessions (such as PF identifiers). None were inferred.',
            'No archived annotation does not establish that a protein lacks domains.',
            'Multiple member analyses can describe the same or overlapping region; they are evidence tracks, not additional copies of a domain.'
        ]
    }
    dump(out/'manifest.json',manifest)
    dump(out/'validation.json',{'counts':manifest['counts'],'unmatchedRows':unmatched,'invalidCoordinates':invalid})
    print(json.dumps(manifest['counts'],indent=2))


if __name__ == '__main__':
    main()

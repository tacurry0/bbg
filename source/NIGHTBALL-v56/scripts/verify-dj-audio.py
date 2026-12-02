#!/usr/bin/env python3
"""Fail deployment if a roster voice bank is absent, truncated, mismatched, or invalid."""
import argparse, json, math, re, subprocess
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('--index-only',action='store_true');args=p.parse_args()
root=args.root
index=json.loads((root/'index.json').read_text())
assert index['version']==2 and index['voice']=='am_michael'
assert len(index['byId'])>=900 and 'common' in index['packs']
for pack in index['packs']: assert re.fullmatch(r'[a-z0-9-]+',pack),pack
refs=set()
for player,e in index['byId'].items():
    assert e['pack'] in index['packs'] and e['name'] and e['spoken'] and e['clip'].startswith('player-'),player
    refs.add((e['pack'],e['clip']))
assert len(refs)>=900
if args.index_only:
    print(f'{len(index["byId"])} roster entries, {len(refs)} distinct clips');raise SystemExit(0)
for pack in index['packs']:
    mp3=root/(pack+'.mp3');meta=json.loads((root/(pack+'.json')).read_text())
    assert meta['version']==index['version'] and meta['voice']==index['voice'] and mp3.stat().st_size>1000,pack
    duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(mp3)]))
    last=0
    for clip,(at,length) in sorted(meta['clips'].items(),key=lambda x:x[1][0]):
        assert all(map(math.isfinite,[at,length])) and at>=last-.002 and length>.15 and at+length<=duration+.02,(pack,clip,at,length,duration)
        last=at+length
        refs.discard((pack,clip))
    if pack=='common':
        assert all(k in meta['clips'] for k in ['welcome','final','hr','grand','walkoff','abs-stands','abs-overturned','pitching','pinch','order-1','order-9','pos-0','pos-9','num-0','num-99','result-strikeout','result-single'])
assert not refs,f'Missing {len(refs)} clips: {list(refs)[:3]}'
print(f'Stadium voice bank verified: {len(index["byId"])} players, {len(index["packs"])} banks')

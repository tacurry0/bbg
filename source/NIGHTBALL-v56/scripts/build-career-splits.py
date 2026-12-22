"""python3 scripts/build-career-splits.py /path/to/BBG-2026 /path/to/BBG-Web-2026-Round2

Reconcile the original NPB situational counts with the final season lines.
Only the SO/PA partitions are used, not the held batting-average comparisons.
"""
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import sys

first, second = map(Path, sys.argv[1:])
out = Path(__file__).resolve().parents[1] / 'dist' / 'player-splits-2026.js'


def read(folder, path):
    checks = {name.lstrip('*').removeprefix('./'): h for h, name in
              (line.split(maxsplit=1) for line in (folder / 'SHA256SUMS').read_text().splitlines())}
    raw = (folder / path).read_bytes()
    assert hashlib.sha256(raw).hexdigest() == checks[path]
    return map(json.loads, raw.splitlines())


totals = defaultdict(list)
for row in read(second, 'seasons.jsonl'):
    if (row['league'] != 'NPB' or row['level'] != 'first-team' or row['phase'] != 'regular'
            or row['status'] != 'final' or row['season'] not in (2024, 2025, 2026)
            or row['discipline'] not in ('batting', 'pitching')):
        continue
    totals[row['personId'], row['discipline'][:3], row['season']].append(row)

book = defaultdict(dict)
base = 'details/npb-central/npb12-'
for year in (2024, 2025, 2026):
    files = ['official-pa-split-bat', 'official-pa-split-pit'] if year == 2026 else [f'historical-primary-splits-{year}']
    for file in files:
        for row in read(first, base + file + '.jsonl'):
            role = row.get('role', file[-3:])
            pid = row['personId']
            if year < 2026 and not row['verifiedAgainstAllPublishedPersonSeasonCounts']:
                continue
            lines = totals[pid, role, year]
            lines = [r for r in lines if r['scope'] == 'total'] or lines
            if not lines or len({r['teamId'] for r in lines}) != len(lines):
                continue
            den = 'pa' if role == 'bat' else 'bf'
            full = [sum(r['counts'][k] for r in lines) for k in ['so', den]]
            groups = row['groups']
            def counts(key):
                g = groups.get(key, {})
                return [g.get('so', 0), g.get('pa', 0)]
            if counts('all') != full or not full[1]:
                continue
            hand = 'vsThrow:' if role == 'bat' else 'vsRegisteredBat:'
            for axis, keys in [('risp', ['risp:Y', 'risp:N']), ('hand', [hand+'L', hand+'R'])]:
                a, b = map(counts, keys)
                # Switch hitters have a separate bucket; never guess their actual side.
                extra = counts(hand+'S') if role == 'pit' and axis == 'hand' else [0, 0]
                if [sum(col) for col in zip(a, b, extra)] != full:
                    continue
                book[pid, role, axis][year] = a + b

output = defaultdict(dict)
for (pid, role, axis), rows in sorted(book.items()):
    if 2026 not in rows or len(rows) < 2:
        continue
    # Preserve the full sample for in-game explanations and recalibration.
    output[pid][role+'_'+axis] = rows
out.write_text('// Rebuild with scripts/build-career-splits.py. Values: SO, PA for each side.\n'
               'globalThis.NightSplitSamples={\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v, separators=(',', ':'))
               for k, v in sorted(output.items()))+'\n};\n')
print('Reconciled 2026 and earlier splits:', len(output))

"""Compile the extracted BBG-Web-2026-Round2 directory into offline Web assets.

Run python3 scripts/build-player-data-2026.py /path/to/BBG-Web-2026-Round2
The source bundle is an input, never executed or distributed with the game.
"""
import hashlib
import json
import sys
from collections import defaultdict
from pathlib import Path

src = Path(sys.argv[1])
dist = Path(__file__).resolve().parents[1] / 'dist'
checks = {name.lstrip('*').removeprefix('./'): h for h, name in
          (line.split(maxsplit=1) for line in (src / 'SHA256SUMS').read_text().splitlines())}


def verified(name):
    raw = (src / name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != checks[name]:
        raise ValueError('Unexpected checksum for ' + name)
    return raw


def read(name):
    return json.loads(verified(name + '.json'))


def rows(name):
    return map(json.loads, verified(name + '.jsonl').splitlines())


def emit(name, variable, obj):
    target = dist / (name + '.js')
    encode = lambda x: json.dumps(x, ensure_ascii=False, allow_nan=False, separators=(',', ':')).replace('<', r'\u003c')
    with target.open('w', encoding='utf8', newline='\n') as out:
        out.write('// Generated from BBG Web 2026 Round 2 by scripts/build-player-data-2026.py\n')
        out.write('globalThis.' + variable + '={\n')
        out.write(',\n'.join(encode(k) + ':' + encode(v) for k, v in sorted(obj.items())))
        out.write('\n};\n')
    print(target.name, len(obj), target.stat().st_size)


def filled(d):
    return {k: v for k, v in d.items() if v is not None and v != [] and v != {}}


players = {p['gameId']: p for p in rows('players')}
people = {p['gameId']: p for p in rows('identities')}
assert len(players) == 1741 and people.keys() == players.keys()
patches = defaultdict(dict)
for file, allowed in (
    ('runtime', 'contact power control movement stamina hand throwHand role'),
    ('metadata-patch', 'no nativeName englishName'),
    ('runtime-pitch-atomic', 'velocity pitchDetails'),
    ('runtime-visual-scoped', 'portrait equipment motionIds battingForm pitchingForm'),
):
    for gid, changes in read(file).items():
        assert gid in people and changes.keys() <= set(allowed.split())
        if 'no' in changes:
            assert isinstance(changes['no'], str) and changes['no'].isdigit()
        patches[gid].update(changes)
emit('player-values-2026', 'NightValues26', patches)

profiles = {}
for gid, row in people.items():
    profile = row['profile']
    evidence = row['round2ProfileEvidence']
    ext = {k: v[0]['value'] for k, v in row['round2ProfileExtras'].items() if v}

    def field(k):
        return next((e[k] for e in evidence if e.get(k)), None)

    def value(k):
        return profile.get(k, {}).get('value')

    career = field('officialCareerAndDraft') or {}
    bio = ext.get('biography', {})
    draft = ext.get('draft', {})
    draft_label = bio.get('ドラフト') or career.get('KBOOfficialDraftText')
    if not draft_label and draft.get('year'):
        draft_label = str(draft['year']) + '年 ' + (draft.get('category') or '')
        if draft.get('rank'):
            draft_label += str(draft['rank']) + '位'
    history = (ext.get('career') or ext.get('careerHistory') or career.get('KBOOfficialCareerText')
               or ext.get('careerHistoryAsListed') or ext.get('educationHistoryAsListed') or ext.get('educationAsListed'))
    if isinstance(history, list) and all(isinstance(k, str) for k in history):
        history = ' / '.join(history)
    reading = value('reading')
    approx = next((x['value'] for x in row['round2ReadingCandidates'] if x.get('value')), None)
    back = value('backName')
    if any((e.get('backLettering') or {}).get('status') == 'confirmed_team_kit_not_printed' for e in evidence):
        back = ''  # Intentionally blank. A missing observation keeps the original default.
    profiles[gid] = filled(dict(
        key=row['personId'], name=value('displayName'), native=value('nativeName'), latin=value('romanizedName'),
        reading=reading or approx, approximate=True if approx and not reading else None,
        birth=value('birthDate'), height=value('heightCm'), weight=value('weightKg'),
        converted=True if any(profile[k].get('status') == 'derived' for k in ['heightCm', 'weightKg']) else None,
        bats=value('bats'), throws=value('throws'), back=back,
        number=row['round2Number'] if row['round2NumberStatus'] == 'confirmed' else None,
        numberStatus=None if row['round2NumberStatus'] == 'confirmed' else row['round2NumberStatus'],
        history=history if isinstance(history, str) else None, draft=draft_label, awards=field('awards'),
        origin=ext.get('leagueBiography', {}).get('出身地'), debut=ext.get('clubListedFirstAppearance'),
        tags=[[x['abilityId'], x['level'], round(x['percentile']*100, 1)]
              for x in players[gid]['seasonRoleTags']]))
emit('player-bios-2026', 'NightBios26', profiles)

rules = read('abilities')['rules']
effects = read('runtime-effects')['effectsByGameId']
known = {tag[0] for info in profiles.values() for tag in info.get('tags', [])}
assert effects.keys() <= people.keys()
for gid, fx in effects.items():
    fx.sort(key=lambda e: (-e['priority'], -e['level'], e['abilityId']))
    known.update(e['abilityId'] for e in fx)
    effects[gid] = [filled({k: entry[k] for k in 'abilityId level mode stat amount unit group pitchId groupIds'.split()}) for entry in fx]
models = {}
for gid, model in read('cpu-state-models')['models'].items():
    assert gid in people
    models[gid] = {k: s.get('cpuProbability', s.get('weightBasisPoints')) for k, s in model['states'].items()
                   if s['status'] == 'ready_proposal'}
emit('player-traits-2026', 'NightTraits26', {
    'rules': {k: [rules[k]['name'], rules[k]['trigger'], rules[k]['metric']] for k in sorted(known)},
    'effects': effects, 'models': models})

# Store batting, pitching and fielding separately. Keep historical totals out of the ratings path.
columns = {
    'batting': 'g pa ab h hr rbi sb bb so tb 2b 3b hbp sf sh cs r'.split(),
    'pitching': 'g outs w l sv hld so bb h hr er bf gs hbp r'.split(),
    'fielding': 'g po a e dp'.split(),
}
aliases = dict(zip('2b 3b po a e dp'.split(), 'doubles triples putouts assists errors doublePlays'.split()))
people_ids = {p['personId'] for p in people.values() if p['personId']}
groups = defaultdict(list)
book = defaultdict(lambda: defaultdict(list))


def series(row):
    league, level = row['league'], row['level']
    level = {'first-team': '', 'first': '', 'farm': ' 二軍', 'futures': ' 二軍',
             'senior national': '', 'winter': ''}.get(level, ' ' + level)
    return (row['personId'], league + level, row['discipline'])


def counts(row):
    raw = row['counts']
    return [raw.get(k, raw.get(aliases.get(k))) for k in columns[row['discipline']]]


def record(key, year, line, label=None):
    pid, league, kind = key
    if any(v is not None for v in line):
        if not all(v is None or isinstance(v, int) and v >= 0 for v in line):
            raise ValueError((key, year, line))
        while line[-1] is None:
            line.pop()
        book[pid][kind].append([league, year, *line] if not label else [league, year, *line, label])


for row in rows('seasons'):
    if row['personId'] not in people_ids or row['discipline'] not in columns:
        continue
    if row['phase'] != 'regular' and row['league'] != 'APBC':
        continue
    if row['status'] not in ('final', 'published'):
        continue
    year = row.get('season')
    if row.get('recordType') == 'publishedCareerTotal':
        year = '通算' + (('～' + str(row['throughSeason'])) if row.get('throughSeason') and str(row['throughSeason']) != '2026' else '')
    elif not year or not str(year).isdigit():
        continue
    else:
        year = int(year)
    pos = row.get('position') if row['discipline'] == 'fielding' else None
    groups[series(row), year, pos].append(row)

published = set()
for (key, year, pos), items in groups.items():
    # A published total supersedes all stints. Never add two copies of the same stint.
    selected = [r for r in items if r['scope'] == 'total'] or items
    if len(selected) > 1 and len({r['teamId'] for r in selected}) != len(selected):
        if len({tuple(counts(r)) for r in selected}) != 1:
            continue
        selected = selected[:1]
    line = [sum(values) if None not in values else None for values in zip(*map(counts, selected))]
    record(key, year, line, pos)
    if isinstance(year, str):
        published.add(key)
for row in rows('career-recorded-subtotals'):
    key = series(row)
    if (key in published or key[0] not in people_ids or row['discipline'] not in ('pitching', 'batting')
            or len(row['seasonsIncluded']) < 2):
        continue
    record(key, '確認' + str(len(row['seasonsIncluded'])) + '年計', counts(row))
for person in book.values():
    for history in person.values():
        history.sort(key=lambda r: (r[0], -r[1] if isinstance(r[1], int) else -9999))
emit('player-records-2026', 'NightRecords26', dict(book, columns=columns))

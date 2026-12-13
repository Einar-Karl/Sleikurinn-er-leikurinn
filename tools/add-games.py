#!/usr/bin/env python3
"""Register new games from a JSON spec: manifest entry (js/core.js), es/hi/ar names and blurbs
(js/lang/*.js), rules in all 9 languages (js/rules/*.js) and in-game message rows (js/lang/msgs.js).
Idempotent: a game already in the manifest is skipped.  Usage: python3 tools/add-games.py spec.json
Spec: {"games": [{id, name, icon, hue, cat, tag, blurb, libs?, extra?,
                  n:{fr,de,ja,ko,zh,es,hi,ar}, b:{...same...}, rules:{en,zh,hi,es,ar,fr,de,ja,ko: [goal, step1, step2, step3]}}],
       "msgs": [[en, zh, hi, es, ar, fr, de, ja, ko], ...]}"""
import json, re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = json.load(open(sys.argv[1], encoding='utf-8'))
js = lambda v: json.dumps(v, ensure_ascii=False)
sq = lambda s: "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"
key = lambda i: i if re.match(r'^[a-z_][a-z0-9_]*$', i) else sq(i)

core = (ROOT / 'js/core.js').read_text(encoding='utf-8')
start = core.index('const GAMES = [')
end = core.index('\n  ];', start)
added = []
for g in spec['games']:
    if re.search(r"\{ id: '" + re.escape(g['id']) + "'", core[start:end]):
        continue
    five = ['fr', 'de', 'ja', 'ko', 'zh']
    entry = (f"    {{ id: {sq(g['id'])}, name: {sq(g['name'])}, n: {js({k: g['n'][k] for k in five})}, b: {js({k: g['b'][k] for k in five})}, "
             f"cat: {sq(g['cat'])}, icon: {sq(g['icon'])}, hue: {g['hue']}, blurb: {sq(g['blurb'])}, tag: {sq(g['tag'])}"
             + (f", libs: {js(g['libs'])}" if g.get('libs') else '') + (', ' + g['extra'] if g.get('extra') else '') + ' },')
    core = core[:end] + '\n' + entry + core[end:]
    end = core.index('\n  ];', start)
    added.append(g)
(ROOT / 'js/core.js').write_text(core, encoding='utf-8')

for lang in ['es', 'hi', 'ar']:
    p = ROOT / f'js/lang/{lang}.js'; t = p.read_text(encoding='utf-8')
    lines = t.split('\n')
    ni = next(i for i, l in enumerate(lines) if l.startswith('  N: {'))
    bi = next(i for i, l in enumerate(lines) if i > ni and l.rstrip().endswith('},') and i > next(j for j, m in enumerate(lines) if m.startswith('  B: {')))
    for g in added:
        lines[ni] = re.sub(r' \},\s*$', f", {key(g['id'])}: {sq(g['n'][lang])} }},", lines[ni])
        lines[bi] = re.sub(r' \},\s*$', f", {key(g['id'])}: {sq(g['b'][lang])} }},", lines[bi])
    p.write_text('\n'.join(lines), encoding='utf-8')

for lang in ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko']:
    p = ROOT / f'js/rules/{lang}.js'; t = p.read_text(encoding='utf-8')
    i = t.rindex('\n};')
    rows = ''.join(f"\n  {key(g['id'])}: {{ g: {sq(g['rules'][lang][0])}, s: {js(g['rules'][lang][1:])} }}," for g in added)
    t = t[:i] + rows + t[i:]
    p.write_text(t, encoding='utf-8')

if spec.get('msgs'):
    p = ROOT / 'js/lang/msgs.js'; t = p.read_text(encoding='utf-8')
    have = set(re.findall(r"^\s*\[(\"(?:[^\"\\]|\\.)*\")", t, re.M))
    new = [r for r in spec['msgs'] if js(r[0]) not in have and f"'{r[0]}'" not in t]
    if new:
        i = t.index('  rows: [') + len('  rows: [')
        t = t[:i] + '\n    // ---- ' + (spec.get('label') or 'new games') + ' ----\n' + ''.join('    ' + js(r) + ',\n' for r in new) + t[i:].lstrip('\n')
        p.write_text(t, encoding='utf-8')
print('added', [g['id'] for g in added])

#!/usr/bin/env python3
"""Перевірка перед публікацією: кожна тема з питань має правила; правила не «обрізані»."""
import json,glob,collections,sys
notes=json.load(open('src/data/notes.json'))
used=collections.defaultdict(int)
for f in glob.glob('src/data/20*-w*.json'):
    for k,s in json.load(open(f))['subjects'].items():
        for q in s['questions']: used[(k,q['tag'])]+=1
bad=0
for (k,t),n in sorted(used.items()):
    L=notes.get(k,{}).get(t,[])
    if not L and n<=2: print(f'⚠️ {k}/{t}: {n} питань без правил — окрема дрібна тема, краще перенести питання в основну тему або прибрати')
    elif not L: print(f'❌ {k}/{t}: {n} питань, правил НЕМАЄ'); bad+=1
    elif len(L)<5: print(f'⚠️ {k}/{t}: лише {len(L)} пунктів правил — звірити з матеріалами')
for k,tags in notes.items():
    for t,L in tags.items():
        if any(x.rstrip().endswith('…') or '...' in x for x in L): print(f'⚠️ {k}/{t}: є «…» — схоже на скорочення'); 
print('OK' if not bad else 'є помилки'); sys.exit(1 if bad else 0)

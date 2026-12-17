import json,glob,os,sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from collections import Counter
weeks=[];errs=[]
def check(q,tag):
            t=q.get('type')
            if not q.get('q'):errs.append(tag+' no q')
            if t in('pick','count'):
                if not(0<=q['a']<len(q['o'])):errs.append(tag+' bad a')
                if len(set(q['o']))!=len(q['o']):errs.append(tag+' dup')
            elif t=='tf':
                if not isinstance(q['a'],bool):errs.append(tag+' tf')
            elif t=='word':
                if Counter(q['w'])-Counter(q['l']):errs.append(tag+' letters')
            elif t=='pairs':
                if len({p[1] for p in q['p']})!=len(q['p']):errs.append(tag+' pairs')
            else:errs.append(tag+' type')
            if t=='count' and str(q['n'])!=q['o'][q['a']]:errs.append(tag+' count')
for f in sorted(glob.glob('src/data/20??-??-w*.json')):
    d=json.load(open(f));weeks.append(d)
    for k,s in d['subjects'].items():
        for i,q in enumerate(s['questions']):check(q,f"{d['id']}/{k}/{i}")
breaks=json.load(open('src/data/breaks.json'))
for b in breaks:
    if not(b['from']<=b['to'] and len(b['from'])==10 and len(b['to'])==10):errs.append('break '+b['id'])
holidays=json.load(open('src/data/holidays.json'));facts=json.load(open('src/data/facts.json'))
for h in holidays:
    for i,q in enumerate(h.get('quiz') or []):check(q,f"{h['id']}/{i}")
    if not h.get('facts') or not(h.get('d') or h.get('rule')):errs.append(h['id']+' incomplete')
if len({h['id'] for h in holidays})!=len(holidays):errs.append('holiday ids')
if any(len(f)!=2 or not f[1] for f in facts):errs.append('facts')
# Чверті навчального року 2026/27: I — вересень–жовтень, II — листопад–грудень, III — січень–березень, IV — квітень–травень
Q={'09':'I','10':'I','11':'II','12':'II','01':'III','02':'III','03':'III','04':'IV','05':'IV'}
terms={}
for w in weeks:
    q=Q.get(w['id'][5:7]);
    if q: terms.setdefault(q,[]).append(w['id'])
order=['I','II','III','IV']
out={"grade":2,"program":"Інтелект України","updated":__import__('datetime').datetime.now().strftime("%Y-%m-%dT%H:%M"),
     "terms":[{"id":"q"+str(order.index(k)+1),"name":k+" чверть","weeks":v} for k,v in sorted(terms.items(),key=lambda x:order.index(x[0]))],
     "weeks":weeks,"notes":json.load(open("src/data/notes.json")),"holidays":holidays,"breaks":breaks,"facts":facts}
if '--tags' in sys.argv:
    from collections import defaultdict
    t=defaultdict(Counter)
    for w in weeks:
        for k,s in w['subjects'].items():
            for q in s['questions']: t[k][q.get('tag')]+=1
    print(json.dumps({k:dict(v) for k,v in t.items()},ensure_ascii=False,indent=1));sys.exit()
if errs: print('ERRORS',errs); sys.exit(1)
os.makedirs('data',exist_ok=True)
json.dump(out,open('data/grade2.json','w'),ensure_ascii=False,separators=(',',':'))
d=open('data/grade2.json').read();open('data.js','w').write('window.ZT_DATA='+d.replace('<','\\u003c')+';')
print(len(weeks),'weeks',sum(len(s['questions']) for w in weeks for s in w['subjects'].values()),'q; tagged',sum(1 for w in weeks for s in w['subjects'].values() for q in s['questions'] if q.get('tag')),'; terms',[t['name'] for t in out['terms']],'; errors',errs)

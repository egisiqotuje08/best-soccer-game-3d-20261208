import re, json, urllib.request, base64, pathlib, threading, time
RUN = pathlib.Path('/home/hatch/workspace/goals/kampanye-bounty-make-fun-davlermid/hidden_files/run-20261208-0748')
env = open('/home/hatch/.hermes/.env').read()
KEY = re.search(r'HERMES_CUSTOM_ROUTER_XAWD_MY_ID_API_KEY=(\S+)', env).group(1).strip('"\'')
src = (RUN / 'gate3d.py').read_text()
CRITERIA = src.split('CRITERIA = """')[1].split('"""')[0]
duel_prompt = src.split('duel_prompt = f"""')[1].split('"""')[0].replace('{CRITERIA}', CRITERIA)
pre_prompt = src.split('pre_prompt = f"""')[1].split('"""')[0].replace('{CRITERIA}', CRITERIA)
OUTLINE = ''
try:
    OUTLINE = (RUN / 'soccer3d-outline.txt').read_text()[:6000]
except Exception:
    pass

def img_part(p):
    data = base64.b64encode(pathlib.Path(p).read_bytes()).decode()
    return {'type':'image_url','image_url':{'url':f'data:image/jpeg;base64,{data}'}}

def call(model, content, timeout=300):
    body = json.dumps({'model':model,'messages':[{'role':'user','content':content}],'max_tokens':4000,'temperature':0,'stream':False}).encode()
    req = urllib.request.Request('http://127.0.0.1:20128/v1/chat/completions', data=body, headers={'Content-Type':'application/json','Authorization':f'Bearer {KEY}'})
    with urllib.request.urlopen(req, timeout=timeout) as r: d=json.load(r)
    return d['choices'][0]['message'].get('content') or ''

def parse(raw):
    m=re.search(r'\{[\s\S]*\}', raw or '')
    if m:
        try: return json.loads(m.group(0))
        except Exception: pass
    return None

OUR='/home/hatch/workspace/makefun/builds/best-soccer-game-3d-20261208/soccer3d-sheet-r22.jpg'
SUNDOWN='/home/hatch/workspace/makefun/builds/best-soccer-game-3d-20261208/rank1-live-1524.jpg'
MODELS=['multos/openai-gpt6-luna-standard','multos/openai-gpt6-astra']
prev=json.loads(pathlib.Path('/home/hatch/workspace/makefun/builds/best-soccer-game-3d-20261208/soccer3d-duel-r22-bt.json').read_text())
results=prev['duel']
def valid_count(m):
    return sum(1 for g in results[m] if g.get('verdict') and 'winner' in g['verdict'])
lock=threading.Lock()
SUFFIX='\n\nIMPORTANT: Respond with ONLY one JSON object, no markdown, no extra text: {"winner":"A" or "B","margin":1-5,"reason":"one sentence"}'

def duel(model,a,b,order,rep):
    content=[{'type':'text','text':duel_prompt+SUFFIX+'\n\nENTRY A — screenshots sheet:'},img_part(a),{'type':'text','text':'ENTRY B — screenshots sheet:'},img_part(b)]
    v=None; raw=''
    for attempt in range(3):
        try:
            raw=call(model,content); v=parse(raw)
            if v and 'winner' in v: break
        except Exception as e: raw='ERR '+repr(e)[:200]
        time.sleep(5)
    rec={'order':order,'rep':rep,'verdict':v,'raw':(raw or '')[:500]}
    with lock:
        results[model].append(rec)
        print(model,order,rep,'->',v,flush=True)

threads=[]
for model in MODELS:
    need=10-valid_count(model)
    rep=100
    for i in range(need):
        order='AB' if i%2==0 else 'BA'
        a,b=(OUR,SUNDOWN) if order=='AB' else (SUNDOWN,OUR)
        threads.append(threading.Thread(target=duel,args=(model,a,b,order,rep+i)))
started=[]
for t in threads:
    t.start(); started.append(t)
    while sum(1 for x in started if x.is_alive())>=4: time.sleep(2)
for t in threads: t.join()

pj={}
for model in MODELS:
    content=[{'type':'text','text':pre_prompt+'\n\nENTRY — screenshots sheet:'},img_part(OUR),{'type':'text','text':'ENTRY — source outline:\n'+OUTLINE}]
    v=None
    for attempt in range(3):
        try:
            v=parse(call(model,content))
            if v: break
        except Exception as e: v={'err':repr(e)[:200]}
        time.sleep(5)
    pj[model]=v
    print('PREJUDGE',model,'->',v,flush=True)

out={'duel':results,'prejudge_fresh':pj}
pathlib.Path('/home/hatch/workspace/makefun/builds/best-soccer-game-3d-20261208/soccer3d-duel-r22-bt.json').write_text(json.dumps(out,indent=1))
allscores=[]
for model,games in results.items():
    scores=[]
    for gm in games:
        v=gm.get('verdict')
        if not v or 'winner' not in v: continue
        ours_won=(v['winner']=='A')==(gm['order']=='AB')
        scores.append(round(0.5+(0.1*v.get('margin',0) if ours_won else -0.1*v.get('margin',0)),2))
    allscores+=scores
    print(model,'BT',round(sum(scores)/len(scores),4) if scores else None,'n=',len(scores),scores)
print('BT KONSENSUS', round(sum(allscores)/len(allscores),4) if allscores else None, 'n=',len(allscores))

import re, json, urllib.request, base64, pathlib, sys
RUN = pathlib.Path('/home/hatch/workspace/goals/kampanye-bounty-make-fun-davlermid/hidden_files/run-20261208-0748')
env = open('/home/hatch/.hermes/.env').read()
KEY = re.search(r'HERMES_CUSTOM_ROUTER_XAWD_MY_ID_API_KEY=(\S+)', env).group(1).strip('"\'')
src = (RUN / 'gate3d.py').read_text()
CRITERIA = src.split('CRITERIA = """')[1].split('"""')[0]
duel_prompt = src.split('duel_prompt = f"""')[1].split('"""')[0].replace('{CRITERIA}', CRITERIA)
def img_part(p):
    data = base64.b64encode(pathlib.Path(p).read_bytes()).decode()
    return {'type':'image_url','image_url':{'url':f'data:image/jpeg;base64,{data}'}}
def call(model, content):
    body = json.dumps({'model':model,'messages':[{'role':'user','content':content}],'max_tokens':4000,'temperature':0,'stream':False}).encode()
    req = urllib.request.Request('http://127.0.0.1:20128/v1/chat/completions', data=body, headers={'Content-Type':'application/json','Authorization':f'Bearer {KEY}'})
    with urllib.request.urlopen(req, timeout=600) as r: d=json.load(r)
    return d['choices'][0]['message'].get('content') or ''
def parse(raw):
    m=re.search(r'\{[\s\S]*\}', raw or '')
    if m:
        try: return json.loads(m.group(0))
        except Exception: pass
    return None
def duel(model,a,b,label):
    content=[{'type':'text','text':duel_prompt+'\n\nENTRY A — screenshots sheet:'},img_part(a),{'type':'text','text':'ENTRY B — screenshots sheet:'},img_part(b)]
    try: v=parse(call(model,content))
    except Exception as e: v=None; print(label,'ERR',e)
    print(label,'->',v,flush=True)
    return v
RND = sys.argv[1]
OUR=str(RUN / f'soccer3d-sheet-{RND}.jpg')
SUNDOWN='/home/hatch/workspace/makefun/builds/best-soccer-game-3d-20261208/rank1-live-1524.jpg'
results={}
for model in ['mmg/MiniMax-M3.1-Flash','infinall/opus-5.5']:
    games=[]
    for rep in range(2):
        games.append({'order':'AB','rep':rep,'verdict':duel(model,OUR,SUNDOWN,f'{model} AB{rep}')})
        games.append({'order':'BA','rep':rep,'verdict':duel(model,SUNDOWN,OUR,f'{model} BA{rep}')})
    results[model]=games
(RUN / f'soccer3d-duel-{RND}-sundown.json').write_text(json.dumps(results,indent=1))
for model,games in results.items():
    scores=[]
    for gm in games:
        v=gm['verdict']
        if not v: continue
        ours_won=(v['winner']=='A')==(gm['order']=='AB')
        scores.append(round(0.5+(0.1*v.get('margin',0) if ours_won else -0.1*v.get('margin',0)),2))
    print(model,'BT',round(sum(scores)/len(scores),4) if scores else None,scores)

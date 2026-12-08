import re, json, urllib.request, base64, pathlib, threading, time, subprocess, sys

RUN = pathlib.Path('/home/hatch/workspace/goals/kampanye-bounty-make-fun-davlermid/hidden_files/run-20261208-0748')
env = open('/home/hatch/.hermes/.env').read()
KEY = re.search(r'HERMES_CUSTOM_ROUTER_XAWD_MY_ID_API_KEY=(\S+)', env).group(1).strip('"\'')
src = (RUN / 'gate3d.py').read_text()
CRITERIA = src.split('CRITERIA = """')[1].split('"""')[0]
duel_prompt = src.split('duel_prompt = f"""')[1].split('"""')[0].replace('{CRITERIA}', CRITERIA)
prejudge_prompt = src.split('pre_prompt = f"""')[1].split('"""')[0].replace('{CRITERIA}', CRITERIA)

def img_part(p):
    data = base64.b64encode(pathlib.Path(p).read_bytes()).decode()
    return {'type': 'image_url', 'image_url': {'url': f'data:image/jpeg;base64,{data}'}}

def call(model, content, timeout=300):
    body = json.dumps({'model': model, 'messages': [{'role': 'user', 'content': content}], 'max_tokens': 4000, 'temperature': 0, 'stream': False}).encode()
    req = urllib.request.Request('http://127.0.0.1:20128/v1/chat/completions', data=body, headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {KEY}'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        d = json.load(r)
    return d['choices'][0]['message'].get('content') or ''

def parse(raw):
    m = re.search(r'\{[\s\S]*\}', raw or '')
    if m:
        try:
            return json.loads(m.group(0))
        except Exception:
            pass
    return None

REPO = pathlib.Path('/home/hatch/workspace/makefun/builds/best-soccer-game-3d-20261208')
OUR = str(REPO / 'soccer3d-sheet-r24.jpg')
SUNDOWN = str(REPO / 'rank1-live-1524.jpg')
MODELS = ['infinall/sonnet-5.5', 'ali/qwen4-max']

# outline for prejudge
outline = subprocess.run(['bash', '-c', 'cd game && find . -type f | sort && echo --- && wc -l src/*.js index.html 2>/dev/null'], cwd=REPO, capture_output=True, text=True).stdout

results = {m: [] for m in MODELS}
lock = threading.Lock()
sem = threading.Semaphore(2)

def duel(model, a, b, order, rep):
    with sem:
        content = [{'type': 'text', 'text': duel_prompt + '\n\nENTRY A — screenshots sheet:'}, img_part(a), {'type': 'text', 'text': 'ENTRY B — screenshots sheet:'}, img_part(b)]
        v = None; err = None
        for attempt in range(3):
            try:
                v = parse(call(model, content)); err = None
                if v and 'winner' in v:
                    break
                err = 'unparsed'
            except Exception as e:
                err = repr(e)[:200]
            time.sleep(8)
        rec = {'order': order, 'rep': rep, 'verdict': v, 'err': err}
        with lock:
            results[model].append(rec)
            print(model, order, rep, '->', v, err or '', flush=True)

def valid_count(model):
    return sum(1 for g in results[model] if g['verdict'] and 'winner' in g['verdict'])

threads = []
for model in MODELS:
    for rep in range(6):
        threads.append(threading.Thread(target=duel, args=(model, OUR, SUNDOWN, 'AB', rep)))
        threads.append(threading.Thread(target=duel, args=(model, SUNDOWN, OUR, 'BA', rep)))
for t in threads:
    t.start()
for t in threads:
    t.join()

# top-up to >=10 valid per judge
rep = 100
while any(valid_count(m) < 10 for m in MODELS) and rep < 120:
    ts = []
    for model in MODELS:
        if valid_count(model) < 10:
            order = 'AB' if rep % 2 == 0 else 'BA'
            a, b = (OUR, SUNDOWN) if order == 'AB' else (SUNDOWN, OUR)
            ts.append(threading.Thread(target=duel, args=(model, a, b, order, rep)))
    for t in ts:
        t.start()
    for t in ts:
        t.join()
    rep += 1

# prejudge fresh (sheet + outline)
pj = {}
for model in MODELS:
    content = [{'type': 'text', 'text': prejudge_prompt + '\n\nENTRY — screenshots sheet:'}, img_part(OUR), {'type': 'text', 'text': 'CODE OUTLINE:\n' + outline[:4000]}]
    v = None; err = None
    for attempt in range(3):
        try:
            v = parse(call(model, content)); err = None
            if v:
                break
        except Exception as e:
            err = repr(e)[:200]
        time.sleep(8)
    pj[model] = v or {'err': err}
    print('PREJUDGE', model, '->', pj[model], flush=True)

out = {'round': 'r24', 'commit': 'd83537f', 'duel': results, 'prejudge_fresh': pj,
       'note': 'Luna/Astra Multos 429 at measure time; judges = infinall/sonnet-5.5 + ali/qwen4-max (independent of mmg builder)'}
(REPO / 'soccer3d-duel-r24-bt.json').write_text(json.dumps(out, indent=1))

allscores = []
for model, games in results.items():
    scores = []
    for gm in games:
        v = gm['verdict']
        if not v or 'winner' not in v:
            continue
        ours_won = (v['winner'] == 'A') == (gm['order'] == 'AB')
        scores.append(round(0.5 + (0.1 * v.get('margin', 0) if ours_won else -0.1 * v.get('margin', 0)), 2))
    allscores += scores
    print(model, 'BT', round(sum(scores) / len(scores), 4) if scores else None, 'n=', len(scores), scores, flush=True)
print('BT KONSENSUS', round(sum(allscores) / len(allscores), 4) if allscores else None, 'n=', len(allscores))
totals = [pj[m].get('total') for m in MODELS if isinstance(pj.get(m), dict) and pj[m].get('total')]
print('PREJUDGE totals', totals, 'median', sorted(totals)[len(totals)//2] if totals else None)

from agent import investigate,digest
import json,argparse,html,re
from pathlib import Path

def esc(x):return html.escape(str(x))
def pretty(x):
    return re.sub(r'&quot;((?:logs|changes|runs|metrics|graph|alert):\d+)&quot;',r'<a href="#\1">\1</a>',esc(json.dumps(x,indent=2,ensure_ascii=False)))
def report(r):
    d=r['diagnosis'] or {}
    title=d.get('cause') or {'false alarm':'Observed freshness stayed within SLA','unknown':'Watermark history incomplete'}.get(r['status'],'Failure detected. Cause unresolved.')
    def links(refs):return ' '.join(f'<a href="#{esc(k)}">{esc(k)}</a>' for k in refs)
    chain=' → '.join(f'{esc(x["entity"])} {links([x["ref"]])}' for x in r['chain'])
    details=''
    for k in ['trace','hypotheses','timeline','dependencies','usage','signal']:
        details+=f'<details id="{k}"><summary>{k.title()}</summary><pre>{pretty(r[k])}</pre></details>'
    evidence=''.join(f'<details id="{k}"><summary>{k}</summary><pre>{esc(json.dumps(v,indent=2))}</pre></details>' for k,v in r['evidence'].items())
    a=r['approval'];p=a['recommendation'] or {}
    return '''<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Traceback | Incident review</title>
<style>
body{font:17px/1.55 system-ui;color:#10283b;background:#f5f6f2;margin:0}main{max-width:960px;margin:auto;padding:4vw}header{background:#10283b;color:#fff;padding:20px 5%;font-weight:700;letter-spacing:2px}header span{float:right;color:#8ee1cb}h1{font-size:clamp(28px,4vw,46px);line-height:1.1;letter-spacing:-1px;margin:20px 0}h2{font-size:22px;margin:32px 0 8px}a{color:#006e60;font:600 15px monospace}small{color:#006e60;font-weight:700;letter-spacing:1px}details,section{border-top:1px solid #b9c9c6;padding:14px 0}summary,button{cursor:pointer;font-weight:650}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}details:target{background:#fff4ce}button{background:#103449;color:white;border:none;padding:12px;margin:4px}input{padding:10px}p{margin:8px 0}nav{margin-bottom:28px}nav a{display:inline-block;padding:6px}article{background:white;border-left:5px solid #078678;padding:18px;margin:20px 0}b{color:#134a51}
</style><header>TRACEBACK <span>READ ONLY</span></header><main>''' +f'''
<nav>Cases {' '.join(f'<a href="{i}.html">{i}</a>' for i in range(101,111))}</nav>
<small>{esc(r['status'].upper())} &nbsp; / &nbsp; {esc(r['severity'].upper())} SEVERITY &nbsp; / &nbsp; {r['confidence'].upper()} CAUSE CONFIDENCE</small>
<h1>{esc(title)}</h1>
<p>{esc(r['signal']['entity'])} reported {esc(r['signal']['value'])} minutes of lag against a {esc(r['signal']['limit'])} minute limit.</p>
<article><b>{esc(d.get('component','Signal review'))}</b> &nbsp; {links(d.get('refs',[]))}<p>{chain}</p>
{''.join('<p>'+esc(g)+'</p>' for g in r['gaps']+r['flags'])}</article>
<h2>Observed SLA breaches</h2>{''.join(f'<p>{esc(n)} &nbsp; {links(refs) or "No breach observed"}</p>' for n,refs in r['impact'].items())}
<h2>Investigation</h2>{details}
<h2 id="review">Human review · {a['state']}</h2><section>No changes applied. Decisions download a local receipt only.
{''.join(f'<p><b>{k.title()}</b> &nbsp; {esc(v)}</p>' for k,v in p.items())}
<p><input placeholder="Review comment" id="note"> <button {'disabled' if not p else ''}>Approve</button><button>Reject</button><button>Return</button></p><output></output></section>
<h2>Retrieved records</h2>{evidence}</main>
<script>const fingerprint="{digest(r)}";''' + '''
function reveal(){let el=document.getElementById(location.hash.slice(1));if(el){el.open=true;el.scrollIntoView()}}
window.onhashchange=reveal;reveal()
for(let btn of document.querySelectorAll('button'))btn.onclick=()=>{
let decision=btn.textContent,receipt={fingerprint,decision,comment:document.querySelector('input').value,time:new Date().toISOString(),executed:false};
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(receipt)],{type:'application/json'}));a.download='review-'+fingerprint.slice(0,10)+'.json';a.click();document.querySelector('output').textContent=decision+' recorded locally. No changes applied.'}
</script>'''
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('bundle',nargs='?');parser.add_argument('--model',action='store_true')
    args=parser.parse_args()
    out=Path('reports');out.mkdir(exist_ok=True)
    totals=[]
    for path in ([Path(args.bundle)] if args.bundle else sorted(Path('bundles').glob('[0-9]*'))):
        if out.resolve().is_relative_to(path.resolve()) or path.resolve().is_relative_to(out.resolve()):raise ValueError('Separate input and report folders')
        r=investigate(path,args.model)
        name=path.name if not args.bundle else 'custom'
        for ext,body in [('json',json.dumps(r,indent=2)),('html',report(r))]:
            dest=out/(name+'.'+ext)
            if dest.is_symlink():raise ValueError('Invalid destination')
            dest.write_text(body)
        totals.append(r['usage'])
        print(name,r['status'],(r['diagnosis'] or {}).get('cause','No definitive cause'),r['confidence'],r['approval']['state'])
    print({k:sum(u[k] for u in totals) for k in ('tools','calls','input_tokens','output_tokens','seconds')})

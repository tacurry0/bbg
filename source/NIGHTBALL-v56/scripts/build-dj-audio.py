#!/usr/bin/env python3
"""Build versioned, team-local Kokoro stadium voice banks. No runtime TTS service.
Usage: build-dj-audio.py OUT MODEL_DIR [--pack common|CLUB|all] [--index-only].
Model files are fetched and SHA-256 verified by the workflow BEFORE offline synthesis.
"""
import argparse, collections, hashlib, json, os, re, subprocess, sys, unicodedata, wave
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
VOICE = 'am_michael'
VERSION = 2
ORDERS = ['Leading off', 'Batting second', 'Batting third', 'Batting cleanup', 'Batting fifth', 'Batting sixth', 'Batting seventh', 'Batting eighth', 'Batting ninth']
POSITIONS = ['pitcher','catcher','first baseman','second baseman','third baseman','shortstop','left fielder','center fielder','right fielder','designated hitter']
PHRASES = {
 'welcome':'Ladies and gentlemen, welcome to the ballpark! Here are your starting lineups!',
 'final':'That is the ballgame! Thank you for joining us, and have a great day!',
 'hr':'Home run!', 'hr-2':'That ball is gone! Home run!', 'hr-3':'A home run!',
 'grand':'Grand slam!', 'grand-2':'A grand slam! Four runs score!',
 'walkoff':'Walk-off home run!', 'walkoff-2':'It is a walk-off home run!',
 'abs-stands':'After review, the call stands.',
 'abs-overturned':'After review, the call is overturned.',
 'pitching':'Now pitching,', 'pinch':'Now entering as a pinch hitter,',
 'number':'Number', 'zero':'Zero', 'now-batting':'Now batting,',
 'result-single':'Base hit!', 'result-double':'A double!', 'result-triple':'A triple!',
 'result-strikeout':'Strike three! Strikeout!', 'result-walk':'Ball four, take your base.',
 'result-hbp':'Hit by pitch.', 'result-out':'Out!', 'result-fly':'Fly out!',
 'result-line':'Line out!', 'result-ground':'Ground out!', 'result-double-play':'Double play!',
 'result-sacrifice':'Sacrifice fly.', 'result-bunt':'Sacrifice bunt.',
 'result-error':'Reached on an error.', 'result-wild':'Wild pitch!', 'result-passed':'Passed ball!',
 'result-steal':'Stolen base!', 'result-caught':'Caught stealing!', 'result-game-set':'That is the ballgame!',
 'result-iw':'Intentional walk.', 'result-fielder-choice':"Fielder's choice.",
}
PHRASES.update({f'order-{i}':f'{t},' for i,t in enumerate(ORDERS,1)})
PHRASES.update({f'pos-{i}':f'the {t},' for i,t in enumerate(POSITIONS)})
# Speak the common number as a whole, rather than concatenating "number" and digits.
PHRASES.update({f'num-{i}':f'Number {i},' for i in range(100)})
PHRASES.update({f'digit-{i}':str(i) for i in range(10)})
def norm(s): return re.sub(r'[\s・･.．]', '', unicodedata.normalize('NFKC',s or '')).lower()
def latin(s):
    return bool(s and re.fullmatch(r"[a-zA-ZÀ-ÖØ-öø-ÿ .’'\-]+",s.strip()))
def roster():
    return json.loads(subprocess.check_output(['node', str(ROOT/'scripts/export-dj-roster.cjs')], cwd=ROOT))
def pronounce(clubs):
    from pykakasi import kakasi
    from pypinyin import lazy_pinyin, Style
    kk=kakasi()
    rules=json.loads((ROOT/'data/dj-pronunciations.json').read_text())
    overrides={norm(k):v for k,v in rules['overrides'].items()}
    npb={norm(k):v for k,v in rules['npb'].items()}
    korean={norm(p['nativeName']):p['englishName'] for c in clubs if c['league']=='kbo' for p in c['players'] if latin(p.get('englishName')) and p.get('nativeName') and not c['id'].startswith('custom')}
    def kana(s): return ''.join(x['hepburn'] for x in kk.convert(s)).replace('・',' ').strip().title()
    def korean_name(s):
        # Revised Romanization for unmatched Hangul, with common surname spellings.
        initial=['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h']
        vowel=['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i']
        final=['','k','k','k','n','n','n','t','l','k','m','p','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t']
        surnames={'김':'Kim','이':'Lee','박':'Park','최':'Choi','정':'Jung','조':'Cho','장':'Jang','강':'Kang','윤':'Yoon','임':'Lim','류':'Ryu','허':'Heo','오':'Oh','문':'Moon','홍':'Hong','한':'Han','신':'Shin','송':'Song','양':'Yang','고':'Ko','유':'Yoo'}
        parts=[]
        for i,ch in enumerate(s):
            if i==0 and ch in surnames: parts.append(surnames[ch]);continue
            n=ord(ch)-0xac00
            if 0<=n<11172: parts.append((initial[n//588]+vowel[(n%588)//28]+final[n%28]).title())
        return ' '.join(parts)
    def get(p,league):
        key=norm(p['name'])
        if latin(p.get('englishName')): return p['englishName'], 'roster'
        if key in overrides: return overrides[key], 'override'
        if latin(p.get('nativeName')): return p['nativeName'], 'roster'
        if latin(p['name']): return p['name'], 'roster'
        if key in npb and league in ('npb','japan'):
            r=npb[key]['reading']; chunks=[kana(x) for x in re.split(r'[・･\s]+',r) if x]
            return ' '.join(chunks[1:]+chunks[:1]) if len(chunks)>1 else chunks[0], 'profile'
        if league in ('korea','kbo') and p.get('nativeName'):
            k=norm(p['nativeName'])
            if k in korean: return korean[k], 'roster'
            if re.search('[가-힣]',p['nativeName']): return korean_name(p['nativeName']),'approximate'
        if league in ('cpbl','taipei'):
            parts=lazy_pinyin(p['name'],style=Style.NORMAL,errors=lambda s:list(s))
            return ' '.join(parts).title(), 'approximate'
        words=[kana(s) for s in re.split(r'[\s・･]+',p['name']) if s]
        return ' '.join(words[1:]+words[:1]) if len(words)==2 else ' '.join(words),'approximate'
    return get

def catalog(clubs):
    get=pronounce(clubs);bank={'common':dict(PHRASES)}; ids={};names={};entries={};counts=collections.Counter()
    for c in clubs:
        pack=c['id']
        for p in c['players']:
            name,provenance=get(p,c['league'])
            # Phonetic transcription may be approximate; never silently drop a rostered name.
            if not latin(name): name=re.sub(r"[^a-zA-Z .'-]+",' ',name).strip()
            if not name: raise ValueError(f"Missing pronunciation for {p['id']}: {p['name']}")
            key=norm(p['name']);no=str(p.get('no') or '0') if p.get('no') is not None else ''
            if p.get('no') in ('?', '',None): no=''
            # Reuse identical names/number across APBC and the character squads.
            sig=(key,no,name.lower());known=entries.get(sig)
            if not known:
                clip='player-'+hashlib.sha256(('|'.join(sig)).encode()).hexdigest()[:16]
                phrase=(f'Number {no.replace("0","zero ",1).strip() if re.fullmatch("0[0-9]",no) else no}, ' if re.fullmatch(r'\d{1,3}',no) else '')+name+'!'
                bank.setdefault(pack,{})[clip]=phrase
                known={'pack':pack,'clip':clip,'name':p['name'],'spoken':name,'no':no,'provenance':provenance}
                entries[sig]=known
            ids[p['id']]=known
            names.setdefault(key,[]); 
            if not any(e['clip']==known['clip'] for e in names[key]): names[key].append(known)
            counts[provenance]+=1
    return bank,{'version':VERSION,'voice':VOICE,'byId':ids,'byName':names,'packs':list(bank),'counts':counts}

def render_pack(pack, phrases, out, model_dir):
    from dj_offline import isolate
    isolate()
    import numpy as np
    import onnxruntime as rt
    rt.disable_telemetry_events()
    from kokoro_onnx import Kokoro
    opts=rt.SessionOptions();opts.intra_op_num_threads=int(os.environ.get('DJ_THREADS','2'));opts.inter_op_num_threads=1
    k=Kokoro.from_session(rt.InferenceSession(str(model_dir/'kokoro-v1.0.int8.onnx'),sess_options=opts,providers=['CPUExecutionProvider']),str(model_dir/'voices-v1.0.bin'))
    # Each phrase is a distinct natural take with preserved syllables and short padding.
    rate=24000; cursor=0; clips={}
    tmp=out/(pack+'.wav')
    with wave.open(str(tmp),'wb') as dest:
        dest.setparams((1,2,rate,0,'NONE','not compressed'))
        for i,(key,phrase) in enumerate(phrases.items()):
            samples,sr=k.create(phrase,voice=VOICE,speed=.96,lang='en-us')
            if sr!=rate or len(samples)<rate*.15 or not np.isfinite(samples).all() or np.max(np.abs(samples))<.015: raise ValueError(f'Invalid voice: {key} {phrase}')
            samples=np.asarray(samples,dtype=np.float32)
            # No hard cuts: trim excess edge silence only, retaining 40 ms before/after speech.
            voiced=np.flatnonzero(np.abs(samples)>.002)
            if len(voiced): samples=samples[max(0,voiced[0]-960):min(len(samples),voiced[-1]+961)]
            peak=np.max(np.abs(samples));samples=np.clip(samples*min(3.0,.78/peak),-1,1)
            raw=(samples*32767).astype('<i2').tobytes()
            clips[key]=[round(cursor/rate,6),round(len(samples)/rate,6)]
            dest.writeframes(raw+b'\0\0'*2400);cursor+=len(samples)+2400
            if i%10==0 or i==len(phrases)-1: print(f'{pack}: {i+1}/{len(phrases)}',flush=True)
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(tmp),'-codec:a','libmp3lame','-b:a','48k',str(out/(pack+'.mp3'))],check=True)
    tmp.unlink()
    (out/(pack+'.json')).write_text(json.dumps({'version':VERSION,'voice':VOICE,'clips':clips},separators=(',',':')),encoding='utf-8')
    print(f'{pack}: {len(clips)} clips {(out/(pack+".mp3")).stat().st_size:,} bytes',flush=True)
def main():
    parser=argparse.ArgumentParser();parser.add_argument('output',type=Path);parser.add_argument('model_dir',type=Path);parser.add_argument('--pack',default='all');parser.add_argument('--index-only',action='store_true');parser.add_argument('--sample',action='store_true');parser.add_argument('--list-packs',action='store_true');args=parser.parse_args()
    bank,index=catalog(roster())
    if args.list_packs: print(json.dumps(list(bank)));return
    args.output.mkdir(parents=True,exist_ok=True)
    if args.index_only:
        (args.output/'index.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
        print(f"Roster voices: {len(index['byId'])}; unique clips: {sum(len(x) for k,x in bank.items() if k!='common')}; {dict(index['counts'])}",flush=True);return
    if args.sample:
        render_pack('sample',{'welcome':PHRASES['welcome'],'name':'Number 6, Sosuke Genda!','hr':'That ball is gone! Home run!'},args.output,args.model_dir);return
    if args.pack!='all': render_pack(args.pack,bank[args.pack],args.output,args.model_dir);return
    # The production workflow builds separate packs in parallel; local all is sequential.
    for pack,phrases in bank.items():
        subprocess.run([sys.executable,__file__,str(args.output),str(args.model_dir),'--pack',pack],check=True)
    (args.output/'index.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
if __name__=='__main__': main()

"""Packs the exercise data. Usage: pack.py <data folder> <output folder> male|both"""
import json,os,struct,sys,zlib,shutil
src,dst,sex=sys.argv[1:4];os.makedirs(dst,exist_ok=True)
cat=json.load(open(src+'/catalog.json'));sexes=['male','female'] if sex=='both' else ['male']
def head(b):return json.loads(b[8:struct.unpack('<I',b[4:8])[0]])
order=[];seen=set()
def add(p):
    if p not in seen:seen.add(p);order.append(p)
rigs=[];clips=[];eq=[]
for s in sexes:
    for x in cat:
        p=f"clips/{x['id']}-{s}.bin";clips.append(p);h=head(open(f'{src}/{p}','rb').read())
        rigs.append(h['rig']);eq+=[h.get('prop'),h.get('stationary')]+[q[0] for q in h.get('pieces',[])]+h.get('rigid',[])
F={};n=-1;buf=b''
def flush():
    global n,buf
    if buf:open(f'{dst}/p{n}.bin','wb').write(buf)
    n+=1;buf=b''
flush()
def put(p):
    global buf
    if p in F:return
    c=zlib.compressobj(9,zlib.DEFLATED,-15);d=open(f'{src}/{p}','rb').read();d=c.compress(d)+c.flush()
    if len(buf)+len(d)>1_100_000 and buf:flush()
    F[p]=[n,len(buf),len(d)];buf+=d
for group,kind in((rigs,'rigs'),(eq,'equipment')):
    for r in group:
        if r:put(f'{kind}/{r}.json');put(f'{kind}/{r}.bin')
    flush()
for c in clips:put(c)
flush()
json.dump(dict(n=n,f=F),open(dst+'/index.json','w'),separators=(',',':'))
for s in sexes:shutil.copy(f'{src}/skins/{s}.jpg',f'{dst}/{s}.jpg')
shutil.copy(src+'/equipment/gym3d-LICENSE.txt',dst+'/gym3d-LICENSE.txt')
print(n,'packs',sum(os.path.getsize(f'{dst}/{f}') for f in os.listdir(dst))/1e6,'MB')

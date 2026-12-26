# Packs the pictures of people for the app: pack.py <repo> <cut folder> <portrait folder> <faces.json>
# photos/cut: people cut out of their portraits, cropped so every face is about as large and the head is near the top, webp
# with transparency. photos/face: whole portraits, for people the live site has no picture of. photos/tall.json: the
# cut-outs whose head meets the top edge of the picture.
import sys,os,json,glob; import numpy as np; from PIL import Image
repo,CUT,GEN,FACES=sys.argv[1:5]; R=repo+'/photos'; F=json.load(open(FACES)); tall=[]
for d in ('cut','face'): os.makedirs(f'{R}/{d}',exist_ok=True)
for f in sorted(glob.glob(CUT+'/*.png')):
    k=os.path.basename(f)[:-4]; im=Image.open(f); a=np.asarray(im)[...,3]; b=F.get(k)
    if b:
        z=min(max(.36/((b[3]-b[1])/1024),1),1.45); s=round(1024/z); rows=np.where((a>90).sum(1)>12)[0]; top=rows[0]
        x=int(min(max((b[0]+b[2])/2-s/2,0),1024-s)); y=int(min(max(top-.035*s,0),1024-s)); im=im.crop((x,y,x+s,y+s)); a=a[y:y+s,x:x+s]
    if (a[:3]>90).sum()>a.shape[1]*.04*3: tall.append(k)
    im.resize((900,900),Image.LANCZOS).save(f'{R}/cut/{k}.webp',quality=82,alpha_quality=85,method=5)
for f in sorted(glob.glob(GEN+'/*.png')):
    k=os.path.basename(f)[:-4]; im=Image.open(f).convert('RGB').resize((1024,1024),Image.LANCZOS); b=F.get(k)
    if b:   # someone standing further back is brought a little closer, with room kept over the head
        s=round(1024/min(max(.34/((b[3]-b[1])/1024),1),1.35)); x=int(min(max((b[0]+b[2])/2-s/2,0),1024-s)); y=int(min(max(b[1]-(b[3]-b[1])*.75,0),1024-s)); im=im.crop((x,y,x+s,y+s))
    im.resize((900,900),Image.LANCZOS).save(f'{R}/face/{k}.jpg',quality=84,optimize=True,progressive=True)
json.dump(tall,open(R+'/tall.json','w')); print(len(os.listdir(R+'/cut')),'cut',len(os.listdir(R+'/face')),'face; tall',tall)

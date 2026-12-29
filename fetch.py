import os,hashlib,shutil,urllib.request,pathlib,sys
os.umask(0o077)
identity="7abd9859c10924be3c583945456fa9b25d0569484876105a7b7376f7938fffb7"
size=1768720512
path=pathlib.Path("private/models/blobs/sha256-"+identity)
path.parent.mkdir(exist_ok=True,parents=True)
def safe(n):
 if shutil.disk_usage('.').free-n < 3*1024**3:raise RuntimeError('storage headroom')
if path.exists():raise SystemExit('already present')
safe(size)
url="https://huggingface.co/XHToken/Spark-X2.6-1.7B-GGUF/resolve/547ea7e236a6021ff027eab8e393f1bc38b6de81/Spark-X2.6-1.7B-Q4_K_M.gguf"
tmp=path.with_suffix('.partial')
if tmp.exists():raise SystemExit('existing partial')
try:
 with urllib.request.urlopen(url,timeout=50) as r,tmp.open('xb') as w:
  if r.status!=200 or not r.url.startswith('https://'):raise RuntimeError('request')
  h=hashlib.sha256()
  while chunk:=r.read(2**20):
   if w.tell()==0:assert chunk[:4]==b'GGUF'
   safe(size-w.tell())
   if w.tell()+len(chunk)>size:raise RuntimeError('size')
   w.write(chunk);h.update(chunk)
  assert w.tell()==size and h.hexdigest()==identity
 tmp.rename(path)
 print(path.name,size,shutil.disk_usage('.').free)
except BaseException as e:
 tmp.unlink(missing_ok=True)
 print(type(e).__name__,getattr(e,'code','download stopped'))
 sys.exit(1)

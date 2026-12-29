import hashlib,subprocess,os,time,json,shutil,socket,urllib.request,urllib.error,signal
from pathlib import Path
os.umask(0o077)
home=Path('private').absolute()
identity="7abd9859c10924be3c583945456fa9b25d0569484876105a7b7376f7938fffb7"
path=home/('models/blobs/sha256-'+identity)
def check():
 if shutil.disk_usage('.').free < 2450*1024**2:raise RuntimeError("storage headroom")
def stop(p):
 if p.poll() is None:
  os.killpg(p.pid,signal.SIGTERM)
  try:p.wait(timeout=5)
  except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
check()
assert not Path('preflight.json').exists()
assert path.is_file() and path.stat().st_size==1768720512
with path.open('rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==identity
for file in Path('frozen.sha256').read_text().splitlines():
 digest,p=file.split()
 assert hashlib.sha256(Path(p).read_bytes()).hexdigest()==digest
subprocess.run(['python3','verify.py'],check=True)
with socket.socket() as s:
 s.bind(('127.0.0.1',0))
 port=str(s.getsockname()[1])
addr='127.0.0.1:'+port
env=dict(PATH=os.environ['PATH'],HOME=str(home),TMPDIR=str(home),OLLAMA_HOST=addr,OLLAMA_MODELS=str(home/'models'),OLLAMA_NO_CLOUD='1',OLLAMA_NOPRUNE='1',OLLAMA_NUM_PARALLEL='1',OLLAMA_CONTEXT_LENGTH='2048',OLLAMA_KEEP_ALIVE='0',OLLAMA_MAX_LOADED_MODELS='1',OMP_NUM_THREADS='2')
def local(api,obj=None):
 req=urllib.request.Request('http://'+addr+'/api/'+api,data=json.dumps(obj).encode() if obj else None,headers={'Content-Type':'application/json'})
 try:
  with urllib.request.urlopen(req,timeout=35) as r:return json.load(r)
 except urllib.error.HTTPError as err:print(err.read()[:260]);raise
p=subprocess.Popen(['ollama','serve'],env=env,start_new_session=True,stdout=open(home/'ollama.log','w'),stderr=subprocess.STDOUT)
try:
 for _ in range(60):
  assert p.poll() is None
  try:print(local('version'));break
  except urllib.error.URLError:time.sleep(.25)
 else:raise RuntimeError("start timeout")
 name='spark-dispatch:1.7b'
 print(local('create',dict(model=name,files={'Spark-X2.6-1.7B-Q4_K_M.gguf':'sha256:'+identity},parameters={'num_thread':2,'num_ctx':2048},stream=False)))
 tags=local('tags')
 Path('local-models.json').write_text(json.dumps(tags))
 assert any(m['name']==name for m in tags['models'])
 check()
 n=subprocess.Popen(['node','run.mjs',port],env=env,start_new_session=True)
 start=time.monotonic()
 try:
  while n.poll() is None:
   check()
   if time.monotonic()-start>380:raise RuntimeError('timeout')
   time.sleep(.75)
  assert n.returncode==0
 finally:stop(n)
finally:stop(p)

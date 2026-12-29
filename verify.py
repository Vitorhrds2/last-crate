import hashlib,json,pathlib
blobs={i['path']:i['sha'] for i in json.load(open('official.json'))}
for p in pathlib.Path('harness').glob('*/*.js'):
 rel='packages/core/src/'+str(p.relative_to('harness'))
 b=p.read_bytes()
 if hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()!=blobs[rel]:raise ValueError(p)
 print(rel,'ok')

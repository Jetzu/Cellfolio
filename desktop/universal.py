"""Combine matching unpacked macOS releases. Sign after assembly."""
from pathlib import Path
import filecmp, plistlib, shutil, struct, sys
output=Path(sys.argv[1])
x=Path('release/Cellfolio-darwin-x64/Cellfolio.app')
a=Path('release/Cellfolio-darwin-arm64/Cellfolio.app')
shutil.copytree(x,output,symlinks=True)
def align(n): return (n+16383)//16384*16384
def cpu(p):
 with p.open('rb') as f:
  magic,cputype,sub=struct.unpack('<III',f.read(12))
  assert magic==0xfeedfacf,(p,magic)
  return cputype,sub
for p in a.rglob('*'):
 rel=p.relative_to(a)
 q=x/rel
 dest=output/rel
 if p.is_symlink():
  assert p.readlink()==q.readlink()
  continue
 if not p.is_file():continue
 if not q.exists():
  assert p.name.endswith('.arm64.bin') or p.name=='CellfolioAssistant'
  shutil.copy2(p,dest)
  continue
 if filecmp.cmp(p,q,shallow=False):continue
 if p.name=='Info.plist':
  assert plistlib.loads(p.read_bytes())==plistlib.loads(q.read_bytes())
  continue
 assert cpu(q)[0]==0x1000007 and cpu(p)[0]==0x100000c
 offset=16384
 with dest.open('wb') as out:
  out.write(struct.pack('>II',0xcafebabe,2))
  for src in (q,p):
   out.write(struct.pack('>IIIII',*cpu(src),offset,src.stat().st_size,14))
   offset=align(offset+src.stat().st_size)
  for src in (q,p):
   out.seek(align(out.tell()))
   with src.open('rb') as f:shutil.copyfileobj(f,out)
 print('Universal',rel.name)
for p in x.rglob('*'):
 if not (a/p.relative_to(x)).exists(): assert p.name.endswith('.x86_64.bin')

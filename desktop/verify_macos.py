"""Audit Universal Mach-O headers and SHA-256 code page hashes, independent of the signer.
This is not a substitute for testing Gatekeeper or Apple notarization on macOS."""
import pathlib, struct, hashlib, sys, plistlib
root=pathlib.Path(sys.argv[1])
assert plistlib.loads((root/'Contents/Info.plist').read_bytes())['CFBundleIdentifier']=='studio.cellfolio.editor'
n=pages=0
for f in root.rglob('*'):
 if f.is_symlink() or not f.is_file():continue
 with f.open('rb') as src:
  if src.read(4)!=b'\xca\xfe\xba\xbe': continue
  assert struct.unpack('>I',src.read(4))[0]==2
  archs=[struct.unpack('>5I',src.read(20)) for i in range(2)]
  assert {a[0] for a in archs}=={0x1000007,0x100000c}
  for cpu,sub,off,sz,align in archs:
   assert off%(1<<align)==0
   src.seek(off)
   data=src.read(sz)
   assert len(data)==sz
   nc=struct.unpack_from('<I',data,16)[0]
   cursor=32
   for i in range(nc):
    cmd,size=struct.unpack_from('<II',data,cursor)
    if cmd==29:break
    cursor+=size
   assert cmd==29, f
   sig=struct.unpack_from('<I',data,cursor+8)[0]
   assert struct.unpack_from('>I',data,sig)[0]==0xfade0cc0
   slot,cd=struct.unpack_from('>II',data,sig+12)
   assert slot==0
   cd+=sig
   magic,length,version,flags,hstart,identifier,special,count,limit=struct.unpack_from('>9I',data,cd)
   assert magic==0xfade0c02 and limit==sig
   size,kind,platform,power=struct.unpack_from('4B',data,cd+36)
   assert kind==2 and size==32 and flags&2
   stride=1<<power
   assert count==(limit+stride-1)//stride
   for slot in range(count):
    pos=cd+hstart+slot*size
    assert hashlib.sha256(data[slot*stride:min((slot+1)*stride,limit)]).digest()==data[pos:pos+size],(f,slot)
   pages+=count
   n+=1
assert n>=28
print('Verified',n,'architecture slices and',pages,'signed pages')

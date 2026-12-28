"""Decode CC-BY-4.0 research source previews; no generated or edited appearance."""
from pathlib import Path
from PIL import Image
import hashlib, json, sys
source, dest = map(Path, sys.argv[1:])
dest.mkdir(parents=True, exist_ok=True)
expected = {'side':'75a7e9e5c92950ccfc152ec11d9bcef8c445530a7109e060a977189c763310f3','front':'deca8bf908e69b617892afe862fd80a8d61dd20bd3d12d87d608038de2284936','rear':'0da26a040fe3f7f31cb0b901fba532f1753b033bcddfd78ac21567149214c786'}
for name,digest in expected.items():
    raw=(source/(name+'.jpg')).read_bytes()
    assert hashlib.sha256(raw).hexdigest()==digest, 'Exact source preview replaced'
    (dest/(name+'.jpg')).write_bytes(raw)
    im=Image.open(source/(name+'.jpg')).convert('RGBA')
    pw,ph=im.size
    if max(im.size)>900:
        im=im.resize((int(im.width*900/max(im.size)),int(im.height*900/max(im.size))),Image.Resampling.LANCZOS)
    decoded=im.tobytes()
    (dest/(name+'.rgba')).write_bytes(decoded)
    (dest/(name+'.json')).write_text(json.dumps({'width':im.width,'height':im.height,'previewWidth':pw,'previewHeight':ph,'previewSha256':digest,'decodedRgbaSha256':hashlib.sha256(decoded).hexdigest()}))

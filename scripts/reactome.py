"""Index the files from the Reactome illustrations icons directory for import."""
import json,sys,xml.etree.ElementTree as ET
from pathlib import Path
entries=[]
for file in sorted(Path(sys.argv[1]).glob('R-ICO-*.xml')):
    m=ET.parse(file)
    name=(m.findtext('name') or '').strip()
    if not name or not file.with_suffix('.svg').is_file(): continue
    categories=[c.text for c in m.findall('.//category') if c.text]
    artists=[c.text for c in m.findall("person[@role='designer']") if c.text]
    refs=[c.text for c in m.findall('.//reference/id') if c.text]
    entries.append(dict(reactome=file.stem,name=name,author=', '.join(artists) or 'Reactome',
        category='Reactome · '+(categories or ['other'])[0].replace('_',' '),
        tags=' '.join([file.stem]+categories+refs),license='cc-by-4.0',path=file.name[:-4]+'.svg'))
print(json.dumps(entries))

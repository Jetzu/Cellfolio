"""Generate a per-user Windows Installer package definition for wixl."""
import pathlib, uuid, xml.etree.ElementTree as ET
source=pathlib.Path('Cellfolio-win32-x64')
version='2.4.0'
def guid(key):return str(uuid.uuid5(uuid.NAMESPACE_URL,'studio.cellfolio.editor/'+key)).upper()
node=ET.SubElement
root=ET.Element('Wix',xmlns='http://schemas.microsoft.com/wix/2006/wi')
p=node(root,'Product',Name='Cellfolio',Manufacturer='Cellfolio Studio',Language='1033',Version=version,Id=guid('version/'+version),UpgradeCode=guid('desktop'))
node(p,'Package',InstallerVersion='500',Compressed='yes',InstallScope='perUser')
node(p,'Media',Id='1',Cabinet='Cellfolio.cab',EmbedCab='yes')
node(p,'Icon',Id='Cellfolio.exe',SourceFile='../desktop/app.ico')
node(p,'Property',Id='ARPPRODUCTICON',Value='Cellfolio.exe')
target=node(p,'Directory',Id='TARGETDIR',Name='SourceDir')
local=node(target,'Directory',Id='LocalAppDataFolder')
apps=node(local,'Directory',Id='Programs',Name='Programs')
folder=node(apps,'Directory',Id='INSTALLFOLDER',Name='Cellfolio')
node(target,'Directory',Id='ProgramMenuFolder')
node(target,'Directory',Id='DesktopFolder')
feature=node(p,'Feature',Id='Studio',Title='Cellfolio Studio',Level='1')
dirs={source:folder}
for i,f in enumerate(sorted(source.rglob('*'))):
 if f.is_dir():
  dirs[f]=node(dirs[f.parent],'Directory',Id='d'+str(i),Name=f.name)
  continue
 main=f.name=='Cellfolio.exe'
 key='Application' if main else 'asset'+str(i)
 c=node(dirs[f.parent],'Component',Id=key,Guid=guid(str(f)),Win64='yes')
 file=node(c,'File',Id=key,Name=f.name,Source=str(f),KeyPath='yes')
 node(feature,'ComponentRef',Id=key)
 if main:
  for loc in ['DesktopFolder','ProgramMenuFolder']:
   node(file,'Shortcut',Id='launch'+loc,Directory=loc,Name='Cellfolio',Advertise='yes',WorkingDirectory='INSTALLFOLDER',Icon='Cellfolio.exe')
reg=node(folder,'Component',Id='DeepLinks',Guid=guid('links'),Win64='yes')
name=r'Software\Classes\cellfolio'
node(reg,'RegistryValue',Root='HKCU',Key=name,Type='string',Value='URL:Cellfolio',KeyPath='yes')
node(reg,'RegistryValue',Root='HKCU',Key=name,Type='string',Name='URL Protocol',Value='')
node(reg,'RegistryValue',Root='HKCU',Key=name+r'\shell\open\command',Type='string',Value='"[#Application]" -- "%1"')
node(feature,'ComponentRef',Id='DeepLinks')
ET.ElementTree(root).write('Cellfolio.wxs',encoding='utf-8',xml_declaration=True)

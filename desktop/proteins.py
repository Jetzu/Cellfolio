"""Create original SVG alpha-carbon traces from archived PDB records. No network access."""
import gzip, re, json, sys, pathlib
import numpy as np
from collections import defaultdict
root=pathlib.Path(sys.argv[1])
out=pathlib.Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
# Identifiers are retained in labels for constructs and different conformations.
names="""4HHB Hemoglobin
1UBQ Ubiquitin
1TUP p53 DNA-binding domain
1EMA GFP
1IGT IgG2a
1HZH IgG
1IGY IgG1
1WIO CD4
1CD8 CD8
1TCR T cell receptor
4ZQK PD-1 and PD-L1
5GGS Pembrolizumab complex
5TRU Ipilimumab complex
1N8Z Trastuzumab and HER2
1YY9 Cetuximab and EGFR
1ALU IL-6
1HUL IL-5
1ITB IL-1β and receptor
1ITF Interferon alpha-2a
1TNF TNF alpha
1F45 IL-12
1TNR TNF receptor complex
1IAR IL-4 receptor complex
1I85 CTLA-4 complex
3BIS PD-1 complex
1AO7 TCR and HLA-A2
1BD2 TCR and MHC I
1DLH MHC II
1HSA MHC I
1IGM IgM Fv
1E4K IgE Fc complex
1CD1 CD1
1MD7 Complement C1r
1FQ9 FGF receptor complex
1FLT VEGF receptor complex
2VPF VEGF
1REW BMP-2
4INS Insulin
1IR3 Insulin receptor kinase
1IVO EGFR extracellular domain
1M17 EGFR kinase
3PP0 HER2 kinase
1IEP ABL kinase
1FIN CDK2 and cyclin
1HCK CDK2
1ERK ERK2
2ERK Phosphorylated ERK2
1P38 p38 MAP kinase
2SRC Src
1QCF Hck
1UWH BRAF
1O6L AKT2
1UNQ AKT1 PH domain
4EKL AKT1 kinase
1HE8 PI3K complex
1T46 KIT kinase
1ATP Protein kinase A
5P21 H-Ras
4OBE KRAS
1MH1 Rac1
1YCR MDM2 and p53
1NFI NF-κB complex
1JDH Beta-catenin
1L8C CREB-binding protein
4HHY PARP1
1CP3 Caspase-3
1F1J Caspase-7
1ICE Caspase-1
1BXL Bcl-xL
1NW9 XIAP complex
1TQF BACE1
1XQ8 Alpha-synuclein
5O3L Tau filament
2LFM Amyloid beta 40
5OQV Amyloid beta 42
1KX5 Histone octamer
1ZAA Zinc finger Zif268
1D66 GAL4
1YSA GCN4 leucine zipper
1A52 Estrogen receptor
1ATN Actin and DNase I
2BTF Profilin and actin
1TUB Tubulin dimer
1BG2 Kinesin
1VOM Myosin motor
1C1G Tropomyosin
1J1E Troponin complex
1CAG Collagen-like peptide
1TIT Titin I27
1TEN Tenascin
1QZ1 Neural adhesion protein
1CLL Calmodulin
1CFD Apo-calmodulin
1TND Transducin
1GIA Gαi1
1GOT Heterotrimeric G protein
1F88 Rhodopsin
1JGJ Sensory rhodopsin
1C3W Bacteriorhodopsin
2RH1 β2 adrenergic receptor
2VT4 β1 adrenergic receptor
3SN6 β2 receptor and Gs
3ODU CXCR4
4MBS CCR5
4EIY A2A adenosine receptor
3UON M2 muscarinic receptor
4DAJ M3 muscarinic receptor
4DJH Kappa opioid receptor
4DKL Mu opioid receptor
3RZE Histamine H1 receptor
4GRV Neurotensin receptor
6CM4 Dopamine D2 receptor
5XRA Cannabinoid receptor 1
4PIR Serotonin 5-HT3 receptor
1FQY Aquaporin 1
3GD8 Aquaporin 4
2A79 Potassium channel
4HFI Proton-gated channel
2POR Porin
1SU4 SERCA calcium pump
1BMF F1 ATP synthase
1OCC Cytochrome c oxidase
1HRC Cytochrome c
1CYO Cytochrome b5
1MBN Myoglobin
1AO6 Serum albumin
1BEB Beta-lactoglobulin
1LYZ Lysozyme
4GCR Gamma crystallin
1CXP Myeloperoxidase
1DGB Catalase
2C9V Superoxide dismutase
1CA2 Carbonic anhydrase II
1AZM Carbonic anhydrase I
1DHF Dihydrofolate reductase
1DHR Dihydropteridine reductase
1TIM Triosephosphate isomerase
1LDM Lactate dehydrogenase
1HET Alcohol dehydrogenase
1A3W Pyruvate kinase
3PGK Phosphoglycerate kinase
1GD1 GAPDH
1AKE Adenylate kinase closed
4AKE Adenylate kinase open
1AMY Alpha-amylase
1CQY Beta-amylase
1E9Y Urease
1BML Plasmin
4EY7 Acetylcholinesterase
1TRN Trypsin
1BPI Trypsin inhibitor
1CHG Chymotrypsinogen
1AFQ Chymotrypsin
1CEX Cutinase
7RSA RNase A
1SBT Subtilisin
1L0I Acyl carrier protein
1A2K Nuclear transport factor
1AVO Proteasome regulator
1FAT Phytohemagglutinin
1RCX RuBisCO
1YFP YFP
1CRN Crambin
1L2Y Trp-cage
1QYS Top7
1BTA Barstar
1GGG Glutamine-binding protein
1B7V Cytochrome c553
1AON GroEL and GroES"""
def trace(pdb):
    chains=defaultdict(list)
    for line in pdb:
        if line.startswith('ENDMDL'): break
        if line.startswith('ATOM  ') and line[12:16].strip()=='CA' and line[16] in ' A1':
            chains[line[21]].append([float(line[i:i+8]) for i in [30,38,46]])
    chains=[np.asarray(a) for a in chains.values() if len(a)>4]
    if not chains:return
    # Keep one representative assembly for large crystallographic repeats.
    if sum(map(len,chains))>2400:chains=chains[:max(1,int(2000/np.mean(list(map(len,chains)))))]
    a=np.concatenate(chains)
    _,_,axes=np.linalg.svd(a-a.mean(0),full_matrices=False)
    if np.linalg.det(axes)<0:axes[-1]*=-1
    v=a@axes.T
    scale=235/max(np.ptp(v,axis=0))
    offset=128-(v.max(0)+v.min(0))*scale/2
    colors=['#6859cd','#109d9b','#db547a','#4381c7','#c38427','#9950b4']
    segments=[]
    for i,c in enumerate(chains):
        xyz=c@axes.T*scale+offset
        for frag in np.split(xyz,np.flatnonzero(np.linalg.norm(np.diff(c,axis=0),axis=1)>5)+1):
            if len(frag)<3:continue
            f=np.vstack([frag[0],frag,frag[-1]])
            for j,(a,b,c1,d) in enumerate(zip(f,f[1:],f[2:],f[3:])):
                # Project a Catmull–Rom spline. Chain and depth determine the color.
                col=colors[i%6] if len(chains)>1 else colors[[3,0,1,2][min(3,4*j//len(frag))]]
                z=(b[2]+c1[2])/2
                k=np.clip((z-128)/150,-.43,.43)
                rgb=[int(col[t:t+2],16) for t in (1,3,5)]
                fill='#'+''.join('%02x'%round(x+(255-x)*k if k>0 else x*(1+k)) for x in rgb)
                p=lambda x:('%.1f %.1f'%(x[0],x[1]))
                curve='M'+p(b)+'C'+p(b+(c1-a)/6)+' '+p(c1-(d-b)/6)+' '+p(c1)
                segments.append((z,f'<path stroke="{fill}" d="{curve}"/>'))
    if not segments:return
    w=min(8,max(2.6,2.1*scale))
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><g fill="none" stroke-width="%.1f" stroke-linecap="round">'%w+''.join(s for _,s in sorted(segments))+'</g></svg>'
items=[]
for row in names.splitlines():
    code,title=row.split(' ',1)
    f=root/(code+'.pdb.gz')
    if not f.exists():print('Missing',code);continue
    data=gzip.open(f,'rt').read().splitlines()
    svg=trace(data)
    if not svg:continue
    desc=' '.join(s[10:].strip() for s in data if s.startswith('COMPND'))
    tags=' '.join(re.findall('(?:MOLECULE|SYNONYM): ([^;]+)',desc))[:200]
    items.append(dict(id='p'+code,name=title,category='Proteins',license='cc-0',author='Cellfolio · PDB '+code,path='pdb/'+code,tags='proteins pdb structure '+code+' '+tags,pdb=code))
    (out/(code+'.svg')).write_text(svg)
(out/'pdb.json').write_text(json.dumps(items))
print(len(items),'protein illustrations')

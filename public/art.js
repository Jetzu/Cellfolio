const art = {},
  own = []
function addArt(id, name, category, w, h, body, tags = '') {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" width="' +
    w +
    '" height="' +
    h +
    '" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '">' +
    body +
    '</svg>'
  art[id] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  own.push({ id, name, category, tags, author: 'Cellfolio', license: 'Original', w, h })
}
const rg = (id, l, d) =>
  '<radialGradient id="' +
  id +
  '" cx=".4" cy=".35" r=".7"><stop stop-color="' +
  l +
  '"/><stop offset="1" stop-color="' +
  d +
  '"/></radialGradient>'
const cir = (x, y, r, f, s = 'none', sw = 1) =>
  '<circle cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  r +
  '" fill="' +
  f +
  '" stroke="' +
  s +
  '" stroke-width="' +
  sw +
  '"/>'
const path = (d, f, s = 'none', w = 1) =>
  '<path d="' +
  d +
  '" fill="' +
  f +
  '" stroke="' +
  s +
  '" stroke-width="' +
  w +
  '" stroke-linecap="round" stroke-linejoin="round"/>'
const group = (tf, b) => '<g transform="' + tf + '">' + b + '</g>'
function rng(s) {
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
function blob(x, y, r, amp = 1, phase = 0) {
  let pts = []
  for (let i = 0; i < 96; i++) {
    let a = (i * Math.PI) / 48,
      rr =
        r +
        amp *
          (Math.sin(7 * a + 0.5 + phase) * 0.36 +
            Math.sin(11 * a + phase) * 0.4 +
            Math.cos(5 * a + phase) * 0.6 +
            Math.sin(a * 19) * 0.23)
    pts.push([x + rr * Math.cos(a), y + rr * Math.sin(a)])
  }
  let mid = (a, b) => a.map((v, i) => (v + b[i]) / 2).join(' ')
  return (
    'M' +
    mid(pts[95], pts[0]) +
    pts.map((p, i) => 'Q' + p.join(' ') + ' ' + mid(p, pts[(i + 1) % 96])).join('') +
    'Z'
  )
}
const mito = (a, b) =>
  path('M-28 1 C-29-12-17-16-5-10 S14-16 24-9 C38 5 20 18 2 12 S-23 20-28 1Z', a, b, 2) +
  path('M-23 2Q-22-9-17-4T-10 4T-5 0T3-1T10 4T16-2T23-1', 'none', b, 2.4)
const gran =
  cir(0, 0, 14, '#9166c9', '#744ab2', 1.8) +
  cir(0, 0, 11, '#ccaced') +
  [
    [0, 5],
    [6, -2],
    [-5, 0],
    [-2, -6],
  ]
    .map(([x, y]) => cir(x, y, 3, '#8550b4'))
    .join('')
function cell(t) {
  const [edge, light, base, nu, shade, rim] = t
    ? ['#c85471', '#ffebe7', '#f7a7b3', '#e68aab', '#bb5688', '#ee8799']
    : ['#228c9f', '#e1f8f6', '#73ced4', '#80badd', '#467bb8', '#50bac2']
  let rand = rng(t ? 634 : 524),
    x = t ? 224 : 163,
    y = t ? 201 : 204,
    nr = t ? 99 : 101,
    amp = t ? 13 : 4
  let b =
    '<defs>' + rg('cell', light, base) + rg('nuc', nu, shade) + rg('bleb', '#ffffffa8', rim) + '</defs>'
  let outer = blob(210, 210, 187, amp)
  b +=
    path(outer, 'url(#cell)', edge, 4) +
    path(blob(210, 210, 180, amp), 'none', rim, 3) +
    path(blob(210, 210, 176, amp), 'none', '#ffffff80', 2)
  for (let i = 0; i < 270; i++) {
    let a = rand() * 6.28,
      r = Math.sqrt(rand()) * 166,
      u = 210 + r * Math.cos(a),
      v = 210 + r * Math.sin(a)
    b += cir(u, v, rand() * 2.9 + 0.75, rand() < 0.7 ? edge + '3a' : '#ffffffae')
  }
  for (let i = 0; i < 20; i++) {
    let a = rand() * 6.28,
      r = 123 + rand() * 37
    b += cir(210 + r * Math.cos(a), 210 + r * Math.sin(a), rand() * 6 + 3, 'url(#bleb)', rim, 1)
  }
  b += group(
    'translate(' + x + ' ' + y + ') scale(1 ' + (t ? 0.93 : 1.04) + ')',
    path(blob(0, 0, nr, 8, t), 'url(#nuc)', shade, 3) +
      path(blob(0, 0, nr - 5, 8, t), 'none', '#ffffff59', 2),
  )
  for (let i = 0; i < 90; i++) {
    let r = rand() * 80,
      a = rand() * 6.28
    b += cir(
      x + r * Math.cos(a),
      y + r * Math.sin(a),
      rand() * 3 + 0.6,
      rand() > 0.32 ? shade + '88' : '#ffffff41',
    )
  }
  b +=
    cir(x - 23, y - 13, 24, shade + 'c0') +
    cir(x - 24, y - 12, 18, shade + '76') +
    cir(x + 31, y + 20, t ? 16 : 10, shade + 'a9')
  for (let [u, v, a] of t
    ? [
        [114, 128, -52],
        [162, 327, 27],
        [343, 235, 105],
        [263, 75, 15],
        [90, 255, 54],
      ]
    : [
        [104, 103, -36],
        [199, 331, -22],
        [293, 99, 44],
        [83, 288, 50],
      ]) {
    b += group(
      'translate(' + u + ' ' + v + ') rotate(' + a + ') scale(.76)',
      mito(t ? '#ffcdaf' : '#95ddd8', t ? '#df7d74' : '#3eacaa'),
    )
  }
  for (let i = 0; i < 4; i++)
    b += group(
      t ? 'translate(235 197) rotate(72)' : 'translate(162 205) rotate(-13)',
      path(
        'M-46 ' + (-104 - 6 * i) + 'q34 ' + (-21 - i * 2) + ' 75 -7',
        'none',
        t ? '#e78799' : '#49a6b0',
        3.3,
      ),
    )
  return b
}
addArt('tc', 'T cell', 'Blood_Immunology', 420, 420, cell(false), 'CAR-T immune lymphocyte CD8')
addArt('tum', 'Tumor cell', 'Oncology', 420, 420, cell(true), 'cancer tumour')
const car =
  path('M25 67V37L10 15M25 37L40 15', 'none', '#383f94', 9) +
  path('M25 66V37L10 15M25 37L40 15', 'none', '#9193ee', 5) +
  [
    [-37, 11],
    [37, 39],
  ]
    .map(([a, x]) =>
      group(
        'translate(' + x + ' 16) rotate(' + a + ')',
        '<rect x="-7" y="-14" width="14" height="28" rx="6" fill="#777bdd" stroke="#4242a0" stroke-width="2.4"/>' +
          path('M-3 -8V6', 'none', '#d2d3ff', 2.2),
      ),
    )
    .join('') +
  '<rect x="18" y="52" width="14" height="17" rx="5" fill="#5255ac"/>'
const antigen =
  path('M18 44V19', 'none', '#b86a29', 9) +
  path('M18 44V19', 'none', '#ffc25a', 5) +
  path('M5 10Q3 3 12 4L18 9L25 4Q33 1 32 12L28 21Q18 32 8 21Z', '#ffb64f', '#c57529', 2.5) +
  path('M9 10L13 17', 'none', '#fff1ad', 3)
addArt(
  'car',
  'CAR',
  'Receptors_channels',
  58,
  76,
  group('translate(4 2)', car),
  'chimeric antigen receptor',
)
addArt('ag', 'Antigen', 'Receptors_channels', 36, 49, antigen, 'surface protein')
addArt(
  'gran',
  'Granule',
  'Intracellular_components',
  34,
  34,
  group('translate(17 17)', gran),
  'cytotoxic vesicle',
)
addArt(
  'igg',
  'Antibody',
  'Blood_Immunology',
  86,
  90,
  path('M39 80V47L12 13M49 80V47L76 13', 'none', '#6143b4', 10) +
    path('M39 80V47L12 13M49 80V47L76 13', 'none', '#aa8aee', 6) +
    path('M5 24L21 44M81 24L65 44', 'none', '#357dba', 8) +
    path('M5 24L21 44M81 24L65 44', 'none', '#76c5f8', 4),
  'immunoglobulin IgG',
)
addArt(
  'mito',
  'Mitochondrion',
  'Intracellular_components',
  68,
  46,
  group('translate(33 23) rotate(-19)', mito('#ffb585', '#cb6035')),
  'mitochondria',
)
let helix = ''
for (let i = 0; i < 16; i++)
  helix += path(
    'M' +
      (30 + 19 * Math.sin((i * Math.PI) / 8)) +
      ' ' +
      (5 + i * 6) +
      'H' +
      (30 - 19 * Math.sin((i * Math.PI) / 8)),
    'none',
    i % 2 ? '#9b93e1' : '#ec92b3',
    3,
  )
addArt(
  'dna',
  'DNA',
  'Nucleic_acids',
  110,
  110,
  group(
    'translate(25 3) rotate(39 30 51)',
    helix +
      path('M30 4C95 38-35 63 30 102', 'none', '#6859c1', 6) +
      path('M30 4C-35 38 95 63 30 102', 'none', '#399cd5', 6),
  ),
  'double helix genetics',
)
let vi = ''
for (let i = 0; i < 14; i++)
  vi += group('rotate(' + (i * 360) / 14 + ' 50 50)', path('M50 20V6M45 6H55', 'none', '#4e9a80', 4))
addArt(
  'vir',
  'Virus',
  'Viruses',
  100,
  100,
  vi +
    cir(50, 50, 33, '#98dfb7', '#398972', 3) +
    path('M32 37Q64 17 56 41T35 57T64 66T57 48', 'none', '#368473', 4),
  'viral particle',
)
addArt(
  'cargo',
  'Granzymes',
  'Blood_Immunology',
  100,
  88,
  Array.from({ length: 18 }, (_, i) =>
    cir(8 + ((i * 37) % 85), 8 + ((i * i * 11 + i * 23) % 72), 3 + (i % 4), i % 3 ? '#885acc' : '#ffaf42'),
  ).join(''),
  'cytotoxic proteins perforin',
)
// Original Cellfolio vector schematics. Each drawing uses its own SVG coordinate space.
function cellCollection(emit) {
  const colors = ['#68c4d2', '#bc97e0', '#ea96ac', '#f2bd6d', '#87c8af', '#92b5ea']
  const dark = ['#287894', '#7552a9', '#af426a', '#b47a34', '#267c78', '#4760a0']
  const xy = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1)
  const circle = (x, y, r, c, line = 'none', s = 1) =>
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    r +
    '" fill="' +
    c +
    '" stroke="' +
    line +
    '" stroke-width="' +
    s +
    '"/>'
  const ellipse = (x, y, w, h, c, stroke = 'none', sw = 1) =>
    '<ellipse cx="' +
    x +
    '" cy="' +
    y +
    '" rx="' +
    w +
    '" ry="' +
    h +
    '" fill="' +
    c +
    '" stroke="' +
    stroke +
    '" stroke-width="' +
    sw +
    '"/>'
  const line = (d, col, w, fill = 'none') =>
    '<path d="' +
    d +
    '" stroke="' +
    col +
    '" fill="' +
    fill +
    '" stroke-width="' +
    w +
    '" stroke-linecap="round" stroke-linejoin="round"/>'
  const turn = (a, b) => '<g transform="rotate(' + a + ' 120 120)">' + b + '</g>'
  const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const nucleus = (x, y, a, b) =>
    ellipse(x, y, a, b, 'url(#n)', '#514685', 2) +
    ellipse(x - a * 0.12, y - b * 0.22, a * 0.72, b * 0.58, '#ffffff14') +
    circle(x + a * 0.2, y - b * 0.25, Math.min(a, b) * 0.24, '#51418788')
  const schemes = [
    ['Natural killer cell', 0, 83, 43, 'granular', 'NK lymphocyte CD56 cytotoxic'],
    ['Cytotoxic T cell', 5, 87, 51, 'granular', 'CD8 CD8+ effector T lymphocyte'],
    ['Helper T cell', 0, 86, 59, 'receptor', 'CD4 CD4+ T lymphocyte'],
    ['Regulatory T cell', 4, 84, 58, 'receptor', 'Treg FOXP3 CD4 T lymphocyte'],
    ['Naive T cell', 5, 79, 63, 'round', 'T lymphocyte'],
    ['Activated T cell', 0, 89, 47, 'active', 'T lymphoblast'],
    ['Memory T cell', 4, 79, 49, 'round', 'T lymphocyte'],
    ['B lymphocyte', 1, 85, 56, 'antibody', 'B cell CD19'],
    ['Plasmablast', 5, 88, 49, 'plasma', 'B cell'],
    ['Antibody-secreting plasma cell', 1, 90, 39, 'plasma', 'B lymphocyte immunoglobulin'],
    ['Mast cell', 2, 87, 38, 'mast', 'histamine granulocyte'],
    ['Basophil', 1, 89, 38, 'mast', 'granulocyte basophilic'],
    ['Eosinophil', 2, 88, 35, 'bilobe', 'granulocyte eosinophilic'],
    ['Segmented neutrophil', 5, 91, 32, 'multi', 'granulocyte polymorphonuclear PMN'],
    ['Band neutrophil', 1, 87, 38, 'band', 'granulocyte immature'],
    ['Classical monocyte', 0, 90, 48, 'kidney', 'myeloid'],
    ['Tissue macrophage', 4, 76, 34, 'ruffle', 'phagocyte histiocyte'],
    ['Phagocytic macrophage', 0, 76, 36, 'phago', 'engulfment phagocytosis'],
    ['Dendritic antigen-presenting cell', 3, 62, 34, 'dendrite', 'DC APC immune'],
    ['Langerhans cell', 2, 57, 31, 'dendrite', 'skin APC immune'],
    ['Megakaryocyte', 1, 100, 35, 'multi', 'marrow hematopoiesis platelet'],
    ['Hematopoietic stem cell', 5, 83, 56, 'round', 'HSC progenitor blood marrow'],
    ['Myeloblast', 0, 86, 59, 'blast', 'myeloid precursor leukemia'],
    ['Lymphoblast', 1, 80, 54, 'blast', 'precursor leukemia'],
    ['Erythroblast', 2, 82, 43, 'round', 'erythroid precursor'],
    ['Reticulocyte', 2, 85, 0, 'retic', 'immature red blood cell'],
    ['Platelet', 1, 65, 0, 'platelet', 'thrombocyte blood'],
    ['Activated platelet', 1, 53, 0, 'dendrite', 'thrombocyte blood clot'],
    ['Biconcave erythrocyte', 2, 93, 0, 'rbc', 'red blood cell RBC'],
    ['Sickle erythrocyte', 2, 84, 0, 'sickle', 'red blood cell RBC anemia'],
    ['White adipocyte', 3, 98, 0, 'fat', 'adipose lipid fat'],
    ['Brown adipocyte', 3, 91, 28, 'brown', 'adipose lipid fat'],
    ['Hepatocyte', 2, 93, 34, 'polygon', 'liver parenchyma'],
    ['Binucleate hepatocyte', 3, 93, 28, 'biliver', 'liver parenchyma'],
    ['Pancreatic beta cell', 0, 89, 35, 'secretory', 'islet insulin endocrine'],
    ['Pancreatic alpha cell', 3, 87, 37, 'secretory', 'islet glucagon endocrine'],
    ['Chondrocyte', 5, 86, 37, 'cartilage', 'cartilage matrix'],
    ['Osteocyte', 3, 51, 25, 'dendrite', 'bone lacuna'],
    ['Osteoclast', 2, 83, 22, 'giant', 'bone multinucleated'],
    ['Astrocyte', 0, 50, 24, 'star', 'glia brain CNS'],
    ['Resting microglia', 4, 38, 21, 'star', 'glia brain CNS'],
    ['Activated microglia', 4, 68, 31, 'ruffle', 'brain glia CNS'],
    ['Oligodendrocyte', 1, 42, 23, 'oligo', 'brain glia myelin'],
    ['Fibroblast', 0, 88, 30, 'spindle', 'stromal connective tissue'],
    ['Smooth muscle cell', 2, 84, 25, 'spindle', 'myocyte vascular'],
    ['Endothelial cell', 5, 86, 29, 'flat', 'vascular vessel'],
    ['Mesenchymal stromal cell', 4, 67, 26, 'spindle', 'MSC connective tissue'],
    ['Keratinocyte', 3, 87, 38, 'polygon', 'epidermis skin'],
    ['Squamous epithelial cell', 0, 94, 27, 'flat', 'epithelium skin'],
    ['Cuboidal epithelial cell', 4, 84, 39, 'cube', 'epithelium renal'],
    ['Columnar epithelial cell', 0, 83, 32, 'column', 'epithelium intestine'],
    ['Ciliated epithelial cell', 5, 85, 30, 'cilia', 'airway respiratory epithelium'],
    ['Enterocyte', 3, 88, 34, 'brush', 'intestinal epithelium microvilli'],
    ['Goblet cell', 4, 83, 24, 'goblet', 'mucus intestinal epithelial'],
    ['Oocyte', 2, 104, 33, 'egg', 'ovum egg germ cell'],
    ['Dividing cell', 0, 94, 34, 'divide', 'cytokinesis mitosis'],
    ['Apoptotic cell', 1, 73, 28, 'apoptosis', 'programmed death blebbing'],
    ['Necrotic cell', 2, 72, 29, 'necrosis', 'cell death'],
    ['Senescent cell', 3, 85, 35, 'senescent', 'aging senescence'],
    ['Malignant epithelial cell', 2, 79, 52, 'tumor', 'cancer tumor carcinoma'],
    ['Multinucleated giant cell', 1, 89, 22, 'giant', 'macrophage'],
    ['Embryonic stem cell', 0, 77, 59, 'blast', 'ESC pluripotent'],
  ]
  schemes.forEach(([name, k, r, n, type, tags], i) => {
    const random = rng(781 + i * 7919),
      c = colors[k],
      e = dark[k],
      f = 'url(#c)'
    const defs = '<defs>' + rg('c', '#f9fcff', c) + rg('n', '#a797dc', '#65519e') + '</defs>'
    let s = '',
      cx = 120,
      cy = 120,
      nw = n,
      nh = n,
      keep = true
    const membrane = (d) => line(d, e, 3, f)
    const dots = (count, col, maxrad = 5, extent = r - 12) =>
      seq(count, () => {
        let a = random() * 6.283,
          t = extent * Math.sqrt(random())
        return circle(120 + t * Math.cos(a), 120 + t * Math.sin(a), 1.3 + random() * maxrad, col)
      })
    function rim(count, amp, power = 1) {
      return membrane(
        seq(160, (j) => {
          let a = (j * Math.PI) / 80,
            l =
              r +
              amp * (Math.pow((1 + Math.cos(count * a + i + Math.sin(3 * a))) * 0.5, power) - 0.4) +
              4 * Math.sin(a * 5 + i) +
              3 * Math.cos(a * 7)
          return (j ? 'L' : 'M') + xy(120 + l * Math.cos(a), 120 + l * Math.sin(a))
        }) + 'Z',
      )
    }
    const root = ellipse(120, 120, r, r, f, e, 3)
    if (['star', 'oligo', 'dendrite'].includes(type)) {
      const arms = type === 'oligo' ? 5 : type === 'star' ? 8 : 12
      s +=
        seq(arms, (j) => {
          const a = (360 * j) / arms + random() * 11
          const d = 'M120 105 Q112 73 123 61 T120 24M121 61Q101 52 96 37M119 45L137 35'
          return turn(
            a,
            line(d, e, 10) +
              line(d, c, 6) +
              (type === 'oligo'
                ? line('M96 16L146 28', e, 14) + line('M96 16L146 28', c, 10)
                : circle(120, 24, 4, e)),
          )
        }) + rim(arms, 14)
    } else if (['ruffle', 'phago', 'active', 'tumor', 'senescent', 'platelet', 'necrosis'].includes(type))
      s = rim(type === 'necrosis' ? 21 : 11, type === 'active' ? 10 : type === 'necrosis' ? 44 : 22, 2)
    else if (['polygon', 'biliver'].includes(type))
      s = membrane(
        'M35 75 Q31 63 48 52L112 22Q124 16 136 23L202 64Q212 70 210 88L203 166Q202 179 188 186L123 215Q113 220 97 211L37 170Q25 162 29 143Z',
      )
    else if (type === 'spindle' || type === 'flat') {
      const t = type === 'spindle' ? 15 : 34
      s = membrane(
        'M10 128Q50 ' +
          (120 - t) +
          ' 85 ' +
          (98 - t) +
          'T186 91L229 108Q194 118 166 ' +
          (136 + t) +
          'T76 152Z',
      )
      nw = n * 1.22
      nh = n * 0.72
    } else if (['column', 'cilia', 'cube', 'brush', 'goblet'].includes(type)) {
      const x = type === 'cube' ? 42 : 65,
        y = type === 'cube' ? 48 : 38
      s =
        type === 'goblet'
          ? membrane('M57 35Q32 86 82 130Q100 154 87 209L155 209Q140 147 166 122Q207 79 183 35Z')
          : '<rect x="' +
            x +
            '" y="' +
            y +
            '" width="' +
            (240 - 2 * x) +
            '" height="' +
            (212 - y) +
            '" rx="14" fill="' +
            f +
            '" stroke="' +
            e +
            '" stroke-width="3"/>'
      if (['cilia', 'brush'].includes(type))
        s += seq(18, (j) =>
          line('M' + (70 + 6 * j) + ' 39q' + (type === 'brush' ? '1 -6 0 -12' : '-11 -15 2 -29'), e, 3),
        )
      if (type === 'goblet')
        s += seq(17, (j) => circle(120 + (random() - 0.5) * 89, 48 + random() * 55, 10, '#ecffff', e, 1))
      cy = type === 'cube' ? 130 : 165
      nh = n * 1.11
      nw = n * 0.85
    } else if (type === 'sickle') s = membrane('M20 74Q98 203 224 54C203 219 50 235 20 74Z')
    else if (type === 'divide') {
      s =
        membrane('M120 71C10 -8 -44 236 111 174Q120 167 129 174C275 235 236 -10 120 71Z') +
        nucleus(68, 122, 34, 32) +
        nucleus(173, 122, 33, 32)
      keep = false
    } else s = root
    if (
      [
        'granular',
        'mast',
        'multi',
        'bilobe',
        'secretory',
        'platelet',
        'plasma',
        'blast',
        'giant',
        'necrosis',
        'tumor',
        'ruffle',
        'star',
        'dendrite',
        'senescent',
        'retic',
      ].includes(type)
    )
      s += dots(
        type === 'mast' ? 125 : type === 'secretory' ? 76 : 42,
        type === 'bilobe' || type === 'secretory' ? '#ca644ba8' : type === 'mast' ? '#764099ab' : e + '77',
        type === 'multi' ? 2 : 4.7,
      )
    if (type === 'rbc')
      s +=
        ellipse(120, 120, 59, 48, '#d35172') +
        ellipse(120, 120, 49, 41, '#f8a5ae') +
        ellipse(117, 116, 38, 30, '#ffd7ce')
    if (type === 'retic') s += seq(11, (j) => turn(j * 32, line('M120 99l5 -22 -12 -9 16 -14', e, 2.4)))
    if (type === 'fat') s += circle(130, 120, 83, '#fff5cd', e, 1.5) + ellipse(34, 120, 8, 26, '#7164b7')
    if (type === 'brown') s += seq(9, (j) => turn(40 * j, circle(120, 63, 18, '#fff1c8', e, 1.4)))
    if (type === 'egg') s += circle(120, 120, 91, f, e, 2) + dots(62, e + '99', 2, 80)
    if (type === 'cartilage') s += ellipse(120, 120, 64, 76, f, e, 1.6)
    if (type === 'phago')
      s += circle(169, 115, 23, '#f1ffff', e, 2) + line('M161 112L175 119', '#ce6a86', 10)
    if (['receptor', 'antibody'].includes(type))
      s += seq(13, (j) =>
        turn(
          (j * 360) / 13,
          line(
            type === 'antibody' ? 'M120 37V22L113 15M120 22L127 15' : 'M120 36V21M114 21H126',
            '#544788',
            4,
          ),
        ),
      )
    if (type === 'plasma') {
      cx = 91
      s += seq(6, (j) => line('M133 ' + (62 + 16 * j) + 'q35 9 44 0', e, 4))
    }
    if (['band', 'kidney', 'phago'].includes(type)) {
      const path = type === 'band' ? 'M68 137C48 43 198 47 171 142' : 'M131 73C64 37 40 177 134 156'
      s +=
        line(path, '#554884', type === 'band' ? 32 : 45) + line(path, '#8e77c9', type === 'band' ? 27 : 40)
      keep = false
    }
    if (['giant', 'multi', 'bilobe', 'biliver', 'apoptosis', 'necrosis'].includes(type)) {
      let count =
        type === 'giant' ? 7 : type === 'multi' ? 4 : type === 'apoptosis' ? 5 : type === 'necrosis' ? 3 : 2
      if (['bilobe', 'multi'].includes(type)) s += circle(120, 120, 35, 'none', '#65529f', 8)
      s += seq(count, (j) =>
        turn(90 + (j * 360) / count, nucleus(120, count === 7 ? 65 : 85, n * 0.75, n * 0.95)),
      )
      keep = false
    }
    if (type === 'apoptosis')
      s += seq(12, (j) => turn(30 * j, circle(120, 24 + random() * 28, 9 + random() * 11, f, e, 2)))
    if (n && keep) s += nucleus(cx, cy, nw, nh)
    if (type === 'blast' || type === 'tumor')
      s += circle(101, 119, 10, '#6251a2') + circle(114, 143, 6, '#645aaa')
    emit('cell' + i, name, 'Cells', 240, 240, defs + s, 'cells cell ' + tags)
  })
}

cellCollection(addArt)

// Small-scale schematics use a quiet outline, flat cytoplasm and one or two
// identifying features. They have their own searchable style within Cells.
function simpleCells() {
  const colors = [
    ['#bde6ed', '#40869f', '#688ebf'],
    ['#e3d6f5', '#8c6db1', '#a182cc'],
    ['#ffd6dc', '#bf647f', '#dc8194'],
    ['#c4ebdc', '#449482', '#59aa9a'],
    ['#ffe1b5', '#bd8052', '#dc9772'],
    ['#d7e4ff', '#6587bc', '#7c8fcb'],
  ]
  const line = (d, c, w = 2) => path(d, 'none', c, w)
  const oval = (x, y, a, b, c, s = 'none', w = 1.6) =>
    '<ellipse cx="' +
    x +
    '" cy="' +
    y +
    '" rx="' +
    a +
    '" ry="' +
    b +
    '" fill="' +
    c +
    '" stroke="' +
    s +
    '" stroke-width="' +
    w +
    '"/>'
  const repeat = (n, body, a = 0) =>
    Array.from({ length: n }, (_, i) =>
      group('rotate(' + (a + (i * 360) / n) + ' 50 50)', typeof body === 'function' ? body(i) : body),
    ).join('')
  const bean = 'M58 31C39 15 18 42 30 63C37 78 61 74 61 64C61 57 47 59 47 49C47 39 68 42 58 31Z'
  const stem = 'M9 49Q32 37 40 27Q51 15 62 32Q71 42 92 50Q70 58 62 69Q51 85 39 69Q28 56 9 49Z'
  const keyed = (d, f, e) => path(d, f, e, 2)
  const rows = [
    ['round', 'Round cell', 0, 'disc'],
    ['t', 'T cell', 0, 'round'],
    ['b', 'B cell', 1, 'b'],
    ['nk', 'Natural killer cell', 5, 'nk'],
    ['cyto', 'Cytotoxic T cell', 3, 'cyto'],
    ['helper', 'Helper T cell', 5, 'helper'],
    ['car', 'CAR-T cell', 0, 'car'],
    ['tumor', 'Tumor cell', 2, 'tumor'],
    ['mono', 'Monocyte', 1, 'kidney'],
    ['macro', 'Macrophage', 3, 'macro'],
    ['dc', 'Dendritic cell', 4, 'star'],
    ['plasma', 'Plasma cell', 1, 'plasma'],
    ['neutro', 'Neutrophil', 5, 'tri'],
    ['eos', 'Eosinophil', 2, 'bi'],
    ['baso', 'Basophil', 1, 'granules'],
    ['mast', 'Mast cell', 4, 'granules'],
    ['ery', 'Red blood cell', 2, 'rbc'],
    ['platelet', 'Platelet', 1, 'plate'],
    ['retic', 'Reticulocyte', 2, 'retic'],
    ['stem', 'Stem cell', 3, 'stem'],
    ['epithelial', 'Epithelial cell', 0, 'cube'],
    ['column', 'Columnar cell', 5, 'column'],
    ['ciliated', 'Ciliated cell', 0, 'cilia'],
    ['goblet', 'Goblet cell', 3, 'goblet'],
    ['endo', 'Endothelial cell', 1, 'flat'],
    ['squamous', 'Squamous cell', 2, 'tile'],
    ['fibro', 'Fibroblast', 3, 'spindle'],
    ['smooth', 'Smooth muscle cell', 2, 'muscle'],
    ['fat', 'Adipocyte', 4, 'fat'],
    ['liver', 'Hepatocyte', 4, 'hex'],
    ['pancreas', 'Beta cell', 0, 'islet'],
    ['oocyte', 'Oocyte', 2, 'egg'],
    ['neuron', 'Neuron', 5, 'neuron'],
    ['astro', 'Astrocyte', 3, 'astro'],
    ['microglia', 'Microglia', 4, 'ramified'],
    ['oligo', 'Oligodendrocyte', 1, 'glia'],
    ['plant', 'Plant cell', 3, 'plant'],
    ['yeast', 'Budding yeast', 4, 'yeast'],
    ['mitosis', 'Dividing cell', 0, 'mitosis'],
    ['apoptosis', 'Apoptotic cell', 1, 'death'],
    ['vesicle', 'Empty vesicle', 5, 'empty'],
    ['nucleus', 'Nucleated cell', 4, 'round'],
    ['rod', 'Rod cell', 0, 'rod'],
    ['sphere', 'Cell with nucleolus', 1, 'stem'],
  ]
  for (const [key, name, palette, type] of rows) {
    const [f, e, n] = colors[palette]
    const core = (x = 50, y = 50, r = 22) => cir(x, y, r, n, e, 1.3)
    const disc = (r = 41) => cir(50, 50, r, f, e, 2)
    const arms = (count, depth) =>
      keyed(
        'M' +
          Array.from({ length: count * 2 }, (_, i) => {
            const a = (i * Math.PI) / count - 0.4,
              r = i % 2 ? depth : 46 - 3 * (i % 3)
            return [+(50 + Math.cos(a) * r).toFixed(2), +(50 + Math.sin(a) * r).toFixed(2)].join(' ')
          }).join('L') +
          'Z',
        f,
        e,
      )
    const dots = (color, count = 8) =>
      repeat(count, (i) => cir(50, 19 + (i % 3) * 3, 2 + (i % 2), color), 9)
    let body = disc() + core(47, 51, 25)
    switch (type) {
      case 'disc':
        body = disc()
        break
      case 'empty':
        body = disc() + cir(50, 50, 37, 'white')
        break
      case 'b':
      case 'car':
      case 'helper':
        body =
          disc(35) +
          core(48, 52, 22) +
          repeat(
            type === 'car' ? 7 : 9,
            line(
              type === 'helper'
                ? 'M50 15V7M46 7H54'
                : type === 'b'
                  ? 'M50 15V9L45 4M50 9L55 4'
                  : 'M50 15V9L45 5M50 9L55 5M43 7L47 3M53 3L57 7',
              '#6557a3',
              2.6,
            ),
          )
        break
      case 'cyto':
      case 'nk':
        body =
          disc() +
          core(42, 49, 22) +
          [
            [71, 37],
            [74, 50],
            [66, 61],
            [60, 71],
            [76, 63],
          ]
            .map(([x, y]) => cir(x, y, 3.8, type === 'nk' ? '#ad679e' : '#418b91'))
            .join('')
        break
      case 'tumor':
      case 'macro':
        body =
          keyed(blob(50, 50, 37, 6, 2), f, e) +
          (type === 'macro' ? path(bean, n) : core(47, 48, 25) + cir(54, 42, 6, e) + cir(41, 56, 4, e))
        break
      case 'kidney':
        body = disc() + path(bean, n, e, 1.4)
        break
      case 'star':
      case 'astro':
        body = arms(type === 'astro' ? 6 : 10, type === 'astro' ? 22 : 25) + core(50, 50, 14)
        break
      case 'ramified':
        body =
          line(
            'M42 46L25 33L24 15M25 33L9 35M24 24L13 18M47 48L52 22L67 12M52 22L45 8M55 45L75 35L89 39M75 35L81 20M58 54L81 65L92 60M81 65L85 81M51 58L43 78L54 92M43 78L31 86M40 53L20 62L10 55M20 62L14 76',
            e,
            3.6,
          ) +
          oval(49, 50, 17, 14, f, e, 2) +
          oval(47, 51, 10, 7, n)
        break
      case 'glia':
        body =
          repeat(5, line('M50 50Q35 28 50 13', e, 3) + oval(50, 12, 10, 5, f, e)) +
          disc(20) +
          core(50, 50, 11)
        break
      case 'plasma':
        body =
          oval(50, 50, 36, 43, f, e, 2) +
          core(40, 57, 18) +
          line('M47 24Q65 26 70 40M44 30Q59 31 64 42M61 49Q71 59 62 71', e, 3)
        break
      case 'tri':
      case 'bi':
        body =
          disc() +
          dots(type === 'bi' ? '#d57f5b' : e, 10) +
          repeat(type === 'bi' ? 2 : 3, core(50, 37, 13), 90)
        break
      case 'granules':
        body = disc() + core(48, 51, 18) + dots(e, 12) + repeat(6, cir(50, 33, 3.5, e), 17)
        break
      case 'rbc':
      case 'retic':
        body =
          oval(50, 50, 43, 35, '#f28a91', '#c05368', 2) +
          oval(50, 50, 25, 17, '#ffb5b7') +
          oval(50, 50, 15, 9, '#ffd3ce') +
          (type === 'retic' ? line('M24 49L36 46L41 58L60 42L71 53', '#98649a', 2) : '')
        break
      case 'plate':
        body = keyed(blob(50, 50, 34, 8, 3), f, e) + repeat(5, cir(50, 33, 4, n)) + core(51, 50, 6)
        break
      case 'stem':
        body = disc() + core(50, 50, 26) + cir(43, 45, 7, e)
        break
      case 'cube':
      case 'column':
      case 'cilia':
      case 'plant': {
        const k = type === 'cube' ? 9 : type === 'plant' ? 14 : 24
        body =
          '<rect x="' +
          k +
          '" y="12" width="' +
          (100 - 2 * k) +
          '" height="80" rx="' +
          (type === 'plant' ? 12 : 7) +
          '" fill="' +
          f +
          '" stroke="' +
          e +
          '" stroke-width="2"/>' +
          oval(50, type === 'cube' ? 52 : 63, 15, 17, n, e)
        if (type === 'cilia')
          body += Array.from({ length: 9 }, (_, i) => line('M' + (28 + i * 5.5) + ' 12l2 -8', e, 2)).join(
            '',
          )
        if (type === 'plant')
          body += oval(46, 39, 23, 19, '#ecfff7', e) + [24, 76].map((x) => oval(x, 69, 4, 10, e)).join('')
        break
      }
      case 'goblet':
        body =
          keyed('M23 9H77Q83 39 66 54Q53 68 67 91H33Q46 69 34 54Q17 36 23 9Z', f, e) +
          oval(50, 73, 9, 13, n) +
          [35, 50, 65].map((x) => cir(x, 26, 6, '#fff')).join('')
        break
      case 'flat':
        body = keyed('M4 54Q8 45 26 44Q51 31 69 44Q94 45 96 53Q50 63 4 54Z', f, e) + oval(50, 48, 16, 7, n)
        break
      case 'tile':
      case 'hex':
        body =
          keyed(
            type === 'tile'
              ? 'M8 32L40 12L77 17L93 50L68 82L26 86L7 60Z'
              : 'M50 5L89 27V73L50 95L11 73V27Z',
            f,
            e,
          ) + core(50, 50, 16)
        break
      case 'spindle':
      case 'muscle':
        body =
          keyed(type === 'spindle' ? stem : 'M4 51Q50 12 96 51Q50 88 4 51Z', f, e) +
          oval(50, 50, 16, 8, n, e)
        break
      case 'fat':
        body =
          disc() + cir(54, 47, 33, '#fff6d5', e, 1.4) + group('rotate(-27 20 64)', oval(20, 64, 5, 12, n))
        break
      case 'islet':
        body = disc() + dots(e, 13) + core(47, 51, 17)
        break
      case 'egg':
        body = disc() + cir(50, 50, 35, 'none', e, 2) + core(41, 49, 14) + cir(35, 46, 4, e)
        break
      case 'neuron':
        body =
          line(
            'M44 48L19 28L8 30M19 28L16 11M44 44L45 18L32 6M45 18L56 8M50 43L71 24L86 29M71 24L76 9M49 50Q68 55 68 72L84 86M68 72L62 92M41 49L16 71L5 65M16 71L22 89',
            e,
            4,
          ) +
          cir(44, 45, 18, f, e, 2) +
          core(44, 45, 9)
        break
      case 'yeast':
        body =
          oval(40, 59, 30, 34, f, e, 2) + oval(73, 24, 17, 18, f, e, 2) + core(39, 59, 13) + core(74, 24, 6)
        break
      case 'mitosis':
        body =
          keyed('M50 24C-7 -16 -7 116 50 76C107 116 107 -16 50 24Z', f, e) +
          core(28, 50, 13) +
          core(72, 50, 13)
        break
      case 'death':
        body = disc(32) + repeat(5, cir(50, 13, 7, f, e, 1.5)) + repeat(3, core(50, 36, 10))
        break
      case 'rod':
        body =
          '<rect x="7" y="28" width="86" height="44" rx="22" fill="' +
          f +
          '" stroke="' +
          e +
          '" stroke-width="2"/>' +
          oval(50, 50, 16, 8, n)
        break
    }
    addArt(
      'flat_' + key,
      name + ' · simple',
      'Cells',
      100,
      100,
      body,
      'simple flat minimal schematic ' +
        ({
          ery: 'erythrocyte rbc',
          mono: 'monocyte',
          dc: 'dendritic',
          nk: 'nk',
          fat: 'fat',
          cyto: 'CD8',
          helper: 'CD4',
          t: 'T lymphocyte',
          b: 'B lymphocyte',
          macro: 'macrophage',
        }[key] || ''),
    )
    own.at(-1).simple = true
  }
}
simpleCells()
function framedArtwork(svg, frame) {
  if (!frame) return svg
  return svg.replace(
    /<svg\b[^>]*>/,
    (m) =>
      m.replace(/\s(?:viewBox|width|height)\s*=\s*(?:"[^"]*"|'[^']*')/gi, '').slice(0, -1) +
      ' viewBox="' +
      frame.join(' ') +
      '" width="' +
      frame[2] +
      '" height="' +
      frame[3] +
      '">',
  )
}

// Small repeat units can also be placed individually or detached from a brush.
function patternLibrary() {
  const unit = (id, label, category, w, h, body, tags = '') =>
    addArt('unit_' + id, label, category, w, h, body, 'brush repeat ' + tags)
  const tails = path('M4 8L4 16L2 21L3 27M8 8L8 16L7 22L8 27', 'none', '#387d9f', 1.8)
  const lipid = tails + cir(6, 5.5, 4.7, '#77c3d6', '#317196', 1.4)
  unit('mono', 'Phospholipid', 'Cell_membrane', 12, 28, lipid, 'membrane monolayer')
  unit(
    'bilayer',
    'Lipid bilayer',
    'Cell_membrane',
    12,
    56,
    lipid + group('translate(12 56) rotate(180)', lipid),
    'membrane phospholipid',
  )
  unit(
    'actin',
    'Actin filament',
    'Intracellular_components',
    31,
    24,
    cir(8, 9, 7, '#e69b94', '#a24e61', 1.6) + cir(23, 15, 7, '#f3beb0', '#ac5962', 1.6),
  )
  unit(
    'tubule',
    'Microtubule',
    'Intracellular_components',
    24,
    36,
    Array.from(
      { length: 3 },
      (_, i) =>
        '<rect x=".6" y="' +
        (i * 12 + 0.6) +
        '" rx="4" width="11" height="10.8" fill="#68b7c8" stroke="#367e97"/><rect x="12.4" y="' +
        (i * 12 + 0.6) +
        '" rx="4" width="11" height="10.8" fill="#aedce3" stroke="#367e97"/>',
    ).join(''),
  )
  unit(
    'dna',
    'DNA helix unit',
    'Nucleic_acids',
    54,
    34,
    Array.from({ length: 8 }, (_, i) => {
      const a = 3 + i * 6.75,
        b = 12 * Math.sin((a * Math.PI) / 27)
      return path('M' + a + ' ' + (17 - b) + 'v' + 2 * b, 'none', '#a995d5', 2.4)
    }).join('') +
      path('M1.8 17Q14.4 -9 27 17T52.2 17', 'none', '#7857c5', 3.6) +
      path('M1.8 17Q14.4 43 27 17T52.2 17', 'none', '#159a9c', 3.6),
  )
  unit(
    'rna',
    'RNA strand unit',
    'Nucleic_acids',
    36,
    24,
    path('M1.5 19H34.5', 'none', '#7754b2', 3) +
      ['#da758a', '#57afaf', '#efb960', '#7397d5']
        .map(
          (c, i) =>
            '<rect x="' + (1.5 + 9 * i) + '" y="3" rx="2.5" width="6" height="15" fill="' + c + '"/>',
        )
        .join(''),
  )
  unit(
    'vessel',
    'Capillary wall',
    'Human_physiology',
    42,
    17,
    '<rect x=".5" y=".7" width="41" height="15.6" rx="7.5" fill="#ffd1ca" stroke="#c6717a"/><ellipse cx="22" cy="8" rx="9" ry="4" fill="#ce8499"/>',
  )
  unit(
    'matrix',
    'Collagen fiber',
    'Extracellular_matrix',
    50,
    18,
    [3.6, 9, 14.4]
      .map((y, i) =>
        path('M1.4 ' + y + 'q11.8 -4 23.6 0t23.6 0', 'none', ['#cf9b6c', '#e7c68e', '#b8815b'][i], 2.7),
      )
      .join(''),
  )
}
patternLibrary()

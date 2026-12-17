// Preserve only projected paths, never the source PDB or session.
function parseChains(data) {
  const chains = new Map(),
    seen = new Set()
  for (const row of data.split(/\r?\n/)) {
    if (row.startsWith('ENDMDL')) break
    if (!row.startsWith('ATOM  ') || row.slice(12, 16).trim() !== 'CA' || !' A1'.includes(row[16])) continue
    const chain = row[21]?.trim() || '_',
      key = chain + row.slice(22, 27)
    if (seen.has(key)) continue
    const point = [30, 38, 46].map((i) => parseFloat(row.slice(i, i + 8)))
    if (!point.every(Number.isFinite)) continue
    if (!chains.has(chain)) chains.set(chain, [])
    chains.get(chain).push(point)
    seen.add(key)
  }
  if (!seen.size)
    throw Error('No protein Cα coordinates found. Choose whole protein residues in the first model.')
  return chains
}
function proteinTrace(chains, angle, tilt, style, thickness) {
  const n = chains.reduce((n, c) => n + c.length, 0)
  if (n > 6500) throw Error('Choose a smaller chain or selection (up to 6,500 residues).')
  const a = (angle * Math.PI) / 180,
    b = (tilt * Math.PI) / 180
  const rotated = chains.map((c) =>
    c.map(([x, y, z]) => {
      const u = x * Math.cos(a) - z * Math.sin(a),
        v = x * Math.sin(a) + z * Math.cos(a)
      return [u, -(y * Math.cos(b) - v * Math.sin(b)), v * Math.cos(b) + y * Math.sin(b)]
    }),
  )
  const all = rotated.flat(),
    extents = [0, 1, 2].map((k) => {
      const vals = all.map((p) => p[k]),
        low = Math.min(...vals),
        high = Math.max(...vals)
      return [(low + high) / 2, high - low]
    })
  const scale = 231 / Math.max(1, extents[0][1], extents[1][1])
  const colorSets = {
    classic: ['#6859cd', '#109d9b', '#db547a', '#4381c7', '#c38427', '#9950b4'],
    ocean: ['#0858a2', '#079694', '#4a89bf', '#206975', '#6955a2', '#4398a4'],
    mono: ['#6050bc'],
  }
  const colors = colorSets[style] || colorSets.classic
  const segments = []
  for (const [i, chain] of rotated.entries()) {
    const points = chain.map((p) => p.map((x, j) => 128 + (x - extents[j][0]) * scale))
    const connected = (j, k) =>
      j >= 0 && k < chain.length && Math.hypot(...chain[j].map((x, t) => x - chain[k][t])) <= 5
    for (let j = 0; j + 1 < points.length; j++) {
      if (!connected(j, j + 1)) continue
      const B = points[j],
        C = points[j + 1],
        A = connected(j - 1, j) ? points[j - 1] : B,
        D = connected(j + 1, j + 2) ? points[j + 2] : C
      const z = (B[2] + C[2]) / 2,
        k = Math.max(-0.43, Math.min(0.43, (z - 128) / 150))
      const col =
        colors[(chains.length > 1 ? i : [3, 0, 1, 2][Math.floor((4 * j) / points.length)]) % colors.length]
      const hex =
        '#' +
        [1, 3, 5]
          .map((t) => {
            const v = parseInt(col.slice(t, t + 2), 16)
            return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))
              .toString(16)
              .padStart(2, '0')
          })
          .join('')
      const xy = (p) => p.slice(0, 2).map((v) => Math.round(v * 10) / 10)
      const coords = [
        ...xy(B),
        ...xy(B.map((v, q) => v + (C[q] - A[q]) / 6)),
        ...xy(C.map((v, q) => v - (D[q] - B[q]) / 6)),
        ...xy(C),
      ]
      segments.push([z, hex, ...coords])
    }
  }
  if (!segments.length) throw Error('No continuous protein backbone found. Select adjacent residues.')
  return {
    width: Math.min(12, Math.max(1, Math.min(8, Math.max(2.6, 2.1 * scale)) * thickness)),
    segments: segments.sort((a, b) => a[0] - b[0]).map((s) => s.slice(1)),
  }
}

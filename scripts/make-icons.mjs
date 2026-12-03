// Génère les icônes PNG de l'app (sans dépendance) : node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'

const BG = [11, 15, 20]
const FG = [52, 211, 153]

// Rectangles du logo dans un repère 64x64 (même dessin que favicon.svg)
const RECTS = [
  [10, 22, 7, 20], [47, 22, 7, 20], [17, 27, 5, 10], [42, 27, 5, 10], [22, 30, 20, 4],
]

function crcTable() {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
}
const TABLE = crcTable()
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}

function makePng(size, contentScale) {
  const raw = Buffer.alloc((size * 3 + 1) * size)
  const off = (size - size * contentScale) / 2
  const unit = (size * contentScale) / 64
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const u = (x - off) / unit, v = (y - off) / unit
      const inside = RECTS.some(([rx, ry, rw, rh]) => u >= rx && u < rx + rw && v >= ry && v < ry + rh)
      const c = inside ? FG : BG
      const i = y * (size * 3 + 1) + 1 + x * 3
      raw[i] = c[0]; raw[i + 1] = c[1]; raw[i + 2] = c[2]
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ])
}

mkdirSync('public/icons', { recursive: true })
writeFileSync('public/icons/icon-192.png', makePng(192, 1))
writeFileSync('public/icons/icon-512.png', makePng(512, 1))
writeFileSync('public/icons/icon-maskable-512.png', makePng(512, 0.7))
console.log('Icônes générées dans public/icons')

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const WHITE_MODEL_VIEW_IDS = ['side', 'front', 'top', 'iso', 'detail'];

const ZIGZAG = [
  0, 1, 8, 16, 9, 2, 3, 10,
  17, 24, 32, 25, 18, 11, 4, 5,
  12, 19, 26, 33, 40, 48, 41, 34,
  27, 20, 13, 6, 7, 14, 21, 28,
  35, 42, 49, 56, 57, 50, 43, 36,
  29, 22, 15, 23, 30, 37, 44, 51,
  58, 59, 52, 45, 38, 31, 39, 46,
  53, 60, 61, 54, 47, 55, 62, 63,
];

const IDCT_COS = (() => {
  const table = new Float64Array(64);
  for (let u = 0; u < 8; u += 1) {
    const cu = u === 0 ? Math.SQRT1_2 : 1;
    for (let x = 0; x < 8; x += 1) {
      table[u * 8 + x] = 0.5 * cu * Math.cos(((2 * x + 1) * u * Math.PI) / 16);
    }
  }
  return table;
})();

function clampByte(v) {
  if (v <= 0) return 0;
  if (v >= 255) return 255;
  return v | 0;
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(buf) {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i += 1) {
    if (buf[i] !== sig[i]) throw new Error('Invalid PNG signature.');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let plte = null;
  let trns = null;
  const idatChunks = [];

  while (offset + 12 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd + 4 > buf.length) break;

    if (type === 'IHDR') {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      bitDepth = buf[dataStart + 8];
      colorType = buf[dataStart + 9];
      const compression = buf[dataStart + 10];
      const filter = buf[dataStart + 11];
      interlace = buf[dataStart + 12];
      if (compression !== 0 || filter !== 0) {
        throw new Error('Unsupported PNG compression or filter method.');
      }
      if (interlace !== 0) {
        throw new Error('Interlaced Adam7 PNG is not supported; re-save as standard non-interlaced PNG.');
      }
      if (bitDepth !== 8 && bitDepth !== 16 && !(colorType === 3 && (bitDepth === 1 || bitDepth === 2 || bitDepth === 4 || bitDepth === 8))) {
        if (!(colorType === 0 && (bitDepth === 1 || bitDepth === 2 || bitDepth === 4 || bitDepth === 8 || bitDepth === 16))) {
          throw new Error(`Unsupported PNG bitDepth=${bitDepth} colorType=${colorType}.`);
        }
      }
    } else if (type === 'PLTE') {
      plte = buf.subarray(dataStart, dataEnd);
    } else if (type === 'tRNS') {
      trns = buf.subarray(dataStart, dataEnd);
    } else if (type === 'IDAT') {
      idatChunks.push(buf.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }

    offset = dataEnd + 4;
  }

  if (!width || !height || idatChunks.length === 0) {
    throw new Error('Incomplete PNG stream.');
  }

  const channelMap = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const channels = channelMap[colorType];
  if (!channels) throw new Error(`Unsupported PNG colorType: ${colorType}`);

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const rowBits = width * channels * bitDepth;
  const stride = Math.ceil(rowBits / 8);
  const bpp = Math.max(1, Math.floor((channels * bitDepth) / 8));
  const expectedMin = (stride + 1) * height;
  if (raw.length < expectedMin) {
    throw new Error('Truncated PNG pixel payload.');
  }

  const unfiltered = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const srcRow = y * (stride + 1);
    const filterType = raw[srcRow];
    const dstRow = y * stride;
    const prevRow = (y - 1) * stride;

    for (let x = 0; x < stride; x += 1) {
      const val = raw[srcRow + 1 + x];
      const a = x >= bpp ? unfiltered[dstRow + x - bpp] : 0;
      const b = y > 0 ? unfiltered[prevRow + x] : 0;
      const c = y > 0 && x >= bpp ? unfiltered[prevRow + x - bpp] : 0;
      let recon = val;
      if (filterType === 1) recon = (val + a) & 0xff;
      else if (filterType === 2) recon = (val + b) & 0xff;
      else if (filterType === 3) recon = (val + ((a + b) >> 1)) & 0xff;
      else if (filterType === 4) recon = (val + paethPredictor(a, b, c)) & 0xff;
      else if (filterType !== 0) {
        throw new Error(`Unsupported PNG scanline filter type: ${filterType}`);
      }
      unfiltered[dstRow + x] = recon;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  const bytesPerSample = bitDepth === 16 ? 2 : 1;

  for (let y = 0; y < height; y += 1) {
    const rowOff = y * stride;
    for (let x = 0; x < width; x += 1) {
      const outOff = (y * width + x) * 4;
      if (bitDepth < 8) {
        const samplesPerByte = 8 / bitDepth;
        const byteVal = unfiltered[rowOff + Math.floor(x / samplesPerByte)];
        const shift = 8 - bitDepth * (1 + (x % samplesPerByte));
        const mask = (1 << bitDepth) - 1;
        const sample = (byteVal >> shift) & mask;
        if (colorType === 3) {
          const pOff = sample * 3;
          rgba[outOff] = plte && pOff + 2 < plte.length ? plte[pOff] : 0;
          rgba[outOff + 1] = plte && pOff + 2 < plte.length ? plte[pOff + 1] : 0;
          rgba[outOff + 2] = plte && pOff + 2 < plte.length ? plte[pOff + 2] : 0;
          rgba[outOff + 3] = trns && sample < trns.length ? trns[sample] : 255;
        } else {
          const gray = Math.round((sample * 255) / mask);
          rgba[outOff] = gray;
          rgba[outOff + 1] = gray;
          rgba[outOff + 2] = gray;
          rgba[outOff + 3] = 255;
        }
        continue;
      }

      const pxOff = rowOff + x * channels * bytesPerSample;
      if (colorType === 0) {
        const g = unfiltered[pxOff];
        rgba[outOff] = g;
        rgba[outOff + 1] = g;
        rgba[outOff + 2] = g;
        rgba[outOff + 3] = 255;
      } else if (colorType === 2) {
        rgba[outOff] = unfiltered[pxOff];
        rgba[outOff + 1] = unfiltered[pxOff + bytesPerSample];
        rgba[outOff + 2] = unfiltered[pxOff + 2 * bytesPerSample];
        rgba[outOff + 3] = 255;
      } else if (colorType === 3) {
        const idx = unfiltered[pxOff];
        const pOff = idx * 3;
        rgba[outOff] = plte && pOff + 2 < plte.length ? plte[pOff] : 0;
        rgba[outOff + 1] = plte && pOff + 2 < plte.length ? plte[pOff + 1] : 0;
        rgba[outOff + 2] = plte && pOff + 2 < plte.length ? plte[pOff + 2] : 0;
        rgba[outOff + 3] = trns && idx < trns.length ? trns[idx] : 255;
      } else if (colorType === 4) {
        const g = unfiltered[pxOff];
        rgba[outOff] = g;
        rgba[outOff + 1] = g;
        rgba[outOff + 2] = g;
        rgba[outOff + 3] = unfiltered[pxOff + bytesPerSample];
      } else if (colorType === 6) {
        rgba[outOff] = unfiltered[pxOff];
        rgba[outOff + 1] = unfiltered[pxOff + bytesPerSample];
        rgba[outOff + 2] = unfiltered[pxOff + 2 * bytesPerSample];
        rgba[outOff + 3] = unfiltered[pxOff + 3 * bytesPerSample];
      }
    }
  }

  return { width, height, rgba, format: 'png' };
}

function buildHuffmanTable(counts, symbols) {
  const maxCode = new Int32Array(17);
  const minCode = new Int32Array(17);
  const valPtr = new Int32Array(17);

  let code = 0;
  let symIdx = 0;
  for (let len = 1; len <= 16; len += 1) {
    const count = counts[len];
    if (count === 0) {
      maxCode[len] = -1;
    } else {
      valPtr[len] = symIdx;
      minCode[len] = code;
      symIdx += count;
      code += count;
      maxCode[len] = code - 1;
    }
    code <<= 1;
  }

  return { maxCode, minCode, valPtr, symbols };
}

function idct8x8(block, outPixels) {
  const tmp = new Float64Array(64);
  for (let y = 0; y < 8; y += 1) {
    const rowOff = y * 8;
    for (let x = 0; x < 8; x += 1) {
      let sum = 0;
      for (let u = 0; u < 8; u += 1) {
        const coef = block[rowOff + u];
        if (coef !== 0) {
          sum += coef * IDCT_COS[u * 8 + x];
        }
      }
      tmp[rowOff + x] = sum;
    }
  }

  for (let x = 0; x < 8; x += 1) {
    for (let y = 0; y < 8; y += 1) {
      let sum = 0;
      for (let v = 0; v < 8; v += 1) {
        sum += tmp[v * 8 + x] * IDCT_COS[v * 8 + y];
      }
      outPixels[y * 8 + x] = clampByte(Math.round(sum + 128));
    }
  }
}

function decodeJpeg(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    throw new Error('Invalid JPEG SOI header.');
  }

  let offset = 2;
  const quantTables = {};
  const huffTables = { dc: {}, ac: {} };
  let restartInterval = 0;
  let frame = null;

  while (offset + 1 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (offset < buf.length && buf[offset] === 0xff) offset += 1;
    if (offset >= buf.length) break;

    const marker = buf[offset++];
    if (marker === 0xd9) break;
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) continue;

    if (offset + 2 > buf.length) break;
    const segLen = buf.readUInt16BE(offset);
    const segStart = offset + 2;
    const segEnd = offset + segLen;
    if (segEnd > buf.length) break;

    if (marker === 0xdb) {
      let p = segStart;
      while (p < segEnd) {
        const info = buf[p++];
        const precision = info >> 4;
        const tableId = info & 0x0f;
        const table = new Int32Array(64);
        for (let i = 0; i < 64; i += 1) {
          if (precision === 0) {
            table[i] = buf[p++];
          } else {
            table[i] = buf.readUInt16BE(p);
            p += 2;
          }
        }
        quantTables[tableId] = table;
      }
    } else if (marker === 0xc4) {
      let p = segStart;
      while (p < segEnd) {
        const info = buf[p++];
        const cls = info >> 4;
        const tableId = info & 0x0f;
        const counts = new Uint8Array(17);
        let total = 0;
        for (let len = 1; len <= 16; len += 1) {
          counts[len] = buf[p++];
          total += counts[len];
        }
        const symbols = buf.subarray(p, p + total);
        p += total;
        const tbl = buildHuffmanTable(counts, symbols);
        if (cls === 0) huffTables.dc[tableId] = tbl;
        else huffTables.ac[tableId] = tbl;
      }
    } else if (marker === 0xdd) {
      restartInterval = buf.readUInt16BE(segStart);
    } else if (marker === 0xc2) {
      throw new Error('Progressive JPEG (SOF2) is not supported; re-save as Baseline JPEG or PNG.');
    } else if (marker === 0xc0 || marker === 0xc1) {
      const precision = buf[segStart];
      if (precision !== 8) throw new Error(`Unsupported JPEG bit precision: ${precision}`);
      const height = buf.readUInt16BE(segStart + 1);
      const width = buf.readUInt16BE(segStart + 3);
      const numComps = buf[segStart + 5];
      if (numComps !== 1 && numComps !== 3) {
        throw new Error(`Unsupported JPEG component count: ${numComps}`);
      }
      const comps = [];
      let maxH = 1;
      let maxV = 1;
      for (let i = 0; i < numComps; i += 1) {
        const base = segStart + 6 + i * 3;
        const id = buf[base];
        const hv = buf[base + 1];
        const h = hv >> 4;
        const v = hv & 0x0f;
        const quantId = buf[base + 2];
        if (h > maxH) maxH = h;
        if (v > maxV) maxV = v;
        comps.push({ id, h, v, quantId, pred: 0, dcTable: 0, acTable: 0 });
      }
      frame = { width, height, maxH, maxV, comps };
    } else if (marker === 0xda) {
      if (!frame) throw new Error('JPEG SOS marker appeared before SOF.');
      const scanCompsCount = buf[segStart];
      const scanComps = [];
      for (let i = 0; i < scanCompsCount; i += 1) {
        const cid = buf[segStart + 1 + i * 2];
        const tbl = buf[segStart + 2 + i * 2];
        const comp = frame.comps.find((c) => c.id === cid);
        if (!comp) throw new Error(`Unknown JPEG component id in SOS: ${cid}`);
        comp.dcTable = tbl >> 4;
        comp.acTable = tbl & 0x0f;
        scanComps.push(comp);
      }

      let pos = segEnd;
      let bitBuf = 0;
      let bitCount = 0;
      let hitMarker = 0;

      const nextByte = () => {
        if (hitMarker) return 0;
        if (pos >= buf.length) return 0;
        const b = buf[pos++];
        if (b === 0xff) {
          if (pos >= buf.length) return 0;
          const next = buf[pos++];
          if (next === 0x00) return 0xff;
          hitMarker = next;
          return 0;
        }
        return b;
      };

      const readBits = (n) => {
        while (bitCount < n) {
          bitBuf = (bitBuf << 8) | nextByte();
          bitCount += 8;
        }
        bitCount -= n;
        return (bitBuf >> bitCount) & ((1 << n) - 1);
      };

      const readSigned = (bits) => {
        if (bits === 0) return 0;
        let val = readBits(bits);
        if (val < (1 << (bits - 1))) {
          val -= (1 << bits) - 1;
        }
        return val;
      };

      const decodeHuff = (tbl) => {
        let code = 0;
        for (let len = 1; len <= 16; len += 1) {
          code = (code << 1) | readBits(1);
          if (tbl.maxCode[len] >= 0 && code <= tbl.maxCode[len]) {
            const idx = tbl.valPtr[len] + (code - tbl.minCode[len]);
            return tbl.symbols[idx];
          }
        }
        throw new Error('Corrupted JPEG Huffman code.');
      };

      const handleRestart = () => {
        bitBuf = 0;
        bitCount = 0;
        if (hitMarker >= 0xd0 && hitMarker <= 0xd7) {
          hitMarker = 0;
        } else {
          while (pos < buf.length && buf[pos] !== 0xff) pos += 1;
          while (pos + 1 < buf.length && buf[pos] === 0xff && buf[pos + 1] === 0xff) pos += 1;
          if (pos + 1 < buf.length && buf[pos] === 0xff && buf[pos + 1] >= 0xd0 && buf[pos + 1] <= 0xd7) {
            pos += 2;
          }
        }
        for (const c of scanComps) c.pred = 0;
      };

      const { width, height, maxH, maxV, comps } = frame;
      const mcuW = maxH * 8;
      const mcuH = maxV * 8;
      const mcuCols = Math.ceil(width / mcuW);
      const mcuRows = Math.ceil(height / mcuH);
      const rgba = new Uint8Array(width * height * 4);
      const dct = new Float64Array(64);
      const mcuPlanes = comps.map((c) => new Uint8Array(c.h * 8 * c.v * 8));
      const blockPixels = new Uint8Array(64);

      let mcuIdx = 0;
      for (let my = 0; my < mcuRows; my += 1) {
        for (let mx = 0; mx < mcuCols; mx += 1) {
          if (restartInterval > 0 && mcuIdx > 0 && mcuIdx % restartInterval === 0) {
            handleRestart();
          }
          mcuIdx += 1;

          for (let ci = 0; ci < scanComps.length; ci += 1) {
            const c = scanComps[ci];
            const compSlot = comps.indexOf(c);
            const plane = mcuPlanes[compSlot];
            const planeW = c.h * 8;
            const qt = quantTables[c.quantId];
            const dcTbl = huffTables.dc[c.dcTable];
            const acTbl = huffTables.ac[c.acTable];
            if (!qt || !dcTbl || !acTbl) {
              throw new Error('Missing JPEG quantization or Huffman table.');
            }

            for (let bv = 0; bv < c.v; bv += 1) {
              for (let bh = 0; bh < c.h; bh += 1) {
                dct.fill(0);
                const dcSize = decodeHuff(dcTbl);
                const dcDiff = readSigned(dcSize);
                c.pred += dcDiff;
                dct[0] = c.pred * qt[0];

                let k = 1;
                while (k < 64) {
                  const rs = decodeHuff(acTbl);
                  if (rs === 0x00) break;
                  if (rs === 0xf0) {
                    k += 16;
                    continue;
                  }
                  const run = rs >> 4;
                  const size = rs & 0x0f;
                  k += run;
                  if (k >= 64) break;
                  const val = readSigned(size);
                  dct[ZIGZAG[k]] = val * qt[k];
                  k += 1;
                }

                idct8x8(dct, blockPixels);
                const baseX = bh * 8;
                const baseY = bv * 8;
                for (let py = 0; py < 8; py += 1) {
                  const dstOff = (baseY + py) * planeW + baseX;
                  const srcOff = py * 8;
                  for (let px = 0; px < 8; px += 1) {
                    plane[dstOff + px] = blockPixels[srcOff + px];
                  }
                }
              }
            }
          }

          const xStart = mx * mcuW;
          const yStart = my * mcuH;
          const xLimit = Math.min(mcuW, width - xStart);
          const yLimit = Math.min(mcuH, height - yStart);

          if (comps.length === 1) {
            const p0 = mcuPlanes[0];
            for (let ly = 0; ly < yLimit; ly += 1) {
              const rowImg = (yStart + ly) * width + xStart;
              const rowPlane = ly * mcuW;
              for (let lx = 0; lx < xLimit; lx += 1) {
                const yVal = p0[rowPlane + lx];
                const outOff = (rowImg + lx) * 4;
                rgba[outOff] = yVal;
                rgba[outOff + 1] = yVal;
                rgba[outOff + 2] = yVal;
                rgba[outOff + 3] = 255;
              }
            }
          } else {
            const pY = mcuPlanes[0];
            const pCb = mcuPlanes[1];
            const pCr = mcuPlanes[2];
            const yW = comps[0].h * 8;
            const cbW = comps[1].h * 8;
            const crW = comps[2].h * 8;

            for (let ly = 0; ly < yLimit; ly += 1) {
              const rowImg = (yStart + ly) * width + xStart;
              const yRow = Math.floor((ly * comps[0].v) / maxV) * yW;
              const cbRow = Math.floor((ly * comps[1].v) / maxV) * cbW;
              const crRow = Math.floor((ly * comps[2].v) / maxV) * crW;

              for (let lx = 0; lx < xLimit; lx += 1) {
                const yVal = pY[yRow + Math.floor((lx * comps[0].h) / maxH)];
                const cb = pCb[cbRow + Math.floor((lx * comps[1].h) / maxH)] - 128;
                const cr = pCr[crRow + Math.floor((lx * comps[2].h) / maxH)] - 128;

                const r = clampByte(Math.round(yVal + 1.402 * cr));
                const g = clampByte(Math.round(yVal - 0.344136 * cb - 0.714136 * cr));
                const b = clampByte(Math.round(yVal + 1.772 * cb));
                const outOff = (rowImg + lx) * 4;
                rgba[outOff] = r;
                rgba[outOff + 1] = g;
                rgba[outOff + 2] = b;
                rgba[outOff + 3] = 255;
              }
            }
          }
        }
      }

      return { width, height, rgba, format: 'jpeg' };
    }

    offset = segEnd;
  }

  throw new Error('JPEG image missing SOS scan data.');
}

function decodeBmp(buf) {
  if (buf.length < 54 || buf[0] !== 0x42 || buf[1] !== 0x4d) {
    throw new Error('Invalid BMP signature.');
  }
  const pixelOffset = buf.readUInt32LE(10);
  const width = buf.readInt32LE(18);
  const rawHeight = buf.readInt32LE(22);
  const height = Math.abs(rawHeight);
  const bpp = buf.readUInt16LE(28);
  const compression = buf.readUInt32LE(30);
  if (compression !== 0 || (bpp !== 24 && bpp !== 32)) {
    throw new Error(`Unsupported BMP format (bpp=${bpp}, compression=${compression}).`);
  }

  const bytesPerPx = bpp / 8;
  const rowStride = Math.floor((bpp * width + 31) / 32) * 4;
  const rgba = new Uint8Array(width * height * 4);
  const topDown = rawHeight < 0;

  for (let y = 0; y < height; y += 1) {
    const srcY = topDown ? y : height - 1 - y;
    const rowOff = pixelOffset + srcY * rowStride;
    for (let x = 0; x < width; x += 1) {
      const px = rowOff + x * bytesPerPx;
      const outOff = (y * width + x) * 4;
      rgba[outOff] = buf[px + 2];
      rgba[outOff + 1] = buf[px + 1];
      rgba[outOff + 2] = buf[px];
      rgba[outOff + 3] = bpp === 32 ? buf[px + 3] : 255;
    }
  }

  return { width, height, rgba, format: 'bmp' };
}

function decodeImage(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return decodePng(buf);
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8) {
    return decodeJpeg(buf);
  }
  if (buf.length >= 2 && buf[0] === 0x42 && buf[1] === 0x4d) {
    return decodeBmp(buf);
  }
  throw new Error(`Unsupported image format for pixel calibration: ${filePath} (supported: PNG, Baseline JPEG, BMP)`);
}

function measureImageBounds(filePath, delta = 16) {
  const { width, height, rgba, format } = decodeImage(filePath);
  const patchSize = Math.max(1, Math.min(8, Math.floor(width / 4), Math.floor(height / 4)));
  const rList = [];
  const gList = [];
  const bList = [];

  const corners = [
    [0, 0],
    [width - patchSize, 0],
    [0, height - patchSize],
    [width - patchSize, height - patchSize],
  ];

  for (const [sx, sy] of corners) {
    for (let py = 0; py < patchSize; py += 1) {
      const rowOff = (sy + py) * width;
      for (let px = 0; px < patchSize; px += 1) {
        const off = (rowOff + sx + px) * 4;
        rList.push(rgba[off]);
        gList.push(rgba[off + 1]);
        bList.push(rgba[off + 2]);
      }
    }
  }

  rList.sort((a, b) => a - b);
  gList.sort((a, b) => a - b);
  bList.sort((a, b) => a - b);
  const mid = Math.floor(rList.length / 2);
  const bgR = rList[mid];
  const bgG = gList[mid];
  const bgB = bList[mid];

  const colCounts = new Int32Array(width);
  const rowCounts = new Int32Array(height);
  const margin = 2;

  for (let y = margin; y < height - margin; y += 1) {
    const rowOff = y * width;
    for (let x = margin; x < width - margin; x += 1) {
      const off = (rowOff + x) * 4;
      const a = rgba[off + 3];
      if (a < 16) continue;
      const dr = Math.abs(rgba[off] - bgR);
      const dg = Math.abs(rgba[off + 1] - bgG);
      const db = Math.abs(rgba[off + 2] - bgB);
      if (Math.max(dr, dg, db) > delta) {
        colCounts[x] += 1;
        rowCounts[y] += 1;
      }
    }
  }

  const minPxPerLine = 3;
  let minX = -1;
  let maxX = -1;
  let minY = -1;
  let maxY = -1;

  for (let x = margin; x < width - margin; x += 1) {
    if (colCounts[x] >= minPxPerLine) {
      if (minX === -1) minX = x;
      maxX = x;
    }
  }
  for (let y = margin; y < height - margin; y += 1) {
    if (rowCounts[y] >= minPxPerLine) {
      if (minY === -1) minY = y;
      maxY = y;
    }
  }

  if (minX === -1 || minY === -1) {
    return {
      file: path.resolve(filePath),
      format,
      width,
      height,
      backgroundRgb: [bgR, bgG, bgB],
      found: false,
      bounds: null,
    };
  }

  return {
    file: path.resolve(filePath),
    format,
    width,
    height,
    backgroundRgb: [bgR, bgG, bgB],
    found: true,
    pixelBox: { minX, maxX, minY, maxY },
    bounds: {
      left: Math.round((minX / width) * 1000) / 10,
      right: Math.round(((maxX + 1) / width) * 1000) / 10,
      top: Math.round((minY / height) * 1000) / 10,
      bottom: Math.round(((maxY + 1) / height) * 1000) / 10,
    },
  };
}

function resolveViewImagePath(view, specDir, imagesDir) {
  const rawSrc = String((view && view.src) || '').trim();
  if (rawSrc) {
    const candidateFromSpec = path.resolve(specDir, rawSrc);
    if (fs.existsSync(candidateFromSpec)) return candidateFromSpec;
    if (imagesDir) {
      const candidateFromDir = path.resolve(imagesDir, path.basename(rawSrc));
      if (fs.existsSync(candidateFromDir)) return candidateFromDir;
    }
  }
  return '';
}

function calibrateProjectSpec(specPath, opts = {}) {
  const resolvedSpec = path.resolve(specPath);
  const specDir = path.dirname(resolvedSpec);
  const delta = typeof opts.delta === 'number' ? opts.delta : 16;
  const includeDetail = Boolean(opts.includeDetail);
  const write = Boolean(opts.write);
  const project = JSON.parse(fs.readFileSync(resolvedSpec, 'utf8'));

  if (!project || typeof project !== 'object' || !project.views) {
    throw new Error(`Invalid project spec JSON: ${resolvedSpec}`);
  }

  const targetViews = includeDetail
    ? WHITE_MODEL_VIEW_IDS
    : WHITE_MODEL_VIEW_IDS.filter((id) => id !== 'detail');

  const summary = {};
  for (const id of targetViews) {
    const v = project.views[id];
    if (!v) continue;
    const imgPath = resolveViewImagePath(v, specDir, opts.imagesDir);
    if (!imgPath) {
      summary[id] = { skipped: true, reason: 'image file not resolved' };
      continue;
    }
    const measured = measureImageBounds(imgPath, delta);
    if (!measured.found || !measured.bounds) {
      throw new Error(`Could not detect foreground object bounds in view "${id}" (${imgPath}).`);
    }
    v.bounds = measured.bounds;
    const spanX = v.bounds.right - v.bounds.left;
    const spanY = v.bounds.bottom - v.bounds.top;
    if (typeof v.deviceSpanXMm === 'number' && spanX > 0) {
      v.frameWidthMm = Math.round(v.deviceSpanXMm / (spanX / 100));
    }
    if (typeof v.deviceSpanYMm === 'number' && spanY > 0) {
      v.frameHeightMm = Math.round(v.deviceSpanYMm / (spanY / 100));
    }
    summary[id] = {
      file: measured.file,
      bounds: v.bounds,
      frameWidthMm: v.frameWidthMm,
      frameHeightMm: v.frameHeightMm,
    };
  }

  if (write) {
    fs.writeFileSync(resolvedSpec, `${JSON.stringify(project, null, 2)}\n`, 'utf8');
  }

  return { spec: resolvedSpec, wrote: write, views: summary };
}

function parseCliArgs(argv) {
  const opts = {
    spec: '',
    imagesDir: '',
    delta: 16,
    write: false,
    includeDetail: false,
    files: [],
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--spec' && i + 1 < argv.length) opts.spec = argv[++i];
    else if (a === '--images-dir' && i + 1 < argv.length) opts.imagesDir = argv[++i];
    else if (a === '--delta' && i + 1 < argv.length) opts.delta = Number(argv[++i]);
    else if (a.startsWith('--delta=')) opts.delta = Number(a.slice('--delta='.length));
    else if (a === '--write') opts.write = true;
    else if (a === '--include-detail') opts.includeDetail = true;
    else if (a === '-h' || a === '--help') {
      console.error(
        'Usage:\n' +
          '  node scripts/measure_bounds.js <img1> [img2...] [--delta 16]\n' +
          '  node scripts/measure_bounds.js --spec <project.json> [--images-dir <dir>] [--delta 16] [--include-detail] [--write]'
      );
      process.exit(0);
    } else {
      opts.files.push(path.resolve(a));
    }
  }
  if (!Number.isFinite(opts.delta) || opts.delta < 1 || opts.delta > 128) {
    throw new Error(`Invalid --delta value: ${opts.delta}`);
  }
  return opts;
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0) {
    parseCliArgs(['--help']);
  }
  const opts = parseCliArgs(argv);
  if (opts.spec) {
    const res = calibrateProjectSpec(opts.spec, opts);
    process.stdout.write(`${JSON.stringify(res, null, 2)}\n`);
    return;
  }
  if (opts.files.length === 0) {
    throw new Error('Provide one or more image files, or --spec <project.json>.');
  }
  for (const f of opts.files) {
    if (!fs.existsSync(f)) throw new Error(`Image file not found: ${f}`);
  }
  const results = opts.files.map((f) => measureImageBounds(f, opts.delta));
  process.stdout.write(`${JSON.stringify(results, null, 2)}\n`);
}

if (require.main === module) {
  main();
}

module.exports = {
  decodeImage,
  measureImageBounds,
  calibrateProjectSpec,
};

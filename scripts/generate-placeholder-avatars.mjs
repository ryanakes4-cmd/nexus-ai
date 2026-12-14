/**
 * Placeholder resident avatars: a violet crystal, a cyan sphere, and a copper cube.
 * Run with `node scripts/generate-placeholder-avatars.mjs`.
 * Phase 2 replaces these .glb files with VRM avatars; the viewer already branches on format.
 */
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "avatars");

function faceNormal(a, b, c) {
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = c[0] - a[0];
  const vy = c[1] - a[1];
  const vz = c[2] - a[2];
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

function trianglesFromIndexed(vertices, faces) {
  const center = vertices
    .reduce((acc, vertex) => [acc[0] + vertex[0], acc[1] + vertex[1], acc[2] + vertex[2]], [0, 0, 0])
    .map((value) => value / vertices.length);

  const triangles = [];
  for (const face of faces) {
    let [i, j, k] = face;
    let normal = faceNormal(vertices[i], vertices[j], vertices[k]);
    const mid = [
      (vertices[i][0] + vertices[j][0] + vertices[k][0]) / 3,
      (vertices[i][1] + vertices[j][1] + vertices[k][1]) / 3,
      (vertices[i][2] + vertices[j][2] + vertices[k][2]) / 3,
    ];
    const outward = [mid[0] - center[0], mid[1] - center[1], mid[2] - center[2]];
    if (normal[0] * outward[0] + normal[1] * outward[1] + normal[2] * outward[2] < 0) {
      [j, k] = [k, j];
      normal = faceNormal(vertices[i], vertices[j], vertices[k]);
    }
    triangles.push({
      verts: [vertices[i], vertices[j], vertices[k]],
      normal,
    });
  }
  return triangles;
}

function flatMesh(triangles) {
  const vertices = [];
  const normals = [];
  const indices = [];
  for (const triangle of triangles) {
    const base = vertices.length;
    for (const vertex of triangle.verts) {
      vertices.push(vertex);
      normals.push(triangle.normal);
    }
    indices.push(base, base + 1, base + 2);
  }
  return { vertices, normals, indices };
}

function octahedron() {
  const vertices = [
    [0, 1.25, 0],
    [0.78, 0, 0],
    [0, 0, 0.78],
    [-0.78, 0, 0],
    [0, 0, -0.78],
    [0, -1.25, 0],
  ];
  const faces = [
    [0, 1, 2],
    [0, 2, 3],
    [0, 3, 4],
    [0, 4, 1],
    [5, 2, 1],
    [5, 3, 2],
    [5, 4, 3],
    [5, 1, 4],
  ];
  return flatMesh(trianglesFromIndexed(vertices, faces));
}

function normalize(vertex) {
  const len = Math.hypot(vertex[0], vertex[1], vertex[2]) || 1;
  return [vertex[0] / len, vertex[1] / len, vertex[2] / len];
}

function icosphere(radius) {
  const t = (1 + Math.sqrt(5)) / 2;
  let vertices = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ].map(normalize);
  let faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  for (let subdivision = 0; subdivision < 2; subdivision += 1) {
    const cache = new Map();
    const next = [];
    const midpoint = (a, b) => {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      const cached = cache.get(key);
      if (cached !== undefined) return cached;
      const mid = normalize([
        (vertices[a][0] + vertices[b][0]) / 2,
        (vertices[a][1] + vertices[b][1]) / 2,
        (vertices[a][2] + vertices[b][2]) / 2,
      ]);
      const index = vertices.length;
      vertices.push(mid);
      cache.set(key, index);
      return index;
    };
    for (const [a, b, c] of faces) {
      const ab = midpoint(a, b);
      const bc = midpoint(b, c);
      const ca = midpoint(c, a);
      next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = next;
  }

  return {
    vertices: vertices.map((vertex) => vertex.map((value) => value * radius)),
    normals: vertices.map((vertex) => [...vertex]),
    indices: faces.flat(),
  };
}

function cube(size) {
  const s = size / 2;
  const vertices = [
    [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
    [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s],
  ];
  const faces = [
    [4, 6, 5], [4, 7, 6],
    [1, 2, 0], [2, 3, 0],
    [0, 4, 1], [1, 4, 5],
    [1, 5, 2], [2, 5, 6],
    [2, 6, 3], [3, 6, 7],
    [3, 7, 0], [0, 7, 4],
  ];
  return flatMesh(trianglesFromIndexed(vertices, faces));
}

function srgbToLinear(hex) {
  const value = parseInt(hex.slice(1), 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return [...channels, 1];
}

function pad4(buffer, fill = 0) {
  const extra = (4 - (buffer.length % 4)) % 4;
  if (extra === 0) return buffer;
  return Buffer.concat([buffer, Buffer.alloc(extra, fill)]);
}

function buildGlb(mesh, color, name) {
  const positionBuffer = Buffer.alloc(mesh.vertices.length * 12);
  const normalBuffer = Buffer.alloc(mesh.normals.length * 12);
  const indexBuffer = Buffer.alloc(mesh.indices.length * 2);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];

  mesh.vertices.forEach((vertex, index) => {
    vertex.forEach((component, axis) => {
      positionBuffer.writeFloatLE(component, (index * 3 + axis) * 4);
    });
  });
  for (let index = 0; index < mesh.vertices.length; index += 1) {
    for (let axis = 0; axis < 3; axis += 1) {
      const component = positionBuffer.readFloatLE((index * 3 + axis) * 4);
      min[axis] = Math.min(min[axis], component);
      max[axis] = Math.max(max[axis], component);
    }
  }
  const highestIndex = mesh.indices.reduce((peak, index) => Math.max(peak, index), 0);
  if (highestIndex >= mesh.vertices.length) {
    throw new Error(`${name}: index ${highestIndex} is outside ${mesh.vertices.length} vertices`);
  }
  mesh.normals.forEach((normal, index) => {
    normal.forEach((component, axis) => {
      normalBuffer.writeFloatLE(component, (index * 3 + axis) * 4);
    });
  });
  mesh.indices.forEach((index, offset) => {
    indexBuffer.writeUInt16LE(index, offset * 2);
  });

  const bin = pad4(Buffer.concat([positionBuffer, normalBuffer, indexBuffer]));
  const normalOffset = positionBuffer.length;
  const indexOffset = normalOffset + normalBuffer.length;
  const linear = srgbToLinear(color);

  const json = {
    asset: { version: "2.0", generator: "nexus-placeholder-avatars" },
    scene: 0,
    scenes: [{ name, nodes: [0] }],
    nodes: [{ name, mesh: 0 }],
    meshes: [{
      name,
      primitives: [{
        attributes: { POSITION: 0, NORMAL: 1 },
        indices: 2,
        material: 0,
      }],
    }],
    materials: [{
      name: `${name}Material`,
      doubleSided: true,
      pbrMetallicRoughness: {
        baseColorFactor: linear,
        metallicFactor: 0.72,
        roughnessFactor: 0.22,
      },
      emissiveFactor: linear.slice(0, 3).map((channel) => channel * 0.35),
    }],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: mesh.vertices.length,
        type: "VEC3",
        min,
        max,
      },
      {
        bufferView: 1,
        componentType: 5126,
        count: mesh.normals.length,
        type: "VEC3",
      },
      {
        bufferView: 2,
        componentType: 5123,
        count: mesh.indices.length,
        type: "SCALAR",
      },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: positionBuffer.length, target: 34962 },
      { buffer: 0, byteOffset: normalOffset, byteLength: normalBuffer.length, target: 34962 },
      { buffer: 0, byteOffset: indexOffset, byteLength: indexBuffer.length, target: 34963 },
    ],
    buffers: [{ byteLength: bin.length }],
  };

  const jsonChunk = pad4(Buffer.from(JSON.stringify(json)), 0x20);
  const total = 12 + 8 + jsonChunk.length + 8 + bin.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(total, 8);
  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonChunk.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);
  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(bin.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, jsonHeader, jsonChunk, binHeader, bin]);
}

function assertGlb(bytes, label) {
  const magic = bytes.readUInt32LE(0);
  if (magic !== 0x46546c67) throw new Error(`${label}: bad glTF magic`);
  if (bytes.readUInt32LE(4) !== 2) throw new Error(`${label}: expected glTF 2`);
  if (bytes.readUInt32LE(8) !== bytes.length) throw new Error(`${label}: length mismatch`);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString("utf8"));
  const binLength = bytes.readUInt32LE(20 + jsonLength);
  if (json.buffers[0].byteLength !== binLength) throw new Error(`${label}: buffer length mismatch`);
  const position = json.accessors[0];
  if (position.min.some((value) => !Number.isFinite(value))) throw new Error(`${label}: bad bounds`);
  if (position.count < 4) throw new Error(`${label}: mesh is empty`);
}

mkdirSync(outDir, { recursive: true });

const avatars = [
  ["queen.glb", octahedron(), "#a78bfa", "Queen"],
  ["jamie.glb", icosphere(0.92), "#22d3ee", "Jamie"],
  ["chimera.glb", cube(1.35), "#fb923c", "Chimera"],
];

for (const [filename, mesh, color, name] of avatars) {
  const glb = buildGlb(mesh, color, name);
  assertGlb(glb, filename);
  const path = join(outDir, filename);
  writeFileSync(path, glb);
  assertGlb(readFileSync(path), filename);
  console.log(`${filename} ${glb.length} bytes, ${mesh.indices.length / 3} triangles`);
}

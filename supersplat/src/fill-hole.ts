import { Asset, GSplatData, GSplatResource, Vec3 } from 'playcanvas';

import { Scene } from './scene';
import { Splat } from './splat';
import { State } from './splat-state';

// Property names needed for each splat
const SPLAT_PROPS = [
    'x', 'y', 'z',
    'scale_0', 'scale_1', 'scale_2',
    'rot_0', 'rot_1', 'rot_2', 'rot_3',
    'f_dc_0', 'f_dc_1', 'f_dc_2',
    'opacity'
] as const;

// Collect SH rest coefficients that exist in the source data
const getSHRestNames = (splatData: GSplatData): string[] => {
    const names: string[] = [];
    for (let i = 0; i < 45; i++) {
        const name = `f_rest_${i}`;
        if (splatData.getProp(name)) {
            names.push(name);
        }
    }
    return names;
};

interface Plane {
    normal: Vec3;
    d: number;
}

// Simple seeded pseudo-random for reproducible jitter
const mulberry32 = (seed: number) => {
    return () => {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
};

/**
 * Find indices of non-selected, non-deleted splats within an expanded bounding box.
 */
const findBoundaryNeighbors = (
    splatData: GSplatData,
    selectedMin: Vec3,
    selectedMax: Vec3,
    expandFactor: number
): number[] => {
    const state = splatData.getProp('state') as Uint8Array;
    const px = splatData.getProp('x') as Float32Array;
    const py = splatData.getProp('y') as Float32Array;
    const pz = splatData.getProp('z') as Float32Array;

    const size = new Vec3().sub2(selectedMax, selectedMin);
    const expand = new Vec3(
        size.x * expandFactor,
        size.y * expandFactor,
        size.z * expandFactor
    );
    const minB = new Vec3().sub2(selectedMin, expand);
    const maxB = new Vec3().add2(selectedMax, expand);

    const neighbors: number[] = [];
    for (let i = 0; i < splatData.numSplats; i++) {
        if ((state[i] & (State.selected | State.deleted)) !== 0) continue;

        const x = px[i], y = py[i], z = pz[i];
        if (x >= minB.x && x <= maxB.x &&
            y >= minB.y && y <= maxB.y &&
            z >= minB.z && z <= maxB.z) {
            neighbors.push(i);
        }
    }

    return neighbors;
};

/**
 * Fit a plane to a set of 3D positions using PCA (smallest eigenvalue eigenvector = normal).
 */
const fitPlane = (positions: Float64Array, count: number): Plane => {
    if (count < 3) {
        let avgY = 0;
        for (let i = 0; i < count; i++) avgY += positions[i * 3 + 1];
        avgY /= Math.max(count, 1);
        return { normal: new Vec3(0, 1, 0), d: avgY };
    }

    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < count; i++) {
        cx += positions[i * 3 + 0];
        cy += positions[i * 3 + 1];
        cz += positions[i * 3 + 2];
    }
    cx /= count; cy /= count; cz /= count;

    let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
    for (let i = 0; i < count; i++) {
        const dx = positions[i * 3 + 0] - cx;
        const dy = positions[i * 3 + 1] - cy;
        const dz = positions[i * 3 + 2] - cz;
        xx += dx * dx; xy += dx * dy; xz += dx * dz;
        yy += dy * dy; yz += dy * dz; zz += dz * dz;
    }

    const normal = smallestEigenvector3x3(xx, xy, xz, yy, yz, zz);
    const d = normal.x * cx + normal.y * cy + normal.z * cz;
    return { normal, d };
};

const smallestEigenvector3x3 = (
    a00: number, a01: number, a02: number,
    a11: number, a12: number, a22: number
): Vec3 => {
    const scale = Math.max(Math.abs(a00), Math.abs(a11), Math.abs(a22), 1e-10);
    a00 /= scale; a01 /= scale; a02 /= scale;
    a11 /= scale; a12 /= scale; a22 /= scale;

    const p = a00 + a11 + a22;
    const q = a01 * a01 + a02 * a02 + a12 * a12 - a00 * a11 - a00 * a22 - a11 * a22;
    const r = a00 * a11 * a22 + 2 * a01 * a02 * a12 - a00 * a12 * a12 - a11 * a02 * a02 - a22 * a01 * a01;

    const p3 = p / 3;
    const q2 = (p * p - 3 * q) / 9;
    const r2 = (2 * p * p * p - 9 * p * q - 27 * r) / 54;

    const sqrtQ = Math.sqrt(Math.max(0, q2));
    const clampedR = Math.max(-1, Math.min(1, r2 / Math.max(sqrtQ * sqrtQ * sqrtQ, 1e-30)));
    const theta = Math.acos(clampedR);

    const e0 = -2 * sqrtQ * Math.cos(theta / 3) + p3;
    const e1 = -2 * sqrtQ * Math.cos((theta + 2 * Math.PI) / 3) + p3;
    const e2 = -2 * sqrtQ * Math.cos((theta - 2 * Math.PI) / 3) + p3;

    const minE = Math.min(e0, e1, e2);

    const m00 = a00 - minE, m11 = a11 - minE, m22 = a22 - minE;
    const r0 = new Vec3(m00, a01, a02);
    const r1 = new Vec3(a01, m11, a12);
    const r2v = new Vec3(a02, a12, m22);

    const n1 = new Vec3().cross(r0, r1);
    const n2 = new Vec3().cross(r0, r2v);
    const n3 = new Vec3().cross(r1, r2v);

    const l1 = n1.lengthSq();
    const l2 = n2.lengthSq();
    const l3 = n3.lengthSq();

    let best: Vec3;
    if (l1 >= l2 && l1 >= l3) best = n1;
    else if (l2 >= l3) best = n2;
    else best = n3;

    if (best.lengthSq() < 1e-20) return new Vec3(0, 1, 0);
    return best.normalize();
};

/**
 * Sample multi-layer grid positions on and around a plane within a bounding box.
 * Uses multiple layers along the normal and jitter for denser, more natural coverage.
 */
const sampleFillPositions = (
    selectedMin: Vec3,
    selectedMax: Vec3,
    plane: Plane,
    spacing: number,
    numLayers: number,
    layerSpacing: number,
    jitterAmount: number
): Vec3[] => {
    const { normal, d } = plane;

    let tangentSeed: Vec3;
    if (Math.abs(normal.y) < 0.9) {
        tangentSeed = new Vec3(0, 1, 0);
    } else {
        tangentSeed = new Vec3(1, 0, 0);
    }

    const u = new Vec3().cross(normal, tangentSeed).normalize();
    const v = new Vec3().cross(normal, u).normalize();

    const center = new Vec3(
        (selectedMin.x + selectedMax.x) / 2,
        (selectedMin.y + selectedMax.y) / 2,
        (selectedMin.z + selectedMax.z) / 2
    );

    // Project center onto the plane
    const distToPlane = normal.x * center.x + normal.y * center.y + normal.z * center.z - d;
    const planeCenter = new Vec3(
        center.x - normal.x * distToPlane,
        center.y - normal.y * distToPlane,
        center.z - normal.z * distToPlane
    );

    const size = new Vec3().sub2(selectedMax, selectedMin);
    const halfExtent = size.length() / 2;

    const positions: Vec3[] = [];
    const steps = Math.ceil(halfExtent * 2 / spacing);
    const halfSteps = steps / 2;
    const halfLayers = (numLayers - 1) / 2;

    const rng = mulberry32(42);
    const margin = spacing * 0.5;

    for (let layer = 0; layer < numLayers; layer++) {
        const layerOffset = (layer - halfLayers) * layerSpacing;

        // Offset the plane center along normal for this layer
        const layerCenter = new Vec3(
            planeCenter.x + normal.x * layerOffset,
            planeCenter.y + normal.y * layerOffset,
            planeCenter.z + normal.z * layerOffset
        );

        for (let i = 0; i <= steps; i++) {
            for (let j = 0; j <= steps; j++) {
                // Add jitter to break grid regularity
                const jU = (rng() - 0.5) * jitterAmount * spacing;
                const jV = (rng() - 0.5) * jitterAmount * spacing;
                const jN = (rng() - 0.5) * jitterAmount * layerSpacing;

                const du = (i - halfSteps) * spacing + jU;
                const dv = (j - halfSteps) * spacing + jV;

                const pos = new Vec3(
                    layerCenter.x + u.x * du + v.x * dv + normal.x * jN,
                    layerCenter.y + u.y * du + v.y * dv + normal.y * jN,
                    layerCenter.z + u.z * du + v.z * dv + normal.z * jN
                );

                if (pos.x >= selectedMin.x - margin && pos.x <= selectedMax.x + margin &&
                    pos.y >= selectedMin.y - margin && pos.y <= selectedMax.y + margin &&
                    pos.z >= selectedMin.z - margin && pos.z <= selectedMax.z + margin) {
                    positions.push(pos);
                }
            }
        }
    }

    return positions;
};

/**
 * Compute average nearest-neighbor distance among a set of positions.
 */
const computeAverageSpacing = (
    px: Float32Array, py: Float32Array, pz: Float32Array,
    indices: number[]
): number => {
    if (indices.length < 2) return 0.1;

    const sampleSize = Math.min(indices.length, 200);
    const step = Math.max(1, Math.floor(indices.length / sampleSize));
    let totalDist = 0;
    let count = 0;

    for (let s = 0; s < indices.length; s += step) {
        const i = indices[s];
        const x = px[i], y = py[i], z = pz[i];
        let minDist = Infinity;

        for (let t = 0; t < indices.length; t += step) {
            if (s === t) continue;
            const j = indices[t];
            const dx = px[j] - x;
            const dy = py[j] - y;
            const dz = pz[j] - z;
            const dist = dx * dx + dy * dy + dz * dz;
            if (dist < minDist) minDist = dist;
        }

        if (minDist < Infinity) {
            totalDist += Math.sqrt(minDist);
            count++;
        }
    }

    return count > 0 ? totalDist / count : 0.1;
};

/**
 * For a single fill position, find K nearest neighbors and interpolate properties.
 */
const knnInterpolateOne = (
    fillPos: Vec3,
    neighborPositions: Float64Array,
    neighborCount: number,
    neighborIndices: number[],
    k: number,
    propNames: string[],
    splatData: GSplatData
): Map<string, number> => {
    const dists: { idx: number, dist: number }[] = [];
    for (let n = 0; n < neighborCount; n++) {
        const dx = fillPos.x - neighborPositions[n * 3 + 0];
        const dy = fillPos.y - neighborPositions[n * 3 + 1];
        const dz = fillPos.z - neighborPositions[n * 3 + 2];
        dists.push({ idx: n, dist: dx * dx + dy * dy + dz * dz });
    }

    dists.sort((a, b) => a.dist - b.dist);
    const topK = dists.slice(0, k);

    // Inverse distance weighting (squared distance for sharper locality)
    let wSum = 0;
    const weights: number[] = [];
    for (const { dist } of topK) {
        const w = 1.0 / (dist + 1e-8);
        weights.push(w);
        wSum += w;
    }

    const result = new Map<string, number>();

    for (const propName of propNames) {
        if (propName === 'x' || propName === 'y' || propName === 'z') continue;

        const srcArray = splatData.getProp(propName) as Float32Array;
        if (!srcArray) continue;

        let val = 0;
        for (let ki = 0; ki < topK.length; ki++) {
            const srcIdx = neighborIndices[topK[ki].idx];
            val += srcArray[srcIdx] * weights[ki];
        }
        val /= wSum;
        result.set(propName, val);
    }

    return result;
};

/**
 * Create a new GSplatData from fill positions and interpolated properties.
 * Boosts scale slightly so gaussians overlap more for denser coverage.
 */
const createFillSplatData = (
    fillPositions: Vec3[],
    fillProps: Map<string, number>[],
    propNames: string[],
    scaleBoost: number
): GSplatData => {
    const numFill = fillPositions.length;

    const arrays = new Map<string, Float32Array>();
    for (const name of propNames) {
        arrays.set(name, new Float32Array(numFill));
    }

    if (!arrays.has('x')) arrays.set('x', new Float32Array(numFill));
    if (!arrays.has('y')) arrays.set('y', new Float32Array(numFill));
    if (!arrays.has('z')) arrays.set('z', new Float32Array(numFill));

    const xArr = arrays.get('x')!;
    const yArr = arrays.get('y')!;
    const zArr = arrays.get('z')!;

    for (let i = 0; i < numFill; i++) {
        xArr[i] = fillPositions[i].x;
        yArr[i] = fillPositions[i].y;
        zArr[i] = fillPositions[i].z;

        const props = fillProps[i];
        for (const name of propNames) {
            if (name === 'x' || name === 'y' || name === 'z') continue;
            const val = props.get(name);
            if (val !== undefined) {
                arrays.get(name)![i] = val;
            }
        }

        // Boost scale (stored in log-space) so each gaussian is larger and overlaps more
        if (scaleBoost !== 0) {
            const s0 = arrays.get('scale_0');
            const s1 = arrays.get('scale_1');
            const s2 = arrays.get('scale_2');
            if (s0) s0[i] += scaleBoost;
            if (s1) s1[i] += scaleBoost;
            if (s2) s2[i] += scaleBoost;
        }
    }

    const properties: { type: string; name: string; storage: Float32Array; byteSize: number }[] = [];
    for (const name of propNames) {
        const storage = arrays.get(name);
        if (storage) {
            properties.push({ type: 'float', name, storage, byteSize: 4 });
        }
    }

    return new GSplatData([{
        name: 'vertex',
        count: numFill,
        properties
    }]);
};

/**
 * Main fill hole function.
 * Generates dense multi-layer fill splats to cover the selected region
 * using properties interpolated from surrounding non-selected gaussians.
 */
const fillHole = async (scene: Scene, splat: Splat): Promise<Splat | null> => {
    const splatData = splat.splatData;
    const state = splatData.getProp('state') as Uint8Array;
    const px = splatData.getProp('x') as Float32Array;
    const py = splatData.getProp('y') as Float32Array;
    const pz = splatData.getProp('z') as Float32Array;

    // 1. Compute bounding box of selected splats
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    let selectedCount = 0;

    for (let i = 0; i < splatData.numSplats; i++) {
        if (state[i] !== State.selected) continue;
        selectedCount++;
        const x = px[i], y = py[i], z = pz[i];
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (z < minZ) minZ = z;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        if (z > maxZ) maxZ = z;
    }

    if (selectedCount === 0) return null;

    const selectedMin = new Vec3(minX, minY, minZ);
    const selectedMax = new Vec3(maxX, maxY, maxZ);

    // 2. Find boundary neighbors (expand box by 60%)
    const neighborIndices = findBoundaryNeighbors(splatData, selectedMin, selectedMax, 0.6);

    if (neighborIndices.length < 3) {
        console.warn('Fill hole: not enough boundary neighbors found');
        return null;
    }

    // 3. Build neighbor position array
    const neighborPositions = new Float64Array(neighborIndices.length * 3);
    for (let n = 0; n < neighborIndices.length; n++) {
        const i = neighborIndices[n];
        neighborPositions[n * 3 + 0] = px[i];
        neighborPositions[n * 3 + 1] = py[i];
        neighborPositions[n * 3 + 2] = pz[i];
    }

    // 4. Fit plane to boundary neighbors
    const plane = fitPlane(neighborPositions, neighborIndices.length);

    // 5. Compute spacing — use half the average neighbor spacing for denser fill
    const rawSpacing = computeAverageSpacing(px, py, pz, neighborIndices);
    const spacing = rawSpacing * 0.5;

    // 6. Multi-layer sampling: 3 layers along normal, with jitter
    const numLayers = 3;
    const layerSpacing = rawSpacing * 0.4;
    const jitterAmount = 0.6;

    const fillPositions = sampleFillPositions(
        selectedMin, selectedMax, plane,
        spacing, numLayers, layerSpacing, jitterAmount
    );

    if (fillPositions.length === 0) {
        console.warn('Fill hole: no fill positions generated');
        return null;
    }

    // 7. Collect all property names
    const shRestNames = getSHRestNames(splatData);
    const allPropNames = [...SPLAT_PROPS, ...shRestNames];

    // 8. KNN interpolate — use K=6 for smoother blending
    const K = Math.min(6, neighborIndices.length);
    const fillProps: Map<string, number>[] = [];

    for (const pos of fillPositions) {
        const props = knnInterpolateOne(
            pos, neighborPositions, neighborIndices.length,
            neighborIndices, K, allPropNames, splatData
        );
        fillProps.push(props);
    }

    // 9. Create GSplatData with scale boost (log-space +0.3 ≈ 35% larger gaussians)
    const scaleBoost = 0.3;
    const gsplatData = createFillSplatData(fillPositions, fillProps, allPropNames, scaleBoost);

    // 10. Wrap in Asset + GSplatResource + Splat
    const app = scene.app;
    const asset = new Asset('fill-hole.ply', 'gsplat', {
        url: `local-asset-fill-${Date.now()}`,
        filename: 'fill-hole.ply'
    });
    app.assets.add(asset);
    asset.resource = new GSplatResource(app.graphicsDevice, gsplatData);

    return new Splat(asset, new Vec3(0, 0, 180));
};

export { fillHole };

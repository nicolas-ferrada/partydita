// Re-tessellation: round primitives rebuilt with the sides their size on screen needs.
//
// A circle drawn as an n-gon is off by R(1 - cos(pi/n)) pixels at most. The ink line hides that on
// the shading but not on the silhouette, since the hull is the same polygon a bit bigger. So the
// bound is half a pixel at the closest framing a prop gets at 1x: about 180 pixels per world unit
// for the plaza's props, and 100 for the skyline and the edges. At 160 the plaza saved more, but
// the poker chips and the card table's rim turned visibly polygonal at 2x.
//
// Only three.js's parametric geometries are rebuilt, since their parameters say everything, and
// only when rebuilding them with their own parameters gives back the same vertices: a geometry
// moved or turned after it was made is left as it is.
import * as THREE from 'three';

const TOLERANCE_PX = 0.5;
/** Pixels per world unit at the closest framing: the plaza's props, then the skyline and edges. */
const NEAR_PX = 180;
const FAR_PX = 100;

/** The sides a full circle of `px` pixels of radius needs. */
export function sides(px: number): number {
	if (px <= TOLERANCE_PX * 2) return 3;
	return Math.ceil(Math.PI / Math.acos(1 - TOLERANCE_PX / px));
}

/** `n`, never under `min` (or the original, if that's lower) and never over the original. */
const clampSides = (n: number, min: number, original: number): number =>
	Math.max(Math.min(min, original), Math.min(original, n));

const TURN = Math.PI * 2;

/** A copy built from the geometry's own parameters, or null for a kind that isn't rebuilt. */
function remake(g: THREE.BufferGeometry): THREE.BufferGeometry | null {
	if (g instanceof THREE.SphereGeometry) {
		const p = g.parameters;
		return new THREE.SphereGeometry(
			p.radius,
			p.widthSegments,
			p.heightSegments,
			p.phiStart,
			p.phiLength,
			p.thetaStart,
			p.thetaLength,
		);
	}
	// A cone is a cylinder too, with other parameters: it goes first.
	if (g instanceof THREE.ConeGeometry) {
		const p = g.parameters;
		return new THREE.ConeGeometry(
			p.radius,
			p.height,
			p.radialSegments,
			p.heightSegments,
			p.openEnded,
			p.thetaStart,
			p.thetaLength,
		);
	}
	if (g instanceof THREE.CylinderGeometry) {
		const p = g.parameters;
		return new THREE.CylinderGeometry(
			p.radiusTop,
			p.radiusBottom,
			p.height,
			p.radialSegments,
			p.heightSegments,
			p.openEnded,
			p.thetaStart,
			p.thetaLength,
		);
	}
	if (g instanceof THREE.CapsuleGeometry) {
		const p = g.parameters;
		return new THREE.CapsuleGeometry(
			p.radius,
			p.height,
			p.capSegments,
			p.radialSegments,
			p.heightSegments,
		);
	}
	if (g instanceof THREE.TorusGeometry) {
		const p = g.parameters;
		return new THREE.TorusGeometry(
			p.radius,
			p.tube,
			p.radialSegments,
			p.tubularSegments,
			p.arc,
			p.thetaStart,
			p.thetaLength,
		);
	}
	if (g instanceof THREE.CircleGeometry) {
		const p = g.parameters;
		return new THREE.CircleGeometry(p.radius, p.segments, p.thetaStart, p.thetaLength);
	}
	if (g instanceof THREE.LatheGeometry) {
		const p = g.parameters;
		return new THREE.LatheGeometry(p.points, p.segments, p.phiStart, p.phiLength);
	}
	if (g instanceof THREE.TubeGeometry) {
		const p = g.parameters;
		return new THREE.TubeGeometry(p.path, p.tubularSegments, p.radius, p.radialSegments, p.closed);
	}
	if (g instanceof THREE.ExtrudeGeometry) {
		return new THREE.ExtrudeGeometry(g.parameters.shapes, g.parameters.options);
	}
	return null;
}

/**
 * The geometry rebuilt for `ppu` pixels per world unit at a world `scale`, or null when it keeps
 * its sides.
 */
function rebuild(g: THREE.BufferGeometry, ppu: number, scale: number): THREE.BufferGeometry | null {
	const full = (radius: number): number => sides(radius * scale * ppu);
	if (g instanceof THREE.SphereGeometry) {
		const p = g.parameters;
		const n = full(p.radius);
		const ws = clampSides(Math.ceil((n * p.phiLength) / TURN), 4, p.widthSegments);
		const hs = clampSides(
			Math.ceil(((n / 2) * p.thetaLength) / Math.PI),
			p.thetaLength < Math.PI ? 2 : 3,
			p.heightSegments,
		);
		if (ws === p.widthSegments && hs === p.heightSegments) return null;
		return new THREE.SphereGeometry(
			p.radius,
			ws,
			hs,
			p.phiStart,
			p.phiLength,
			p.thetaStart,
			p.thetaLength,
		);
	}
	if (g instanceof THREE.ConeGeometry) {
		const p = g.parameters;
		const rs = clampSides(Math.ceil((full(p.radius) * p.thetaLength) / TURN), 5, p.radialSegments);
		if (rs === p.radialSegments) return null;
		return new THREE.ConeGeometry(
			p.radius,
			p.height,
			rs,
			p.heightSegments,
			p.openEnded,
			p.thetaStart,
			p.thetaLength,
		);
	}
	if (g instanceof THREE.CylinderGeometry) {
		const p = g.parameters;
		const n = full(Math.max(p.radiusTop, p.radiusBottom));
		const rs = clampSides(Math.ceil((n * p.thetaLength) / TURN), 5, p.radialSegments);
		if (rs === p.radialSegments) return null;
		return new THREE.CylinderGeometry(
			p.radiusTop,
			p.radiusBottom,
			p.height,
			rs,
			p.heightSegments,
			p.openEnded,
			p.thetaStart,
			p.thetaLength,
		);
	}
	if (g instanceof THREE.CapsuleGeometry) {
		const p = g.parameters;
		const rs = clampSides(full(p.radius), 6, p.radialSegments);
		const cs = clampSides(Math.ceil(rs / 4), 2, p.capSegments);
		if (rs === p.radialSegments && cs === p.capSegments) return null;
		return new THREE.CapsuleGeometry(p.radius, p.height, cs, rs, p.heightSegments);
	}
	if (g instanceof THREE.TorusGeometry) {
		const p = g.parameters;
		const ts = clampSides(
			Math.ceil((full(p.radius + p.tube) * p.arc) / TURN),
			6,
			p.tubularSegments,
		);
		const rs = clampSides(full(p.tube), 4, p.radialSegments);
		if (ts === p.tubularSegments && rs === p.radialSegments) return null;
		return new THREE.TorusGeometry(p.radius, p.tube, rs, ts, p.arc, p.thetaStart, p.thetaLength);
	}
	if (g instanceof THREE.CircleGeometry) {
		const p = g.parameters;
		const s = clampSides(Math.ceil((full(p.radius) * p.thetaLength) / TURN), 6, p.segments);
		if (s === p.segments) return null;
		return new THREE.CircleGeometry(p.radius, s, p.thetaStart, p.thetaLength);
	}
	if (g instanceof THREE.LatheGeometry) {
		const p = g.parameters;
		const r = Math.max(...p.points.map((point) => point.x));
		const s = clampSides(Math.ceil((full(r) * p.phiLength) / TURN), 6, p.segments);
		if (s === p.segments) return null;
		return new THREE.LatheGeometry(p.points, s, p.phiStart, p.phiLength);
	}
	if (g instanceof THREE.TubeGeometry) {
		const p = g.parameters;
		const rs = clampSides(full(p.radius), 4, p.radialSegments);
		if (rs === p.radialSegments) return null;
		return new THREE.TubeGeometry(p.path, p.tubularSegments, p.radius, rs, p.closed);
	}
	if (g instanceof THREE.ExtrudeGeometry) {
		const options = g.parameters.options;
		const segments = options.curveSegments ?? 12;
		const next = Math.max(4, Math.ceil(segments / 2));
		if (next >= segments) return null;
		return new THREE.ExtrudeGeometry(g.parameters.shapes, { ...options, curveSegments: next });
	}
	return null;
}

/** Whether a sample of the two geometries' vertices match. */
function samePositions(a: THREE.BufferGeometry, b: THREE.BufferGeometry): boolean {
	const pa = a.getAttribute('position');
	const pb = b.getAttribute('position');
	if (pa.count !== pb.count) return false;
	const step = Math.max(1, Math.floor(pa.count / 64));
	for (let i = 0; i < pa.count; i += step) {
		if (
			Math.abs(pa.getX(i) - pb.getX(i)) > 1e-5 ||
			Math.abs(pa.getY(i) - pb.getY(i)) > 1e-5 ||
			Math.abs(pa.getZ(i) - pb.getZ(i)) > 1e-5
		) {
			return false;
		}
	}
	return true;
}

export interface Retess {
	/**
	 * The geometry to draw for one at a world `scale`, on the skyline's budget when `far`. It is the
	 * same geometry when nothing changes, or when it can't tell.
	 */
	geometry(g: THREE.BufferGeometry, scale?: number, far?: boolean): THREE.BufferGeometry;
	/** Re-tessellates a static mesh in place, from where it stands and its size in the world. */
	mesh(m: THREE.Mesh): void;
}

/** One plaza's re-tessellation, which remembers what it has rebuilt. */
export function createRetess(): Retess {
	const untouched = new Map<string, boolean>();
	const rebuilt = new Map<string, THREE.BufferGeometry>();

	const isUntouched = (g: THREE.BufferGeometry): boolean => {
		let known = untouched.get(g.uuid);
		if (known === undefined) {
			const fresh = remake(g);
			known = fresh !== null && samePositions(g, fresh);
			fresh?.dispose();
			untouched.set(g.uuid, known);
		}
		return known;
	};

	const geometry = (g: THREE.BufferGeometry, scale = 1, far = false): THREE.BufferGeometry => {
		if (!isUntouched(g)) return g;
		const ppu = far ? FAR_PX : NEAR_PX;
		// The scale in eighths of a power of two, so meshes that share a geometry at about the same
		// size share the rebuilt one too.
		const bucket = Math.round(Math.log2(Math.max(1e-3, scale)) * 8) / 8;
		const key = `${g.uuid}|${bucket}|${ppu}`;
		let out = rebuilt.get(key);
		if (!out) {
			out = rebuild(g, ppu, 2 ** bucket) ?? g;
			rebuilt.set(key, out);
		}
		return out;
	};

	const position = new THREE.Vector3();
	const turn = new THREE.Quaternion();
	const size = new THREE.Vector3();
	return {
		geometry,
		mesh(m) {
			m.matrixWorld.decompose(position, turn, size);
			const scale = Math.max(Math.abs(size.x), Math.abs(size.y), Math.abs(size.z));
			// The skyline and anything past the plaza's edges is never closer than ~10 m to a camera.
			const far = position.z < -10.5 || position.x < -13.5 || position.x > 15 || position.z > 11;
			m.geometry = geometry(m.geometry, scale, far);
		},
	};
}

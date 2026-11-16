// The dusk sky: a gradient from warm orange to deep purple, or in a season's colors, with twinkling
// stars and a crescent moon, drawn as a quad over the whole screen behind everything, and turned
// toward night as a dressing of the table asks.
import * as THREE from 'three';
import type { SceneKit } from '../sceneKit';

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
uniform vec3 top;
uniform vec3 mid;
uniform vec3 bot;
uniform float stars;
uniform vec2 res;
uniform float time;
uniform vec2 moon;
uniform float b0;
uniform float b1;
uniform float night;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 c = mix(bot, mid, smoothstep(b0, b1, vUv.y));
  c = mix(c, top, smoothstep(b1, 1.04, vUv.y));
  c *= 1.0 - 0.55 * night;
  float st = stars * (1.0 + 1.6 * night);
  vec2 a = vec2(res.x / res.y, 1.0);
  vec2 sp = vUv * a * 70.0;
  vec2 cell = floor(sp);
  float h = hash(cell);
  vec2 off = vec2(hash(cell + 1.7), hash(cell + 3.1)) - 0.5;
  float s = step(0.94, h) * smoothstep(0.16, 0.0, length(fract(sp) - 0.5 - off * 0.6));
  c += s * st * vec3(1.0, 0.96, 0.86) * smoothstep(0.55, 0.9, vUv.y) * (0.65 + 0.35 * sin(time * 2.0 + h * 50.0));
  vec2 p = (vUv - moon) * a;
  float d1 = length(p) - 0.042;
  float d2 = length(p - vec2(0.017, 0.009)) - 0.037;
  float m = smoothstep(0.002, -0.002, d1) * smoothstep(-0.002, 0.002, d2);
  c += vec3(1.0, 0.92, 0.7) * smoothstep(0.13, 0.0, length(p)) * 0.12 * st;
  c = mix(c, vec3(1.0, 0.95, 0.77), m * smoothstep(0.2, 0.6, st));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/** The sky's colors, from its top down to the horizon, and how bright its stars and moon show. */
export interface SkyColors {
	readonly top: string;
	readonly mid: string;
	readonly bot: string;
	readonly stars: number;
}

/** The plaza's own dusk. */
const DUSK: SkyColors = { top: '#2A1A5C', mid: '#7A4290', bot: '#FFB27A', stars: 0.35 };

export interface Sky {
	readonly mesh: THREE.Mesh;
	/** Sizes the stars for a canvas of w×h CSS pixels, so they stay round. */
	resize(w: number, h: number): void;
	/** Draws the sky in `colors` from now on, or with null, in its own dusk again. */
	tint(colors: SkyColors | null): void;
	/** Turns it toward night, from 0, as it is, to 1: darker, its stars and its moon brighter. */
	setNight(night: number): void;
}

/** The sky, its stars twinkling at the plaza's clock, or still with less motion. */
export function buildSky({ onFrame, reducedMotion }: SceneKit): Sky {
	const uniforms = {
		top: { value: new THREE.Color(DUSK.top) },
		mid: { value: new THREE.Color(DUSK.mid) },
		bot: { value: new THREE.Color(DUSK.bot) },
		stars: { value: DUSK.stars },
		res: { value: new THREE.Vector2(1, 1) },
		time: { value: 0 },
		moon: { value: new THREE.Vector2(0.12, 0.95) },
		b0: { value: 0.8 },
		b1: { value: 0.97 },
		night: { value: 0 },
	};
	const material = new THREE.ShaderMaterial({
		uniforms,
		vertexShader,
		fragmentShader,
		depthTest: false,
		depthWrite: false,
	});
	const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
	mesh.frustumCulled = false;
	mesh.renderOrder = -100;
	if (!reducedMotion) {
		onFrame((_dt, time) => {
			uniforms.time.value = time;
		});
	}
	return {
		mesh,
		resize: (w, h) => uniforms.res.value.set(w, h),
		tint: (colors) => {
			const { top, mid, bot, stars } = colors ?? DUSK;
			uniforms.top.value.set(top);
			uniforms.mid.value.set(mid);
			uniforms.bot.value.set(bot);
			uniforms.stars.value = stars;
		},
		setNight: (night) => {
			uniforms.night.value = night;
		},
	};
}

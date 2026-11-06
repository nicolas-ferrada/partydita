// The stage: its painted deck and steps, the curtain, the truss with its lights and sign, the
// speakers, the microphone and the balloons.
import * as THREE from 'three';
import { canvasTexture } from '../kit/canvasTexture';
import { noLine } from '../kit/marks';
import { BRIGHT, INK, P } from '../kit/palette';
import { add, box, cyl, group } from '../kit/shapes';
import { STAGE } from '../layout';
import type { SceneKit } from '../sceneKit';
import { buildBalloons } from './balloons';
import { buildStageLights } from './stageLights';
import { buildStageSign, type SignLogo } from './stageSign';
import { buildTruss } from './truss';

function buildDeck({ materials }: SceneKit, parent: THREE.Object3D): void {
	const w = STAGE.x1 - STAGE.x0;
	const d = STAGE.zf - STAGE.zb;
	const top = canvasTexture(512, 256, (g, W, H) => {
		g.fillStyle = '#C98A5E';
		g.fillRect(0, 0, W, H);
		g.strokeStyle = '#A86E47';
		g.lineWidth = 4;
		for (let y = 20; y < H; y += 32) {
			g.beginPath();
			g.moveTo(0, y);
			g.lineTo(W, y);
			g.stroke();
		}
	});
	// Scallops in the bright colors, with a sparkle under each.
	const front = canvasTexture(1024, 104, (g, W) => {
		g.fillStyle = '#3B2370';
		g.fillRect(0, 0, W, 104);
		const n = 13;
		const sw = W / n;
		for (let i = 0; i < n; i++) {
			g.fillStyle = BRIGHT[i % BRIGHT.length] ?? P.pink;
			g.strokeStyle = INK;
			g.lineWidth = 5;
			g.beginPath();
			g.ellipse((i + 0.5) * sw, 0, sw / 2 - 5, 44, 0, 0, Math.PI);
			g.fill();
			g.stroke();
		}
		g.fillStyle = 'rgba(255,233,168,.75)';
		for (let i = 0; i < n; i++) {
			const x = (i + 0.5) * sw;
			const y = 80;
			const s = 8;
			g.beginPath();
			g.moveTo(x, y - s);
			g.quadraticCurveTo(x, y, x + s, y);
			g.quadraticCurveTo(x, y, x, y + s);
			g.quadraticCurveTo(x, y, x - s, y);
			g.quadraticCurveTo(x, y, x, y - s);
			g.fill();
		}
	});
	const side = materials.toon('#3B2370');
	add(
		box(w, STAGE.h, d),
		[
			side,
			side,
			materials.toonWith('#ffffff', { map: top }),
			side,
			materials.toonWith('#ffffff', { map: front }),
			side,
		],
		STAGE.cx,
		STAGE.h / 2,
		(STAGE.zb + STAGE.zf) / 2,
		parent,
	);
	const wood = materials.toon('#D99A6C');
	add(box(1.0, 0.2, 0.62), wood, STAGE.x0 + 0.65, 0.1, STAGE.zf + 0.31, parent);
	add(box(1.0, 0.38, 0.3), wood, STAGE.x0 + 0.65, 0.19, STAGE.zf + 0.15, parent);
}

function buildCurtain({ materials }: SceneKit, parent: THREE.Object3D): void {
	// Real folds: the plane waved along its width.
	const cloth = new THREE.PlaneGeometry(4.75, 2.42, 90, 1);
	const position = cloth.getAttribute('position');
	for (let i = 0; i < position.count; i++)
		position.setZ(i, Math.sin(position.getX(i) * 8.5) * 0.07);
	cloth.computeVertexNormals();
	// One-sided: nobody sees the back of the curtain.
	add(cloth, noLine(materials.plainToon('#D6338A')), STAGE.cx, STAGE.h + 1.21, -6.62, parent, {
		cast: false,
	});
	const valance = new THREE.Shape();
	valance.moveTo(-2.45, 0);
	valance.lineTo(2.45, 0);
	valance.lineTo(2.45, -0.2);
	for (let i = 0; i < 12; i++) {
		const b = 2.45 - (i * 4.9) / 12;
		const a = b - 4.9 / 12;
		valance.quadraticCurveTo((a + b) / 2, -0.42, a, -0.2);
	}
	valance.lineTo(-2.45, 0);
	add(
		new THREE.ExtrudeGeometry(valance, { depth: 0.06, bevelEnabled: false }),
		materials.toon('#FFB703'),
		STAGE.cx,
		STAGE.h + 2.44,
		-6.6,
		parent,
	);
}

function buildSpeakers({ materials }: SceneKit, parent: THREE.Object3D): void {
	for (const sx of [STAGE.x0 + 0.42, STAGE.x1 - 0.42]) {
		const speaker = group(sx, STAGE.h, -4.35, parent);
		add(box(0.62, 1.05, 0.52), materials.toon(P.speaker), 0, 0.525, 0, speaker);
		for (const [y, r] of [
			[0.33, 0.19],
			[0.78, 0.09],
		] as const) {
			add(cyl(r, r, 0.04, 20), materials.toon('#4A4170'), 0, y, 0.27, speaker, { rx: Math.PI / 2 });
			add(cyl(r * 0.4, r * 0.4, 0.05, 14), materials.toon(INK), 0, y, 0.28, speaker, {
				rx: Math.PI / 2,
			});
		}
	}
}

function buildMicrophone({ materials }: SceneKit, parent: THREE.Object3D): void {
	const mic = group(STAGE.cx, STAGE.h, -4.75, parent);
	add(cyl(0.15, 0.15, 0.03, 16), materials.toon(INK), 0, 0.015, 0, mic);
	add(cyl(0.018, 0.018, 0.5, 6), materials.toon(INK), 0, 0.25, 0, mic);
	add(
		new THREE.CapsuleGeometry(0.045, 0.08, 4, 8),
		materials.toon('#8C86A8'),
		0,
		0.54,
		-0.05,
		mic,
		{
			rx: -0.9,
		},
	);
}

/** The stage, and its sign's logo, which loads after the first frame. */
export function buildStage(kit: SceneKit, parent: THREE.Object3D): SignLogo {
	buildDeck(kit, parent);
	buildCurtain(kit, parent);
	buildTruss(kit, parent);
	const logo = buildStageSign(kit, parent);
	buildStageLights(kit, parent);
	buildSpeakers(kit, parent);
	buildMicrophone(kit, parent);
	buildBalloons(kit, parent);
	return logo;
}

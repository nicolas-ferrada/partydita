// The drawn textures several props of one plaza share: a glow, a beam's fade and plain white.
import type * as THREE from 'three';
import { canvasTexture } from './canvasTexture';

export interface SharedTextures {
	/** A soft round glow, white at its center. */
	readonly glow: THREE.CanvasTexture;
	/** White at the top, fading to nothing at the bottom: a light beam's falloff. */
	readonly fade: THREE.CanvasTexture;
	/** Plain white, for a see-through material that only needs a map to share its program. */
	readonly white: THREE.CanvasTexture;
}

export function createSharedTextures(): SharedTextures {
	return {
		glow: canvasTexture(128, 128, (g) => {
			const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
			r.addColorStop(0, 'rgba(255,255,255,1)');
			r.addColorStop(0.22, 'rgba(255,255,255,.62)');
			r.addColorStop(0.55, 'rgba(255,255,255,.16)');
			r.addColorStop(1, 'rgba(255,255,255,0)');
			g.fillStyle = r;
			g.fillRect(0, 0, 128, 128);
		}),
		fade: canvasTexture(4, 128, (g) => {
			const r = g.createLinearGradient(0, 0, 0, 128);
			r.addColorStop(0, 'rgba(255,255,255,1)');
			r.addColorStop(1, 'rgba(255,255,255,0)');
			g.fillStyle = r;
			g.fillRect(0, 0, 4, 128);
		}),
		white: canvasTexture(4, 4, (g) => {
			g.fillStyle = '#ffffff';
			g.fillRect(0, 0, 4, 4);
		}),
	};
}

// A drawing painted on a 2D canvas whose transform maps the square's units onto its pixels: each
// stroke straight from point to point, with round ends and joints, and a single point as a dot. The
// same painting for the pad, its replay and a picture to share, so that a drawing looks the same
// wherever it shows.
//
// Straight, not curved through the points' midpoints: a stroke is thinned out as it ends, and a curve
// through the few points left would round its corners off, moving them under the player's finger.
// Straight, the thinned stroke stays within the thinning's tolerance of the one drawn, and a finger's
// points come close enough together for its curves to look round.
import { colorOf, coordOf as c, type Drawing, PAPER, SIDE, type Stroke, widthOf } from './drawing';

/** The part of a canvas's 2D context the painting uses. */
export interface Pen {
	fillStyle: string | CanvasGradient | CanvasPattern;
	strokeStyle: string | CanvasGradient | CanvasPattern;
	lineWidth: number;
	lineCap: CanvasLineCap;
	lineJoin: CanvasLineJoin;
	beginPath(): void;
	moveTo(x: number, y: number): void;
	lineTo(x: number, y: number): void;
	arc(x: number, y: number, radius: number, startAngle: number, endAngle: number): void;
	fill(): void;
	stroke(): void;
	fillRect(x: number, y: number, w: number, h: number): void;
}

/** The blank paper, over the whole square. */
export function paintPaper(pen: Pen): void {
	pen.fillStyle = PAPER;
	pen.fillRect(0, 0, SIDE, SIDE);
}

export function paintStroke(pen: Pen, stroke: Stroke): void {
	const { points } = stroke;
	const count = points.length / 2;
	const color = colorOf(stroke);
	const width = widthOf(stroke);
	pen.beginPath();
	if (count === 1) {
		pen.fillStyle = color;
		pen.arc(c(points, 0), c(points, 1), width / 2, 0, Math.PI * 2);
		pen.fill();
		return;
	}
	pen.strokeStyle = color;
	pen.lineWidth = width;
	pen.lineCap = 'round';
	pen.lineJoin = 'round';
	pen.moveTo(c(points, 0), c(points, 1));
	for (let i = 1; i < count; i++) pen.lineTo(c(points, i * 2), c(points, i * 2 + 1));
	pen.stroke();
}

/** The whole drawing, on fresh paper. */
export function paintDrawing(pen: Pen, drawing: Drawing): void {
	paintPaper(pen);
	for (const stroke of drawing) paintStroke(pen, stroke);
}

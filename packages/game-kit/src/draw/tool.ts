// The pad's tool, one of three at a time: the pen, the eraser or the bucket, with the ink and the
// thickness picked. Picking an ink leaves the eraser for the pen, since an ink is to draw with, and
// keeps the bucket, which then fills in that ink; picking a thickness leaves the bucket for the pen,
// since only the pen and the eraser have one. Pressing the eraser or the bucket again puts it down.
import { FILL, type Stroke } from './drawing';

export type DrawTool = 'pen' | 'eraser' | 'fill';

/** The tool once an ink is picked. */
export function toolAfterInk(tool: DrawTool): DrawTool {
	return tool === 'eraser' ? 'pen' : tool;
}

/** The tool once a thickness is picked. */
export function toolAfterThickness(tool: DrawTool): DrawTool {
	return tool === 'fill' ? 'pen' : tool;
}

/** The tool once the eraser's or the bucket's button is pressed: it, or the pen where it was on. */
export function toolAfterPress(tool: DrawTool, pressed: Exclude<DrawTool, 'pen'>): DrawTool {
	return tool === pressed ? 'pen' : pressed;
}

/** The style of what the tool makes next. */
export function styleOf(
	tool: DrawTool,
	ink: number,
	thickness: number,
): Pick<Stroke, 'ink' | 'thickness' | 'eraser'> {
	return { ink, thickness: tool === 'fill' ? FILL : thickness, eraser: tool === 'eraser' };
}

// Finds the modules a source file imports, with the line of each import.
import ts from 'typescript';

export interface Import {
	readonly specifier: string;
	readonly line: number;
}

// The rest of an opening tag. Its attributes may hold a quoted '>', as in generics="T extends Map<K, V>".
const TAG_END = String.raw`(?:[^>"']|"[^"]*"|'[^']*')*>`;

// One pass in source order, so that a comment hides the tags in it, and a script hides the
// comment-like text in its strings.
const SVELTE_BLOCKS = new RegExp(
	String.raw`<!--[\s\S]*?-->|(<script\b${TAG_END})([\s\S]*?)<\/script>|<style\b${TAG_END}[\s\S]*?<\/style>`,
	'g',
);

// An import() of a fixed string in a component's markup, such as {#await import('./Board.svelte')}.
const MARKUP_IMPORT = /\bimport\s*\(\s*(?:'([^'\n]*)'|"([^"\n]*)"|`([^`$\n]*)`)/g;

/** The static imports and re-exports in a file, and its import() and require() of fixed strings. */
export function findImports(path: string, source: string): Import[] {
	if (!path.endsWith('.svelte')) return findInScript(source, scriptKind(path));
	const { scripts, markup } = splitSvelte(source);
	return [...findInScript(scripts, ts.ScriptKind.TS), ...findInMarkup(markup)].sort(
		(a, b) => a.line - b.line,
	);
}

function scriptKind(path: string): ts.ScriptKind {
	const jsx = path.endsWith('x');
	if (/\.[cm]?jsx?$/.test(path)) return jsx ? ts.ScriptKind.JSX : ts.ScriptKind.JS;
	return jsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
}

function findInScript(code: string, kind: ts.ScriptKind): Import[] {
	const file = ts.createSourceFile('source', code, ts.ScriptTarget.Latest, false, kind);
	const imports: Import[] = [];
	const visit = (node: ts.Node): void => {
		const specifier = importedBy(node);
		if (specifier !== undefined) {
			imports.push({ specifier, line: lineAt(code, node.getStart(file)) });
		}
		ts.forEachChild(node, visit);
	};
	visit(file);
	return imports;
}

/** The module a node imports, if it is an import, a re-export, or an import() or require() of a fixed string. */
function importedBy(node: ts.Node): string | undefined {
	let specifier: ts.Node | undefined;
	if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
		specifier = node.moduleSpecifier;
	} else if (ts.isCallExpression(node) && (isImportCall(node) || isRequireCall(node))) {
		specifier = node.arguments[0];
	} else if (
		ts.isImportEqualsDeclaration(node) &&
		ts.isExternalModuleReference(node.moduleReference)
	) {
		specifier = node.moduleReference.expression;
	} else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
		specifier = node.argument.literal;
	}
	return specifier && ts.isStringLiteralLike(specifier) ? specifier.text : undefined;
}

function isImportCall(call: ts.CallExpression): boolean {
	return call.expression.kind === ts.SyntaxKind.ImportKeyword;
}

// The .cjs and .cts files that the check reads load their modules this way.
function isRequireCall(call: ts.CallExpression): boolean {
	return ts.isIdentifier(call.expression) && call.expression.text === 'require';
}

function findInMarkup(markup: string): Import[] {
	return [...markup.matchAll(MARKUP_IMPORT)].map((match) => ({
		specifier: match[1] ?? match[2] ?? match[3] ?? '',
		line: lineAt(markup, match.index),
	}));
}

/**
 * Splits a component into its scripts and its markup without comments or styles. Each is blank
 * wherever the other is, so that every position keeps its line.
 */
function splitSvelte(source: string): { scripts: string; markup: string } {
	let scripts = '';
	let markup = '';
	let last = 0;
	for (const match of source.matchAll(SVELTE_BLOCKS)) {
		const [block, openingTag, content] = match;
		const before = source.slice(last, match.index);
		scripts += blank(before);
		markup += before + blank(block);
		scripts +=
			openingTag === undefined || content === undefined
				? blank(block)
				: blank(openingTag) + content + blank(block.slice(openingTag.length + content.length));
		last = match.index + block.length;
	}
	const rest = source.slice(last);
	return { scripts: scripts + blank(rest), markup: markup + rest };
}

function blank(text: string): string {
	return text.replace(/[^\r\n]/g, ' ');
}

function lineAt(text: string, index: number): number {
	return text.slice(0, index).split('\n').length;
}

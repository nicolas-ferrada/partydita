// game-kit's barrel exports its Svelte components, and a value imported from it brings them, with
// their styles, into the client's entry. The client imports only types from it, and a value from a
// subpath, which brings only what it names, as `@partydita/game-kit/standings`.
import ts from 'typescript';

const CLIENT = 'apps/client/';
const BARREL = '@partydita/game-kit';
const TEST_FILE = /\.test\.ts$/;

const RULE = `brings game-kit's components into the entry: apps/client imports only types from its barrel, and a value from a subpath of its own, as ${BARREL}/standings`;

/** Every value the client's source files import or re-export from game-kit's barrel, a line each. */
export function kitValuesInClient(
	files: readonly { readonly path: string; readonly source: string }[],
): string[] {
	return files
		.filter(({ path }) => path.startsWith(CLIENT) && !TEST_FILE.test(path))
		.flatMap(({ path, source }) => {
			const code = path.endsWith('.svelte') ? scriptsOf(source) : source;
			const file = ts.createSourceFile('source', code, ts.ScriptTarget.Latest, false);
			return file.statements
				.filter(bringsValues)
				.map(
					(statement) =>
						`${path}:${file.getLineAndCharacterOfPosition(statement.getStart(file)).line + 1}: '${BARREL}' ${RULE}`,
				);
		});
}

/** Whether a statement imports or re-exports a value from the barrel, or runs it for its effects. */
function bringsValues(statement: ts.Statement): boolean {
	if (ts.isImportDeclaration(statement)) {
		if (!fromBarrel(statement.moduleSpecifier)) return false;
		const clause = statement.importClause;
		if (clause === undefined) return true;
		if (clause.isTypeOnly) return false;
		if (clause.name !== undefined) return true;
		const bindings = clause.namedBindings;
		if (bindings === undefined || ts.isNamespaceImport(bindings)) return true;
		return bindings.elements.some((element) => !element.isTypeOnly);
	}
	if (ts.isExportDeclaration(statement)) {
		if (statement.moduleSpecifier === undefined || !fromBarrel(statement.moduleSpecifier)) {
			return false;
		}
		if (statement.isTypeOnly) return false;
		const clause = statement.exportClause;
		return (
			clause === undefined ||
			!ts.isNamedExports(clause) ||
			clause.elements.some((element) => !element.isTypeOnly)
		);
	}
	return false;
}

function fromBarrel(specifier: ts.Expression): boolean {
	return ts.isStringLiteralLike(specifier) && specifier.text === BARREL;
}

/** A component's scripts, everything else blanked, so that each line stays where it was. */
function scriptsOf(source: string): string {
	let scripts = '';
	let last = 0;
	for (const match of source.matchAll(/(<script\b[^>]*>)([\s\S]*?)<\/script>/g)) {
		const [whole, open = '', content = ''] = match;
		scripts += blank(source.slice(last, match.index) + open) + content + blank('</script>');
		last = match.index + whole.length;
	}
	return scripts + blank(source.slice(last));
}

function blank(text: string): string {
	return text.replace(/[^\r\n]/g, ' ');
}

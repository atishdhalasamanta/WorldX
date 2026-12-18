const ts = require('typescript');
const fs = require('fs');

const source = fs.readFileSync('src/app/admin/artists/add/page.tsx', 'utf8');
const sourceFile = ts.createSourceFile('test.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

function visit(node, depth) {
  if (node.kind === ts.SyntaxKind.Unknown) {
    const pos = node.getStart(sourceFile);
    const line = ts.getLineAndCharacterOfPosition(sourceFile, pos).line + 1;
    const char = ts.getLineAndCharacterOfPosition(sourceFile, pos).character + 1;
    console.log('Unknown node at line ' + line + ', col ' + char);
    console.log('  Text: ' + source.substring(pos, Math.min(pos + 50, source.length)).replace(/\n/g, '\\n'));
  }
  ts.forEachChild(node, (child) => visit(child, depth + 1));
}

visit(sourceFile, 0);

const ts = require('typescript');
const fs = require('fs');

const source = fs.readFileSync('src/app/admin/artists/add/page.tsx', 'utf8');
const sourceFile = ts.createSourceFile('test.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

visit(sourceFile, 0);
  if (node.kind === ts.SyntaxKind.SyntaxList || node.kind === ts.SyntaxKind.Unknown) {
    // skip
  }
  ts.forEachChild(node, (child) => visit(child, depth + 1));
}

visit(sourceFile, 0);

// Now let's check the parse tree structure around line 1879
const lines = source.split('\n');
for (let i = 1870; i <= 1890; i++) {
  console.log((i+1) + ': ' + lines[i]);
}

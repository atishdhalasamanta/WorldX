const ts = require('typescript');
const fs = require('fs');

const source = fs.readFileSync('src/app/admin/artists/add/page.tsx', 'utf8');
const lines = source.split('\n');

for (let i = 1; i <= lines.length; i++) {
  const slice = lines.slice(0, i).join('\n');
  try {
    ts.transpileModule(slice, {
      compilerOptions: {
        jsx: ts.JsxEmit.React,
        jsxFactory: 'React.createElement',
        target: ts.ScriptTarget.ESNext,
        module: ts.ModuleKind.ESNext,
        esModuleInterop: true
      },
      reportDiagnostics: true
    });
  } catch (e) {
    console.log('Parse fails at line ' + i + ': ' + e.message);
    break;
  }
}

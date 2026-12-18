const ts = require('typescript');
const path = require('path');

const configPath = path.resolve('./tsconfig.json');
const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
const parsedConfig = ts.parseJsonConfigFileContent(configFile.config, ts.sys, '.');

const program = ts.createProgram(['src/app/admin/artists/add/page.tsx'], parsedConfig.options);
const diagnostics = ts.getPreEmitDiagnostics(program);

diagnostics.forEach(d => {
  if (d.file && d.start !== undefined) {
    const { line, character } = d.file.getLineAndCharacterOfPosition(d.start);
    console.log(d.file.fileName + ':' + (line + 1) + ',' + (character + 1) + ': ' + ts.flattenDiagnosticMessageText(d.messageText, '\n'));
  } else {
    console.log(ts.flattenDiagnosticMessageText(d.messageText, '\n'));
  }
});

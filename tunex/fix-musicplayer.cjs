const fs = require('fs');
const path = 'src/app/components/MusicPlayer.tsx';
let content = fs.readFileSync(path, 'utf8');
const lines = content.split('\n');

console.log('Total lines:', lines.length);

// The IIFE starts at line 2279 (0-indexed: 2278)
// The IIFE JSX body starts at line 2282 (0-indexed: 2281)
// The IIFE ends at line 3133 (0-indexed: 3132)

// Extract the JSX body (lines 2282-3131, 0-indexed: 2281-3130)
const jsxLines = lines.slice(2281, 3130);
console.log('JSX lines:', jsxLines.length);

// Build the replacement function definition
const functionDef = [
  '  const renderFullscreenPlayer = () => {',
  '    if (!isFullScreen || !currentSong) return null;',
  '    const tc = getThemeColors(currentSong.themeColor);',
  '    return (',
  ...jsxLines,
  '    );',
  '  };',
  '',
];

// Find the return statement
let returnIdx = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].trim() === 'return (') {
    returnIdx = i;
    break;
  }
}
console.log('Return at line:', returnIdx + 1);

// Replace the IIFE block with the function definition and call
const beforeIife = lines.slice(0, 2278); // lines 1-2278 (before IIFE)
const afterIife = lines.slice(3130); // lines 3131-end (after IIFE)

// The IIFE is in the return statement, which starts at returnIdx
// We need to replace the IIFE with {renderFullscreenPlayer()}
// But the function definition should be BEFORE the return statement

// Build: beforeReturn + functionDef + returnStart + {renderFullscreenPlayer()} + restOfReturn + afterIife
const beforeReturn = lines.slice(0, returnIdx); // includes everything before return (
const returnStartLine = lines[returnIdx]; // "  return ("
const returnRest = lines.slice(returnIdx + 1, 2278); // lines from after return ( to before IIFE

const newLines = [
  ...beforeReturn,
  ...functionDef,
  returnStartLine,
  ...returnRest,
  '{renderFullscreenPlayer()}',
  ...afterIife,
];

fs.writeFileSync(path, newLines.join('\n'));
console.log('Done! Replaced IIFE with renderFullscreenPlayer function.');

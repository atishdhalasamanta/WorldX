const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const appDir = path.join(rootDir, 'src/app');
const compDir = path.join(rootDir, 'components');
const srcCompDir = path.join(rootDir, 'src/components');

function getFiles(dir) {
  let res = [];
  if (!fs.existsSync(dir)) return res;
  fs.readdirSync(dir).forEach(f => {
    const p = path.join(dir, f);
    if (f === 'node_modules' || f === '.next') return;
    if (fs.statSync(p).isDirectory()) res = res.concat(getFiles(p));
    else if (/\.(tsx|jsx|ts|js)$/.test(f)) res.push(p);
  });
  return res;
}

const allFiles = [...getFiles(appDir), ...getFiles(compDir), ...getFiles(srcCompDir)];

const audit = {
  srcMatches: [],
  tuneXBrandUsages: [],
  textOnlyBranding: [],
  brokenAssets: [],
  pagesSummary: []
};

const publicAssets = fs.readdirSync(path.join(rootDir, 'public')).map(f => '/' + f);

allFiles.forEach(f => {
  const content = fs.readFileSync(f, 'utf-8');
  const rel = path.relative(rootDir, f).replace(/\\/g, '/');
  
  // Find all src="..." or src={`...`}
  const srcRegex = /src=(?:["']([^"']+)["']|\{[`"']([^`"']+)`\})/g;
  let match;
  while ((match = srcRegex.exec(content)) !== null) {
    const srcVal = match[1] || match[2];
    if (srcVal && (srcVal.includes('logo') || srcVal.includes('icon') || srcVal.includes('tunex') || srcVal.endsWith('.svg') || srcVal.endsWith('.png'))) {
      audit.srcMatches.push({ file: rel, src: srcVal });
      if (srcVal.startsWith('/') && !srcVal.startsWith('/_next') && !srcVal.startsWith('/covers') && !srcVal.startsWith('/api')) {
        const assetName = srcVal.split('?')[0];
        if (!publicAssets.includes(assetName)) {
          audit.brokenAssets.push({ file: rel, src: srcVal });
        }
      }
    }
  }

  if (/TuneXBrand|TuneXLogo|TuneXIcon/.test(content)) {
    audit.tuneXBrandUsages.push(rel);
  }

  // Look for pages/components that render "TuneX" text or header without TuneXLogo/TuneXBrand
  if (/TuneX/i.test(content) && !/TuneXBrand|TuneXLogo|TuneXIcon/.test(content)) {
    // Check if it's an auth page, nav, header, footer, player, error, admin
    if (/admin|auth|login|register|signup|forgot|reset|otp|verify|nav|header|footer|sidebar|player|loading|error|not-found|layout\.tsx|page\.tsx/i.test(rel)) {
      audit.textOnlyBranding.push(rel);
    }
  }
});

console.log('=== BROKEN ASSET REFERENCES ===');
console.log(JSON.stringify(audit.brokenAssets, null, 2));

console.log('\n=== ALL LOGO / ICON SRC MATCHES ===');
console.log(JSON.stringify(audit.srcMatches, null, 2));

console.log('\n=== USES TUNEX BRAND/LOGO COMPONENTS (' + audit.tuneXBrandUsages.length + ') ===');
console.log(audit.tuneXBrandUsages);

console.log('\n=== POTENTIAL TEXT-ONLY OR PLACEHOLDER BRANDING IN KEY PAGES (' + audit.textOnlyBranding.length + ') ===');
console.log(audit.textOnlyBranding);

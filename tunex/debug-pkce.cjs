const fs = require('fs');
const content = fs.readFileSync('node_modules/@supabase/supabase-js/dist/umd/supabase.js', 'utf8');

// Find _r function
const idx = content.indexOf('function _r(');
if (idx >= 0) {
  console.log('Found _r at', idx);
  console.log(content.substring(idx, idx + 300));
} else {
  // Try to find what _r is by looking for its assignment
  const matches = content.match(/_r=[^,;]+/g);
  if (matches) {
    console.log('_r assignments:', matches.slice(0, 10));
  }
  
  // Find the PKCE code verifier storage
  const idx2 = content.indexOf('code-verifier');
  console.log('First code-verifier at', idx2);
  console.log(content.substring(idx2 - 200, idx2 + 300));
}

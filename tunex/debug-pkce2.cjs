const fs = require('fs');
const content = fs.readFileSync('node_modules/@supabase/supabase-js/dist/umd/supabase.js', 'utf8');

// Find _r assignment
const idx = content.indexOf('_r=async(e');
if (idx >= 0) {
  console.log('Found _r assignment at', idx);
  console.log(content.substring(idx, idx + 500));
}

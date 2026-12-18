import fs from 'fs';

async function checkSite() {
  try {
    const r = await fetch('https://spbindia.com/', {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    const html = await r.text();
    console.log('spbindia length:', html.length);
    const regex = /href=["']([^"']*(?:facebook|instagram|youtube|twitter|threads)[^"']*)["']/gi;
    let m;
    const links = [];
    while ((m = regex.exec(html)) !== null) {
      links.push(m[1]);
    }
    console.log('SPB site links:', links);
  } catch (err) {
    console.error('Error fetching spbindia:', err.message);
  }
}

checkSite();

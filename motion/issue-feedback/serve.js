// Tiny static server for previewing the .riv locally: node serve.js  ->  http://localhost:3011/preview.html
const http = require('http');
const fs = require('fs');
const path = require('path');
const types = { '.html': 'text/html', '.riv': 'application/octet-stream', '.js': 'text/javascript' };
http.createServer((req, res) => {
  const file = path.join(__dirname, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'preview.html' : decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(__dirname)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(3011, () => console.log('http://localhost:3011/preview.html'));

// 圣诞树 · 本地预览服务器（Node 内置 http，零依赖）
// 只监听 127.0.0.1：摄像头需要安全上下文（http://127.0.0.1 算安全）
const http = require('http');
const fs = require('fs');
const path = require('path');
const urlLib = require('url');

const ROOT = __dirname;
const HOST = '127.0.0.1';
const START_PORT = 8788;
const MAX_TRIES = 20;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.wasm': 'application/wasm'
};

function send(res, code, body, type) {
  res.writeHead(code, {
    'Content-Type': type || 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function listHtml() {
  let names = [];
  try {
    names = fs.readdirSync(ROOT);
  } catch (e) {
    return [];
  }
  return names.filter(function (n) {
    return /\.html?$/i.test(n);
  });
}

function listingPage(entries) {
  const rows = entries
    .map(function (n) {
      const href = encodeURIComponent(n);
      return '<li><a href="/' + href + '">' + n + '</a></li>';
    })
    .join('');
  return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">' +
    '<title>圣诞树 · 目录</title><style>' +
    'body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;' +
    'background:#07090e;color:#e9dff5;font:14px/1.9 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif}' +
    'ul{list-style:none;padding:26px 34px;border:1px solid rgba(255,190,220,.18);border-radius:14px;' +
    'background:rgba(20,14,26,.7)}li{margin:6px 0}a{color:#ffd6ea;text-decoration:none;letter-spacing:.02em}' +
    'a:hover{color:#fff;text-shadow:0 0 14px rgba(255,150,200,.6)}h1{font-size:13px;font-weight:400;' +
    'letter-spacing:.2em;color:rgba(255,235,245,.45);margin:0 0 12px}' +
    '</style></head><body><div><h1>这个文件夹里有多个页面</h1><ul>' + rows + '</ul></div></body></html>';
}

function createServer() {
  return http.createServer(function (req, res) {
    let pathname = '/';
    try {
      pathname = decodeURIComponent(urlLib.parse(req.url).pathname || '/');
    } catch (e) {
      return send(res, 400, '400 Bad Request');
    }

    // 根路径：只有一个 html 就跳过去，多个就给列表
    if (pathname === '/' || pathname === '') {
      const htmls = listHtml();
      if (htmls.length === 1) {
        res.writeHead(302, { Location: '/' + encodeURIComponent(htmls[0]), 'Cache-Control': 'no-store' });
        return res.end();
      }
      if (htmls.length > 1) {
        return send(res, 200, listingPage(htmls), 'text/html; charset=utf-8');
      }
      return send(res, 404, '404 · 这个文件夹里还没有 HTML 页面');
    }

    // 越界校验：normalize 之后再比 ROOT
    const normalized = path.normalize(pathname).replace(/^([/\\])+/, '');
    const filePath = path.join(ROOT, normalized);
    if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
      return send(res, 403, '403 Forbidden');
    }

    fs.stat(filePath, function (err, stat) {
      if (err || !stat) return send(res, 404, '404 Not Found · ' + normalized);
      if (stat.isDirectory()) {
        const htmls = listHtml();
        if (htmls.length === 1) {
          res.writeHead(302, { Location: '/' + encodeURIComponent(htmls[0]), 'Cache-Control': 'no-store' });
          return res.end();
        }
        return send(res, 200, listingPage(htmls), 'text/html; charset=utf-8');
      }
      const ext = path.extname(filePath).toLowerCase();
      const type = MIME[ext] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': stat.size,
        'Cache-Control': 'no-store'
      });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(filePath).pipe(res);
    });
  });
}

let port = START_PORT;
let tries = 0;

function listen() {
  const server = createServer();
  server.on('error', function (err) {
    if (err && err.code === 'EADDRINUSE' && tries < MAX_TRIES) {
      tries += 1;
      port += 1;
      listen();
      return;
    }
    console.error('启动失败：' + (err && err.message));
    process.exit(1);
  });
  server.listen(port, HOST, function () {
    const addr = 'http://' + HOST + ':' + port + '/';
    try {
      fs.writeFileSync(path.join(ROOT, 'last-url.txt'), addr, 'utf8');
    } catch (e) {
      console.warn('写 last-url.txt 失败：' + e.message);
    }
    console.log('圣诞树已启动：' + addr);
    console.log('关掉这个窗口就停服务。');
  });
}

listen();
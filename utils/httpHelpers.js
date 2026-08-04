const fs = require('fs');

function sendFile(res, filepath, contentType = 'text/html', status = 200) {
  fs.readFile(filepath, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Internal Server Error');
      return;
    }
    res.writeHead(status, { 'Content-Type': contentType });
    res.end(data);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) reject(new Error('Request body qua lon'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(new Error('Du lieu JSON khong hop le'));
      }
    });
    req.on('error', reject);
  });
}

function readFormBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) reject(new Error('Request body qua lon'));
    });
    req.on('end', () => {
      try {
        const params = new URLSearchParams(body);
        resolve(Object.fromEntries(params.entries()));
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function getCookieValue(req, name) {
  const raw = req.headers.cookie || '';
  const cookies = raw.split(';').map((item) => item.trim());
  const matched = cookies.find((item) => item.startsWith(`${name}=`));
  if (!matched) return null;
  return decodeURIComponent(matched.split('=')[1] || '');
}

module.exports = {
  sendFile,
  sendJson,
  readJsonBody,
  readFormBody,
  getCookieValue,
};

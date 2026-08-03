const fs = require('fs');
const path = require('path');
const BookController = require("../controller/bookController");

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

function readFormBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";
        req.on("data", chunk => {
            body += chunk;
            if (body.length > 1_000_000) reject(new Error("Request body qua lon"));
        });
        req.on("end", () => {
            try {
                const params = new URLSearchParams(body);
                resolve(Object.fromEntries(params.entries()));
            } catch (error) {
                reject(error);
            }
        });
        req.on("error", reject);
    });
}

function getCookieValue(req, name) {
    const raw = req.headers.cookie || "";
    const cookies = raw.split(';').map(item => item.trim());
    const matched = cookies.find(item => item.startsWith(`${name}=`));
    if (!matched) return null;
    return decodeURIComponent(matched.split('=')[1] || "");
}

exports.onRequests = async (req, res) => {
    const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const urlPath = reqUrl.pathname;

    const role = getCookieValue(req, 'role');
    const commonHomePath = '/common/home.html';
    const userHomePath = '/user/home_use.html';
    const staffHomePath = '/staff/home_staff.html';
    const pageAliasMap = {
        '/': commonHomePath,
        '/home': commonHomePath,
        '/home.html': commonHomePath,
        '/home_user': '/user/home_use.html',
        '/home_user.html': '/user/home_use.html',
        '/home_ues': '/user/home_use.html',
        '/home_ues.html': '/user/home_use.html',
        '/searchBook': '/common/searchBook.html',
        '/searchBook.html': '/common/searchBook.html',
        '/browBook': '/user/browBook.html',
        '/browBook.html': '/user/browBook.html',
        '/mybrowbooking': '/user/mybrowbooking.html',
        '/mybrowbooking.html': '/user/mybrowbooking.html',
        '/login': '/common/login.html',
        '/login.html': '/common/login.html',
        '/createbooking': '/staff/createbooking.html',
        '/createbooking.html': '/staff/createbooking.html',
        '/staffBorrow': '/staff/staffBorrow.html',
        '/staffBorrow.html': '/staff/staffBorrow.html',
        '/returnConfirm': '/staff/returnConfirm.html',
        '/returnConfirm.html': '/staff/returnConfirm.html',
        '/home_staff': staffHomePath,
        '/home_staff.html': staffHomePath
    };

    if (req.method === 'GET' && urlPath === '/books') {
        return BookController.getAllBooks(req, res);
    }

    if (req.method === 'POST' && urlPath === '/books') {
        return BookController.createBook(req, res);
    }

    if (req.method === 'POST' && urlPath === '/login') {
        try {
            const form = await readFormBody(req);
            const username = String(form.username || '').trim().toLowerCase();
            const password = String(form.password || '').trim();

            if (!username) {
                res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ error: 'User ID bat buoc' }));
                return;
            }

            if (password && password !== '1234') {
                console.warn('login password ignored for demo role routing:', username);
            }

            const isStaffLogin = username === 'admin' || username.startsWith('staff') || username.startsWith('staff_id');
            const role = isStaffLogin ? 'admin' : 'user';
            const homePath = role === 'admin' ? '/home_staff' : '/';
            res.writeHead(302, {
                Location: homePath,
                'Set-Cookie': `role=${role}; Path=/; HttpOnly`
            });
            res.end();
        } catch (error) {
            console.error('login error:', error);
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'Khong the xu ly dang nhap' }));
        }
        return;
    }

    const borrowMatch = urlPath.match(/^\/books\/([^/]+)\/borrow$/);
    if (req.method === 'POST' && borrowMatch) {
        return BookController.borrowBook(req, res, decodeURIComponent(borrowMatch[1]));
    }

    const returnMatch = urlPath.match(/^\/books\/([^/]+)\/return$/);
    if (req.method === 'POST' && returnMatch) {
        return BookController.returnBook(req, res, decodeURIComponent(returnMatch[1]));
    }

    if (req.method === 'GET' && urlPath.startsWith('/public/')) {
        const publicFilePath = path.join(__dirname, '..', urlPath);
        return fs.stat(publicFilePath, (err, stats) => {
            if (!err && stats.isFile()) {
                const ext = path.extname(publicFilePath).toLowerCase();
                const mime = ext === '.html'
                    ? 'text/html'
                    : ext === '.css'
                        ? 'text/css'
                        : ext === '.js'
                            ? 'application/javascript'
                            : ext === '.png'
                                ? 'image/png'
                                : ext === '.jpg' || ext === '.jpeg'
                                    ? 'image/jpeg'
                                    : 'text/plain';
                sendFile(res, publicFilePath, mime);
            } else {
                res.writeHead(404, { 'Content-Type': 'text/plain' });
                res.end('Not Found');
            }
        });
    }

    const bookIdMatch = urlPath.match(/^\/books\/([^/]+)$/);
    if (req.method === 'GET' && bookIdMatch) {
        return BookController.getBookById(req, res, decodeURIComponent(bookIdMatch[1]));
    }

    let viewPath = pageAliasMap[urlPath] || urlPath;

    if (viewPath === '' || viewPath === '/') {
        viewPath = role === 'admin' ? staffHomePath : userHomePath;
    }

    const filePath = path.join(__dirname, '..', 'view', viewPath);

    fs.stat(filePath, (err, stats) => {
        if (!err && stats.isFile()) {
            const ext = path.extname(filePath).toLowerCase();
            const mime = ext === '.html' ? 'text/html' : ext === '.css' ? 'text/css' : ext === '.js' ? 'application/javascript' : 'text/plain';
            sendFile(res, filePath, mime);
        } else {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Not Found');
        }
    });
};

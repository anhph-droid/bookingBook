const fs = require('fs');
const path = require('path');
const { sendFile } = require('../utils/httpHelpers');
const { handleBookRoute } = require('./bookRoutes');
const { handleBorrowRoute } = require('./borrowRoutes');
const { handleUserRoute } = require('./userRoutes');

const commonHomePath = 'common/home.html';
const userHomePath = 'user/home_use.html';
const staffHomePath = 'borrowBooking/home_staff.html';
const pageAliasMap = {
    '/': commonHomePath,
    '/home': commonHomePath,
    '/home.html': commonHomePath,
    '/home_user': 'user/home_use.html',
    '/home_user.html': 'user/home_use.html',
    '/home_ues': 'user/home_use.html',
    '/home_ues.html': 'user/home_use.html',
    '/searchBook': 'common/searchBook.html',
    '/searchBook.html': 'common/searchBook.html',
    '/browBook': 'user/browBook.html',
    '/browBook.html': 'user/browBook.html',
    '/mybrowbooking': 'user/mybrowbooking.html',
    '/mybrowbooking.html': 'user/mybrowbooking.html',
    '/createbooking': 'borrowBooking/createbooking.html',
    '/createbooking.html': 'borrowBooking/createbooking.html',
    '/staffBorrow': 'borrowBooking/staffBorrow.html',
    '/staffBorrow.html': 'borrowBooking/staffBorrow.html',
    '/returnConfirm': 'borrowBooking/staffBorrow.html',
    '/returnConfirm.html': 'borrowBooking/staffBorrow.html',
    '/home_staff': staffHomePath,
    '/home_staff.html': staffHomePath
};

exports.onRequests = async (req, res) => {
    const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const urlPath = reqUrl.pathname;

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

    if (await handleBookRoute(req, res, urlPath)) return;
    if (await handleBorrowRoute(req, res, urlPath)) return;
    if (await handleUserRoute(req, res, urlPath)) return;

    let viewPath = pageAliasMap[urlPath] || urlPath;

    if (viewPath === '' || viewPath === '/') {
        viewPath = userHomePath;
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

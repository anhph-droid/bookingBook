const BorrowController = require('../controller/borrowController');

async function handleBorrowRoute(req, res, urlPath) {
  const borrowMatch = urlPath.match(/^\/books\/([^/]+)\/borrow$/);
  if (req.method === 'POST' && borrowMatch) {
    await BorrowController.borrowBook(req, res, decodeURIComponent(borrowMatch[1]));
    return true;
  }

  const returnMatch = urlPath.match(/^\/books\/([^/]+)\/return$/);
  if (req.method === 'POST' && returnMatch) {
    await BorrowController.returnBook(req, res, decodeURIComponent(returnMatch[1]));
    return true;
  }

  if (req.method === 'GET' && urlPath === '/borrow-requests') {
    await BorrowController.getBorrowRequests(req, res);
    return true;
  }

  if (req.method === 'POST' && urlPath === '/borrow-requests') {
    await BorrowController.createBorrowRequest(req, res);
    return true;
  }

  const approveMatch = urlPath.match(/^\/borrow-requests\/([^/]+)\/approve$/);
  if (req.method === 'POST' && approveMatch) {
    await BorrowController.approveBorrowRequest(req, res, decodeURIComponent(approveMatch[1]));
    return true;
  }

  const rejectMatch = urlPath.match(/^\/borrow-requests\/([^/]+)\/reject$/);
  if (req.method === 'POST' && rejectMatch) {
    await BorrowController.rejectBorrowRequest(req, res, decodeURIComponent(rejectMatch[1]));
    return true;
  }

  return false;
}

module.exports = { handleBorrowRoute };

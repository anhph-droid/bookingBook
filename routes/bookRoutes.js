const BookController = require('../controller/bookController');

async function handleBookRoute(req, res, urlPath) {
  const bookIdMatch = urlPath.match(/^\/books\/([^/]+)$/);

  if (req.method === 'GET' && urlPath === '/books') {
    await BookController.getAllBooks(req, res);
    return true;
  }

  if (req.method === 'POST' && urlPath === '/books') {
    await BookController.createBook(req, res);
    return true;
  }

  if (req.method === 'GET' && bookIdMatch) {
    await BookController.getBookById(req, res, decodeURIComponent(bookIdMatch[1]));
    return true;
  }

  return false;
}

module.exports = { handleBookRoute };

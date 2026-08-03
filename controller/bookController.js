const BookModel = require("../model/book");
const BorrowRecordModel = require("../model/borrowRecord");

function sendJson(res, status, data) {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(data));
}

function readJsonBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";
        req.on("data", chunk => {
            body += chunk;
            if (body.length > 1_000_000) reject(new Error("Request body qua lon"));
        });
        req.on("end", () => {
            try { resolve(body ? JSON.parse(body) : {}); }
            catch { reject(new Error("Du lieu JSON khong hop le")); }
        });
        req.on("error", reject);
    });
}

function validateBook(book) {
    const required = ["book_id", "isbn", "title", "author", "publish_year"];
    const missing = required.filter(field => book[field] === undefined || String(book[field]).trim() === "");
    if (missing.length) return `Thieu truong bat buoc: ${missing.join(", ")}`;
    const year = Number(book.publish_year);
    if (!Number.isInteger(year) || year < 0 || year > new Date().getFullYear()) {
        return "publish_year phai la nam hop le va khong vuot qua nam hien tai";
    }
    if (book.quantity !== undefined && (!Number.isInteger(Number(book.quantity)) || Number(book.quantity) < 1)) {
        return "quantity phai la so nguyen lon hon 0";
    }
    return null;
}

async function getAllBooks(req, res) {
    try {
        const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
        const books = await BookModel.getBooks({
            keyword: url.searchParams.get("keyword")?.trim(),
            author: url.searchParams.get("author")?.trim(),
            status: url.searchParams.get("status")?.trim()
        });
        sendJson(res, 200, books);
    } catch (error) {
        console.error("getAllBooks error:", error);
        sendJson(res, 500, { error: "Khong the lay du lieu sach", details: error.message });
    }
}

async function getBookById(req, res, bookId) {
    try {
        const book = await BookModel.getBookById(bookId);
        if (!book) return sendJson(res, 404, { error: "Khong tim thay sach" });
        sendJson(res, 200, book);
    } catch (error) {
        console.error("getBookById error:", error);
        sendJson(res, 500, { error: "Khong the lay thong tin sach", details: error.message });
    }
}

async function createBook(req, res) {
    try {
        const book = await readJsonBody(req);
        const validationError = validateBook(book);
        if (validationError) return sendJson(res, 400, { error: validationError });
        book.publish_year = Number(book.publish_year);
        if (book.quantity !== undefined) book.quantity = Number(book.quantity);
        const createdBook = await BookModel.createBook(book);
        sendJson(res, 201, createdBook);
    } catch (error) {
        if (error.number === 2627 || error.number === 2601) {
            return sendJson(res, 409, { error: "book_id hoac isbn da ton tai" });
        }
        console.error("createBook error:", error);
        sendJson(res, 500, { error: "Khong the them sach", details: error.message });
    }
}

async function changeBorrowStatus(res, bookId, action) {
    try {
        if (action === "borrow") {
            const book = await BookModel.getBookById(bookId);
            if (!book) return sendJson(res, 404, { error: "Khong tim thay sach" });
            if ((book.quantity ?? 0) < 1) {
                return sendJson(res, 409, { error: "So luong sach da het, khong the muon" });
            }
        }

        const updatedBook = action === "borrow"
            ? await BookModel.borrowBook(bookId)
            : await BookModel.returnBook(bookId);
        if (updatedBook) return sendJson(res, 200, updatedBook);

        const book = await BookModel.getBookById(bookId);
        if (!book) return sendJson(res, 404, { error: "Khong tim thay sach" });
        const message = action === "borrow"
            ? "Sach da duoc muon hoac chua san sang cho muon"
            : "Sach dang san sang trong kho, khong the tra";
        sendJson(res, 409, { error: message, status: book.status });
    } catch (error) {
        console.error(`${action}Book error:`, error);
        sendJson(res, 500, { error: "Khong the xu ly yeu cau", details: error.message });
    }
}

async function createBorrowRequest(req, res) {
    try {
        const payload = await readJsonBody(req);
        const borrowId = String(payload.borrow_id || `BR-${Date.now()}`).trim();
        const userId = String(payload.user_id || "").trim();
        const bookId = String(payload.book_id || "").trim();

        if (!userId || !bookId) {
            return sendJson(res, 400, { error: "user_id va book_id la bat buoc" });
        }

        const record = {
            borrow_id: borrowId,
            user_id: userId,
            book_id: bookId,
            approved_by: payload.approved_by || null,
            borrow_date: payload.borrow_date || new Date().toISOString(),
            approved_date: payload.approved_date || null,
            due_date: payload.due_date || null,
            return_date: payload.return_date || null,
            status: String(payload.status || "PENDING").toUpperCase()
        };

        const created = await BorrowRecordModel.createBorrowRequest(record);
        sendJson(res, 201, created);
    } catch (error) {
        console.error("createBorrowRequest error:", error);
        sendJson(res, 500, { error: "Khong the tao yeu cau muon sach", details: error.message });
    }
}

async function getBorrowRequests(req, res) {
    try {
        const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
        const status = url.searchParams.get("status")?.trim();
        const records = await BorrowRecordModel.getBorrowRequests({ status });
        sendJson(res, 200, records);
    } catch (error) {
        console.error("getBorrowRequests error:", error);
        sendJson(res, 500, { error: "Khong the lay danh sach yeu cau", details: error.message });
    }
}

async function updateBorrowRequestStatus(req, res, borrowId, status) {
    try {
        const existing = await BorrowRecordModel.getBorrowRequestById(borrowId);
        if (!existing) return sendJson(res, 404, { error: "Khong tim thay yeu cau muon sach" });

        if (status === "APPROVED") {
            const book = await BookModel.getBookById(existing.book_id);
            if (!book) return sendJson(res, 404, { error: "Khong tim thay sach" });
            if ((book.quantity ?? 0) < 1) {
                return sendJson(res, 409, { error: "So luong sach da het, khong the duyet" });
            }

            const updatedBook = await BookModel.borrowBook(existing.book_id);
            if (!updatedBook) {
                return sendJson(res, 409, { error: "Sach khong the duyet vao luc nay" });
            }
        }

        const updated = await BorrowRecordModel.updateBorrowRequestStatus(borrowId, {
            approved_by: "staff_id_01",
            approved_date: new Date().toISOString(),
            status,
            return_date: status === "REJECTED" ? existing.return_date : null
        });

        if (!updated) return sendJson(res, 404, { error: "Khong tim thay yeu cau muon sach" });
        sendJson(res, 200, updated);
    } catch (error) {
        console.error(`updateBorrowRequestStatus(${status}) error:`, error);
        sendJson(res, 500, { error: `Khong the ${status.toLowerCase()} yeu cau`, details: error.message });
    }
}

module.exports = {
    getAllBooks,
    getBookById,
    createBook,
    createBorrowRequest,
    getBorrowRequests,
    approveBorrowRequest: (req, res, id) => updateBorrowRequestStatus(req, res, id, "APPROVED"),
    rejectBorrowRequest: (req, res, id) => updateBorrowRequestStatus(req, res, id, "REJECTED"),
    borrowBook: (req, res, id) => changeBorrowStatus(res, id, "borrow"),
    returnBook: (req, res, id) => changeBorrowStatus(res, id, "return")
};

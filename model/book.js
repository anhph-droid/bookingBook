const sql = require("mssql");
const db = require("../config/dbConnect");

class BookModel {
    static async getBooks({ keyword, author, status } = {}) {
        const pool = await db.connect();
        const request = pool.request();
        const filters = [];

        if (keyword) {
            request.input("keyword", sql.NVarChar, `%${keyword}%`);
            filters.push("(title LIKE @keyword OR author LIKE @keyword OR isbn LIKE @keyword)");
        }
        if (author) {
            request.input("author", sql.NVarChar, `%${author}%`);
            filters.push("author LIKE @author");
        }
        if (status) {
            const normalizedStatus = status.toUpperCase();
            if (normalizedStatus === "AVAILABLE") {
                filters.push("status = 'ACTIVE'");
            } else {
                request.input("status", sql.VarChar, normalizedStatus);
                filters.push("status = @status");
            }
        }

        const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
        const result = await request.query(`SELECT * FROM dbo.Books ${where} ORDER BY title`);
        return result.recordset;
    }

    static async getAllBooks() {
        return this.getBooks();
    }

    static async searchBooks(keyword) {
        return this.getBooks({ keyword });
    }

    static async getBookById(bookId) {
        const pool = await db.connect();
        const result = await pool.request()
            .input("bookId", sql.VarChar, bookId)
            .query("SELECT * FROM dbo.Books WHERE book_id = @bookId");
        return result.recordset[0] || null;
    }

    static async createBook(book) {
        const pool = await db.connect();
        const result = await pool.request()
            .input("bookId", sql.VarChar, book.book_id)
            .input("isbn", sql.VarChar, book.isbn)
            .input("title", sql.NVarChar, book.title)
            .input("author", sql.NVarChar, book.author)
            .input("publisher", sql.NVarChar, book.publisher || null)
            .input("publishYear", sql.Int, book.publish_year)
            .input("category", sql.NVarChar, book.category || null)
            .input("quantity", sql.Int, book.quantity ?? 1)
            .query(`
                INSERT INTO dbo.Books
                    (book_id, isbn, title, author, publisher, publish_year, category, quantity, status)
                OUTPUT INSERTED.*
                VALUES
                    (@bookId, @isbn, @title, @author, @publisher, @publishYear, @category, @quantity, 'ACTIVE')
            `);
        return result.recordset[0];
    }

    static async borrowBook(bookId) {
        const pool = await db.connect();
        const result = await pool.request()
            .input("bookId", sql.VarChar, bookId)
            .query(`
                UPDATE dbo.Books
                SET quantity = quantity - 1,
                    updated_at = GETDATE()
                OUTPUT INSERTED.*
                WHERE book_id = @bookId AND status = 'ACTIVE' AND quantity > 0
            `);
        return result.recordset[0] || null;
    }

    static async returnBook(bookId) {
        const pool = await db.connect();
        const result = await pool.request()
            .input("bookId", sql.VarChar, bookId)
            .query(`
                UPDATE dbo.Books
                SET quantity = quantity + 1,
                    updated_at = GETDATE()
                OUTPUT INSERTED.*
                WHERE book_id = @bookId AND status = 'ACTIVE'
            `);
        return result.recordset[0] || null;
    }
}

module.exports = BookModel;

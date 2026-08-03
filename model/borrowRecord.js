const sql = require("mssql");
const db = require("../config/dbConnect");

class BorrowRecordModel {
    static async createBorrowRequest(record) {
        const pool = await db.connect();
        const result = await pool.request()
            .input("borrowId", sql.VarChar(20), record.borrow_id)
            .input("userId", sql.VarChar(20), record.user_id)
            .input("bookId", sql.VarChar(20), record.book_id)
            .input("approvedBy", sql.VarChar(20), record.approved_by ?? null)
            .input("borrowDate", sql.DateTime, record.borrow_date ? new Date(record.borrow_date) : undefined)
            .input("approvedDate", sql.DateTime, record.approved_date ? new Date(record.approved_date) : null)
            .input("dueDate", sql.DateTime, record.due_date ? new Date(record.due_date) : null)
            .input("returnDate", sql.DateTime, record.return_date ? new Date(record.return_date) : null)
            .input("status", sql.VarChar(20), record.status ?? "PENDING")
            .query(`
                INSERT INTO dbo.Borrow_Records1
                    (borrow_id, user_id, book_id, approved_by, borrow_date, approved_date, due_date, return_date, status)
                OUTPUT INSERTED.*
                VALUES
                    (@borrowId, @userId, @bookId, @approvedBy, @borrowDate, @approvedDate, @dueDate, @returnDate, @status)
            `);
        return result.recordset[0];
    }

    static async getBorrowRequests({ status } = {}) {
        const pool = await db.connect();
        const request = pool.request();
        const filters = [];

        if (status) {
            request.input("status", sql.VarChar(20), status.toUpperCase());
            filters.push("status = @status");
        }

        const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
        const result = await request.query(`
            SELECT * FROM dbo.Borrow_Records1 ${where}
            ORDER BY borrow_date DESC
        `);
        return result.recordset;
    }

    static async getBorrowRequestById(borrowId) {
        const pool = await db.connect();
        const result = await pool.request()
            .input("borrowId", sql.VarChar(20), borrowId)
            .query("SELECT * FROM dbo.Borrow_Records1 WHERE borrow_id = @borrowId");
        return result.recordset[0] || null;
    }

    static async updateBorrowRequestStatus(borrowId, data) {
        const pool = await db.connect();
        const request = pool.request()
            .input("borrowId", sql.VarChar(20), borrowId)
            .input("approvedBy", sql.VarChar(20), data.approved_by ?? null)
            .input("approvedDate", sql.DateTime, data.approved_date ? new Date(data.approved_date) : null)
            .input("status", sql.VarChar(20), data.status)
            .input("returnDate", sql.DateTime, data.return_date ? new Date(data.return_date) : null);

        const result = await request.query(`
            UPDATE dbo.Borrow_Records1
            SET
                approved_by = @approvedBy,
                approved_date = @approvedDate,
                status = @status,
                return_date = @returnDate
            OUTPUT INSERTED.*
            WHERE borrow_id = @borrowId
        `);
        return result.recordset[0] || null;
    }
}

module.exports = BorrowRecordModel;

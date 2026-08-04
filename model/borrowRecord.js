const prisma = require('../prisma/client');

class BorrowRecordModel {
    static async createBorrowRequest(record) {
        return prisma.borrowRecord1.create({
            data: {
                borrow_id: record.borrow_id,
                user_id: record.user_id,
                book_id: record.book_id,
                approved_by: record.approved_by ?? null,
                borrow_date: record.borrow_date ? new Date(record.borrow_date) : new Date(),
                approved_date: record.approved_date ? new Date(record.approved_date) : null,
                due_date: record.due_date ? new Date(record.due_date) : null,
                return_date: record.return_date ? new Date(record.return_date) : null,
                status: String(record.status || 'PENDING').toUpperCase(),
            },
        });
    }

    static async getBorrowRequests({ status } = {}) {
        const where = status ? { status: String(status).toUpperCase() } : {};
        return prisma.borrowRecord1.findMany({
            where,
            orderBy: { borrow_date: 'desc' },
        });
    }

    static async getBorrowRequestById(borrowId) {
        return prisma.borrowRecord1.findUnique({ where: { borrow_id: borrowId } });
    }

    static async updateBorrowRequestStatus(borrowId, data) {
        return prisma.borrowRecord1.update({
            where: { borrow_id: borrowId },
            data: {
                approved_by: data.approved_by ?? null,
                approved_date: data.approved_date ? new Date(data.approved_date) : null,
                status: String(data.status).toUpperCase(),
                return_date: data.return_date ? new Date(data.return_date) : null,
            },
        });
    }
}

module.exports = BorrowRecordModel;

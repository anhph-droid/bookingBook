const prisma = require('../prisma/client');

class BookModel {
    static async getBooks({ keyword, author, status } = {}) {
        const where = {};
        const search = keyword?.trim();
        const authorFilter = author?.trim();

        if (search) {
            where.OR = [
                { title: { contains: search } },
                { author: { contains: search } },
                { isbn: { contains: search } },
            ];
        }

        if (authorFilter) {
            where.author = { contains: authorFilter };
        }

        if (status) {
            const normalizedStatus = status.toUpperCase();
            if (normalizedStatus === 'AVAILABLE') {
                where.status = 'ACTIVE';
            } else {
                where.status = normalizedStatus;
            }
        }

        return prisma.book.findMany({
            where,
            orderBy: { title: 'asc' },
        });
    }

    static async getAllBooks() {
        return this.getBooks();
    }

    static async searchBooks(keyword) {
        return this.getBooks({ keyword });
    }

    static async getBookById(bookId) {
        return prisma.book.findUnique({ where: { book_id: bookId } });
    }

    static async createBook(book) {
        return prisma.book.create({
            data: {
                book_id: book.book_id,
                isbn: book.isbn || null,
                title: book.title,
                author: book.author,
                publisher: book.publisher || null,
                category: book.category || null,
                publish_year: Number(book.publish_year),
                quantity: Number(book.quantity ?? 1),
                status: 'ACTIVE',
            },
        });
    }

    static async borrowBook(bookId) {
        return prisma.$transaction(async (tx) => {
            const existing = await tx.book.findUnique({ where: { book_id: bookId } });
            if (!existing || existing.status !== 'ACTIVE' || existing.quantity <= 0) {
                return null;
            }
            return tx.book.update({
                where: { book_id: bookId },
                data: {
                    quantity: existing.quantity - 1,
                    updated_at: new Date(),
                },
            });
        });
    }

    static async returnBook(bookId) {
        return prisma.$transaction(async (tx) => {
            const existing = await tx.book.findUnique({ where: { book_id: bookId } });
            if (!existing || existing.status !== 'ACTIVE') {
                return null;
            }
            return tx.book.update({
                where: { book_id: bookId },
                data: {
                    quantity: existing.quantity + 1,
                    updated_at: new Date(),
                },
            });
        });
    }
}

module.exports = BookModel;

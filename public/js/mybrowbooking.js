const tbody = document.getElementById("borrowBody");

function getBorrowRecords() {
  const borrowedBooks = JSON.parse(
    localStorage.getItem("borrowedBooks") || "[]",
  );
  const pendingRequests = JSON.parse(
    localStorage.getItem("borrowRequests") || "[]",
  );

  const records = [];

  pendingRequests.forEach((request) => {
    records.push({
      ...request,
      status: request.status || "Pending",
      isPending: true,
      source: "request",
    });
  });

  borrowedBooks.forEach((book) => {
    records.push({
      ...book,
      status: book.status || "Borrowing",
      isPending: false,
      source: "borrowed",
    });
  });

  return records.sort((a, b) => {
    const timeA = new Date(a.requested_at || a.borrow_date || 0).getTime();
    const timeB = new Date(b.requested_at || b.borrow_date || 0).getTime();
    return timeB - timeA;
  });
}

function renderBorrowRecords() {
  const records = getBorrowRecords();

  if (!records.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7">Bạn chưa có yêu cầu hoặc cuốn sách nào.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = records
    .map((book, index) => {
      let color = "pending";
      if (book.status === "Borrowing") color = "borrowing";
      else if (book.status === "Returned") color = "returned";
      else if (book.status === "Rejected") color = "overdue";
      else if (book.status === "Pending") color = "pending";
      else if (book.status === "Approved") color = "borrowing";
      else if (book.status === "Return Pending") color = "return-pending";
      else color = "overdue";

      const actionCell =
        book.isPending && book.status !== "Rejected"
          ? '<span class="status pending">Pending</span>'
          : book.isPending && book.status === "Rejected"
          ? '<span class="status overdue">Rejected</span>'
          : book.status === "Return Pending"
          ? '<span class="status return-pending">Waiting staff confirmation</span>'
          : book.status === "Returned"
          ? '<span class="status returned">Returned</span>'
          : book.status === "Approved"
          ? `<button class="return-btn" data-book-id="${book.book_id}">Return Book</button>`
          : `<button class="return-btn" data-book-id="${book.book_id}">Return Book</button>`;

      return `
        <tr>
          <td>${index + 1}</td>
          <td>${book.book_id}</td>
          <td>${book.title}</td>
          <td>${book.borrow_date || "-"}</td>
          <td>${book.due_date || "-"}</td>
          <td>
            <span class="status ${color}">${book.status}</span>
          </td>
          <td>${actionCell}</td>
        </tr>
      `;
    })
    .join("");
}

async function returnBorrowedBookById(bookId) {
  const confirmed = confirm(
    `Bạn có chắc muốn gửi yêu cầu trả sách ${bookId}?`,
  );
  if (!confirmed) return;

  try {
    const storedBooks = JSON.parse(
      localStorage.getItem("borrowedBooks") || "[]",
    );
    const targetBook = storedBooks.find(
      (book) => book.book_id === bookId,
    );

    if (!targetBook) {
      throw new Error("Không tìm thấy sách trong danh sách đang mượn.");
    }

    const updatedBooks = storedBooks.map((book) =>
      book.book_id === bookId
        ? { ...book, status: "Return Pending" }
        : book,
    );

    localStorage.setItem("borrowedBooks", JSON.stringify(updatedBooks));
    alert(
      "Yêu cầu trả sách đã được gửi cho staff, vui lòng chờ xác nhận.",
    );
    window.location.reload();
  } catch (error) {
    alert(error.message);
  }
}

tbody.addEventListener("click", async (event) => {
  const target = event.target;
  if (!target.classList.contains("return-btn")) return;

  const bookId = target.dataset.bookId;
  await returnBorrowedBookById(bookId);
});

renderBorrowRecords();

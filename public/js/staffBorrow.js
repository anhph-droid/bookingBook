const messageBox = document.getElementById("messageBox");
const requestList = document.getElementById("requestList");
const borrowedList = document.getElementById("borrowedList");
const returnList = document.getElementById("returnList");

function showMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = `message show ${type}`;
}

function getBorrowRequests() {
  try {
    return JSON.parse(localStorage.getItem("borrowRequests") || "[]");
  } catch {
    return [];
  }
}

function saveBorrowRequests(requests) {
  localStorage.setItem("borrowRequests", JSON.stringify(requests));
}

function getBorrowedBooks() {
  try {
    return JSON.parse(localStorage.getItem("borrowedBooks") || "[]");
  } catch {
    return [];
  }
}

function renderBorrowedBooks() {
  const borrowedBooks = getBorrowedBooks();
  if (!borrowedBooks.length) {
    borrowedList.innerHTML =
      '<div class="empty-state">No borrowed books yet.</div>';
    return;
  }

  borrowedList.innerHTML = borrowedBooks
    .map(
      (book) => `
        <div class="borrowed-item">
          <strong>${book.title || "Untitled Book"}</strong>
          <p><strong>Book ID:</strong> ${book.book_id || "-"}</p>
          <p><strong>Customer:</strong> ${book.user_name || book.borrower || "-"}</p>
          <p><strong>Phone:</strong> ${book.phone || "-"}</p>
          <p><strong>Email:</strong> ${book.email || "-"}</p>
          <p><strong>Status:</strong> ${book.status || "Borrowing"}</p>
        </div>
      `,
    )
    .join("");
}

function renderReturnRequests() {
  const borrowedBooks = getBorrowedBooks();
  const pendingReturns = borrowedBooks.filter(
    (book) => book.status === "Return Pending",
  );

  if (!pendingReturns.length) {
    returnList.innerHTML =
      '<div class="empty-state">No return requests waiting for confirmation.</div>';
    return;
  }

  returnList.innerHTML = pendingReturns
    .map(
      (book) => `
        <div class="request-item">
          <h3>${book.title || "Untitled Book"}</h3>
          <p><strong>Customer:</strong> ${book.user_name || book.borrower || "Unknown"}</p>
          <p><strong>Phone:</strong> ${book.phone || "-"}</p>
          <p><strong>Email:</strong> ${book.email || "-"}</p>
          <p><strong>Book ID:</strong> ${book.book_id || "-"}</p>
          <p><strong>Borrow Date:</strong> ${book.borrow_date || "-"}</p>
          <p><strong>Due Date:</strong> ${book.due_date || "-"}</p>
          <div class="request-status return-pending">Return Pending</div>
          <div class="request-actions">
            <button type="button" data-action="confirm-return" data-book-id="${book.book_id}">Confirm received</button>
            <button type="button" class="reject-btn" data-action="reject-return" data-book-id="${book.book_id}">Reject return</button>
          </div>
        </div>
      `,
    )
    .join("");
}

function renderBorrowRequests() {
  const requests = getBorrowRequests();

  if (!requests.length) {
    requestList.innerHTML =
      '<div class="empty-state">No pending borrow requests yet.</div>';
    return;
  }

  requestList.innerHTML = requests
    .map((request) => {
      const status = request.status || "Pending";
      const statusClass = status.replace(/\s+/g, "-").toLowerCase();
      const actionButtons =
        status === "Rejected"
          ? `<div class="request-status rejected">Rejected</div>`
          : status === "Approved"
          ? `<div class="request-status approved">Approved</div>`
          : status === "Return Pending"
          ? `<div class="request-actions">
                <button type="button" data-action="receive" data-request-id="${request.request_id}">Confirm received</button>
                <button type="button" class="reject-btn" data-action="reject-return" data-request-id="${request.request_id}">Reject return</button>
              </div>`
          : `
                <div class="request-actions">
                  <button type="button" data-action="approve" data-request-id="${request.request_id}">Approve</button>
                  <button type="button" class="reject-btn" data-action="reject" data-request-id="${request.request_id}">Reject</button>
                </div>`;

      return `
        <div class="request-item">
          <h3>${request.title || "Untitled Book"}</h3>
          <p><strong>Customer:</strong> ${request.user_name || request.user_id || "Unknown"}</p>
          <p><strong>Phone:</strong> ${request.phone || "-"}</p>
          <p><strong>Email:</strong> ${request.user_email || "-"}</p>
          <p><strong>Book ID:</strong> ${request.book_id || "-"}</p>
          <p><strong>Borrow Date:</strong> ${request.borrow_date || "-"}</p>
          <p><strong>Return Date:</strong> ${request.due_date || "-"}</p>
          <p><strong>Note:</strong> ${request.note || "-"}</p>
          <div class="request-status ${statusClass}">Status: ${status}</div>
          ${actionButtons}
        </div>
      `;
    })
    .join("");
}

function updateBookStatus(bookId, status) {
  const storedBorrowedBooks = JSON.parse(
    localStorage.getItem("borrowedBooks") || "[]",
  );
  const updatedBooks = storedBorrowedBooks.map((book) =>
    book.book_id === bookId ? { ...book, status } : book,
  );
  localStorage.setItem("borrowedBooks", JSON.stringify(updatedBooks));
  return updatedBooks;
}

requestList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-request-id]");
  if (!button) return;

  const { action, requestId } = button.dataset;
  const requests = getBorrowRequests();
  const targetRequest = requests.find(
    (item) => item.request_id === requestId,
  );

  if (!targetRequest) return;

  if (action === "reject") {
    const updatedRequests = requests.filter(
      (item) => item.request_id !== requestId,
    );
    saveBorrowRequests(updatedRequests);
    renderBorrowRequests();
    showMessage(
      `Rejected request for ${targetRequest.title}.`,
      "success",
    );
    return;
  }

  if (action === "reject-return") {
    const updatedRequests = requests.filter(
      (item) => item.request_id !== requestId,
    );
    saveBorrowRequests(updatedRequests);
    renderBorrowRequests();
    renderReturnRequests();
    renderBorrowedBooks();
    showMessage(
      `Rejected return request for ${targetRequest.title}.`,
      "success",
    );
    return;
  }

  if (action === "receive") {
    updateBookStatus(targetRequest.book_id, "Returned");

    const updatedRequests = requests.filter(
      (item) => item.request_id !== requestId,
    );
    saveBorrowRequests(updatedRequests);
    renderBorrowRequests();
    renderReturnRequests();
    renderBorrowedBooks();
    showMessage(
      `Marked ${targetRequest.title} as received and returned.`,
      "success",
    );
    return;
  }

  try {
    const response = await fetch(
      `/books/${encodeURIComponent(targetRequest.book_id)}/borrow`,
      {
        method: "POST",
      },
    );
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to approve request.");
    }

    const storedBorrowedBooks = JSON.parse(
      localStorage.getItem("borrowedBooks") || "[]",
    );

    storedBorrowedBooks.unshift({
      book_id: targetRequest.book_id,
      title: targetRequest.title,
      author: targetRequest.author,
      borrow_date: targetRequest.borrow_date,
      due_date: targetRequest.due_date,
      status: "Borrowing",
      borrower: targetRequest.user_name || targetRequest.user_id,
      user_name: targetRequest.user_name || targetRequest.user_id,
      phone: targetRequest.phone || "-",
      email: targetRequest.user_email,
    });

    localStorage.setItem(
      "borrowedBooks",
      JSON.stringify(storedBorrowedBooks),
    );

    const updatedRequests = requests.filter(
      (item) => item.request_id !== requestId,
    );
    saveBorrowRequests(updatedRequests);
    renderBorrowRequests();
    renderReturnRequests();
    renderBorrowedBooks();
    showMessage(
      `Approved borrow request for ${targetRequest.user_id} on ${targetRequest.title}.`,
      "success",
    );
  } catch (error) {
    showMessage(error.message, "error");
  }
});

returnList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-book-id]");
  if (!button) return;

  const { action, bookId } = button.dataset;

  if (action === "confirm-return") {
    updateBookStatus(bookId, "Returned");
    showMessage("Return request confirmed.", "success");
  } else {
    updateBookStatus(bookId, "Borrowing");
    showMessage("Return request rejected.", "success");
  }

  renderBorrowRequests();
  renderReturnRequests();
  renderBorrowedBooks();
});

renderBorrowRequests();
renderReturnRequests();
renderBorrowedBooks();

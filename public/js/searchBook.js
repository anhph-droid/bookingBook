let allBooks = [];

const searchMessage = document.getElementById("searchMessage");
const searchForm = document.getElementById("searchForm");
const keywordInput = document.getElementById("keyword");
const statusInput = document.getElementById("statusFilter");
const detailModalOverlay = document.getElementById("detailModalOverlay");
const closeDetailModal = document.getElementById("closeDetailModal");

function showSearchMessage(message) {
  searchMessage.textContent = message;
  searchMessage.classList.add("show");
}

function hideSearchMessage() {
  searchMessage.textContent = "";
  searchMessage.classList.remove("show");
}

async function loadBooks(keyword = "", status = "") {
  try {
    const params = new URLSearchParams();
    if (keyword) params.set("keyword", keyword);
    if (status) params.set("status", status);
    const query = params.toString() ? `?${params.toString()}` : "";
    const response = await fetch(`/books${query}`);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    allBooks = Array.isArray(data) ? data : [];
    renderTable(allBooks);

    if (!allBooks.length) {
      showSearchMessage("Khong tim thay sach tren he thong.");
    } else {
      hideSearchMessage();
    }
  } catch (error) {
    console.error(error);
    document.getElementById("bookTable").innerHTML = `
      <tr>
        <td colspan="9">Không thể tải sách từ database. Vui lòng kiểm tra kết nối SQL Server.</td>
      </tr>
    `;
    showSearchMessage(
      "Không thể tải sách từ database. Vui lòng kiểm tra kết nối SQL Server.",
    );
  }
}

function canBorrowBook(book) {
  return book.status === "ACTIVE" && Number(book.quantity ?? 0) > 0;
}

function openBookDetail(book) {
  const content = document.getElementById("detailModalContent");

  content.innerHTML = `
    <p><strong>Book ID:</strong> ${book.book_id || "-"}</p>
    <p><strong>ISBN:</strong> ${book.isbn || "-"}</p>
    <p><strong>Title:</strong> ${book.title || "-"}</p>
    <p><strong>Author:</strong> ${book.author || "-"}</p>
    <p><strong>Category:</strong> ${book.category || "-"}</p>
    <p><strong>Publish Year:</strong> ${book.publish_year || "-"}</p>
    <p><strong>Status:</strong> ${book.status || "-"}</p>
    <p><strong>Quantity:</strong> ${book.quantity ?? 0}</p>
  `;

  detailModalOverlay.classList.add("show");
}

function renderTable(books) {
  let html = "";

  if (!books.length) {
    html = `
      <tr>
        <td colspan="9">Không có dữ liệu sách.</td>
      </tr>
    `;
    document.getElementById("bookTable").innerHTML = html;
    return;
  }

  books.forEach((book) => {
    const isBorrowable = canBorrowBook(book);
    const detailButton = `<button type="button" class="detail-btn" data-book-id="${book.book_id}">View Detail</button>`;
    const actionHtml = isBorrowable
      ? `${detailButton}<a class="borrow-btn" href="/browBook?bookId=${encodeURIComponent(book.book_id)}">Borrow</a>`
      : `${detailButton}<span class="borrow-btn borrow-disabled">Unavailable</span>`;

    html += `
      <tr>
        <td>${book.book_id}</td>
        <td>${book.isbn}</td>
        <td>${book.title}</td>
        <td>${book.author}</td>
        <td>${book.category}</td>
        <td>${book.publish_year}</td>
        <td>${book.status}</td>
        <td>${book.quantity}</td>
        <td>${actionHtml}</td>
      </tr>
    `;
  });

  document.getElementById("bookTable").innerHTML = html;
}

function searchBook() {
  const keyword = keywordInput.value.trim();
  const status = statusInput.value;
  return loadBooks(keyword, status);
}

function resetSearch() {
  keywordInput.value = "";
  statusInput.value = "";
  return loadBooks();
}

function returnBook(bookId) {
  return fetch(`/books/${encodeURIComponent(bookId)}/return`, { method: "POST" })
    .then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to return the book.");
      alert("Book returned successfully.");
      return loadBooks();
    });
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  searchBook();
});

document.getElementById("searchButton").addEventListener("click", searchBook);
document.getElementById("resetButton").addEventListener("click", resetSearch);

document.getElementById("bookTable").addEventListener("click", (event) => {
  const target = event.target;
  if (target.classList.contains("detail-btn")) {
    const bookId = target.dataset.bookId;
    const book = allBooks.find((item) => item.book_id === bookId);
    if (book) {
      openBookDetail(book);
    }
  }
});

closeDetailModal.addEventListener("click", () => {
  detailModalOverlay.classList.remove("show");
});

detailModalOverlay.addEventListener("click", (event) => {
  if (event.target === detailModalOverlay) {
    detailModalOverlay.classList.remove("show");
  }
});

loadBooks();

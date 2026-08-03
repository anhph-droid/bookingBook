const params = new URLSearchParams(window.location.search);
const bookId = params.get("bookId");
const message = document.getElementById("message");
const phoneInput = document.getElementById("phone");
const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const noteInput = document.getElementById("note");
const returnDateInput = document.getElementById("returnDate");
const borrowDateInput = document.getElementById("borrowDate");

document.getElementById("borrowDate").value = new Date()
  .toISOString()
  .slice(0, 10);

let selectedBook = null;

async function loadBook() {
  if (!bookId) return;
  try {
    const response = await fetch(`/books/${encodeURIComponent(bookId)}`);
    if (!response.ok) throw new Error("Book not found");
    selectedBook = await response.json();
    document.getElementById("bookDetail").innerHTML = `
      <div class="book-title">${selectedBook.title || "Untitled"}</div>
      <div class="book-info"><strong>Author:</strong> ${selectedBook.author || "-"}<br>
      <strong>ISBN:</strong> ${selectedBook.isbn || "-"}<br>
      <strong>Category:</strong> ${selectedBook.category || "-"}<br>
      <strong>Available quantity:</strong> ${selectedBook.quantity ?? 0}</div>
      <span class="status">${selectedBook.status || "Unknown"}</span>`;

    const submitButton = document.querySelector("#borrowForm button[type='submit']");
    if ((selectedBook.quantity ?? 0) < 1) {
      submitButton.disabled = true;
      submitButton.style.opacity = "0.6";
      submitButton.style.cursor = "not-allowed";
      message.textContent = "Số lượng sách hiện đã hết, không thể mượn.";
    }
  } catch (error) {
    message.textContent = "Unable to load selected book.";
  }
}

function validateForm() {
  const fullName = fullNameInput.value.trim();
  const email = emailInput.value.trim();
  const phone = phoneInput.value.trim();
  const borrowDate = borrowDateInput.value;
  const returnDate = returnDateInput.value;
  const today = new Date().toISOString().slice(0, 10);

  if (!fullName || !email || !phone) {
    message.textContent = "Please enter your full name, email and phone.";
    return false;
  }

  if (borrowDate < today) {
    message.textContent = "Borrow date cannot be earlier than today.";
    return false;
  }
  if (returnDate <= borrowDate) {
    message.textContent = "Return date must be after borrow date.";
    return false;
  }

  if ((selectedBook?.quantity ?? 0) < 1) {
    message.textContent = "Số lượng sách đã hết, không thể mượn.";
    return false;
  }

  return true;
}

document.getElementById("borrowForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!bookId) {
    message.textContent = "Please select a book from the search page first.";
    return;
  }

  if (!validateForm()) return;

  const fullName = fullNameInput.value.trim();
  const email = emailInput.value.trim();
  const phone = phoneInput.value.trim();
  const note = noteInput.value.trim();
  const returnDate = returnDateInput.value;
  const borrowDate = borrowDateInput.value;

  try {
    const pendingRequests = JSON.parse(
      localStorage.getItem("borrowRequests") || "[]",
    );

    pendingRequests.unshift({
      request_id: `req-${Date.now()}`,
      user_id: fullName,
      user_name: fullName,
      phone: phone,
      user_email: email,
      book_id: selectedBook.book_id,
      title: selectedBook.title,
      author: selectedBook.author,
      borrow_date: borrowDate,
      due_date: returnDate,
      note: note || "",
      status: "Pending",
      requested_at: new Date().toISOString(),
    });

    localStorage.setItem("borrowRequests", JSON.stringify(pendingRequests));

    message.className = "message success";
    message.textContent = "Borrow request sent to staff for approval.";
  } catch (error) {
    message.className = "message";
    message.textContent = error.message;
  }
});

loadBook();

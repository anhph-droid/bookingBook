const publishYearInput = document.getElementById("publish_year");
const currentYear = new Date().getFullYear();
let lastValidPublishYear = "";

publishYearInput.max = String(currentYear);

publishYearInput.addEventListener("input", () => {
  const rawValue = publishYearInput.value.trim();

  if (rawValue === "") {
    lastValidPublishYear = "";
    publishYearInput.setCustomValidity("");
    return;
  }

  const value = Number(rawValue);

  if (!Number.isInteger(value) || value > currentYear) {
    publishYearInput.setCustomValidity(
      "Năm xuất bản không được vượt quá năm hiện tại.",
    );
    publishYearInput.reportValidity();
    publishYearInput.value = lastValidPublishYear;
    return;
  }

  publishYearInput.setCustomValidity("");
  lastValidPublishYear = rawValue;
});

document.getElementById("bookForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const book = {
    book_id: document.getElementById("book_id").value.trim(),
    title: document.getElementById("title").value.trim(),
    author: document.getElementById("author").value.trim(),
    isbn: document.getElementById("isbn").value.trim(),
    publish_year: Number(document.getElementById("publish_year").value),
    category: document.getElementById("category").value.trim(),
    quantity: Number(document.getElementById("quantity").value),
  };

  try {
    const response = await fetch("/books", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(book),
    });

    const result = await response.json();

    if (response.ok) {
      alert("Thêm sách thành công!");
      document.getElementById("bookForm").reset();
    } else {
      alert(result.error);
    }
  } catch (err) {
    alert(err.message);
  }
});

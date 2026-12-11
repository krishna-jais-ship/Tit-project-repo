const guestLoginForm = document.getElementById("guestLoginForm");
const authMessage = document.getElementById("authMessage");
const phoneInput = document.getElementById("phone");
const nameInput = document.getElementById("name");

function showMessage(text, isSuccess = false) {
  authMessage.textContent = text;
  authMessage.classList.toggle("success", isSuccess);
}

guestLoginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = guestLoginForm.querySelector("button");
  button.disabled = true;
  const name = nameInput.value
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
  const phone = `+91${phoneInput.value.replace(/\D/g, "")}`;
  try {
    localStorage.setItem("titVaultUser", JSON.stringify({ name, phone }));
  } catch {
    showMessage("Browser storage unavailable. Please enable local storage and try again.");
    button.disabled = false;
    return;
  }
  showMessage(`Welcome, ${name}!`, true);
  setTimeout(() => {
    window.location.href = "index.html";
  }, 500);
});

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

  const name = nameInput.value.trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map(part =>
      part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
    )
    .join(" ");

  const phone = `+91${phoneInput.value.replace(/\D/g, "")}`;
  const consent = document.getElementById("consent").checked;

  try {
    const response = await fetch("/api/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ name, phone, consent })
    });

    if (!response.ok) {
      throw new Error("Registration failed");
    }

    localStorage.setItem("titVaultUser", JSON.stringify({
  name: name,
  phone: phone
}));

showMessage(`Welcome, ${name}!`, true);

setTimeout(() => {
  window.location.href = "index.html";
}, 500);

  } catch (error) {
    showMessage("Database is currently in maintanance.");
    button.disabled = false;
  }
});
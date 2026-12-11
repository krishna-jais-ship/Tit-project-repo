function getSavedUser() {
  try {
    const user = JSON.parse(localStorage.getItem("titVaultUser") || "null");
    return user && user.name && user.phone ? user : null;
  } catch {
    localStorage.removeItem("titVaultUser");
    return null;
  }
}

if (!getSavedUser()) {
  window.location.replace("login.html");
}

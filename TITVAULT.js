const resources = [
  {
    set: "A",
    title: "Set A — Subjects",
    type: "Notes",
    sem: "Friend ke subjects",
    desc: "Set A ka subject data aur resources yahan add kiye jayenge.",
    link: "#"
  },
  {
    set: "B",
    title: "Engineering Mathematics",
    type: "Notes",
    sem: "Semester 1",
    desc: "Differential equations, matrices aur important solved examples ke notes.",
    link: "#"
  },
  {
    set: "B",
    title: "Engineering Physics",
    type: "Notes",
    sem: "Semester 1",
    desc: "Engineering Physics ke units, formulas aur exam notes.",
    link: "#"
  },
  {
    set: "B",
    title: "Engineering Mechanics",
    type: "Notes",
    sem: "Semester 1",
    desc: "Engineering Mechanics ke concepts, numerical aur solved problems.",
    link: "#"
  },
  {
    set: "B",
    title: "Element of Civil & Mechanical Engineering",
    type: "Notes",
    sem: "Semester 1",
    desc: "Civil aur Mechanical Engineering ke basic elements, topics aur notes.",
    link: "#"
  }
];

let activeType = "ALL";
let activeSet = "ALL";
let searchQuery = "";

const resourceGrid = document.getElementById("resourceGrid");
const searchInput = document.getElementById("searchInput");
const filterBtns = document.querySelectorAll(".filter-btn");
const setBtns = document.querySelectorAll(".set-btn");
const requestForm = document.getElementById("requestForm");
const reqMsg = document.getElementById("reqMsg");

function renderResources() {
  const filtered = resources.filter((item) => {
    const matchesType = activeType === "ALL" || item.type === activeType;
    const matchesSet = activeSet === "ALL" || item.set === activeSet;
    const text = `${item.title} ${item.type} ${item.sem} ${item.desc} Set ${item.set}`.toLowerCase();
    const matchesSearch = text.includes(searchQuery.toLowerCase());
    return matchesSet && matchesType && matchesSearch;
  });

  if (filtered.length === 0) {
    resourceGrid.innerHTML = `<p style="color:#6b7280;">Is search ya filter ke hisaab se koi resource nahi mila.</p>`;
    return;
  }

  resourceGrid.innerHTML = filtered
    .map(
      (item) => `
      <article class="res-card set-${item.set.toLowerCase()}">
        <div>
          <span class="res-type">${item.type}</span>
          <h3>${item.title}</h3>
          <div class="res-meta">${item.sem}</div>
          <p>${item.desc}</p>
        </div>
        <a class="open-link" href="${item.link}" target="_blank" rel="noopener">Open Resource</a>
      </article>
    `
    )
    .join("");
}

searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value.trim();
  renderResources();
});

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeType = btn.dataset.type;
    renderResources();
  });
});

setBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    setBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeSet = btn.dataset.set;
    renderResources();
  });
});

requestForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const subject = document.getElementById("reqSubject").value.trim();
  const type = document.getElementById("reqType").value;
  const details = document.getElementById("reqDetails").value.trim();

  const savedRequests = JSON.parse(localStorage.getItem("titVaultRequests")) || [];
  savedRequests.push({ subject, type, details, date: new Date().toLocaleDateString() });
  localStorage.setItem("titVaultRequests", JSON.stringify(savedRequests));

  requestForm.reset();
  reqMsg.textContent = "Request/link save ho gaya hai!";
  setTimeout(() => (reqMsg.textContent = ""), 3000);
});

renderResources();

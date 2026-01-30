const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const state = {
  photoURL: "",
  template: "1",
  accent: getComputedStyle(document.documentElement)
    .getPropertyValue("--accent")
    .trim(),
  dark: false,
  data: {},
};

function setAccent(hex) {
  document.documentElement.style.setProperty("--accent", hex);
  state.accent = hex;
  persist();
  render();
}
function setTemplate(val) {
  state.template = String(val);
  persist();
  render();
}
function setDark(on) {
  document.body.classList.toggle("dark", on);
  state.dark = on;
  persist();
}

function persist() {
  localStorage.setItem(
    "resumeCraft",
    JSON.stringify({
      photoURL: state.photoURL,
      template: state.template,
      accent: state.accent,
      dark: state.dark,
      data: collect(),
    })
  );
}
function restore() {
  const raw = localStorage.getItem("resumeCraft");
  if (!raw) return;
  try {
    const obj = JSON.parse(raw);
    if (obj.accent) setAccent(obj.accent);
    if (obj.template) setTemplate(obj.template);
    if (obj.dark) setDark(obj.dark);
    if (obj.data) {
      for (const [k, v] of Object.entries(obj.data)) {
        const el = document.getElementById(k);
        if (el) el.value = v;
      }
    }
    if (obj.photoURL) {
      state.photoURL = obj.photoURL;
      $(
        "#dropzone"
      ).innerHTML = `<img src="${state.photoURL}" alt="photo"> Uploaded`;
    }
  } catch (e) {
    console.warn("restore failed", e);
  }
}

// -------------------------------------
// DRAG & DROP PHOTO
// -------------------------------------
const drop = $("#dropzone");
const fileInput = $("#photoInput");
drop.addEventListener("click", () => fileInput.click());
drop.addEventListener("dragover", (e) => {
  e.preventDefault();
  drop.classList.add("drag");
});
drop.addEventListener("dragleave", () => drop.classList.remove("drag"));
drop.addEventListener("drop", (e) => {
  e.preventDefault();
  drop.classList.remove("drag");
  const file = e.dataTransfer.files?.[0];
  if (file) handlePhoto(file);
});
fileInput.addEventListener("change", () => {
  const f = fileInput.files?.[0];
  if (f) handlePhoto(f);
});

function handlePhoto(file) {
  const url = URL.createObjectURL(file);
  state.photoURL = url;
  drop.innerHTML = `<img src="${url}" alt="photo"> Uploaded`;
  persist();
  render();
}

// -------------------------------------
// COLLECT / RENDER
// -------------------------------------
function collect() {
  const ids = [
    "name",
    "role",
    "email",
    "phone",
    "location",
    "website",
    "summary",
    "skills",
    "xp1_role",
    "xp1_org",
    "xp1_meta",
    "xp1_desc",
    "xp2_role",
    "xp2_org",
    "xp2_meta",
    "xp2_desc",
    "ed1_school",
    "ed1_degree",
    "ed1_meta",
    "ed1_desc",
    "pr1_name",
    "pr1_link",
    "pr1_desc",
    "pr2_name",
    "pr2_link",
    "pr2_desc",
  ];
  const data = {};
  ids.forEach((id) => {
    const el = document.getElementById(id);
    data[id] = (el?.value || "").trim();
  });
  state.data = data;
  return data;
}

function render() {
  const d =
    state.data && Object.keys(state.data).length ? state.data : collect();
  const skills = (d.skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const skillsHTML =
    skills
      .map((s) => {
        const pct = 45 + Math.round(Math.random() * 50); // playful infographic
        return `<div>
          <span class="badge">⚡ ${escapeHTML(s)}</span>
          <div class="bar"><span style="width:${pct}%"></span></div>
        </div>`;
      })
      .join("") ||
    '<span class="hint">Add skills to see infographic bars…</span>';

  // Timeline items
  const xps = [
    { role: d.xp1_role, org: d.xp1_org, meta: d.xp1_meta, desc: d.xp1_desc },
    { role: d.xp2_role, org: d.xp2_org, meta: d.xp2_meta, desc: d.xp2_desc },
  ].filter((x) => x.role || x.org || x.meta || x.desc);
  const xpHTML = xps.length
    ? xps
        .map(
          (x) => `
        <div class="tl-item">
          <div class="tl-role">${icon("💼")} ${escapeHTML(x.role || "")}</div>
          <div class="tl-meta">${escapeHTML(x.org || "")} • ${escapeHTML(
            x.meta || ""
          )}</div>
          <div class="lead">${escapeHTML(x.desc || "")}</div>
        </div>
      `
        )
        .join("")
    : '<span class="hint">Add roles to see your timeline…</span>';

  // Education
  const eduHTML =
    d.ed1_school || d.ed1_degree || d.ed1_meta || d.ed1_desc
      ? `
        <div class="tl-item">
          <div class="tl-role">${icon("🎓")} ${escapeHTML(
          d.ed1_degree || ""
        )}</div>
          <div class="tl-meta">${escapeHTML(d.ed1_school || "")} • ${escapeHTML(
          d.ed1_meta || ""
        )}</div>
          <div class="lead">${escapeHTML(d.ed1_desc || "")}</div>
        </div>
      `
      : '<span class="hint">Add education details…</span>';

  // Projects
  const projects = [
    { name: d.pr1_name, link: d.pr1_link, desc: d.pr1_desc },
    { name: d.pr2_name, link: d.pr2_link, desc: d.pr2_desc },
  ].filter((p) => p.name || p.link || p.desc);
  const prHTML = projects.length
    ? projects
        .map(
          (p) => `
        <div class="card">
          <div style="display:flex;align-items:center;gap:8px; font-weight:700">${icon(
            "🚀"
          )} ${escapeHTML(p.name || "")}</div>
          <div class="lead" style="margin-top:6px">${escapeHTML(
            p.desc || ""
          )}</div>
          ${
            p.link
              ? `<div class="hint" style="margin-top:6px">🔗 <a href="${encodeURI(
                  p.link
                )}" target="_blank">${escapeHTML(p.link)}</a></div>`
              : ""
          }
        </div>`
        )
        .join("")
    : '<span class="hint">Add projects to populate this grid…</span>';

  // Meta chips
  const metas = [
    d.email && `✉️ ${escapeHTML(d.email)}`,
    d.phone && `📞 ${escapeHTML(d.phone)}`,
    d.location && `📍 ${escapeHTML(d.location)}`,
    d.website && `🌐 ${escapeHTML(d.website)}`,
  ]
    .filter(Boolean)
    .map((t) => `<span>${t}</span>`)
    .join("");

  const headerImg = state.photoURL
    ? `<img src="${state.photoURL}" alt="Avatar" />`
    : "";

  const templateClass = `template-${state.template}`;

  const leftCol = `
        <div class="r-sec">
          <h4>${icon("📝")} Summary</h4>
          <p class="lead">${escapeHTML(
            d.summary ||
              "Write a crisp 2–4 line overview about your strengths, focus areas and impact."
          )}</p>
        </div>
        <div class="r-sec">
          <h4>${icon("⚙️")} Skills</h4>
          <div class="skills">${skillsHTML}</div>
        </div>
        <div class="r-sec">
          <h4>${icon("🎓")} Education</h4>
          <div class="timeline">${eduHTML}</div>
        </div>`;

  const rightCol = `
        <div class="r-sec">
          <h4>${icon("📈")} Experience</h4>
          <div class="timeline">${xpHTML}</div>
        </div>
        <div class="r-sec">
          <h4>${icon("📦")} Projects</h4>
          <div class="grid">${prHTML}</div>
        </div>`;

  // Build HTML for templates
  let inner = "";
  if (state.template === "1") {
    inner = `
          <div class="r-head">
            ${headerImg}
            <div>
              <h1 class="r-name">${escapeHTML(d.name || "Your Name")} ${icon(
      "📛"
    )}</h1>
              <div class="r-role">${escapeHTML(d.role || "Role / Title")}</div>
              <div class="r-meta">${metas}</div>
            </div>
          </div>
          ${leftCol}
          ${rightCol}
        `;
  } else if (state.template === "2") {
    inner = `
          <div class="r-head">
            ${headerImg}
            <div>
              <h1 class="r-name">${escapeHTML(d.name || "Your Name")}</h1>
              <div class="r-role">${escapeHTML(d.role || "Role / Title")}</div>
            </div>
          </div>
          <div class="left-col">${leftCol}</div>
          <div>${rightCol}<div class="r-sec"><h4>${icon(
      "🔗"
    )} Contact</h4><div class="r-meta">${
      metas || '<span class="hint">Add email/phone/location…</span>'
    }</div></div></div>
        `;
  } else {
    inner = `
          <div class="r-head">
            ${headerImg}
            <div>
              <h1 class="r-name">${escapeHTML(d.name || "Your Name")}</h1>
              <div class="r-role">${escapeHTML(d.role || "Role / Title")}</div>
              <div class="r-meta">${metas}</div>
            </div>
          </div>
          ${rightCol}
          ${leftCol}
        `;
  }

  const resume = $("#resume");
  resume.className = `resume ${templateClass}`;
  resume.innerHTML = inner;
}

// small helper to safely insert text
function escapeHTML(str) {
  return (str || "").replace(
    /[&<>"']/g,
    (m) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[m])
  );
}
function icon(emoji) {
  return `<span aria-hidden="true">${emoji}</span>`;
}

// -------------------------------------
// LIVE PREVIEW & STORAGE
// -------------------------------------
$$("#form .in").forEach((el) => {
  el.addEventListener("input", () => {
    collect();
    persist();
    render();
  });
});

// reset
$("#resetBtn").addEventListener("click", () => {
  if (!confirm("Clear all data?")) return;
  localStorage.removeItem("resumeCraft");
  location.reload();
});

// color accents
$$(".color-dot").forEach((dot) =>
  dot.addEventListener("click", () => setAccent(dot.dataset.accent))
);

// template switch
$("#templateSelect").addEventListener("change", (e) =>
  setTemplate(e.target.value)
);

// dark/light
$("#modeToggle").addEventListener("click", () =>
  setDark(!document.body.classList.contains("dark"))
);

// 3D tilt
(function enableTilt() {
  const card = $("#resume");
  let bounds;
  function calc(e) {
    const x = (e.clientX - bounds.left) / bounds.width - 0.5;
    const y = (e.clientY - bounds.top) / bounds.height - 0.5;
    card.style.transform = `rotateY(${x * 10}deg) rotateX(${-(y * 10)}deg)`;
  }
  function reset() {
    card.style.transform = "rotateY(0deg) rotateX(0deg)";
  }
  card.addEventListener(
    "mouseenter",
    () => (bounds = card.getBoundingClientRect())
  );
  card.addEventListener("mousemove", calc);
  card.addEventListener("mouseleave", reset);
})();

// -------------------------------------
// AI‑STYLE SUGGESTIONS (Client‑side mock)
// -------------------------------------
$("#aiSummaryBtn").addEventListener("click", () => {
  const role = ($("#role").value || "").toLowerCase();
  let txt =
    "Curious, impact‑driven professional focused on delivering quality work and learning fast.";
  if (role.includes("developer") || role.includes("engineer")) {
    txt =
      "💻 Front‑end developer crafting fast, accessible interfaces. Strong in HTML/CSS/JS, component design, performance and UX.";
  } else if (role.includes("designer")) {
    txt =
      "🎨 Product designer blending aesthetics with usability. Skilled in wireframing, prototyping, and design systems.";
  } else if (role.includes("data")) {
    txt =
      "📊 Data‑driven problem solver. Comfortable with analysis, dashboards and clear storytelling with numbers.";
  } else if (role.includes("manager")) {
    txt =
      "🧭 People‑first manager who aligns teams around outcomes, builds processes and ships predictable results.";
  }
  $("#summary").value = txt;
  collect();
  persist();
  render();
});

$("#aiSkillsBtn").addEventListener("click", () => {
  const role = ($("#role").value || "").toLowerCase();
  let skills = "Communication, Teamwork, Problem Solving";
  if (role.includes("developer") || role.includes("engineer")) {
    skills =
      "HTML, CSS, JavaScript, React, Git, REST APIs, Performance, Testing";
  } else if (role.includes("designer")) {
    skills =
      "Figma, Prototyping, Design Systems, UX Research, Accessibility, Motion";
  } else if (role.includes("data")) {
    skills = "SQL, Python, Pandas, Data Visualization, Dashboards, A/B Testing";
  } else if (role.includes("marketing")) {
    skills =
      "SEO, Content Strategy, Social Media, Analytics, Email, Copywriting";
  }
  $("#skills").value = skills;
  collect();
  persist();
  render();
});

// -------------------------------------
// DEMO DATA
// -------------------------------------
$("#demoBtn").addEventListener("click", () => {
  const demo = {
    name: "Aarav Kapoor",
    role: "Front‑End Developer",
    email: "aarav.dev@mail.com",
    phone: "+91 98765 43210",
    location: "Pune, India",
    website: "https://aarav.dev",
    summary:
      "💻 Front‑end developer focused on building fast, accessible and delightful web experiences. I love design systems, micro‑interactions and performance.",
    skills:
      "HTML, CSS, JavaScript, React, TypeScript, Tailwind, Accessibility, Git, REST APIs",
    xp1_role: "Front‑End Developer",
    xp1_org: "Pixel Labs",
    xp1_meta: "2023 — Present",
    xp1_desc:
      "Built a reusable component library, cut page load by 38%, improved Lighthouse scores to 95+. Mentored two interns.",
    xp2_role: "Web Developer Intern",
    xp2_org: "BrightByte",
    xp2_meta: "2022 — 2023",
    xp2_desc:
      "Shipped marketing site redesign and A/B tests that increased sign‑ups by 21%.",
    ed1_school: "Tech University",
    ed1_degree: "B.Tech • CSE",
    ed1_meta: "2020 — 2024",
    ed1_desc: "CGPA 8.7 • Web club lead • Hackathon finalist",
    pr1_name: "SmartShop",
    pr1_link: "https://smartshop.app",
    pr1_desc:
      "E‑commerce UI with React + state management, dynamic filters and responsive grid.",
    pr2_name: "ByteNotes",
    pr2_link: "https://github.com/aarav/byte-notes",
    pr2_desc:
      "Minimal note app using localStorage; PWA capable with offline mode.",
  };
  for (const [k, v] of Object.entries(demo)) {
    const el = document.getElementById(k);
    if (el) el.value = v;
  }
  collect();
  persist();
  render();
});

// copy JSON (for exporting raw data)
$("#copyJsonBtn").addEventListener("click", () => {
  const payload = JSON.stringify(collect(), null, 2);
  navigator.clipboard.writeText(payload).then(() => {
    alert("Copied your data as JSON!");
  });
});

// -------------------------------------
// INIT
// -------------------------------------
restore();
collect();
render();

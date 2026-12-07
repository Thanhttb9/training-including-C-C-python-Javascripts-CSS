import { DEFAULT_IDE_FILES, FEATURE_CATALOG } from "./data_features.js";

const API_BASE = "http://localhost:8000";
let KB = null;

function createInitialState() {
  return {
    completedMonths: [],
    monthNotes: {},
    dailyTasks: [
      { text: "Hoàn thành bài tập C thuần về con trỏ & cấp phát động", done: false },
      { text: "Ôn 5 thẻ Flashcard cấu trúc dữ liệu & Big-O", done: false },
      { text: "Luyện 30 phút từ vựng tiếng Trung HSK 1", done: false }
    ],
    pinnedFeatures: ["F001", "F015", "F023", "F031", "F051", "F068"],
    roadmapTableMode: false,
    activeDomain: "embedded",
    fcIndex: 0,
    fcFlipped: false,
    ideFiles: { ...DEFAULT_IDE_FILES },
    activeFile: "main.c"
  };
}

let state = (() => {
  try {
    const raw = localStorage.getItem("apex_2038_v2");
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    return {
      ...createInitialState(),
      ...parsed,
      ideFiles: { ...DEFAULT_IDE_FILES, ...(parsed.ideFiles || {}) }
    };
  } catch {
    return createInitialState();
  }
})();

function persistState() {
  localStorage.setItem("apex_2038_v2", JSON.stringify(state));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// 1. Khởi động & Nạp dữ liệu
async function bootApp() {
  try {
    const res = await fetch("data/knowledge_base.json");
    if (!res.ok) throw new Error("HTTP " + res.status);
    KB = await res.json();
  } catch {
    alert("Không tải được data/knowledge_base.json. Hãy chạy web qua HTTP server (make run-frontend).");
    return;
  }

  const online = await checkBackendStatus();
  if (online && !localStorage.getItem("apex_2038_v2")) {
    try {
      const dbRes = await fetch(`${API_BASE}/api/state`);
      const dbData = await dbRes.json();
      if (dbData.found && dbData.payload) {
        state = { ...createInitialState(), ...dbData.payload };
        persistState();
      }
    } catch {}
  }
  renderAll();
}

function renderAll() {
  renderPinnedSidebar();
  renderOverview();
  renderDailyTasks();
  renderRoadmap();
  renderKnowledge();
  renderFlashcard();
  renderFeatures();
  renderIDE();
}

// 2. Điều hướng Tab
window.switchTab = function (tabId) {
  document.querySelectorAll(".nav-item").forEach(btn => {
    const isMatch = btn.dataset.tab === tabId;
    btn.classList.toggle("active", isMatch);
    if (isMatch) document.getElementById("topbar-title").textContent = btn.querySelector("span").textContent;
  });
  document.querySelectorAll(".section-view").forEach(sec => sec.classList.toggle("active", sec.id === tabId));
};

document.querySelectorAll(".nav-item").forEach(btn => {
  btn.addEventListener("click", () => window.switchTab(btn.dataset.tab));
});

// 3. Phân khu 01: Tổng quan & Daily Tasks
function renderOverview() {
  const totalAll = KB.roadmap.length || 1;
  document.getElementById("badge-overall-pct").textContent = `${Math.round((state.completedMonths.length / totalAll) * 100)}%`;

  document.getElementById("overview-pillars").innerHTML = KB.pillars.map(p => {
    const items = KB.roadmap.filter(r => r.track === p.id);
    const done = items.filter(r => state.completedMonths.includes(r.m)).length;
    const pct = items.length ? Math.round((done / items.length) * 100) : 0;
    return `
      <div class="card">
        <div class="card-header">
          <h3 style="color:${p.color}">${p.name}</h3>
          <span class="mono" style="font-size:0.82rem;">${done}/${items.length} (${pct}%)</span>
        </div>
        <p class="muted">${p.desc}</p>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>`;
  }).join("");
}

function renderDailyTasks() {
  const list = document.getElementById("daily-task-list");
  list.innerHTML = state.dailyTasks.map((t, idx) => `
    <div style="display:flex; justify-content:space-between; align-items:center; padding:7px 0; border-bottom:1px solid var(--border-subtle); gap:8px;">
      <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:0.85rem; text-decoration:${t.done ? "line-through" : "none"}; color:${t.done ? "var(--text-muted)" : "var(--text-primary)"};">
        <input type="checkbox" ${t.done ? "checked" : ""} onchange="window.toggleDaily(${idx})" /> ${escapeHtml(t.text)}
      </label>
      <button class="btn-outline btn-sm" onclick="window.removeDaily(${idx})">✕</button>
    </div>`).join("");
}

window.toggleDaily = (i) => { state.dailyTasks[i].done = !state.dailyTasks[i].done; persistState(); renderDailyTasks(); };
window.removeDaily = (i) => { state.dailyTasks.splice(i, 1); persistState(); renderDailyTasks(); };

function addDailyFromInput() {
  const inp = document.getElementById("daily-task-input");
  if (!inp.value.trim()) return;
  state.dailyTasks.push({ text: inp.value.trim(), done: false });
  inp.value = "";
  persistState();
  renderDailyTasks();
}
document.getElementById("btn-add-daily").addEventListener("click", addDailyFromInput);
document.getElementById("daily-task-input").addEventListener("keydown", (e) => { if (e.key === "Enter") addDailyFromInput(); });

// 4. Phân khu 02: Lộ trình 36 Tháng
function renderRoadmap() {
  const y = document.getElementById("rm-filter-year").value;
  const t = document.getElementById("rm-filter-track").value;
  const q = document.getElementById("rm-search").value.toLowerCase();
  const container = document.getElementById("roadmap-container");

  const filtered = KB.roadmap.filter(item =>
    (y === "all" || String(item.y) === y) &&
    (t === "all" || item.track === t) &&
    (item.m.toLowerCase().includes(q) || item.title.toLowerCase().includes(q) || item.out.toLowerCase().includes(q))
  );

  if (state.roadmapTableMode) {
    container.innerHTML = `<div class="card" style="overflow-x:auto;"><table class="data-table">
      <thead><tr><th>Xong</th><th>Tháng</th><th>Trụ cột</th><th>Trọng tâm Kỹ thuật</th><th>Đầu ra Bắt buộc</th><th>Ghi chú</th></tr></thead>
      <tbody>${filtered.map(item => {
        const done = state.completedMonths.includes(item.m);
        const note = state.monthNotes[item.m] || "";
        return `<tr>
          <td><input type="checkbox" ${done ? "checked" : ""} onchange="window.toggleMonth('${item.m}')" /></td>
          <td class="mono" style="color:var(--cyan); font-weight:700;">${item.m}</td>
          <td><span class="tag">${item.track.toUpperCase()}</span></td>
          <td><strong>${escapeHtml(item.title)}</strong></td>
          <td class="muted">${escapeHtml(item.out)}</td>
          <td><input class="input-dark" style="font-size:0.76rem; min-width:150px;" value="${escapeHtml(note)}" placeholder="Ghi chú..." onchange="window.saveMonthNote('${item.m}', this.value)" /></td>
        </tr>`;
      }).join("")}</tbody></table></div>`;
    return;
  }

  container.innerHTML = `<div class="grid-3">${filtered.map(item => {
    const done = state.completedMonths.includes(item.m);
    const note = state.monthNotes[item.m] || "";
    return `
      <div class="card" style="border-color:${done ? "rgba(16,185,129,0.55)" : "var(--border-subtle)"}">
        <div class="card-header">
          <span class="mono" style="color:var(--cyan); font-weight:700;">${item.m} • Năm ${item.y}</span>
          <label style="font-size:0.8rem; cursor:pointer;">
            <input type="checkbox" ${done ? "checked" : ""} onchange="window.toggleMonth('${item.m}')" /> Hoàn thành
          </label>
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        <p class="muted" style="margin:6px 0 10px;"><strong>Deliverable:</strong> ${escapeHtml(item.out)}</p>
        <input class="input-dark" style="font-size:0.78rem;" value="${escapeHtml(note)}" placeholder="Ghi chú tiến độ cá nhân..." onchange="window.saveMonthNote('${item.m}', this.value)" />
      </div>`;
  }).join("")}</div>`;
}

window.toggleMonth = (m) => {
  state.completedMonths = state.completedMonths.includes(m)
    ? state.completedMonths.filter(x => x !== m)
    : [...state.completedMonths, m];
  persistState();
  renderOverview();
  renderRoadmap();
};
window.saveMonthNote = (m, val) => { state.monthNotes[m] = val; persistState(); };
["rm-filter-year", "rm-filter-track", "rm-search"].forEach(id => document.getElementById(id).addEventListener("input", renderRoadmap));
document.getElementById("btn-rm-view-mode").addEventListener("click", () => { state.roadmapTableMode = !state.roadmapTableMode; persistState(); renderRoadmap(); });

// 5. Phân khu 03: Kho Tri Thức 4 Ngành & Modal Đọc Sâu
function renderKnowledge() {
  const dom = state.activeDomain;
  document.querySelectorAll("#kb-domain-tabs button").forEach(b => { b.className = b.dataset.domain === dom ? "btn" : "btn-outline"; });

  const modules = KB.deepModules.filter(m => m.domain === dom);
  const topics = KB.mustKnowTopics.filter(t => t.domain === dom);
  const labs = KB.labs.filter(l => l.domain === dom);

  document.getElementById("kb-modules-area").innerHTML = `<div class="grid-3">${modules.map(mod => `
    <div class="card">
      <div class="card-header"><span class="tag">${escapeHtml(mod.level)}</span><button class="btn btn-sm" onclick="window.openDeepModal('${mod.id}')">Đọc Sâu (Modal)</button></div>
      <h3>${escapeHtml(mod.title)}</h3>
      <p class="muted" style="margin-top:6px;">${escapeHtml(mod.summary)}</p>
    </div>`).join("")}</div>`;

  document.getElementById("kb-topics-labs-area").innerHTML = `<div class="grid-2">
    <div class="card"><h3>Chủ Đề Bắt Buộc & Bẫy Kỹ Thuật</h3><div style="margin-top:10px; display:flex; flex-direction:column; gap:10px;">
      ${topics.map(tp => `<div style="padding:10px; background:#0b101b; border-radius:8px; border:1px solid var(--border-subtle);">
        <div style="font-weight:600; color:var(--amber); font-size:0.86rem;">⚠ ${escapeHtml(tp.topic)}</div>
        <div class="muted" style="margin-top:3px;">${escapeHtml(tp.why)}</div>
      </div>`).join("")}
    </div></div>
    <div class="card"><h3>Bài Tập Thực Hành Chuẩn Công Nghiệp (Labs)</h3><div style="margin-top:10px; display:flex; flex-direction:column; gap:10px;">
      ${labs.map(lb => `<div style="padding:10px; background:#0b101b; border-radius:8px; border:1px solid var(--border-subtle);">
        <div style="display:flex; justify-content:space-between; gap:8px;"><strong style="font-size:0.86rem;">${escapeHtml(lb.title)}</strong><span class="tag tag-emerald">${escapeHtml(lb.diff)}</span></div>
        <div class="muted" style="margin-top:4px;">${escapeHtml(lb.req)}</div>
      </div>`).join("")}
    </div></div>
  </div>`;
  renderGlossary();
}

function renderGlossary() {
  const q = document.getElementById("kb-glossary-search").value.toLowerCase();
  const list = KB.glossary.filter(g => g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q));
  document.getElementById("glossary-count-tag").textContent = `${list.length} thuật ngữ`;
  document.getElementById("kb-glossary-grid").innerHTML = list.map(g => `
    <div style="padding:12px; background:#0b101b; border-radius:8px; border:1px solid var(--border-subtle);">
      <div style="display:flex; justify-content:space-between;"><strong class="mono" style="color:var(--cyan);">${escapeHtml(g.term)}</strong><span class="tag">${escapeHtml(g.domain)}</span></div>
      <p class="muted" style="margin-top:6px; font-size:0.81rem;">${escapeHtml(g.def)}</p>
    </div>`).join("");
}

document.querySelectorAll("#kb-domain-tabs button").forEach(btn => {
  btn.addEventListener("click", () => { state.activeDomain = btn.dataset.domain; persistState(); renderKnowledge(); });
});
document.getElementById("kb-glossary-search").addEventListener("input", renderGlossary);

window.openDeepModal = function (modId) {
  const mod = KB.deepModules.find(m => m.id === modId) || KB.deepModules[0];
  if (!mod) return;
  document.getElementById("modal-level-tag").textContent = `${mod.domain.toUpperCase()} • ${mod.level}`;
  document.getElementById("modal-title").textContent = mod.title;
  document.getElementById("modal-summary").textContent = mod.summary;
  document.getElementById("modal-diagram").textContent = mod.diagram;
  document.getElementById("modal-code").textContent = mod.code;
  document.getElementById("deep-modal").classList.add("open");
};
window.closeDeepModal = () => document.getElementById("deep-modal").classList.remove("open");
document.getElementById("deep-modal").addEventListener("click", (e) => { if (e.target.id === "deep-modal") window.closeDeepModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") window.closeDeepModal(); });

// 6. Phân khu 04 & 05: Công cụ Kỹ thuật, Pomodoro, Flashcards & Lãi kép
document.getElementById("btn-calc-latency").addEventListener("click", () => {
  const sum = [1, 2, 3, 4].reduce((acc, i) => acc + (parseFloat(document.getElementById(`lat-${i}`).value) || 0), 0);
  document.getElementById("latency-result").textContent = `Tổng độ trễ: ${sum.toFixed(1)} ms → Tần số vòng lặp: ${sum > 0 ? (1000 / sum).toFixed(2) : "0"} Hz`;
});

document.getElementById("btn-tool-pwm").addEventListener("click", () => {
  const clk = parseFloat(document.getElementById("tool-clk").value) || 84;
  const psc = parseInt(document.getElementById("tool-psc").value, 10) || 0;
  const arr = parseInt(document.getElementById("tool-arr").value, 10) || 0;
  const f = (clk * 1e6) / ((psc + 1) * (arr + 1));
  document.getElementById("tool-pwm-out").textContent = `${f.toFixed(2)} Hz (${(1000 / f).toFixed(2)} ms)`;
});

document.getElementById("btn-tool-quant").addEventListener("click", () => {
  const p = parseFloat(document.getElementById("tool-params").value) || 70;
  const b = parseInt(document.getElementById("tool-bits").value, 10) || 8;
  document.getElementById("tool-quant-out").textContent = `${((p * 1e6 * (b / 8)) / (1024 * 1024)).toFixed(2)} MB`;
});

document.getElementById("btn-calc-wealth").addEventListener("click", () => {
  let total = parseFloat(document.getElementById("inv-init").value) || 0;
  const add = parseFloat(document.getElementById("inv-annual").value) || 0;
  const r = (parseFloat(document.getElementById("inv-rate").value) || 0) / 100;
  for (let y = 0; y < 9; y++) total = (total + add) * (1 + r);
  document.getElementById("wealth-out").textContent = `Dự phóng tuổi 30: ${Math.round(total).toLocaleString("vi-VN")} Triệu VNĐ (~${(total / 1000).toFixed(2)} Tỷ + Equity)`;
});

let pomoSeconds = 25 * 60, pomoTimer = null;
function updatePomoUI() {
  document.getElementById("pomo-display").textContent = `${String(Math.floor(pomoSeconds / 60)).padStart(2, "0")}:${String(pomoSeconds % 60).padStart(2, "0")}`;
}
function startPomodoro() {
  if (pomoTimer) return;
  pomoTimer = setInterval(() => {
    if (pomoSeconds > 0) { pomoSeconds--; updatePomoUI(); }
    else { clearInterval(pomoTimer); pomoTimer = null; alert("Hoàn thành phiên Deep Work 25 phút!"); }
  }, 1000);
}
document.getElementById("btn-pomo-start").addEventListener("click", startPomodoro);
document.getElementById("btn-pomo-pause").addEventListener("click", () => { clearInterval(pomoTimer); pomoTimer = null; });
document.getElementById("btn-pomo-reset").addEventListener("click", () => { clearInterval(pomoTimer); pomoTimer = null; pomoSeconds = 25 * 60; updatePomoUI(); });

function renderFlashcard() {
  if (!KB.flashcards.length) return;
  const item = KB.flashcards[state.fcIndex % KB.flashcards.length];
  document.getElementById("fc-counter").textContent = `Thẻ ${(state.fcIndex % KB.flashcards.length) + 1} / ${KB.flashcards.length}`;
  document.getElementById("fc-side-tag").textContent = state.fcFlipped ? "ĐÁP ÁN CHUẨN" : "CÂU HỎI (Nhấn để lật)";
  document.getElementById("fc-text").textContent = state.fcFlipped ? item.a : item.q;
}
window.flipFlashcard = () => { state.fcFlipped = !state.fcFlipped; renderFlashcard(); };
document.getElementById("btn-fc-next").addEventListener("click", () => { state.fcIndex = (state.fcIndex + 1) % KB.flashcards.length; state.fcFlipped = false; renderFlashcard(); });
document.getElementById("btn-fc-prev").addEventListener("click", () => { state.fcIndex = (state.fcIndex - 1 + KB.flashcards.length) % KB.flashcards.length; state.fcFlipped = false; renderFlashcard(); });

// 7. Phân khu 06: 100 Tính Năng (F001 - F100)
function renderPinnedSidebar() {
  document.getElementById("sidebar-pinned").innerHTML = state.pinnedFeatures.map(code =>
    `<span class="pin-chip" onclick="window.runFeature('${code}')">${code}</span>`
  ).join("");
}

function renderFeatures() {
  const q = document.getElementById("feat-search").value.toLowerCase();
  const grp = document.getElementById("feat-group").value;
  const items = FEATURE_CATALOG.map((name, idx) => ({
    code: `F${String(idx + 1).padStart(3, "0")}`,
    group: String(Math.floor(idx / 10)),
    name
  })).filter(f => (grp === "all" || f.group === grp) && (f.code.toLowerCase().includes(q) || f.name.toLowerCase().includes(q)));

  document.getElementById("features-grid").innerHTML = items.map(f => {
    const pinned = state.pinnedFeatures.includes(f.code);
    return `
      <div class="card" style="padding:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="mono" style="color:var(--cyan); font-size:0.78rem; font-weight:700;">${f.code}</span>
          <div style="display:flex; gap:4px;">
            <button class="btn-outline btn-sm" onclick="window.togglePin('${f.code}')">${pinned ? "Bỏ ghim" : "Ghim"}</button>
            <button class="btn btn-sm" onclick="window.runFeature('${f.code}')">Chạy</button>
          </div>
        </div>
        <div style="font-size:0.83rem; margin-top:8px;">${escapeHtml(f.name)}</div>
      </div>`;
  }).join("");
}

window.togglePin = (code) => {
  if (state.pinnedFeatures.includes(code)) state.pinnedFeatures = state.pinnedFeatures.filter(x => x !== code);
  else if (state.pinnedFeatures.length < 8) state.pinnedFeatures.push(code);
  else alert("Chỉ có thể ghim tối đa 8 tính năng lên Sidebar.");
  persistState();
  renderPinnedSidebar();
  renderFeatures();
};

window.runFeature = (code) => {
  const num = parseInt(code.slice(1), 10);
  if (code === "F005") { document.getElementById("btn-export-json").click(); return; }
  if (code === "F007") { document.getElementById("btn-sync-sqlite").click(); return; }
  if (code === "F015") { window.switchTab("sec-knowledge"); window.openDeepModal(KB.deepModules[0].id); return; }
  if (code === "F031") { window.switchTab("sec-tools"); startPomodoro(); return; }
  if (code === "F041") { window.switchTab("sec-tools"); window.flipFlashcard(); return; }
  if (code === "F055" || code === "F068") { window.switchTab("sec-ide"); document.getElementById("btn-ide-run").click(); return; }
  if (code === "F078") { window.switchTab("sec-tools"); document.getElementById("btn-calc-wealth").click(); return; }

  if (num <= 10) window.switchTab("sec-roadmap");
  else if (num <= 20) window.switchTab("sec-knowledge");
  else if (num <= 30) window.switchTab("sec-fusion");
  else if (num <= 60) window.switchTab("sec-tools");
  else if (num <= 70) window.switchTab("sec-ide");
  else if (num <= 90) window.switchTab("sec-overview");
  else window.switchTab("sec-ai");
};
["feat-search", "feat-group"].forEach(id => document.getElementById(id).addEventListener("input", renderFeatures));

// 8. Phân khu 08: VS Code & GCC IDE
function renderIDE() {
  document.getElementById("ide-explorer-list").innerHTML = Object.keys(state.ideFiles).map(fname => `
    <div class="vscode-file ${fname === state.activeFile ? "active" : ""}" onclick="window.selectIDEFile('${escapeHtml(fname)}')">
      <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(fname)}</span>
    </div>`).join("");

  document.getElementById("ide-tab-name").textContent = state.activeFile;
  document.getElementById("ide-code-area").value = state.ideFiles[state.activeFile] || "";
  updateIDEEditorMetrics();
}

window.selectIDEFile = function (fname) {
  state.ideFiles[state.activeFile] = document.getElementById("ide-code-area").value;
  state.activeFile = fname;
  persistState();
  renderIDE();
};

function updateIDEEditorMetrics() {
  const code = document.getElementById("ide-code-area").value;
  document.getElementById("ide-gutter").innerHTML = Array.from({ length: code.split("\n").length }, (_, i) => i + 1).join("<br/>");

  const loops = (code.match(/\b(for|while)\b/g) || []).length;
  document.getElementById("ide-bigo-badge").textContent = `Big-O: ${loops === 0 ? "O(1)" : loops === 1 ? "O(n)" : `O(n^${Math.min(loops, 3)})`}`;

  const mallocs = (code.match(/\bmalloc\s*\(/g) || []).length;
  const frees = (code.match(/\bfree\s*\(/g) || []).length;
  const memBadge = document.getElementById("ide-mem-badge");
  memBadge.textContent = mallocs > frees ? "Mem: Thiếu free()" : "Mem: Safe";
  memBadge.className = mallocs > frees ? "tag tag-amber" : "tag tag-emerald";
}

const codeArea = document.getElementById("ide-code-area");
codeArea.addEventListener("input", () => { state.ideFiles[state.activeFile] = codeArea.value; persistState(); updateIDEEditorMetrics(); });
codeArea.addEventListener("scroll", () => { document.getElementById("ide-gutter").scrollTop = codeArea.scrollTop; });
codeArea.addEventListener("keyup", () => {
  const upToCursor = codeArea.value.slice(0, codeArea.selectionStart).split("\n");
  document.getElementById("ide-status-cursor").textContent = `Ln ${upToCursor.length}, Col ${upToCursor[upToCursor.length - 1].length + 1} • UTF-8`;
});
codeArea.addEventListener("keydown", (e) => {
  if (e.key === "Tab") {
    e.preventDefault();
    const s = codeArea.selectionStart, end = codeArea.selectionEnd;
    codeArea.value = codeArea.value.substring(0, s) + "    " + codeArea.value.substring(end);
    codeArea.selectionStart = codeArea.selectionEnd = s + 4;
    state.ideFiles[state.activeFile] = codeArea.value;
    persistState();
    updateIDEEditorMetrics();
  } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    document.getElementById("btn-ide-run").click();
  }
});

document.getElementById("btn-ide-new-file").addEventListener("click", () => {
  const name = prompt("Nhập tên tệp mới (ví dụ: graph.c, control.py, alu.sv):");
  if (!name || !name.trim()) return;
  state.ideFiles[name.trim()] = "// Tệp mới trong APEX Workspace\n";
  state.activeFile = name.trim();
  persistState();
  renderIDE();
});

document.getElementById("btn-ide-download").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([codeArea.value], { type: "text/plain;charset=utf-8" }));
  a.download = state.activeFile.split("/").pop();
  a.click();
});

document.getElementById("btn-ide-run").addEventListener("click", async () => {
  const term = document.getElementById("ide-terminal-out");
  const ext = state.activeFile.split(".").pop();
  const language = { c: "c", cpp: "cpp", py: "python", sv: "verilog" }[ext] || "c";

  term.style.color = "#93c5fd";
  term.textContent = `$ Đang biên dịch qua hệ thống (${language.toUpperCase()})...`;

  try {
    const res = await fetch(`${API_BASE}/api/compile-run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language, code: codeArea.value, stdin_data: document.getElementById("ide-stdin-area").value })
    });
    const data = await res.json();
    const probCount = (data.problems || []).length;
    document.getElementById("ide-problem-count").textContent = `PROBLEMS (${probCount})`;

    if (data.status === "compile_error") {
      term.style.color = "#fca5a5";
      term.textContent = `[GCC COMPILE ERROR]\n${data.stderr}`;
    } else {
      term.style.color = "#a7f3d0";
      const probText = probCount ? `\n[STATIC ANALYZER]\n` + data.problems.map(p => `Line ${p.line} (${p.severity}): ${p.msg}`).join("\n") : "";
      term.textContent = `${data.stdout || "(Hoàn tất - không có stdout)"}${data.file_out ? "\n[output.txt]\n" + data.file_out : ""}${data.stderr ? "\n[WARNINGS]\n" + data.stderr : ""}${probText}`;
    }
  } catch {
    term.style.color = "#fde68a";
    term.textContent = "[Offline Mode] Chưa bật Python Backend (localhost:8000). Chạy 'make run-backend' trong Terminal để dùng GCC thật.";
  }
});

// 9. Split-Panel AI & AI Studio
const drawer = document.getElementById("ai-drawer");
document.getElementById("btn-toggle-drawer").addEventListener("click", () => drawer.classList.toggle("open"));
document.getElementById("btn-close-drawer").addEventListener("click", () => drawer.classList.remove("open"));

function generateContextReply(promptText) {
  const q = promptText.toLowerCase();
  if (q.includes("stm32") || q.includes("pwm") || q.includes("nhúng")) {
    return "Với STM32 (84MHz), cấu hình Timer PSC=83 và ARR=19999 tạo đúng xung 50Hz (20ms) cho Servo. Luôn dùng 'volatile' cho biến dùng chung với ngắt EXTI/DMA.";
  }
  if (q.includes("thanh hoa") || q.includes("học bổng")) {
    return "Để săn học bổng Thạc sĩ Thanh Hoa (CSC / Học bổng trường): giữ GPA TDTU >= 3.6/4.0, tốt nghiệp đúng 3 năm, có 1 bài báo hội nghị quốc tế năm 2–3 và đạt HSK 4–5.";
  }
  if (q.includes("big-o") || q.includes("c")) {
    return "Khi code C thuần: luôn kiểm tra con trỏ NULL sau malloc(), giải phóng bằng free() trước khi thoát hàm và tránh vòng lặp lồng nhau > 2 cấp trên dữ liệu lớn.";
  }
  return `Đã ghi nhận: "${promptText}". Bạn có thể mở mục 03 (Kho Tri Thức 4 Ngành) để đọc bài chuyên sâu kèm sơ đồ kiến trúc, hoặc chạy thử mã tại mục 08 (VS Code IDE).`;
}

window.quickAsk = function (text) {
  const feed = document.getElementById("drawer-feed");
  feed.innerHTML += `<div class="msg-bubble user">${escapeHtml(text)}</div><div class="msg-bubble">${escapeHtml(generateContextReply(text))}</div>`;
  feed.scrollTop = feed.scrollHeight;
};

function sendDrawerMessage() {
  const inp = document.getElementById("drawer-input");
  if (!inp.value.trim()) return;
  window.quickAsk(inp.value.trim());
  inp.value = "";
}
document.getElementById("btn-drawer-send").addEventListener("click", sendDrawerMessage);
document.getElementById("drawer-input").addEventListener("keydown", (e) => { if (e.key === "Enter") sendDrawerMessage(); });

document.getElementById("btn-studio-analyze").addEventListener("click", () => {
  const txt = document.getElementById("studio-prompt").value.trim();
  document.getElementById("studio-output").textContent = txt
    ? `[PHÂN TÍCH CHUYÊN SÂU]\n${generateContextReply(txt)}\n\n• Tiếp theo: Mở Tab 08 (VS Code IDE) để kiểm thử độ phức tạp Big-O và biên dịch thử nghiệm.`
    : "Vui lòng nhập nội dung hoặc đoạn mã cần phân tích.";
});

document.getElementById("btn-studio-quiz").addEventListener("click", () => {
  const item = KB.flashcards[Math.floor(Math.random() * KB.flashcards.length)];
  document.getElementById("studio-output").textContent = `[CÂU HỎI KIỂM TRA NHANH]\nHỏi: ${item.q}\n\nĐáp án chuẩn: ${item.a}`;
});

// 10. Đồng bộ SQLite & Xuất/Nhập JSON
async function checkBackendStatus() {
  const badge = document.getElementById("backend-status");
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    if (res.ok) { badge.textContent = "Python + GCC Engine: ONLINE"; badge.classList.remove("offline"); return true; }
  } catch {}
  badge.textContent = "Browser Local Mode (Chưa bật Server)";
  badge.classList.add("offline");
  return false;
}

document.getElementById("btn-export-json").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
  a.download = "apex_2038_full_backup.json";
  a.click();
});

document.getElementById("input-import-json").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try { state = { ...createInitialState(), ...JSON.parse(reader.result) }; persistState(); renderAll(); alert("Khôi phục JSON thành công!"); }
    catch { alert("File JSON không hợp lệ."); }
  };
  reader.readAsText(file);
});

document.getElementById("btn-sync-sqlite").addEventListener("click", async () => {
  try {
    const res = await fetch(`${API_BASE}/api/state`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ payload: state }) });
    if (res.ok) alert("Đã lưu toàn bộ tiến độ vào SQLite (backend_py/apex_state.db)!");
  } catch { alert("Đã lưu trên trình duyệt. Bật 'make run-backend' để đồng bộ vào SQLite."); }
});
bootApp();

document.addEventListener("scroll", (e) => {
  if (e.target && e.target.matches && e.target.matches(".ide-editor-container textarea, #code-editor, #ide-code")) {
    const gutter = document.querySelector(".ide-gutter, .line-numbers");
    if (gutter) gutter.scrollTop = e.target.scrollTop;
  }
}, true);

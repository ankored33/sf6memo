const STORAGE_KEY = "sf6memo_v1";
const CATEGORIES = ["フレーム", "確反", "その他"];

const CHARACTERS = [
  ["ryu", "リュウ", "https://www.streetfighter.com/6/ja-jp/character/ryu/frame"],
  ["luke", "ルーク", "https://www.streetfighter.com/6/ja-jp/character/luke/frame"],
  ["jamie", "ジェイミー", "https://www.streetfighter.com/6/ja-jp/character/jamie/frame"],
  ["chunli", "春麗", "https://www.streetfighter.com/6/ja-jp/character/chunli/frame"],
  ["guile", "ガイル", "https://www.streetfighter.com/6/ja-jp/character/guile/frame"],
  ["kimberly", "キンバリー", "https://www.streetfighter.com/6/ja-jp/character/kimberly/frame"],
  ["juri", "ジュリ", "https://www.streetfighter.com/6/ja-jp/character/juri/frame"],
  ["ken", "ケン", "https://www.streetfighter.com/6/ja-jp/character/ken/frame"],
  ["blanka", "ブランカ", "https://www.streetfighter.com/6/ja-jp/character/blanka/frame"],
  ["dhalsim", "ダルシム", "https://www.streetfighter.com/6/ja-jp/character/dhalsim/frame"],
  ["ehonda", "エドモンド本田", "https://www.streetfighter.com/6/ja-jp/character/ehonda/frame"],
  ["deejay", "ディージェイ", "https://www.streetfighter.com/6/ja-jp/character/deejay/frame"],
  ["manon", "マノン", "https://www.streetfighter.com/6/ja-jp/character/manon/frame"],
  ["marisa", "マリーザ", "https://www.streetfighter.com/6/ja-jp/character/marisa/frame"],
  ["jp", "JP", "https://www.streetfighter.com/6/ja-jp/character/jp/frame"],
  ["zangief", "ザンギエフ", "https://www.streetfighter.com/6/ja-jp/character/zangief/frame"],
  ["lily", "リリー", "https://www.streetfighter.com/6/ja-jp/character/lily/frame"],
  ["cammy", "キャミィ", "https://www.streetfighter.com/6/ja-jp/character/cammy/frame"],
  ["rashid", "ラシード", "https://www.streetfighter.com/6/ja-jp/character/rashid/frame"],
  ["aki", "A.K.I.", "https://www.streetfighter.com/6/ja-jp/character/aki/frame"],
  ["ed", "エド", "https://www.streetfighter.com/6/ja-jp/character/ed/frame"],
  ["gouki_akuma", "豪鬼", "https://www.streetfighter.com/6/ja-jp/character/gouki_akuma/frame"],
  ["vega_mbison", "ベガ", "https://www.streetfighter.com/6/ja-jp/character/vega_mbison/frame"],
  ["terry", "テリー", "https://www.streetfighter.com/6/ja-jp/character/terry/frame"],
  ["mai", "舞", "https://www.streetfighter.com/6/ja-jp/character/mai/frame"],
  ["elena", "エレナ", "https://www.streetfighter.com/6/ja-jp/character/elena/frame"]
].map(([id, name, officialUrl]) => ({ id, name, officialUrl }));

const state = {
  db: loadDB(),
  selectedCharacterId: CHARACTERS[0].id,
  editingNoteId: null,
  deferredPrompt: null
};

const els = {
  characterPanel: document.querySelector("#characterPanel"),
  newNoteBtn: document.querySelector("#newNoteBtn"),
  noteList: document.querySelector("#noteList"),
  characterLink: document.querySelector("#characterLink"),
  editorPanel: document.querySelector("#editorPanel"),
  editorTitle: document.querySelector("#editorTitle"),
  noteForm: document.querySelector("#noteForm"),
  categoryInput: document.querySelector("#categoryInput"),
  bodyInput: document.querySelector("#bodyInput"),
  cancelBtn: document.querySelector("#cancelBtn"),
  deleteBtn: document.querySelector("#deleteBtn"),
  noteItemTemplate: document.querySelector("#noteItemTemplate"),
  installBtn: document.querySelector("#installBtn")
};

init();

function init() {
  syncCharacters();
  renderCharacterPanel();
  bindEvents();
  renderNotes();
  registerServiceWorker();
}

function syncCharacters() {
  const known = new Set(state.db.characters.map((c) => c.id));
  for (const character of CHARACTERS) {
    if (!known.has(character.id)) {
      state.db.characters.push(character);
    }
  }
  saveDB();
}

function renderCharacterPanel() {
  els.characterPanel.innerHTML = "";
  for (const c of state.db.characters) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "characterBtn";
    btn.dataset.characterId = c.id;
    btn.textContent = c.name;
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", String(c.id === state.selectedCharacterId));
    if (c.id === state.selectedCharacterId) {
      btn.classList.add("active");
    }
    els.characterPanel.append(btn);
  }
  renderCharacterLink();
}

function bindEvents() {
  els.characterPanel.addEventListener("click", (event) => {
    const target = event.target.closest(".characterBtn");
    if (!target) return;
    const nextId = target.dataset.characterId;
    if (!nextId || nextId === state.selectedCharacterId) return;
    state.selectedCharacterId = nextId;
    renderCharacterPanel();
    renderNotes();
  });

  els.newNoteBtn.addEventListener("click", () => openEditor());

  els.noteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveNoteFromForm();
  });

  els.cancelBtn.addEventListener("click", closeEditor);

  els.deleteBtn.addEventListener("click", () => {
    if (!state.editingNoteId) return;
    state.db.notes = state.db.notes.filter((n) => n.id !== state.editingNoteId);
    saveDB();
    closeEditor();
    renderNotes();
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.deferredPrompt = event;
    els.installBtn.hidden = false;
  });

  els.installBtn.addEventListener("click", async () => {
    if (!state.deferredPrompt) return;
    state.deferredPrompt.prompt();
    await state.deferredPrompt.userChoice;
    state.deferredPrompt = null;
    els.installBtn.hidden = true;
  });
}

function getVisibleNotes() {
  return state.db.notes
    .filter((note) => note.characterId === state.selectedCharacterId)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

function renderNotes() {
  const notes = getVisibleNotes();
  els.noteList.innerHTML = "";

  if (!notes.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "メモがありません。";
    els.noteList.append(empty);
    return;
  }

  for (const note of notes) {
    const fragment = els.noteItemTemplate.content.cloneNode(true);
    fragment.querySelector(".category").textContent = note.category;
    fragment.querySelector(".updatedAt").textContent = formatDate(note.updatedAt);
    fragment.querySelector(".body").innerHTML = formatNoteBodyHtml(note.body);

    fragment.querySelector(".editBtn").addEventListener("click", () => openEditor(note.id));
    els.noteList.append(fragment);
  }
}

function renderCharacterLink() {
  const character = state.db.characters.find((c) => c.id === state.selectedCharacterId);
  if (!character) {
    els.characterLink.href = "#";
    els.characterLink.textContent = "キャラページを開く";
    return;
  }
  els.characterLink.href = character.officialUrl;
  els.characterLink.textContent = `${character.name} の公式ページ`;
}

function openEditor(noteId = null) {
  state.editingNoteId = noteId;
  els.editorPanel.hidden = false;

  if (!noteId) {
    els.editorTitle.textContent = "新規メモ";
    els.noteForm.reset();
    els.categoryInput.value = CATEGORIES[0];
    els.deleteBtn.hidden = true;
    return;
  }

  const note = state.db.notes.find((n) => n.id === noteId);
  if (!note) return;
  els.editorTitle.textContent = "メモ編集";
  els.categoryInput.value = normalizeCategory(note.category);
  els.bodyInput.value = note.body;
  els.deleteBtn.hidden = false;
}

function closeEditor() {
  state.editingNoteId = null;
  els.editorPanel.hidden = true;
}

function saveNoteFromForm() {
  const body = els.bodyInput.value.trim();
  const category = normalizeCategory(els.categoryInput.value);

  if (!body) return;

  if (!state.editingNoteId) {
    state.db.notes.push({
      id: crypto.randomUUID(),
      characterId: state.selectedCharacterId,
      category,
      body,
      updatedAt: Date.now()
    });
  } else {
    const note = state.db.notes.find((n) => n.id === state.editingNoteId);
    if (!note) return;
    note.category = category;
    note.body = body;
    note.updatedAt = Date.now();
  }

  saveDB();
  closeEditor();
  renderNotes();
}

function formatDate(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatNoteBodyHtml(body) {
  const escaped = escapeHtml(body);
  return escaped.replace(/([+-]\d+)/g, (matched) => {
    const cls = matched.startsWith("+") ? "framePlus" : "frameMinus";
    return `<strong class="${cls}">${matched}</strong>`;
  });
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function normalizeCategory(value) {
  if (CATEGORIES.includes(value)) return value;
  return "その他";
}

function normalizeNote(note) {
  return {
    id: note.id,
    characterId: note.characterId,
    category: normalizeCategory(note.category),
    body: typeof note.body === "string" ? note.body : "",
    updatedAt: Number.isFinite(note.updatedAt) ? note.updatedAt : Date.now()
  };
}

function loadDB() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return {
      characters: CHARACTERS,
      notes: []
    };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.characters) || !Array.isArray(parsed.notes)) {
      throw new Error("invalid schema");
    }
    parsed.notes = parsed.notes.map(normalizeNote);
    return parsed;
  } catch {
    return {
      characters: CHARACTERS,
      notes: []
    };
  }
}

function saveDB() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.db));
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  }
}

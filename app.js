const STORAGE_KEY = "sf6memo_v1";
const NOTES_API_URL = "./api/notes";
const CATEGORIES = ["フレーム", "その他"];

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

const EMPTY_DB = {
  characters: [],
  notes: []
};

const state = {
  db: EMPTY_DB,
  selectedCharacterId: CHARACTERS[0].id,
  editingNoteId: null,
  deferredPrompt: null,
  isStandalone: window.matchMedia("(display-mode: standalone)").matches,
  isLoaded: false,
  loadError: "",
  storageMode: "JSON"
};

const els = {
  characterPanel: document.querySelector("#characterPanel"),
  newNoteBtn: document.querySelector("#newNoteBtn"),
  fabNewNoteBtn: document.querySelector("#fabNewNoteBtn"),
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
  installBtn: document.querySelector("#installBtn"),
  exportBtn: document.querySelector("#exportBtn"),
  importBtn: document.querySelector("#importBtn"),
  importFileInput: document.querySelector("#importFileInput"),
  storageMode: document.querySelector("#storageMode"),
  syncStatus: document.querySelector("#syncStatus")
};

void init();

async function init() {
  bindEvents();
  renderInstallState();
  renderStorageStatus("読み込み中...");
  renderCharacterPanel();
  renderNotes();
  await loadInitialDB();
  renderCharacterPanel();
  renderNotes();
  registerServiceWorker();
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
  els.fabNewNoteBtn.addEventListener("click", () => openEditor());

  els.noteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    void saveNoteFromForm();
  });

  els.cancelBtn.addEventListener("click", closeEditor);

  els.deleteBtn.addEventListener("click", () => {
    void deleteCurrentNote();
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.deferredPrompt = event;
    renderInstallState();
  });

  window.addEventListener("appinstalled", () => {
    state.deferredPrompt = null;
    state.isStandalone = true;
    renderInstallState();
  });

  els.installBtn.addEventListener("click", async () => {
    if (!state.deferredPrompt) return;
    state.deferredPrompt.prompt();
    await state.deferredPrompt.userChoice;
    state.deferredPrompt = null;
    renderInstallState();
  });

  els.exportBtn.addEventListener("click", exportNotes);
  els.importBtn.addEventListener("click", () => {
    els.importFileInput.click();
  });
  els.importFileInput.addEventListener("change", (event) => {
    void importNotesFromFile(event);
  });
}

async function loadInitialDB() {
  try {
    const serverDB = normalizeDB(await fetchDBFromServer());
    const localDB = readLocalDB();

    if (serverDB.notes.length > 0 || localDB.notes.length === 0) {
      state.db = mergeCharacterCatalog(serverDB);
      state.isLoaded = true;
      state.loadError = "";
      renderStorageStatus("JSON 同期済み");
      return;
    }

    state.db = mergeCharacterCatalog(localDB);
    await persistDB("ローカルデータを JSON に移行しました");
    localStorage.removeItem(STORAGE_KEY);
    state.isLoaded = true;
    state.loadError = "";
  } catch (error) {
    const localDB = readLocalDB();
    state.db = mergeCharacterCatalog(localDB);
    state.isLoaded = true;
    state.loadError = error instanceof Error ? error.message : "読み込み失敗";
    renderStorageStatus("JSON 接続失敗。ローカル表示中");
  }
}

async function fetchDBFromServer() {
  const response = await fetch(NOTES_API_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

function readLocalDB() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return EMPTY_DB;

  try {
    return normalizeDB(JSON.parse(raw));
  } catch {
    return EMPTY_DB;
  }
}

function normalizeDB(db) {
  const characters = Array.isArray(db?.characters) ? db.characters : [];
  const notes = Array.isArray(db?.notes) ? db.notes : [];
  return {
    characters: characters
      .map(normalizeCharacter)
      .filter(Boolean),
    notes: notes.map(normalizeNote)
  };
}

function normalizeCharacter(character) {
  if (!character || typeof character.id !== "string" || typeof character.name !== "string") {
    return null;
  }
  return {
    id: character.id,
    name: character.name,
    officialUrl: typeof character.officialUrl === "string" ? character.officialUrl : "#"
  };
}

function mergeCharacterCatalog(db) {
  const byId = new Map();
  for (const character of db.characters) {
    byId.set(character.id, character);
  }
  for (const character of CHARACTERS) {
    byId.set(character.id, character);
  }
  return {
    characters: [...byId.values()],
    notes: db.notes
  };
}

function renderInstallState() {
  els.installBtn.hidden = state.isStandalone || !state.deferredPrompt;
}

function renderStorageStatus(message) {
  els.storageMode.textContent = `保存先: ${state.storageMode}`;
  els.syncStatus.textContent = message;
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

function getVisibleNotes() {
  return state.db.notes
    .filter((note) => note.characterId === state.selectedCharacterId)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

function renderNotes() {
  const notes = getVisibleNotes();
  els.noteList.innerHTML = "";

  if (!state.isLoaded) {
    const loading = document.createElement("p");
    loading.className = "empty";
    loading.textContent = "読み込み中...";
    els.noteList.append(loading);
    return;
  }

  if (state.loadError) {
    const warning = document.createElement("p");
    warning.className = "empty";
    warning.textContent = "JSON に接続できず、ローカルの内容だけを表示しています。";
    els.noteList.append(warning);
  }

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
  els.editorPanel.scrollIntoView({ behavior: "smooth", block: "start" });

  if (!noteId) {
    els.editorTitle.textContent = "新規メモ";
    els.noteForm.reset();
    els.categoryInput.value = CATEGORIES[0];
    els.deleteBtn.hidden = true;
    els.bodyInput.focus();
    return;
  }

  const note = state.db.notes.find((n) => n.id === noteId);
  if (!note) return;
  els.editorTitle.textContent = "メモ編集";
  els.categoryInput.value = normalizeCategory(note.category);
  els.bodyInput.value = note.body;
  els.deleteBtn.hidden = false;
  els.bodyInput.focus();
}

function closeEditor() {
  state.editingNoteId = null;
  els.editorPanel.hidden = true;
}

async function saveNoteFromForm() {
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

  try {
    await persistDB("JSON に保存しました");
    closeEditor();
    renderNotes();
  } catch {
    window.alert("JSON 保存に失敗しました。サーバー起動を確認してください。");
    renderNotes();
  }
}

async function deleteCurrentNote() {
  if (!state.editingNoteId) return;

  state.db.notes = state.db.notes.filter((n) => n.id !== state.editingNoteId);

  try {
    await persistDB("JSON から削除しました");
    closeEditor();
    renderNotes();
  } catch {
    window.alert("削除の保存に失敗しました。サーバー起動を確認してください。");
    renderNotes();
  }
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
    id: typeof note?.id === "string" ? note.id : crypto.randomUUID(),
    characterId: typeof note?.characterId === "string" ? note.characterId : CHARACTERS[0].id,
    category: normalizeCategory(note?.category),
    body: typeof note?.body === "string" ? note.body : "",
    updatedAt: Number.isFinite(note?.updatedAt) ? note.updatedAt : Date.now()
  };
}

async function persistDB(statusMessage) {
  state.db = mergeCharacterCatalog(state.db);
  const payload = JSON.stringify(state.db);
  const response = await fetch(NOTES_API_URL, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: payload
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  renderStorageStatus(statusMessage);
}

function exportNotes() {
  const payload = {
    exportedAt: Date.now(),
    storageMode: state.storageMode,
    db: state.db
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `sf6memo-backup-${formatDateForFilename(payload.exportedAt)}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function importNotesFromFile(event) {
  const [file] = event.target.files ?? [];
  event.target.value = "";
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    state.db = mergeCharacterCatalog(normalizeDB(parsed?.db ?? parsed));
    await persistDB("バックアップを JSON に反映しました");
    closeEditor();
    renderCharacterPanel();
    renderNotes();
  } catch {
    window.alert("バックアップの読み込みに失敗しました。");
  }
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  }
}

function formatDateForFilename(ts) {
  const d = new Date(ts);
  return [
    d.getFullYear(),
    pad(d.getMonth() + 1),
    pad(d.getDate())
  ].join("") + "-" + [
    pad(d.getHours()),
    pad(d.getMinutes()),
    pad(d.getSeconds())
  ].join("");
}

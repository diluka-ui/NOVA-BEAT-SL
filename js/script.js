const searchBox = document.getElementById("searchBox");
const searchInput = document.getElementById("searchInput");
const clearBtn = document.getElementById("clearBtn");
const chipsEl = document.getElementById("chips");
const statusEl = document.getElementById("status");
const trackList = document.getElementById("trackList");
const player = document.getElementById("player");
const audio = document.getElementById("audio");
const seek = document.getElementById("seek");
const pCover = document.getElementById("pCover");
const pTitle = document.getElementById("pTitle");
const pArtist = document.getElementById("pArtist");
const pDownload = document.getElementById("pDownload");
const playBtn = document.getElementById("playBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const tCur = document.getElementById("tCur");
const tDur = document.getElementById("tDur");

const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h2v12H6zM20 6v12L9.5 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 6h2v12h-2zM4 6l10.5 6L4 18z"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20h14v-2H5v2zM12 3v10.2l3.6-3.6L17 11l-5 5-5-5 1.4-1.4 3.6 3.6V3z"/></svg>'
};

let songs = [];
let view = [];
let currentFile = null;
let activeGenre = "All";

playBtn.innerHTML = ICON.play;
prevBtn.innerHTML = ICON.prev;
nextBtn.innerHTML = ICON.next;
pDownload.innerHTML = ICON.download + "<span>DOWNLOAD</span>";

/* ---------- helpers ---------- */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setStatus(text, isError) {
  statusEl.textContent = text;
  statusEl.className = "status-line" + (isError ? " error" : "");
}

function safeName(name) {
  return typeof name === "string" && name !== "" && !name.includes("/") && !name.includes("..");
}

function songHref(song) {
  return "assets/songs/" + encodeURIComponent(song.file);
}

function hueOf(text) {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

function fmt(sec) {
  if (!isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m + ":" + String(s).padStart(2, "0");
}

function normalize(raw) {
  if (!raw || typeof raw.title !== "string" || typeof raw.artist !== "string" || !safeName(raw.file)) {
    return null;
  }
  return {
    title: raw.title,
    artist: raw.artist,
    file: raw.file,
    cover: safeName(raw.cover) ? raw.cover : "",
    genre: typeof raw.genre === "string" ? raw.genre.trim() : "",
    year: raw.year ? String(raw.year) : "",
    license: typeof raw.license === "string" && raw.license ? raw.license : "Shared with the artist's permission",
    source: typeof raw.source === "string" && raw.source.startsWith("https://") ? raw.source : ""
  };
}

function makeCover(song, extra) {
  const box = el("span", "cover" + (extra ? " " + extra : ""));
  const hue = hueOf(song.title + song.artist);
  box.style.background =
    "linear-gradient(135deg, hsl(" + hue + ",55%,30%), hsl(" + ((hue + 50) % 360) + ",60%,16%))";
  box.textContent = (Array.from(song.title.trim())[0] || "♪").toUpperCase();

  if (song.cover) {
    const img = document.createElement("img");
    img.alt = "";
    img.loading = "lazy";
    img.src = "assets/covers/" + encodeURIComponent(song.cover);
    img.addEventListener("error", () => img.remove());
    box.appendChild(img);
  }
  return box;
}

function onPlayError() {
  setStatus("This song could not be played.", true);
}

/* ---------- player ---------- */

function currentSong() {
  return songs.find((s) => s.file === currentFile) || null;
}

function updateUI() {
  const playing = !audio.paused && currentFile !== null;

  trackList.querySelectorAll(".track").forEach((row) => {
    const isCurrent = row.dataset.file === currentFile;
    row.classList.toggle("current", isCurrent);
    const overlay = row.querySelector(".overlay");
    const btn = row.querySelector(".cover-btn");
    const showPause = isCurrent && playing;
    overlay.innerHTML = showPause ? ICON.pause : ICON.play;
    btn.setAttribute("aria-label", (showPause ? "Pause " : "Play ") + row.dataset.title);
  });

  playBtn.innerHTML = playing ? ICON.pause : ICON.play;
  playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
}

function setCurrent(song) {
  currentFile = song.file;
  audio.src = songHref(song);

  pCover.replaceChildren(makeCover(song, "small"));
  pTitle.textContent = song.title;
  pArtist.textContent = song.artist;
  pDownload.href = songHref(song);
  pDownload.setAttribute("download", song.file);

  seek.value = 0;
  seek.style.setProperty("--p", "0%");
  tCur.textContent = "0:00";
  tDur.textContent = "0:00";

  player.hidden = false;
  document.body.classList.add("has-player");

  if ("mediaSession" in navigator && typeof MediaMetadata !== "undefined") {
    navigator.mediaSession.metadata = new MediaMetadata({ title: song.title, artist: song.artist });
  }
}

function startSong(song) {
  setCurrent(song);
  audio.play().catch(onPlayError);
  updateUI();
}

function togglePlay(song) {
  if (currentFile === song.file) {
    if (audio.paused) {
      audio.play().catch(onPlayError);
    } else {
      audio.pause();
    }
    return;
  }
  startSong(song);
}

function step(delta) {
  const list = view.length ? view : songs;
  const i = list.findIndex((s) => s.file === currentFile);
  if (i === -1) return false;
  const next = list[i + delta];
  if (!next) return false;
  startSong(next);
  return true;
}

playBtn.addEventListener("click", () => {
  const song = currentSong();
  if (song) togglePlay(song);
});
prevBtn.addEventListener("click", () => step(-1));
nextBtn.addEventListener("click", () => step(1));

seek.addEventListener("input", () => {
  const d = audio.duration;
  if (isFinite(d) && d > 0) {
    audio.currentTime = (d * seek.value) / 1000;
    seek.style.setProperty("--p", seek.value / 10 + "%");
  }
});

audio.addEventListener("timeupdate", () => {
  const d = audio.duration;
  tCur.textContent = fmt(audio.currentTime);
  if (isFinite(d) && d > 0) {
    const p = audio.currentTime / d;
    seek.value = Math.round(p * 1000);
    seek.style.setProperty("--p", p * 100 + "%");
  }
});

audio.addEventListener("loadedmetadata", () => {
  tDur.textContent = fmt(audio.duration);
});
audio.addEventListener("durationchange", () => {
  tDur.textContent = fmt(audio.duration);
});
audio.addEventListener("play", updateUI);
audio.addEventListener("pause", updateUI);
audio.addEventListener("ended", () => {
  if (!step(1)) updateUI();
});
audio.addEventListener("error", () => {
  if (currentFile) onPlayError();
});

if ("mediaSession" in navigator) {
  const handlers = {
    play: () => audio.play().catch(onPlayError),
    pause: () => audio.pause(),
    previoustrack: () => step(-1),
    nexttrack: () => step(1)
  };
  Object.entries(handlers).forEach(([action, fn]) => {
    try {
      navigator.mediaSession.setActionHandler(action, fn);
    } catch {
      /* action not supported */
    }
  });
}

/* ---------- list ---------- */

function createRow(song) {
  const row = el("article", "track");
  row.dataset.file = song.file;
  row.dataset.title = song.title;

  const coverBtn = el("button", "cover-btn");
  coverBtn.type = "button";
  coverBtn.appendChild(makeCover(song));
  const overlay = el("span", "overlay");
  overlay.innerHTML = ICON.play;
  coverBtn.appendChild(overlay);
  coverBtn.addEventListener("click", () => togglePlay(song));

  const meta = el("div", "track-meta");
  meta.appendChild(el("h3", null, song.title));
  meta.appendChild(
    el("p", "artist", [song.artist, song.genre, song.year].filter(Boolean).join(" · "))
  );

  const license = el("p", "license", song.license);
  if (song.source) {
    license.append(" · ");
    const link = el("a", null, "Artist page");
    link.href = song.source;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    license.append(link);
  }
  meta.appendChild(license);

  const dl = el("a", "dl");
  dl.href = songHref(song);
  dl.setAttribute("download", song.file);
  dl.setAttribute("aria-label", "Download " + song.title);
  dl.innerHTML = ICON.download + "<span>DOWNLOAD</span>";

  row.appendChild(coverBtn);
  row.appendChild(meta);
  row.appendChild(dl);
  return row;
}

function renderList(query) {
  trackList.textContent = "";

  if (songs.length === 0) {
    setStatus("No songs yet. Please check back soon.", false);
    return;
  }

  if (view.length === 0) {
    setStatus(query || activeGenre !== "All" ? "No songs match your search." : "No songs yet.", false);
    return;
  }

  setStatus(view.length + (view.length === 1 ? " song" : " songs"), false);
  view.forEach((song) => trackList.appendChild(createRow(song)));
  updateUI();
}

function renderChips() {
  const genres = Array.from(new Set(songs.map((s) => s.genre).filter(Boolean)));
  chipsEl.textContent = "";

  if (genres.length === 0) {
    chipsEl.hidden = true;
    return;
  }

  chipsEl.hidden = false;
  ["All"].concat(genres).forEach((name) => {
    const chip = el("button", "chip" + (name === activeGenre ? " active" : ""), name);
    chip.type = "button";
    chip.addEventListener("click", () => {
      activeGenre = name;
      renderChips();
      applyFilter();
    });
    chipsEl.appendChild(chip);
  });
}

function applyFilter() {
  const query = searchInput.value.trim().toLowerCase();
  view = songs.filter((s) => {
    const genreOk = activeGenre === "All" || s.genre === activeGenre;
    const textOk = !query || (s.title + " " + s.artist + " " + s.genre).toLowerCase().includes(query);
    return genreOk && textOk;
  });
  renderList(query);
}

searchInput.addEventListener("input", () => {
  searchBox.classList.toggle("has-text", searchInput.value !== "");
  applyFilter();
});

clearBtn.addEventListener("click", () => {
  searchInput.value = "";
  searchBox.classList.remove("has-text");
  applyFilter();
  searchInput.focus();
});

async function loadSongs() {
  try {
    const res = await fetch("songs.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("load failed");
    const data = await res.json();
    songs = Array.isArray(data) ? data.map(normalize).filter(Boolean) : [];
    renderChips();
    applyFilter();
  } catch {
    setStatus("Could not load the song list. Please try again later.", true);
  }
}

loadSongs();
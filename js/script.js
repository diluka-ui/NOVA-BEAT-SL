const API_BASE = "https://shadowdl-api.dilukadenuwankumara753.workers.dev";

const input = document.getElementById("videoUrl");
const message = document.getElementById("message");
const resultText = document.getElementById("resultText");
const resultCard = document.getElementById("result");
const pasteBtn = document.getElementById("pasteBtn");
const analyzeBtn = document.getElementById("analyzeBtn");
const consent = document.getElementById("consent");
const downloadLink = document.getElementById("downloadLink");

const analyzeBtnHtml = analyzeBtn.innerHTML;
let busy = false;

const PLATFORMS = {
  "youtube.com": "YouTube",
  "youtu.be": "YouTube",
  "tiktok.com": "TikTok",
  "facebook.com": "Facebook",
  "fb.watch": "Facebook",
  "instagram.com": "Instagram"
};

const ERRORS = {
  invalid_url: ["This does not look like a valid link.", "Links should start with https://"],
  https_only: ["Only https links are supported.", "Use a link that starts with https://"],
  port_not_allowed: ["This link is not allowed.", "Links with custom ports are not supported."],
  platform_not_supported: ["This is a social media page, not a direct file.", "Use the platform's official tools for your own content."],
  host_not_allowed: ["This address is not allowed.", "Use a public website link."],
  unsupported_type: ["This link is not a video, audio or image file.", "Use a direct link to a file such as .mp4, .mp3 or .jpg."],
  too_large: ["This file is too large.", "The limit is 500 MB."],
  file_not_accessible: ["The file could not be accessed.", "The site may require a login, or the link may be broken."],
  bad_redirect: ["The link redirects in an unsupported way.", "Try the final direct link."],
  too_many_redirects: ["The link redirects too many times.", "Try the final direct link."],
  rate_limited: ["Too many requests.", "Please wait a minute and try again."],
  fetch_failed: ["Could not check this file.", "Please try again later."]
};

function setStatus(type, msg, detail) {
  message.textContent = msg;
  message.className = "message" + (type ? " " + type : "");
  resultCard.className = "result-card" + (type ? " " + type : "");
  if (detail !== undefined) {
    resultText.textContent = detail;
  }
}

function hideDownload() {
  downloadLink.hidden = true;
  downloadLink.removeAttribute("href");
}

function setBusy(state) {
  busy = state;
  analyzeBtn.disabled = state;
  if (state) {
    analyzeBtn.textContent = "CHECKING...";
  } else {
    analyzeBtn.innerHTML = analyzeBtnHtml;
  }
}

function formatSize(bytes) {
  if (bytes === null || bytes === undefined) return "size unknown";
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

function classify(value) {
  if (!value) {
    return { kind: "empty" };
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    return { kind: "invalid" };
  }

  if (!["https:", "http:"].includes(url.protocol)) {
    return { kind: "invalid" };
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const match = Object.entries(PLATFORMS).find(
    ([domain]) => host === domain || host.endsWith("." + domain)
  );

  if (match) {
    return { kind: "platform", platform: match[1] };
  }
  return { kind: "direct", url: value };
}

async function inspectFile(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(
      API_BASE + "/api/inspect?url=" + encodeURIComponent(url),
      { signal: controller.signal }
    );
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

pasteBtn.addEventListener("click", async () => {
  try {
    const text = (await navigator.clipboard.readText()).trim();
    if (!text) {
      setStatus("error", "Clipboard is empty. Copy a link first.");
      return;
    }
    input.value = text;
    hideDownload();
    setStatus("", "Link pasted successfully.");
  } catch {
    setStatus("", "Please paste your link manually.");
  }
});

async function analyze() {
  if (busy) return;
  hideDownload();

  const result = classify(input.value.trim());

  if (result.kind === "empty") {
    setStatus("error", "Please enter a link first.", "No link to check yet.");
    return;
  }

  if (result.kind === "invalid") {
    setStatus(
      "error",
      "This does not look like a valid link.",
      "Links should start with https://"
    );
    return;
  }

  if (result.kind === "platform") {
    setStatus(
      "success",
      "Link checked successfully.",
      result.platform +
        " link recognized. This is a web page, not a direct file, so it cannot be downloaded here. " +
        "For your own content, use the platform's official download options."
    );
    return;
  }

  if (!consent.checked) {
    setStatus(
      "error",
      "Please confirm you have permission first.",
      "Tick the box above to confirm you own this file or have permission to download it."
    );
    return;
  }

  setBusy(true);
  setStatus("", "Checking file...", "Contacting the checker. This can take a few seconds.");

  try {
    const data = await inspectFile(result.url);

    if (!data || !data.ok) {
      const err = ERRORS[data && data.error] || ERRORS.fetch_failed;
      setStatus("error", err[0], err[1]);
      return;
    }

    if (typeof data.url !== "string" || !data.url.startsWith("https://")) {
      setStatus("error", ERRORS.fetch_failed[0], ERRORS.fetch_failed[1]);
      return;
    }

    setStatus(
      "success",
      "File found.",
      data.filename + " · " + data.type + " · " + formatSize(data.size) +
        ". This site does not host the file. The button below opens it from its original source."
    );
    downloadLink.href = data.url;
    downloadLink.hidden = false;
  } catch {
    setStatus(
      "error",
      "Could not reach the checker.",
      "Check your internet connection and try again."
    );
  } finally {
    setBusy(false);
  }
}

analyzeBtn.addEventListener("click", analyze);

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    analyze();
  }
});

input.addEventListener("input", hideDownload);
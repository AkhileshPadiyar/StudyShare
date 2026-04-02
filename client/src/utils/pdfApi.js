import api from "../api/axios.js";

function filenameFromContentDisposition(header, fallback) {
  if (!header || typeof header !== "string") return fallback;
  const m = /filename="([^"]+)"/.exec(header);
  if (m) return m[1];
  const m2 = /filename=([^;]+)/.exec(header);
  if (m2) return m2[1].trim().replace(/^"|"$/g, "");
  return fallback;
}

export async function downloadNotePdf(noteId, fallbackName = "note.pdf") {
  const res = await api.get(`/notes/download/${noteId}`, { responseType: "blob" });
  const filename = filenameFromContentDisposition(
    res.headers["content-disposition"],
    fallbackName
  );
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function openNotePdfInNewTab(noteId) {
  const res = await api.get(`/notes/view/${noteId}`, { responseType: "blob" });
  const url = URL.createObjectURL(res.data);
  window.open(url, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(url), 120000);
}

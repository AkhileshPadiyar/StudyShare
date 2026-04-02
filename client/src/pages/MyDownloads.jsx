import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios.js";
import { downloadNotePdf, openNotePdfInNewTab } from "../utils/pdfApi.js";

export default function MyDownloads() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/users/downloads");
      setNotes(data.notes || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load downloads");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDownload(noteId) {
    setPdfBusy(true);
    setError("");
    try {
      await downloadNotePdf(noteId);
    } catch (err) {
      setError(err.response?.data?.message || "Download failed");
    } finally {
      setPdfBusy(false);
    }
  }

  async function handleView(noteId) {
    setPdfBusy(true);
    setError("");
    try {
      await openNotePdfInNewTab(noteId);
    } catch (err) {
      setError(err.response?.data?.message || "Could not open PDF");
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-slate-900">My downloads</h1>
      <p className="mt-1 text-slate-600">Notes you have downloaded while signed in.</p>

      {error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-slate-600">Loading…</p>
      ) : notes.length === 0 ? (
        <p className="mt-8 text-slate-600">No downloads yet. Browse notes and download a PDF.</p>
      ) : (
        <ul className="mt-8 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
          {notes.map((n) => (
            <li key={n._id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Link to={`/notes/${n._id}`} className="font-medium text-brand-700 hover:underline">
                  {n.title}
                </Link>
                <p className="text-sm text-slate-600">
                  {n.subject} · {n.branch} · Sem {n.semester}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={pdfBusy}
                  onClick={() => handleDownload(n._id)}
                  className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  Download again
                </button>
                <button
                  type="button"
                  disabled={pdfBusy}
                  onClick={() => handleView(n._id)}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                >
                  View PDF
                </button>
                <Link
                  to={`/notes/${n._id}`}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-slate-50"
                >
                  Details
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

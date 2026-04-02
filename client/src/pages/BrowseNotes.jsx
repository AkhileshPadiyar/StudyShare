import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios.js";
import ReportModal from "../components/ReportModal.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { openNotePdfInNewTab } from "../utils/pdfApi.js";

export default function BrowseNotes() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [branch, setBranch] = useState("");
  const [semester, setSemester] = useState("");
  const [subject, setSubject] = useState("");
  const [error, setError] = useState("");
  const [pdfBusyId, setPdfBusyId] = useState(null);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportNoteId, setReportNoteId] = useState(null);
  const [reportNoteTitle, setReportNoteTitle] = useState("");
  const [reportMsg, setReportMsg] = useState("");

  const downloadedSet = useMemo(() => {
    const ids = user?.downloadedNoteIds;
    if (!ids || !Array.isArray(ids)) return new Set();
    return new Set(ids.map(String));
  }, [user]);

  function openReport(noteId, noteTitle) {
    if (!user) {
      navigate("/login", { state: { from: { pathname: "/notes" } } });
      return;
    }
    setReportNoteId(noteId);
    setReportNoteTitle(noteTitle || "");
    setReportMsg("");
    setReportOpen(true);
  }

  async function submitReport(reason) {
    await api.post(`/notes/${reportNoteId}/report`, { reason });
    setReportMsg("Thanks! Your report has been submitted.");
  }

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/notes");
      setNotes(data.notes || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load notes");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSearch(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/notes/search", { params: { q } });
      setNotes(data.notes || []);
    } catch (err) {
      setError(err.response?.data?.message || "Search failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleFilter(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (branch) params.branch = branch;
      if (semester !== "") params.semester = semester;
      if (subject) params.subject = subject;
      const { data } = await api.get("/notes/filter", { params });
      setNotes(data.notes || []);
    } catch (err) {
      setError(err.response?.data?.message || "Filter failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleViewPdf(noteId) {
    if (!user) {
      navigate("/login", { state: { from: { pathname: "/notes" } } });
      return;
    }
    setPdfBusyId(String(noteId));
    setError("");
    try {
      await openNotePdfInNewTab(noteId);
    } catch (err) {
      setError(err.response?.data?.message || "Could not open PDF");
    } finally {
      setPdfBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-slate-900">Browse notes</h1>
      <p className="mt-1 text-slate-600">
        Search by keyword or filter by branch, semester, and subject. When signed in, the list is personalized to your
        profile (empty result falls back to all notes).
      </p>

      <div className="mt-8 space-y-6">
        <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700">Search</label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Title, subject, tags…"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Search
          </button>
        </form>

        <form
          onSubmit={handleFilter}
          className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-500">Branch</label>
            <input
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Semester</label>
            <input
              type="number"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Subject</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="w-full rounded-md bg-slate-800 py-1.5 text-sm font-semibold text-white hover:bg-slate-900"
            >
              Apply filter
            </button>
          </div>
        </form>

        <button
          type="button"
          onClick={loadAll}
          className="text-sm font-medium text-brand-600 hover:underline"
        >
          Reset and show all
        </button>
      </div>

      {error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </div>
      )}

      {reportMsg && (
        <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {reportMsg}
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-slate-600">Loading…</p>
      ) : notes.length === 0 ? (
        <p className="mt-8 text-slate-600">No notes found.</p>
      ) : (
        <ul className="mt-8 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
          {notes.map((n) => (
            <li key={n._id} className="flex flex-col gap-1 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Link to={`/notes/${n._id}`} className="font-medium text-brand-700 hover:underline">
                  {n.title}
                </Link>
                <p className="text-sm text-slate-600">
                  {n.subject} · {n.branch} · Sem {n.semester}
                </p>
                <p className="text-xs text-slate-500">
                  By {n.uploadedBy?.username || n.uploadedBy?.name || "Unknown"} · {n.likes} likes ·{" "}
                  {n.downloads} downloads
                </p>
              </div>
              <div className="mt-2 flex flex-col items-start gap-2 sm:mt-0 sm:items-end">
                {user && downloadedSet.has(String(n._id)) && (
                  <button
                    type="button"
                    disabled={pdfBusyId === String(n._id)}
                    onClick={() => handleViewPdf(n._id)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                  >
                    View PDF
                  </button>
                )}
                <Link
                  to={`/notes/${n._id}`}
                  className="shrink-0 text-sm font-medium text-brand-600 hover:underline"
                >
                  View →
                </Link>
                <button
                  type="button"
                  onClick={() => openReport(n._id, n.title)}
                  className="shrink-0 text-sm font-medium text-amber-700 hover:underline"
                >
                  Report
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ReportModal
        open={reportOpen}
        noteTitle={reportNoteTitle}
        onClose={() => setReportOpen(false)}
        onSubmit={submitReport}
      />
    </div>
  );
}

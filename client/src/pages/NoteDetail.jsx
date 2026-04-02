import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import ReportModal from "../components/ReportModal.jsx";
import { downloadNotePdf, openNotePdfInNewTab } from "../utils/pdfApi.js";

export default function NoteDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const [note, setNote] = useState(null);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportMsg, setReportMsg] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);

  const hasDownloaded = useMemo(() => {
    const ids = user?.downloadedNoteIds;
    if (!ids || !Array.isArray(ids)) return false;
    return ids.includes(String(id));
  }, [user, id]);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [noteRes, comRes] = await Promise.all([
        api.get(`/notes/${id}`),
        api.get(`/comments/${id}`),
      ]);
      setNote(noteRes.data.note);
      setComments(comRes.data.comments || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load note");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  const ownerId = note?.uploadedBy?._id || note?.uploadedBy;
  const isOwner = user && ownerId && String(ownerId) === String(user.id);
  const isAdmin = user?.role === "admin";

  async function handleLike() {
    if (!user) {
      navigate("/login", { state: { from: { pathname: `/notes/${id}` } } });
      return;
    }
    try {
      const { data } = await api.post(`/notes/${id}/like`);
      setNote((n) => (n ? { ...n, likes: data.likes } : n));
    } catch (err) {
      setError(err.response?.data?.message || "Could not like");
    }
  }

  async function handleComment(e) {
    e.preventDefault();
    if (!user) {
      navigate("/login", { state: { from: { pathname: `/notes/${id}` } } });
      return;
    }
    if (!text.trim()) return;
    try {
      await api.post("/comments", { noteId: id, comment: text.trim() });
      setText("");
      const { data } = await api.get(`/comments/${id}`);
      setComments(data.comments || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not post comment");
    }
  }

  async function handleDeleteComment(commentId) {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await api.delete(`/comments/${commentId}`);
      setComments((c) => c.filter((x) => x._id !== commentId));
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete");
    }
  }

  async function handleDeleteNote() {
    if (!window.confirm("Delete this note permanently?")) return;
    try {
      await api.delete(`/notes/${id}`);
      navigate("/notes");
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete note");
    }
  }

  async function handleDownloadPdf() {
    if (!user) {
      navigate("/login", { state: { from: { pathname: `/notes/${id}` } } });
      return;
    }
    setPdfBusy(true);
    setError("");
    try {
      await downloadNotePdf(id, `${note?.title || "note"}.pdf`);
      await refreshUser();
    } catch (err) {
      setError(err.response?.data?.message || "Download failed");
    } finally {
      setPdfBusy(false);
    }
  }

  async function handleViewPdf() {
    if (!user) {
      navigate("/login", { state: { from: { pathname: `/notes/${id}` } } });
      return;
    }
    setPdfBusy(true);
    setError("");
    try {
      await openNotePdfInNewTab(id);
    } catch (err) {
      setError(err.response?.data?.message || "Could not open PDF");
    } finally {
      setPdfBusy(false);
    }
  }

  function handleReportClick() {
    if (!user) {
      navigate("/login", { state: { from: { pathname: `/notes/${id}` } } });
      return;
    }
    setReportMsg("");
    setReportOpen(true);
  }

  async function submitReport(reason) {
    await api.post(`/notes/${id}/report`, { reason });
    setReportMsg("Thanks! Your report has been submitted.");
  }

  if (loading) {
    return <p className="px-4 py-10 text-slate-600">Loading…</p>;
  }

  if (error && !note) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-red-700">{error}</p>
        <Link to="/notes" className="mt-4 inline-block text-brand-600 hover:underline">
          ← Back to browse
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link to="/notes" className="text-sm font-medium text-brand-600 hover:underline">
        ← Browse notes
      </Link>

      <h1 className="mt-4 text-3xl font-semibold text-slate-900">{note.title}</h1>
      <p className="mt-2 text-slate-600">{note.description}</p>

      <dl className="mt-6 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">Subject</dt>
          <dd className="font-medium text-slate-900">{note.subject}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Branch / Semester</dt>
          <dd className="font-medium text-slate-900">
            {note.branch} · Sem {note.semester}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Uploaded by</dt>
          <dd className="font-medium text-slate-900">
            {note.uploadedBy?.username || note.uploadedBy?.name}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Stats</dt>
          <dd className="font-medium text-slate-900">
            {note.likes} likes · {note.downloads} downloads
          </dd>
        </div>
      </dl>

      {note.tags?.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {note.tags.map((t) => (
            <span key={t} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700">
              {t}
            </span>
          ))}
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={pdfBusy}
          onClick={handleDownloadPdf}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {user ? "Download PDF" : "Log in to download"}
        </button>
        {user && hasDownloaded && (
          <button
            type="button"
            disabled={pdfBusy}
            onClick={handleViewPdf}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            View PDF
          </button>
        )}
        <button
          type="button"
          onClick={handleLike}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Like ({note.likes})
        </button>
        {(isOwner || isAdmin) && (
          <button
            type="button"
            onClick={handleDeleteNote}
            className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-100"
          >
            Delete note
          </button>
        )}
        <button
          type="button"
          onClick={handleReportClick}
          className="rounded-md border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100"
        >
          Report
        </button>
      </div>

      {reportMsg && (
        <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {reportMsg}
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {error}
        </div>
      )}

      <section className="mt-12 border-t border-slate-200 pt-8">
        <h2 className="text-lg font-semibold text-slate-900">Comments</h2>

        {user ? (
          <form onSubmit={handleComment} className="mt-4 space-y-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              placeholder="Write a comment…"
              className="w-full rounded-md border border-slate-300 px-3 py-2 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
            <button
              type="submit"
              className="rounded-md bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900"
            >
              Post comment
            </button>
          </form>
        ) : (
          <p className="mt-4 text-sm text-slate-600">
            <Link to="/login" state={{ from: { pathname: `/notes/${id}` } }} className="text-brand-600 hover:underline">
              Log in
            </Link>{" "}
            to comment.
          </p>
        )}

        <ul className="mt-6 space-y-4">
          {comments.length === 0 ? (
            <li className="text-sm text-slate-500">No comments yet.</li>
          ) : (
            comments.map((c) => {
              const uid = c.userId?._id || c.userId;
              const canDelete =
                user && (String(uid) === String(user.id) || user.role === "admin");
              return (
                <li key={c._id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {c.userId?.username || c.userId?.name || "User"}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-slate-700">{c.comment}</p>
                      <p className="mt-2 text-xs text-slate-400">
                        {c.createdAt && new Date(c.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c._id)}
                        className="shrink-0 text-xs font-medium text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              );
            })
          )}
        </ul>
      </section>

      <ReportModal
        open={reportOpen}
        noteTitle={note?.title}
        onClose={() => setReportOpen(false)}
        onSubmit={submitReport}
      />
    </div>
  );
}

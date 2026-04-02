import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios.js";

export default function MyUploads() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editNote, setEditNote] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/notes/my-uploads");
      setNotes(data.notes || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load uploads");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openEdit(n) {
    setEditNote(n);
    setTitle(n.title || "");
    setDescription(n.description || "");
    setTags(Array.isArray(n.tags) ? n.tags.join(", ") : "");
    setSaveError("");
  }

  function closeEdit() {
    setEditNote(null);
    setSaveError("");
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!editNote) return;
    setSaving(true);
    setSaveError("");
    try {
      await api.put(`/notes/${editNote._id}`, {
        title: title.trim(),
        description,
        tags,
      });
      await load();
      closeEdit();
    } catch (err) {
      setSaveError(err.response?.data?.message || "Could not save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-slate-900">My uploads</h1>
      <p className="mt-1 text-slate-600">Notes you uploaded. Edit title, description, or tags anytime.</p>

      {error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-slate-600">Loading…</p>
      ) : notes.length === 0 ? (
        <p className="mt-8 text-slate-600">You have not uploaded any notes yet.</p>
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
                  onClick={() => openEdit(n)}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Edit metadata
                </button>
                <Link
                  to={`/notes/${n._id}`}
                  className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  View
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40" onClick={closeEdit} />
          <form
            onSubmit={handleSave}
            className="relative z-10 w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-lg"
          >
            <h2 className="text-lg font-semibold text-slate-900">Edit note</h2>
            <p className="mt-1 text-xs text-slate-500">Subject, branch, and semester cannot be changed.</p>
            {saveError && (
              <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {saveError}
              </div>
            )}
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700">Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Tags (comma-separated)</label>
                <input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeEdit}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

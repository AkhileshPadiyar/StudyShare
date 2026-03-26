import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
      <p className="mt-1 text-slate-600">
        Welcome back, <span className="font-medium text-slate-800">{user?.name}</span>.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Role</p>
          <p className="mt-1 text-lg capitalize text-slate-900">{user?.role}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Uploads</p>
          <p className="mt-1 text-lg text-slate-900">{user?.uploadsCount ?? 0}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Branch</p>
          <p className="mt-1 text-lg text-slate-900">{user?.branch || "—"}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Semester</p>
          <p className="mt-1 text-lg text-slate-900">{user?.semester ?? "—"}</p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          to="/notes"
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Browse notes
        </Link>
        {(user?.role === "contributor" || user?.role === "admin") && (
          <Link
            to="/upload"
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Upload a note
          </Link>
        )}
      </div>
    </div>
  );
}

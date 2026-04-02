import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import PrivateRoute from "./components/PrivateRoute.jsx";
import BrowseNotes from "./pages/BrowseNotes.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Login from "./pages/Login.jsx";
import NoteDetail from "./pages/NoteDetail.jsx";
import Register from "./pages/Register.jsx";
import UploadNotes from "./pages/UploadNotes.jsx";
import MyDownloads from "./pages/MyDownloads.jsx";
import MyUploads from "./pages/MyUploads.jsx";

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/notes" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/notes" element={<BrowseNotes />} />
          <Route path="/notes/:id" element={<NoteDetail />} />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/upload"
            element={
              <PrivateRoute roles={["contributor", "admin"]}>
                <UploadNotes />
              </PrivateRoute>
            }
          />
          <Route
            path="/downloads"
            element={
              <PrivateRoute>
                <MyDownloads />
              </PrivateRoute>
            }
          />
          <Route
            path="/my-uploads"
            element={
              <PrivateRoute roles={["contributor", "admin"]}>
                <MyUploads />
              </PrivateRoute>
            }
          />
          <Route path="*" element={<Navigate to="/notes" replace />} />
        </Routes>
      </main>
    </div>
  );
}

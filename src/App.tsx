import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { MeshBackground } from "./components/opening/MeshBackground";
import { Toast } from "./components/ui/ui";
import { Dashboard } from "./routes/Dashboard";
import { Guide } from "./routes/Guide";
import { Landing } from "./routes/Landing";
import { Open } from "./routes/Open";
import { Parsing } from "./routes/Parsing";
import { Wrapped } from "./routes/Wrapped";
import { useApp } from "./state/store";

function DemoPill() {
  const { isDemo } = useApp();
  const { pathname } = useLocation();
  if (!isDemo || !pathname.startsWith("/dashboard")) return null;
  return (
    <div className="demo-pill" data-testid="demo-pill">
      Sample data · <Link to="/open">Use my own data →</Link>
    </div>
  );
}

export function App() {
  const { pathname } = useLocation();
  return (
    <>
      <MeshBackground dim={pathname !== "/"} />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/guide" element={<Guide />} />
        <Route path="/open" element={<Open />} />
        <Route path="/parsing" element={<Parsing />} />
        <Route path="/wrapped" element={<Wrapped />} />
        <Route path="/dashboard" element={<Navigate to="/dashboard/overview" replace />} />
        <Route path="/dashboard/:tab" element={<Dashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <DemoPill />
      <Toast />
    </>
  );
}

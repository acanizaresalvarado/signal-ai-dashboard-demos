import { Routes, Route } from "react-router-dom";
import Home from "./routes/Home.jsx";
import DemoPage from "./routes/DemoPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/:demoSlug" element={<DemoPage />} />
      <Route
        path="*"
        element={
          <div className="p-8">
            <h1 className="text-2xl font-bold">404</h1>
            <p className="text-slate-600 mt-2">
              Ruta no encontrada. Ve a <a className="text-indigo-600 font-bold" href="/">Home</a>.
            </p>
          </div>
        }
      />
    </Routes>
  );
}

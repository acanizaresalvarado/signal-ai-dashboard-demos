import { Link } from "react-router-dom";

const DEMOS = [
    { slug: "pet-food", label: "Pet Food" },
    { slug: "baby-gear", label: "Baby Gear" },
    { slug: "electronics", label: "Electronics" },
    { slug: "drylock", label: "Drylock" },
];

export default function Home() {
    return (
        <div className="min-h-screen bg-slate-50 p-8">
            <h1 className="text-3xl font-bold text-slate-900">Dashboard Demos</h1>
            <p className="text-slate-600 mt-2">
                Selecciona una demo. Cada ruta carga CSV distintos, usando la misma plantilla.
            </p>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                {DEMOS.map((d) => (
                    <Link
                        key={d.slug}
                        to={`/${d.slug}`}
                        className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition"
                    >
                        <div className="text-sm text-slate-400 uppercase font-bold">/{d.slug}</div>
                        <div className="text-lg font-bold text-slate-800 mt-1">{d.label}</div>
                        <div className="text-sm text-slate-500 mt-1">Carga CSV desde public/data/{d.slug}</div>
                    </Link>
                ))}
            </div>
        </div>
    );
}

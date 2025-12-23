import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { loadDemoData } from "../data/loadDemoData.js";
import AspectsAnalysisDashboard from "../components/AspectsAnalysisDashboard.jsx";

export default function DemoPage() {
    const { demoSlug } = useParams();
    const [state, setState] = useState({ loading: true, error: null, data: null });

    useEffect(() => {
        let alive = true;
        setState({ loading: true, error: null, data: null });

        loadDemoData(demoSlug)
            .then((data) => {
                if (!alive) return;
                setState({ loading: false, error: null, data });
            })
            .catch((err) => {
                if (!alive) return;
                setState({ loading: false, error: err.message || String(err), data: null });
            });

        return () => {
            alive = false;
        };
    }, [demoSlug]);

    if (state.loading) {
        return (
            <div className="p-8">
                <div className="text-slate-500">Cargando demo: <strong>/{demoSlug}</strong>…</div>
            </div>
        );
    }

    if (state.error) {
        return (
            <div className="p-8">
                <div className="mb-4">
                    <Link className="text-indigo-600 font-bold" to="/">← Volver</Link>
                </div>
                <h2 className="text-xl font-bold text-slate-900">Error cargando CSV</h2>
                <p className="text-red-600 mt-2">{state.error}</p>
                <p className="text-slate-600 mt-4">
                    Revisa que existan estos archivos en <code className="bg-slate-100 px-1 rounded">public/data/{demoSlug}/</code>:
                </p>
                <ul className="list-disc pl-6 text-slate-600 mt-2">
                    <li>raw_data.csv</li>
                    <li>dataset_a.csv</li>
                    <li>dataset_b.csv</li>
                    <li>dataset_competitive.csv</li>
                    <li>dataset_friction.csv</li>
                    <li>dataset_emerging.csv</li>
                    <li>dataset_trends_verbatims.csv</li>
                </ul>
            </div>
        );
    }

    return (
        <div>
            <div className="p-4 bg-white border-b border-slate-200">
                <Link className="text-indigo-600 font-bold" to="/">← Volver</Link>
                <span className="ml-3 text-slate-500">Demo:</span>{" "}
                <span className="font-bold text-slate-800">/{demoSlug}</span>
            </div>

            <AspectsAnalysisDashboard
                rawData={state.data.rawData}
                datasetA={state.data.datasetA}
                datasetB={state.data.datasetB}
                datasetCompetitive={state.data.datasetCompetitive}
                datasetFriction={state.data.datasetFriction}
                datasetEmerging={state.data.datasetEmerging}
                datasetTrendsVerbatims={state.data.datasetTrendsVerbatims}
            />
        </div>
    );
}

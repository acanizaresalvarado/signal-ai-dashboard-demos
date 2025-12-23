import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";

import {
    DEFAULT_RAW_DATA,
    DEFAULT_DATASET_A,
    DEFAULT_DATASET_B,
    DEFAULT_DATASET_COMPETITIVE,
    DEFAULT_DATASET_FRICTION,
    DEFAULT_DATASET_EMERGING,
    DEFAULT_DATASET_TRENDS_VERBATIMS,
} from "../src/data/default_datasets_drylock.mjs";

function ensureDir(dir) {
    fs.mkdirSync(dir, { recursive: true });
}

function writeCsv(filePath, rows) {
    const csv = Papa.unparse(rows, { quotes: true });
    fs.writeFileSync(filePath, csv, "utf8");
    console.log("✅ wrote", filePath);
}

// dataset_a.csv debe ser filas (metric, now, prev, delta, delta_pct)
function datasetAToRows(a) {
    const metrics = [
        ["reviews", a.reviews],
        ["rating", a.rating],
        ["net_sentiment_reviews", a.net_sentiment_reviews],
        ["mentions", a.mentions],
        ["net_sentiment_mentions", a.net_sentiment_mentions],
    ];

    return metrics.map(([metric, obj]) => ({
        metric,
        now: obj?.now ?? "",
        prev: obj?.prev ?? "",
        delta: obj?.delta ?? "",
        delta_pct: obj?.delta_pct ?? "",
    }));
}

// friction CSV espera icon_key e is_critical
function frictionToRows(friction) {
    return friction.map((r) => ({
        stage: r.stage,
        mentions: r.mentions,
        mention_share: r.mention_share,
        sentiment_balance: r.sentiment_balance,
        neg_rate: r.neg_rate,
        impact_rating_v2: r.impact_rating_v2,
        friction_score: r.friction_score,
        action_status: r.action_status,
        icon_key: r.icon_key || "HelpCircle",
        sub_label: r.sub_label || "",
        is_critical: r.is_critical ? "true" : "false",
    }));
}

const slug = "drylock";
const outDir = path.resolve("public", "data", slug);
ensureDir(outDir);

writeCsv(path.join(outDir, "raw_data.csv"), DEFAULT_RAW_DATA);
writeCsv(path.join(outDir, "dataset_a.csv"), datasetAToRows(DEFAULT_DATASET_A));
writeCsv(path.join(outDir, "dataset_b.csv"), DEFAULT_DATASET_B);
writeCsv(path.join(outDir, "dataset_competitive.csv"), DEFAULT_DATASET_COMPETITIVE);
writeCsv(path.join(outDir, "dataset_friction.csv"), frictionToRows(DEFAULT_DATASET_FRICTION));
writeCsv(path.join(outDir, "dataset_emerging.csv"), DEFAULT_DATASET_EMERGING);
writeCsv(path.join(outDir, "dataset_trends_verbatims.csv"), DEFAULT_DATASET_TRENDS_VERBATIMS);

console.log("\n🎉 Export complete for /drylock");

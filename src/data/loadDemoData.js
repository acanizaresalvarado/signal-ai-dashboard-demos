import Papa from "papaparse";
import {
    Zap,
    Smile,
    ShoppingBag,
    Truck,
    Shield,
    Wrench,
    Leaf,
    HelpCircle,
    Heart,
} from "lucide-react";

const ICON_MAP = {
    Zap,
    Smile,
    ShoppingBag,
    Truck,
    Shield,
    Wrench,
    Leaf,
    HelpCircle,
    Heart,
    // compat por si escribes HeartIcon en el CSV:
    HeartIcon: Heart,
};

function toNumber(v) {
    if (v === undefined || v === null) return null;
    const s = String(v).trim();
    if (s === "") return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
}

function toBool(v) {
    const s = String(v ?? "").trim().toLowerCase();
    return s === "true" || s === "1" || s === "yes";
}

async function fetchCsv(path) {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) {
        throw new Error(`No se pudo cargar CSV: ${path} (HTTP ${res.status})`);
    }
    const text = await res.text();
    const parsed = Papa.parse(text, {
        header: true,
        skipEmptyLines: true,
    });
    if (parsed.errors?.length) {
        console.warn("CSV parse errors:", path, parsed.errors);
    }
    return parsed.data;
}

/**
 * Carga TODOS los datasets para un demo (slug = "pet-food", etc.)
 * Espera archivos en: /public/data/<slug>/
 */
export async function loadDemoData(slug) {
    const base = `/data/${slug}`;

    const [
        rawRows,
        aRows,
        bRows,
        compRows,
        frictionRows,
        emergingRows,
        verbatimRows,
    ] = await Promise.all([
        fetchCsv(`${base}/raw_data.csv`),
        fetchCsv(`${base}/dataset_a.csv`),
        fetchCsv(`${base}/dataset_b.csv`),
        fetchCsv(`${base}/dataset_competitive.csv`),
        fetchCsv(`${base}/dataset_friction.csv`),
        fetchCsv(`${base}/dataset_emerging.csv`),
        fetchCsv(`${base}/dataset_trends_verbatims.csv`),
    ]);

    const rawData = rawRows.map((r) => ({
        aspect_id: r.aspect_id,
        aspect_label: r.aspect_label,
        mentions: toNumber(r.mentions) ?? 0,
        reviews_with_mention: toNumber(r.reviews_with_mention) ?? 0,
        pos_mentions: toNumber(r.pos_mentions) ?? 0,
        neg_mentions: toNumber(r.neg_mentions) ?? 0,
        neu_mentions: toNumber(r.neu_mentions) ?? 0,
        mention_share: toNumber(r.mention_share) ?? 0,
        sentiment_balance: toNumber(r.sentiment_balance) ?? 0,
        neg_rate: toNumber(r.neg_rate) ?? 0,
        impact_rating_v2: toNumber(r.impact_rating_v2) ?? 0,
        driver_score_v2: toNumber(r.driver_score_v2) ?? 0,
    }));

    // datasetA: viene como filas (metric, now, prev, delta, delta_pct) -> lo convertimos al objeto esperado
    const datasetA = {};
    for (const r of aRows) {
        const key = r.metric;
        datasetA[key] = {
            now: toNumber(r.now),
            prev: toNumber(r.prev),
        };
        if (r.delta !== undefined && String(r.delta).trim() !== "") {
            datasetA[key].delta = toNumber(r.delta);
        }
        if (r.delta_pct !== undefined && String(r.delta_pct).trim() !== "") {
            datasetA[key].delta_pct = toNumber(r.delta_pct);
        }
    }

    const datasetB = bRows.map((r) => ({
        aspect: r.aspect,
        mentions_now: toNumber(r.mentions_now) ?? 0,
        reviews_with_neg_now: toNumber(r.reviews_with_neg_now) ?? 0,
        mention_share_now: toNumber(r.mention_share_now) ?? 0,
        delta_share_pp: toNumber(r.delta_share_pp) ?? 0,
        sentiment_balance_now: toNumber(r.sentiment_balance_now) ?? 0,
        delta_sentiment_balance: toNumber(r.delta_sentiment_balance) ?? 0,
        neg_rate_now: toNumber(r.neg_rate_now) ?? 0,
        delta_neg_rate: toNumber(r.delta_neg_rate) ?? 0,
        impact_rating_v2_now: toNumber(r.impact_rating_v2_now) ?? 0,
        delta_impact_rating: toNumber(r.delta_impact_rating) ?? 0,
        rating_risk_now: toNumber(r.rating_risk_now) ?? 0,
        delta_rating_risk: toNumber(r.delta_rating_risk) ?? 0,
    }));

    const datasetCompetitive = compRows.map((r) => ({
        aspect_label: r.aspect_label,
        brand_group: r.brand_group,
        mentions: toNumber(r.mentions) ?? 0,
        mention_share: toNumber(r.mention_share) ?? 0,
        sentiment_balance: toNumber(r.sentiment_balance) ?? 0,
        neg_rate: toNumber(r.neg_rate) ?? 0,
        impact_rating_v2: toNumber(r.impact_rating_v2) ?? 0,
        delta_score_vs_own: toNumber(r.delta_score_vs_own) ?? 0,
        rating_risk_flag: toBool(r.rating_risk_flag),
        low_confidence_flag: toBool(r.low_confidence_flag),
        own_action_tag: r.own_action_tag || null,
        competitive_action_tag: r.competitive_action_tag || null,
    }));

    const datasetFriction = frictionRows.map((r) => ({
        stage: r.stage,
        mentions: toNumber(r.mentions) ?? 0,
        mention_share: toNumber(r.mention_share) ?? 0,
        sentiment_balance: toNumber(r.sentiment_balance) ?? 0,
        neg_rate: toNumber(r.neg_rate) ?? 0,
        impact_rating_v2: toNumber(r.impact_rating_v2) ?? 0,
        friction_score: toNumber(r.friction_score) ?? 0,
        action_status: r.action_status,
        icon: ICON_MAP[r.icon_key] || HelpCircle,
        sub_label: r.sub_label || "",
        isCritical: toBool(r.is_critical),
    }));

    const datasetEmerging = emergingRows.map((r) => ({
        aspect_label: r.aspect_label,
        severity: r.severity,
        opportunity_score: toNumber(r.opportunity_score) ?? 0,
        delta_neg_mentions: toNumber(r.delta_neg_mentions) ?? 0,
        delta_neg_rate: toNumber(r.delta_neg_rate) ?? 0,
        delta_sentiment: toNumber(r.delta_sentiment) ?? 0,
        impact_rating_v2: toNumber(r.impact_rating_v2) ?? 0,
        volume_flag: r.volume_flag,
        mentions_now: toNumber(r.mentions_now) ?? 0,
        mentions_prev: toNumber(r.mentions_prev) ?? 0,
        neg_mentions_now: toNumber(r.neg_mentions_now) ?? 0,
        neg_mentions_prev: toNumber(r.neg_mentions_prev) ?? 0,
        neg_rate_now: toNumber(r.neg_rate_now) ?? 0,
        neg_rate_prev: toNumber(r.neg_rate_prev) ?? 0,
        sentiment_now: toNumber(r.sentiment_now) ?? 0,
        sentiment_prev: toNumber(r.sentiment_prev) ?? 0,
        rating_with_neg: toNumber(r.rating_with_neg),
        rating_with_nonneg: toNumber(r.rating_with_nonneg),
    }));

    const datasetTrendsVerbatims = verbatimRows.map((r) => ({
        date: r.date,
        rating: toNumber(r.rating) ?? 0,
        brand: r.brand,
        sku: r.sku,
        retailer: r.retailer,
        country: r.country,
        text: r.text,
        aspect_label: r.aspect_label || null,
    }));

    return {
        rawData,
        datasetA,
        datasetB,
        datasetCompetitive,
        datasetFriction,
        datasetEmerging,
        datasetTrendsVerbatims,
    };
}

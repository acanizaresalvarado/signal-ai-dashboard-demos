import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    CartesianGrid,
    Cell,
    ReferenceLine,
    ResponsiveContainer,
    Scatter,
    ScatterChart,
    Tooltip as RechartsTooltip,
    XAxis,
    YAxis,
    ZAxis,
} from "recharts";
import {
    Activity,
    AlertCircle,
    AlertTriangle,
    ArrowDownRight,
    ArrowUpRight,
    Calendar,
    CheckSquare,
    ChevronDown,
    Eye,
    HelpCircle,
    Info,
    LayoutDashboard,
    Leaf,
    LineChart,
    Layers,
    Lock,
    Map as MapIcon,
    MessageCircle,
    Minus,
    Radar,
    Shield,
    ShoppingBag,
    Smile,
    Square,
    Star,
    Swords,
    Target,
    ThumbsUp,
    Truck,
    TrendingDown,
    TrendingUp,
    Wrench,
    X,
    Zap,
} from "lucide-react";
import { createPortal } from "react-dom";

/* -----------------------------
   Helpers (robustos para CSV)
------------------------------ */

const toNumber = (value, fallback = 0) => {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string") {
        const v = value.trim();
        if (!v) return fallback;
        const n = Number(v.replace(/,/g, ""));
        return Number.isFinite(n) ? n : fallback;
    }
    return fallback;
};

const toInt = (value, fallback = 0) => Math.round(toNumber(value, fallback));

const safeFixed = (value, digits = 2, fallback = "—") => {
    const n = toNumber(value, NaN);
    if (!Number.isFinite(n)) return fallback;
    return n.toFixed(digits);
};

const safePct = (value, digits = 1, fallback = "—") => {
    const n = toNumber(value, NaN);
    if (!Number.isFinite(n)) return fallback;
    return `${(n * 100).toFixed(digits)}%`;
};

const safeDeltaPct = (value, digits = 1, fallback = "—") => {
    const n = toNumber(value, NaN);
    if (!Number.isFinite(n)) return fallback;
    const sign = n > 0 ? "+" : "";
    return `${sign}${(n * 100).toFixed(digits)}%`;
};

const safeDelta = (value, digits = 2, fallback = "—") => {
    const n = toNumber(value, NaN);
    if (!Number.isFinite(n)) return fallback;
    const sign = n > 0 ? "+" : "";
    return `${sign}${n.toFixed(digits)}`;
};

const calcRatingRisk = (row) => {
    const share = toNumber(row?.mention_share, 0);
    const negRate = toNumber(row?.neg_rate, 0);
    const impactAbs = Math.abs(toNumber(row?.impact_rating_v2, 0));
    return share * negRate * impactAbs;
};

const normalizeArrayNumbers = (arr, numericKeys = []) => {
    if (!Array.isArray(arr)) return [];
    return arr.map((row) => {
        const out = { ...row };
        for (const k of numericKeys) out[k] = toNumber(row?.[k], out[k] ?? 0);
        return out;
    });
};

const normalizeDatasetA = (input) => {
    const normMetric = (m) => ({
        now: toNumber(m?.now, 0),
        prev: toNumber(m?.prev, 0),
        delta: toNumber(m?.delta, 0),
        delta_pct: toNumber(m?.delta_pct, 0),
    });

    return {
        reviews: normMetric(input?.reviews),
        rating: normMetric(input?.rating),
        net_sentiment_reviews: normMetric(input?.net_sentiment_reviews),
        mentions: normMetric(input?.mentions),
        net_sentiment_mentions: normMetric(input?.net_sentiment_mentions),
    };
};

/* -----------------------------
   Icons & static narrative
------------------------------ */

const HeartIcon = (props) => (
    <svg
        {...props}
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
);

const DEEP_DIVE_CONTENT = {
    "In-Use Performance": {
        subtitle: "Highest friction driver due to volume, not severity.",
        insight:
            "In-Use Performance is the largest contributor to overall friction due to its high volume. While sentiment is mixed, the sheer number of negative experiences creates significant cumulative rating risk.",
        hotspots: {
            text:
                "Friction is distributed across markets and retailers.\nNo single market or retailer exceeds 30% of negative contribution.",
        },
        products: {
            text:
                "Negative feedback is spread across multiple SKUs.\nNo single product concentrates more than 20% of negative mentions.",
        },
        evidence: {
            tooltip:
                "Common issues during product usage (leaks, durability, performance over time).",
        },
    },
    "Fit & First Use": {
        subtitle: "Early-stage friction with moderate impact.",
        insight:
            "Issues occur primarily during the first interaction with the product. Although impact per incident is moderate, unresolved early-stage friction increases return and dissatisfaction risk.",
        hotspots: {
            text: "Friction is consistent across retailers.\nNo dominant market or source detected.",
        },
        products: {
            text:
                "Negative mentions are distributed across several SKUs.\nNo critical SKU concentration identified.",
        },
        evidence: {
            tooltip: "Problems related to sizing, fit expectations, or initial usability.",
        },
    },
    "Purchase & Value": {
        subtitle: "Perceived value risk with strong sentiment polarity.",
        insight:
            "Despite relatively low negative frequency, value-related complaints lead to sharp rating drops when they occur, indicating high sensitivity to price-value perception.",
        hotspots: {
            text: "Value concerns appear across multiple retailers.\nNo single source dominates dissatisfaction.",
        },
        products: {
            text:
                "Multiple SKUs affected.\nPricing or pack expectations likely inconsistent with customer perception.",
        },
        evidence: {
            tooltip: "Mentions related to price, pack size, or perceived value vs expectations.",
        },
    },
    "Delivery & Packaging": {
        subtitle: "Critical reputational risk driven by logistics failures.",
        insight:
            "Although low in volume, Delivery & Packaging generates the highest severity impact in the entire journey. When issues occur, ratings collapse dramatically.",
        hotspots: {
            text: "Hotspot details can be configured per template (market/retailer).",
            data: [
                { label: "Market", value: "USA" },
                { label: "Retailer", value: "Walmart" },
                { label: "Negative contribution", value: "100%" },
            ],
        },
        products: {
            text: "A large share of delivery-related dissatisfaction is concentrated in a small set of SKUs.",
            table: [
                { sku: "93bb5d83…", neg_rate: "62.4%", neg_share: "59.2%", impact: "-3.32 ★" },
                { sku: "4e770a32…", neg_rate: "66.2%", neg_share: "19.3%", impact: "-3.34 ★" },
                { sku: "0d94badc…", neg_rate: "69.1%", neg_share: "16.3%", impact: "-3.41 ★" },
            ],
        },
        evidence: {
            tooltip:
                "Issues include missing items, wrong products, delivery delays, and return barriers.",
            verbatims: [
                "I asked for boys training pants and were sent those",
                "I got 70 in the box",
                "Where's my other box?",
                "Never received item",
                "Wrong training pants",
                "I cannot return them to the store",
            ],
        },
    },
    "Comfort & Skin": {
        subtitle: "High-volume driver with manageable risk.",
        insight:
            "Comfort and skin sensitivity are frequently discussed but generally well received. Negative experiences exist but do not dominate perception.",
        hotspots: {
            text: "Friction distributed across markets.\nNo logistics or retailer dependency.",
        },
        products: { text: "No critical SKU concentration detected." },
        evidence: { tooltip: "Mentions related to comfort, irritation, and skin reactions." },
    },
    "Usability / Change": {
        subtitle: "Low-volume friction with elevated severity.",
        insight: "Usability issues occur infrequently but lead to disproportionate dissatisfaction when present.",
        hotspots: { text: "No dominant market or retailer detected." },
        products: { text: "Isolated across SKUs." },
        evidence: { tooltip: "Difficulties related to changing, handling, or product adjustments." },
    },
    "Brand & Aesthetics": {
        subtitle: "Low-risk perception driver.",
        insight: "Aesthetics and branding are generally positive and do not represent a strategic risk.",
        evidence: { tooltip: "Visual design, characters, and brand perception." },
    },
    Sustainability: {
        subtitle: "Insufficient data for strategic conclusions.",
        insight:
            "Sustainability mentions are too limited to draw reliable conclusions. Monitor for future growth.",
        evidence: { tooltip: "Data insufficient for thematic analysis." },
    },
};

/* -----------------------------
   Default datasets (fallback)
------------------------------ */

const DEFAULT_RAW_DATA = [
    {
        aspect_id: "f10ab33b",
        aspect_label: "Quality & Durability",
        mentions: 1672,
        reviews_with_mention: 1672,
        pos_mentions: 951,
        neg_mentions: 509,
        neu_mentions: 212,
        mention_share: 0.1246,
        sentiment_balance: 0.2644,
        neg_rate: 0.3044,
        impact_rating_v2: -2.61,
        driver_score_v2: 0.086,
    },
    {
        aspect_id: "43bcb5ca",
        aspect_label: "Absorption & Leak Protection",
        mentions: 3308,
        reviews_with_mention: 3308,
        pos_mentions: 2144,
        neg_mentions: 740,
        neu_mentions: 424,
        mention_share: 0.2465,
        sentiment_balance: 0.4244,
        neg_rate: 0.2237,
        impact_rating_v2: -2.54,
        driver_score_v2: 0.266,
    },
    {
        aspect_id: "296e7f6f",
        aspect_label: "Packaging & Delivery Issues",
        mentions: 381,
        reviews_with_mention: 381,
        pos_mentions: 113,
        neg_mentions: 239,
        neu_mentions: 29,
        mention_share: 0.0284,
        sentiment_balance: -0.3307,
        neg_rate: 0.6273,
        impact_rating_v2: -2.86,
        driver_score_v2: 0.027,
    },
    {
        aspect_id: "e55d495d",
        aspect_label: "Ease of Use / Changeability",
        mentions: 505,
        reviews_with_mention: 505,
        pos_mentions: 298,
        neg_mentions: 115,
        neu_mentions: 92,
        mention_share: 0.0376,
        sentiment_balance: 0.3624,
        neg_rate: 0.2277,
        impact_rating_v2: -2.37,
        driver_score_v2: 0.032,
    },
    {
        aspect_id: "619c00ab",
        aspect_label: "Design & Characters",
        mentions: 689,
        reviews_with_mention: 689,
        pos_mentions: 549,
        neg_mentions: 50,
        neu_mentions: 90,
        mention_share: 0.0513,
        sentiment_balance: 0.7242,
        neg_rate: 0.0726,
        impact_rating_v2: -2.2,
        driver_score_v2: 0.082,
    },
    {
        aspect_id: "73e3ab79",
        aspect_label: "Comfort & Skin Sensitivity",
        mentions: 1752,
        reviews_with_mention: 1752,
        pos_mentions: 1356,
        neg_mentions: 196,
        neu_mentions: 200,
        mention_share: 0.1306,
        sentiment_balance: 0.6621,
        neg_rate: 0.1119,
        impact_rating_v2: -2.27,
        driver_score_v2: 0.196,
    },
    {
        aspect_id: "6f7de853",
        aspect_label: "Fit & Sizing",
        mentions: 2193,
        reviews_with_mention: 2193,
        pos_mentions: 1522,
        neg_mentions: 373,
        neu_mentions: 298,
        mention_share: 0.1634,
        sentiment_balance: 0.5239,
        neg_rate: 0.1701,
        impact_rating_v2: -2.14,
        driver_score_v2: 0.183,
    },
    {
        aspect_id: "95d02afc",
        aspect_label: "Value & Price",
        mentions: 2901,
        reviews_with_mention: 2901,
        pos_mentions: 2315,
        neg_mentions: 287,
        neu_mentions: 299,
        mention_share: 0.2162,
        sentiment_balance: 0.6991,
        neg_rate: 0.0989,
        impact_rating_v2: -2.39,
        driver_score_v2: 0.361,
    },
];

const DEFAULT_DATASET_A = {
    reviews: { now: 7228, prev: 10533, delta_pct: -0.314 },
    rating: { now: 4.13, prev: 4.18, delta: -0.06 },
    net_sentiment_reviews: { now: 0.5, prev: 0.51, delta: -0.016 },
    mentions: { now: 13419, prev: 17994, delta_pct: -0.254 },
    net_sentiment_mentions: { now: 0.5, prev: 0.52, delta: -0.019 },
};

const DEFAULT_DATASET_B = [
    {
        aspect: "Quality & Durability",
        mentions_now: 1672,
        reviews_with_neg_now: 509,
        mention_share_now: 0.1246,
        delta_share_pp: -0.0078,
        sentiment_balance_now: 0.2644,
        delta_sentiment_balance: -0.1041,
        neg_rate_now: 0.3044,
        delta_neg_rate: 0.0287,
        impact_rating_v2_now: -2.61,
        delta_impact_rating: 0.0389,
        rating_risk_now: 0.1841,
        delta_rating_risk: 0.0186,
    },
    {
        aspect: "Absorption & Leak Protection",
        mentions_now: 3308,
        reviews_with_neg_now: 740,
        mention_share_now: 0.2465,
        delta_share_pp: 0.0157,
        sentiment_balance_now: 0.4244,
        delta_sentiment_balance: -0.0025,
        neg_rate_now: 0.2237,
        delta_neg_rate: -0.013,
        impact_rating_v2_now: -2.54,
        delta_impact_rating: 0.105,
        rating_risk_now: 0.2605,
        delta_rating_risk: 0.0132,
    },
    {
        aspect: "Packaging & Delivery Issues",
        mentions_now: 381,
        reviews_with_neg_now: 239,
        mention_share_now: 0.0284,
        delta_share_pp: -0.0034,
        sentiment_balance_now: -0.3307,
        delta_sentiment_balance: -0.0597,
        neg_rate_now: 0.6273,
        delta_neg_rate: 0.0259,
        impact_rating_v2_now: -2.86,
        delta_impact_rating: -0.1809,
        rating_risk_now: 0.0947,
        delta_rating_risk: 0.0071,
    },
    {
        aspect: "Ease of Use / Changeability",
        mentions_now: 505,
        reviews_with_neg_now: 115,
        mention_share_now: 0.0376,
        delta_share_pp: -0.0107,
        sentiment_balance_now: 0.3624,
        delta_sentiment_balance: -0.0968,
        neg_rate_now: 0.2277,
        delta_neg_rate: 0.0183,
        impact_rating_v2_now: -2.37,
        delta_impact_rating: -0.1615,
        rating_risk_now: 0.0377,
        delta_rating_risk: -0.0005,
    },
    {
        aspect: "Design & Characters",
        mentions_now: 689,
        reviews_with_neg_now: 50,
        mention_share_now: 0.0513,
        delta_share_pp: -0.0088,
        sentiment_balance_now: 0.7242,
        delta_sentiment_balance: -0.0623,
        neg_rate_now: 0.0726,
        delta_neg_rate: 0.0051,
        impact_rating_v2_now: -2.2,
        delta_impact_rating: 0.1218,
        rating_risk_now: 0.0152,
        delta_rating_risk: -0.0009,
    },
    {
        aspect: "Comfort & Skin Sensitivity",
        mentions_now: 1752,
        reviews_with_neg_now: 196,
        mention_share_now: 0.1306,
        delta_share_pp: 0.0242,
        sentiment_balance_now: 0.6621,
        delta_sentiment_balance: -0.0007,
        neg_rate_now: 0.1119,
        delta_neg_rate: -0.0287,
        impact_rating_v2_now: -2.27,
        delta_impact_rating: 0.4433,
        rating_risk_now: 0.0617,
        delta_rating_risk: -0.0077,
    },
    {
        aspect: "Fit & Sizing",
        mentions_now: 2193,
        reviews_with_neg_now: 373,
        mention_share_now: 0.1634,
        delta_share_pp: 0.0394,
        sentiment_balance_now: 0.5239,
        delta_sentiment_balance: 0.0934,
        neg_rate_now: 0.1701,
        delta_neg_rate: -0.0539,
        impact_rating_v2_now: -2.14,
        delta_impact_rating: 0.3877,
        rating_risk_now: 0.1104,
        delta_rating_risk: -0.0096,
    },
    {
        aspect: "Value & Price",
        mentions_now: 2901,
        reviews_with_neg_now: 287,
        mention_share_now: 0.2162,
        delta_share_pp: -0.0491,
        sentiment_balance_now: 0.6991,
        delta_sentiment_balance: -0.0179,
        neg_rate_now: 0.0989,
        delta_neg_rate: -0.0021,
        impact_rating_v2_now: -2.39,
        delta_impact_rating: -0.0322,
        rating_risk_now: 0.0948,
        delta_rating_risk: -0.013,
    },
];

const DEFAULT_DATASET_COMPETITIVE = [
    {
        aspect_label: "Absorption & Leak Protection",
        brand_group: "OWN",
        mentions: 3308,
        mention_share: 0.2465,
        sentiment_balance: 0.4244,
        neg_rate: 0.2237,
        impact_rating_v2: -2.76,
        delta_score_vs_own: 0,
        rating_risk_flag: true,
        low_confidence_flag: false,
        own_action_tag: "FIX_INTERNAL",
        competitive_action_tag: "MONITOR",
    },
    {
        aspect_label: "Value & Price",
        brand_group: "OWN",
        mentions: 2901,
        mention_share: 0.2161,
        sentiment_balance: 0.699,
        neg_rate: 0.0989,
        impact_rating_v2: -2.88,
        delta_score_vs_own: 0,
        rating_risk_flag: true,
        low_confidence_flag: false,
        own_action_tag: "DEFEND",
        competitive_action_tag: "DEFEND",
    },
    {
        aspect_label: "Fit & Sizing",
        brand_group: "OWN",
        mentions: 2193,
        mention_share: 0.1634,
        sentiment_balance: 0.5239,
        neg_rate: 0.17,
        impact_rating_v2: -2.48,
        delta_score_vs_own: 0,
        rating_risk_flag: false,
        low_confidence_flag: false,
        own_action_tag: "DEFEND",
        competitive_action_tag: "DEFEND",
    },
    {
        aspect_label: "Comfort & Skin Sensitivity",
        brand_group: "OWN",
        mentions: 1752,
        mention_share: 0.1305,
        sentiment_balance: 0.6621,
        neg_rate: 0.1118,
        impact_rating_v2: -2.75,
        delta_score_vs_own: 0,
        rating_risk_flag: true,
        low_confidence_flag: false,
        own_action_tag: "DEFEND",
        competitive_action_tag: "DEFEND",
    },
    {
        aspect_label: "Quality & Durability",
        brand_group: "OWN",
        mentions: 1672,
        mention_share: 0.1245,
        sentiment_balance: 0.2643,
        neg_rate: 0.3044,
        impact_rating_v2: -2.9,
        delta_score_vs_own: 0,
        rating_risk_flag: true,
        low_confidence_flag: false,
        own_action_tag: "FIX_INTERNAL",
        competitive_action_tag: "MONITOR",
    },
    {
        aspect_label: "Design & Characters",
        brand_group: "OWN",
        mentions: 689,
        mention_share: 0.0513,
        sentiment_balance: 0.7242,
        neg_rate: 0.0725,
        impact_rating_v2: -2.69,
        delta_score_vs_own: 0,
        rating_risk_flag: true,
        low_confidence_flag: false,
        own_action_tag: "MONITOR",
        competitive_action_tag: "MONITOR",
    },
    {
        aspect_label: "Ease of Use / Changeability",
        brand_group: "OWN",
        mentions: 505,
        mention_share: 0.0376,
        sentiment_balance: 0.3623,
        neg_rate: 0.2277,
        impact_rating_v2: -2.69,
        delta_score_vs_own: 0,
        rating_risk_flag: true,
        low_confidence_flag: false,
        own_action_tag: "FIX_INTERNAL",
        competitive_action_tag: "MONITOR",
    },
    {
        aspect_label: "Packaging & Delivery Issues",
        brand_group: "OWN",
        mentions: 381,
        mention_share: 0.0283,
        sentiment_balance: -0.3307,
        neg_rate: 0.6272,
        impact_rating_v2: -3.28,
        delta_score_vs_own: 0,
        rating_risk_flag: true,
        low_confidence_flag: false,
        own_action_tag: "FIX_INTERNAL",
        competitive_action_tag: "MONITOR",
    },

    {
        aspect_label: "Absorption & Leak Protection",
        brand_group: "Huggies",
        mentions: 1969,
        mention_share: 0.3038,
        sentiment_balance: 0.7943,
        neg_rate: 0.0792,
        impact_rating_v2: -2.81,
        delta_score_vs_own: 2.58,
        rating_risk_flag: true,
        low_confidence_flag: false,
        own_action_tag: null,
        competitive_action_tag: "FIX",
    },
    {
        aspect_label: "Comfort & Skin Sensitivity",
        brand_group: "Huggies",
        mentions: 1371,
        mention_share: 0.2115,
        sentiment_balance: 0.7534,
        neg_rate: 0.0991,
        impact_rating_v2: -3.22,
        delta_score_vs_own: 0.49,
        rating_risk_flag: true,
        low_confidence_flag: false,
        own_action_tag: null,
        competitive_action_tag: "MONITOR",
    },
    {
        aspect_label: "Fit & Sizing",
        brand_group: "Huggies",
        mentions: 1158,
        mention_share: 0.1786,
        sentiment_balance: 0.8488,
        neg_rate: 0.0518,
        impact_rating_v2: -2.45,
        delta_score_vs_own: 1.95,
        rating_risk_flag: false,
        low_confidence_flag: false,
        own_action_tag: null,
        competitive_action_tag: "MONITOR",
    },
];

const DEFAULT_DATASET_FRICTION = [
    {
        stage: "In-Use Performance",
        mentions: 4820,
        mention_share: 0.3713,
        sentiment_balance: 0.3699,
        neg_rate: 0.2512,
        impact_rating_v2: -2.84,
        friction_score: 0.2646,
        action_status: "Priority Improve",
        icon: Zap,
        sub_label: "Includes: Absorption, Leakage",
    },
    {
        stage: "Fit & First Use",
        mentions: 2124,
        mention_share: 0.1636,
        sentiment_balance: 0.5184,
        neg_rate: 0.1728,
        impact_rating_v2: -2.48,
        friction_score: 0.0701,
        action_status: "Monitor",
        icon: Smile,
        sub_label: "Includes: Fit, Sizing",
    },
    {
        stage: "Purchase & Value",
        mentions: 2805,
        mention_share: 0.2161,
        sentiment_balance: 0.7005,
        neg_rate: 0.0988,
        impact_rating_v2: -2.88,
        friction_score: 0.0615,
        action_status: "Monitor",
        icon: ShoppingBag,
        sub_label: "Includes: Value, Price",
    },
    {
        stage: "Delivery & Packaging",
        mentions: 372,
        mention_share: 0.0287,
        sentiment_balance: -0.328,
        neg_rate: 0.6263,
        impact_rating_v2: -3.3,
        friction_score: 0.0592,
        action_status: "Fix Now",
        icon: Truck,
        isCritical: true,
        sub_label: "Includes: Packaging, Delivery",
    },
    {
        stage: "Comfort & Skin",
        mentions: 1691,
        mention_share: 0.1303,
        sentiment_balance: 0.6623,
        neg_rate: 0.1124,
        impact_rating_v2: -2.74,
        friction_score: 0.0401,
        action_status: "Monitor",
        icon: Shield,
        sub_label: "Includes: Softness, Rash",
    },
    {
        stage: "Usability / Change",
        mentions: 493,
        mention_share: 0.038,
        sentiment_balance: 0.359,
        neg_rate: 0.2292,
        impact_rating_v2: -2.69,
        friction_score: 0.0234,
        action_status: "Monitor",
        icon: Wrench,
        sub_label: "Includes: Tabs, Indicator",
    },
    {
        stage: "Brand & Aesthetics",
        mentions: 660,
        mention_share: 0.0508,
        sentiment_balance: 0.7227,
        neg_rate: 0.0742,
        impact_rating_v2: -2.68,
        friction_score: 0.0101,
        action_status: "Monitor",
        icon: HeartIcon,
        sub_label: "Includes: Design, Prints",
    },
    {
        stage: "Sustainability",
        mentions: 16,
        mention_share: 0.0012,
        sentiment_balance: 0,
        neg_rate: 0.0625,
        impact_rating_v2: -2.73,
        friction_score: 0.0002,
        action_status: "Low Sample",
        icon: Leaf,
        sub_label: "Includes: Eco-friendly",
    },
];

const DEFAULT_DATASET_EMERGING = [
    {
        aspect_label: "Absorption & Leak Protection",
        severity: "HIGH",
        opportunity_score: 682.34,
        delta_neg_mentions: -250,
        delta_neg_rate: -0.077,
        delta_sentiment: 0.161,
        impact_rating_v2: -2.729,
        volume_flag: "stable",
        mentions_now: 1601,
        mentions_prev: 2208,
        neg_mentions_now: 211,
        neg_mentions_prev: 461,
        neg_rate_now: 0.1318,
        neg_rate_prev: 0.2088,
        sentiment_now: 0.6433,
        sentiment_prev: 0.4823,
        rating_with_neg: 1.45,
        rating_with_nonneg: 4.82,
    },
    {
        aspect_label: "Fit & Sizing",
        severity: "MEDIUM",
        opportunity_score: 627.46,
        delta_neg_mentions: -253,
        delta_neg_rate: -0.0775,
        delta_sentiment: 0.1574,
        impact_rating_v2: -2.48,
        volume_flag: "coverage_drop",
        mentions_now: 1385,
        mentions_prev: 2154,
        neg_mentions_now: 155,
        neg_mentions_prev: 408,
        neg_rate_now: 0.1119,
        neg_rate_prev: 0.1894,
        sentiment_now: 0.5239,
        sentiment_prev: 0.3665,
        rating_with_neg: 2.1,
        rating_with_nonneg: 4.58,
    },
];

const DEFAULT_DATASET_TRENDS_VERBATIMS = [
    {
        date: "2025-09-08",
        rating: 1,
        brand: "Parents Choice",
        sku: "Pants",
        retailer: "Walmart",
        country: "USA",
        text: "i got 70 in the box",
    },
    {
        date: "2025-09-08",
        rating: 1,
        brand: "Parents Choice",
        sku: "Pants",
        retailer: "Walmart",
        country: "USA",
        text: "I asked for boys training pants and were sent those",
    },
    {
        date: "2025-09-03",
        rating: 3,
        brand: "Parents Choice",
        sku: "Pants",
        retailer: "Walmart",
        country: "USA",
        text: "I ordered pullups designed for a boy and I received pullups for a girl instead; I'm very disappointed.",
    },
];

/* -----------------------------
   UI Components
------------------------------ */

const FilterDropdown = ({ label, options, defaultValue = "All" }) => (
    <div className="relative group">
        <button className="flex items-center justify-between w-full md:w-auto space-x-2 px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-sm min-w-[140px]">
            <span className="truncate max-w-[120px]">
                {label}: <span className="text-slate-900">{defaultValue}</span>
            </span>
            <ChevronDown className="w-4 h-4 text-slate-400" />
        </button>
        <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-slate-200 rounded-lg shadow-lg hidden group-hover:block z-50 p-1">
            {options.map((opt) => (
                <div
                    key={opt}
                    className="px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900 rounded cursor-pointer"
                >
                    {opt}
                </div>
            ))}
        </div>
    </div>
);

const DateFilter = () => {
    const [compare, setCompare] = useState(true);
    return (
        <div className="flex items-center space-x-3 bg-white border border-slate-300 rounded-lg p-1 pr-3 shadow-sm">
            <button className="flex items-center space-x-2 px-3 py-1.5 hover:bg-slate-50 rounded-md text-sm font-medium text-slate-700">
                <Calendar className="w-4 h-4 text-slate-500" />
                <span>Last 30 Days</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>
            <div className="h-5 w-px bg-slate-200 mx-1"></div>
            <button
                onClick={() => setCompare((v) => !v)}
                className="flex items-center space-x-2 text-xs font-medium text-slate-600 cursor-pointer hover:text-slate-900"
            >
                {compare ? (
                    <CheckSquare className="w-4 h-4 text-indigo-600" />
                ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                )}
                <span>Compare to previous</span>
            </button>
        </div>
    );
};

const TooltipIcon = ({ text }) => {
    const [open, setOpen] = useState(false);
    const [style, setStyle] = useState(null);

    if (!text) return null;

    const TOOLTIP_W = 260; // px (≈ w-64)
    const TOOLTIP_H = 90;  // estimación; ajustamos con padding igual
    const PAD = 10;

    const computePos = (rect) => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        // Preferencia: arriba y a la izquierda del icono (como antes)
        let left = rect.right;
        let top = rect.top;
        let transform = "translate(-100%, -100%)";

        // 1) Si se sale por la izquierda (no cabe), lo ponemos arriba pero a la derecha
        //   (anchored left = rect.left)
        const wouldOverflowLeft = (rect.right - TOOLTIP_W) < PAD;
        if (wouldOverflowLeft) {
            left = rect.left;
            transform = "translate(0%, -100%)";
        }

        // 2) Si se sale por arriba, lo ponemos abajo (manteniendo la lógica izq/der)
        const wouldOverflowTop = (rect.top - TOOLTIP_H) < PAD;
        if (wouldOverflowTop) {
            // abajo: usamos rect.bottom y transform Y positiva
            top = rect.bottom;
            transform = transform.replace("-100%)", "0%)"); // -100% -> 0% en Y
        }

        // 3) Clamp final dentro del viewport (por si acaso)
        //    (esto evita que se salga por derecha/abajo en pantallas pequeñas)
        // Nota: aquí clampamos el punto base; el transform hace el resto.
        left = Math.min(Math.max(left, PAD), vw - PAD);
        top = Math.min(Math.max(top, PAD), vh - PAD);

        return { left, top, transform };
    };

    const onEnter = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const { left, top, transform } = computePos(rect);

        setStyle({
            position: "fixed",
            left,
            top,
            transform,
            zIndex: 99999,
            width: `${TOOLTIP_W}px`,
            pointerEvents: "none",
        });

        setOpen(true);
    };

    const onLeave = () => setOpen(false);

    return (
        <span
            className="inline-flex ml-1 align-middle"
            onMouseEnter={onEnter}
            onMouseLeave={onLeave}
        >
            <Info className="w-3 h-3 text-slate-400 cursor-help hover:text-indigo-500" />

            {open && style &&
                createPortal(
                    <div
                        style={style}
                        className="p-2 bg-slate-900 text-white text-[11px] rounded shadow-lg leading-relaxed text-left font-normal whitespace-pre-line"
                    >
                        {text}
                    </div>,
                    document.body
                )}
        </span>
    );
};


const KpiCard = ({
    title,
    value,
    subtext,
    trend,
    icon: Icon,
    trendColor,
    alertMode = false,
    extraInfo = null,
    tooltipText = null,
}) => {
    const valueTitle = typeof value === "string" ? value : undefined;

    return (
        <div
            className={`p-6 rounded-xl border shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden
    ${alertMode ? "bg-orange-50 border-orange-200" : "bg-white border-slate-200"}`}
        >
            {alertMode && (
                <div className="absolute top-0 right-0 w-16 h-16 bg-orange-100 rounded-bl-full -mr-8 -mt-8 z-0"></div>
            )}

            <div className="flex justify-between items-start mb-4 z-10">
                <div
                    className={`p-2 rounded-lg ${alertMode ? "bg-white text-orange-600" : "bg-slate-50 text-slate-500"
                        }`}
                >
                    <Icon className="w-5 h-5" />
                </div>

                {trend && (
                    <span
                        className={`flex items-center text-sm font-medium ${alertMode
                            ? "text-orange-700"
                            : trendColor === "green"
                                ? "text-emerald-600"
                                : "text-red-600"
                            }`}
                    >
                        {trend === "up" ? (
                            <ArrowUpRight className="w-4 h-4 mr-1" />
                        ) : (
                            <ArrowDownRight className="w-4 h-4 mr-1" />
                        )}
                        {subtext}
                    </span>
                )}

                {!trend && subtext && (
                    <span className="text-sm font-medium text-slate-500">{subtext}</span>
                )}
            </div>

            <div className="z-10">
                <div className="flex items-center">
                    <h3
                        className={`text-sm font-medium uppercase tracking-wide ${alertMode ? "text-orange-800" : "text-slate-500"
                            }`}
                    >
                        {title}
                    </h3>
                    {tooltipText && <TooltipIcon text={tooltipText} />}
                </div>

                <p
                    className={`text-2xl font-bold mt-1 ${alertMode ? "text-orange-900" : "text-slate-800"
                        } truncate`}
                    title={valueTitle}
                >
                    {value ?? "—"}
                </p>

                {extraInfo && <p className="text-xs text-slate-500 mt-1">{extraInfo}</p>}
            </div>
        </div>
    );
};

/* -----------------------------
   Impact tab components
------------------------------ */

const ImpactCard = ({ title, valueNow, delta, isPct = false }) => {
    let status = "neutral";
    let TrendIcon = delta > 0 ? TrendingUp : TrendingDown;
    if (toNumber(delta, 0) === 0) TrendIcon = Minus;

    const d = toNumber(delta, 0);

    if (title === "Avg Rating") {
        if (d <= -0.08) status = "critical";
        else if (d <= -0.03) status = "warning";
    } else if (title.includes("Net Sentiment")) {
        if (d <= -0.015) status = "warning";
    } else if (title === "Reviews" || title === "ABSA Mentions") {
        if (isPct && d <= -0.2) status = "warning";
    }

    const textColor =
        status === "critical"
            ? "text-red-600"
            : status === "warning"
                ? "text-orange-600"
                : "text-slate-500";
    const bgColor =
        status === "critical"
            ? "bg-red-50 border-red-200"
            : status === "warning"
                ? "bg-orange-50 border-orange-200"
                : "bg-white border-slate-200";

    const deltaText = isPct ? safeDeltaPct(d, 1) : safeDelta(d, 2);

    return (
        <div className={`p-4 rounded-lg border shadow-sm flex flex-col justify-between ${bgColor}`}>
            <span className="text-xs font-bold uppercase text-slate-500">{title}</span>
            <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-slate-800">{valueNow ?? "—"}</span>
                <span className={`flex items-center text-sm font-medium ${textColor}`}>
                    <TrendIcon className="w-3 h-3 mr-1" />
                    {deltaText}
                </span>
            </div>
            <span className="text-[10px] text-slate-400 mt-1">vs prev 360d</span>
        </div>
    );
};

const ImpactSummary = ({ datasetA, datasetB }) => {
    const ratingDelta = toNumber(datasetA?.rating?.delta, 0);
    const volDelta = toNumber(datasetA?.reviews?.delta_pct, 0);

    const sortedByDelta = [...(datasetB || [])].sort(
        (a, b) => toNumber(b.delta_rating_risk, 0) - toNumber(a.delta_rating_risk, 0)
    );
    const worstDeterioration = sortedByDelta[0] || null;

    const sortedByRisk = [...(datasetB || [])].sort(
        (a, b) => toNumber(b.rating_risk_now, 0) - toNumber(a.rating_risk_now, 0)
    );
    const highestRisk = sortedByRisk[0] || null;

    const improving = (datasetB || []).filter((d) => toNumber(d.delta_rating_risk, 0) <= -0.005);

    const ratingVerb = ratingDelta < 0 ? "declined" : ratingDelta > 0 ? "improved" : "stayed flat";
    const volVerb = volDelta < 0 ? "dropped" : volDelta > 0 ? "grew" : "stayed flat";

    const text = `Over the last 360 days, avg rating ${ratingVerb} by ${Math.abs(ratingDelta).toFixed(
        2
    )} and review volume ${volVerb} by ${Math.abs(volDelta * 100).toFixed(1)}%. ${highestRisk ? `Highest current risk: ${highestRisk.aspect}.` : ""
        } ${worstDeterioration
            ? `Strongest deterioration vs previous period: ${worstDeterioration.aspect}.`
            : ""
        } ${improving.length > 0 ? `${improving[0].aspect} shows improvement.` : "No major improvements detected."}`;

    return (
        <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-lg mb-6">
            <h3 className="text-xs font-bold text-indigo-800 uppercase tracking-widest mb-1">
                Executive Summary
            </h3>
            <p className="text-sm text-indigo-900 leading-relaxed font-medium">{text}</p>
        </div>
    );
};

/* -----------------------------
   Summary helpers
------------------------------ */

const SentimentBadge = ({ score }) => {
    const s = toNumber(score, NaN);
    if (!Number.isFinite(s)) {
        return (
            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                —
            </span>
        );
    }

    let colorClass = "bg-slate-100 text-slate-600";

    if (s >= 0.5) colorClass = "bg-emerald-100 text-emerald-700 border border-emerald-200";
    else if (s >= 0.1) colorClass = "bg-emerald-50 text-emerald-600 border border-emerald-100";
    else if (s <= -0.5) colorClass = "bg-red-100 text-red-700 border border-red-200";
    else if (s <= -0.1) colorClass = "bg-red-50 text-red-600 border border-red-100";

    return (
        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${colorClass}`}>
            {s > 0 ? "+" : ""}
            {s.toFixed(2)}
        </span>
    );
};

const ImpactStar = ({ value }) => {
    const v = toNumber(value, NaN);
    if (!Number.isFinite(v)) return null;

    let color = "text-emerald-500";
    let label = "Moderate";

    if (v <= -3.0) {
        color = "text-red-600";
        label = "Critical";
    } else if (v <= -2.0) {
        color = "text-orange-500";
        label = "High Impact";
    }

    return (
        <div className="flex items-center text-xs font-medium mt-1">
            <Star className={`w-3 h-3 mr-1 ${color}`} />
            <span className="text-slate-500 mr-1">Rating Risk:</span>
            <span className={color}>
                {v.toFixed(2)} ({label})
            </span>
        </div>
    );
};

const ScatterTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;

    const data = payload[0]?.payload;
    if (!data) return null;

    const impact = toNumber(data.impact_rating_v2, 0);
    const share = toNumber(data.mention_share, 0);
    const sent = toNumber(data.sentiment_balance, 0);
    const isSevere = impact < -2.5;

    return (
        <div className="bg-white p-4 border border-slate-200 shadow-lg rounded-lg max-w-xs z-50">
            <div className="flex items-center justify-between mb-2">
                <p className="font-bold text-slate-800">{data.aspect_label}</p>
                {isSevere && <AlertTriangle className="w-4 h-4 text-orange-500" />}
            </div>

            <div className="space-y-1 text-sm">
                <p className="flex justify-between text-slate-600">
                    <span>Volume Share:</span>
                    <span className="font-medium text-slate-900">{safePct(share, 1)}</span>
                </p>
                <p className="flex justify-between text-slate-600">
                    <span>Sentiment:</span>
                    <span className={`font-medium ${sent > 0 ? "text-emerald-600" : "text-red-600"}`}>
                        {sent > 0 ? "+" : ""}
                        {sent.toFixed(2)}
                    </span>
                </p>
                <div className="my-1 border-t border-slate-100 pt-1">
                    <p className="flex justify-between text-slate-600">
                        <span>Rating Impact:</span>
                        <span className={`font-bold ${impact < -2.5 ? "text-red-600" : "text-slate-700"}`}>
                            {impact.toFixed(2)}⭐
                        </span>
                    </p>
                </div>
            </div>

            <div className="mt-2 text-xs text-slate-400 italic">
                {impact < -2.5
                    ? "⚠️ Severe Impact: Significant rating drop when issues occur."
                    : sent > 0.5
                        ? "🌟 Core Driver: Keeps rating high."
                        : "Click to see details"}
            </div>
        </div>
    );
};

/* -----------------------------
   Competitive helpers
------------------------------ */

const ActionTag = ({ type, text }) => {
    if (!text) return <span className="text-slate-300">-</span>;

    let styles = "bg-slate-100 text-slate-600 border-slate-200";
    let icon = null;
    let tooltip = "";

    if (text === "FIX_INTERNAL") {
        styles = "bg-red-50 text-red-700 border-red-200";
        icon = <Wrench className="w-3 h-3 mr-1" />;
        tooltip =
            "This aspect has a strong negative impact on rating for our own brand and requires product-level intervention.";
    } else if (text === "DEFEND") {
        styles = "bg-yellow-50 text-yellow-700 border-yellow-200";
        icon = <Shield className="w-3 h-3 mr-1" />;
        tooltip = "This aspect is a strength for our brand. Maintain current product and positioning.";
    } else if (text === "MONITOR" && type === "own") {
        tooltip = "No immediate action required. Track evolution over time.";
    }

    if (text === "FIX") {
        styles = "bg-red-50 text-red-700 border-red-200";
        icon = <AlertCircle className="w-3 h-3 mr-1" />;
        tooltip = "Competitor outperforms our brand in this aspect. Competitive disadvantage.";
    } else if (text === "ATTACK") {
        styles = "bg-emerald-50 text-emerald-700 border-emerald-200";
        icon = <Swords className="w-3 h-3 mr-1" />;
        tooltip = "Competitor underperforms vs our brand. Opportunity to win share or strengthen messaging.";
    } else if (text === "MONITOR" && type === "comp") {
        tooltip = "No significant competitive gap at this time.";
    }

    const displayText = String(text).replace(/_/g, " ");

    return (
        <div className="group relative inline-block">
            <span
                className={`flex items-center justify-center px-2 py-1 rounded text-[10px] font-bold border uppercase w-24 ${styles}`}
            >
                {icon} {displayText}
            </span>
            {tooltip && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-900 text-white text-[10px] rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 leading-tight text-center font-normal normal-case">
                    {tooltip}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
                </div>
            )}
        </div>
    );
};

const CompetitiveActionCards = ({ data }) => {
    const ownFixes = data.filter((d) => d.brand_group === "OWN" && d.own_action_tag === "FIX_INTERNAL");
    const ownDefends = data.filter((d) => d.brand_group === "OWN" && d.own_action_tag === "DEFEND");
    const compAttacks = data.filter((d) => d.brand_group !== "OWN" && d.competitive_action_tag === "ATTACK");
    const allMonitors = data.filter(
        (d) =>
            (d.brand_group === "OWN" && d.own_action_tag === "MONITOR") ||
            (d.brand_group !== "OWN" && d.competitive_action_tag === "MONITOR")
    );

    return (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-red-50 border border-red-200 p-4 rounded-lg shadow-sm">
                <div className="flex justify-between items-start">
                    <h3 className="text-red-800 font-bold uppercase text-xs tracking-wide">Critical Fixes (Own)</h3>
                    <Wrench className="w-4 h-4 text-red-600" />
                </div>
                <p className="text-2xl font-bold text-red-900 mt-2">{ownFixes.length}</p>
                <p className="text-xs text-red-700 mt-1 line-clamp-1">
                    {ownFixes.length > 0 ? ownFixes.map((d) => d.aspect_label).join(", ") : "No critical issues"}
                </p>
                <div className="mt-2 pt-2 border-t border-red-100 flex items-center">
                    <Info className="w-3 h-3 text-red-400 mr-1" />
                    <span className="text-[10px] text-red-600">impact_rating_v2 &lt; -2.5 AND neg_rate &gt; benchmark</span>
                </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg shadow-sm">
                <div className="flex justify-between items-start">
                    <h3 className="text-yellow-800 font-bold uppercase text-xs tracking-wide">Defend Strengths</h3>
                    <Shield className="w-4 h-4 text-yellow-600" />
                </div>
                <p className="text-2xl font-bold text-yellow-900 mt-2">{ownDefends.length}</p>
                <p className="text-xs text-yellow-700 mt-1 line-clamp-1">
                    {ownDefends.length > 0 ? ownDefends.map((d) => d.aspect_label).join(", ") : "None"}
                </p>
                <div className="mt-2 pt-2 border-t border-yellow-100 flex items-center">
                    <Info className="w-3 h-3 text-yellow-500 mr-1" />
                    <span className="text-[10px] text-yellow-700">Own score &gt; competitors AND impact v2 significant</span>
                </div>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-lg shadow-sm">
                <div className="flex justify-between items-start">
                    <h3 className="text-emerald-800 font-bold uppercase text-xs tracking-wide">Attack Opportunities</h3>
                    <Swords className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-bold text-emerald-900 mt-2">{compAttacks.length}</p>
                <p className="text-xs text-emerald-700 mt-1 line-clamp-1">
                    {compAttacks.length > 0
                        ? compAttacks.slice(0, 2).map((d) => `${d.aspect_label} (${d.brand_group})`).join(", ")
                        : "None"}
                </p>
                <div className="mt-2 pt-2 border-t border-emerald-100 flex items-center">
                    <Info className="w-3 h-3 text-emerald-500 mr-1" />
                    <span className="text-[10px] text-emerald-700">competitor score &lt; own score AND impact v2 relevant</span>
                </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg shadow-sm">
                <div className="flex justify-between items-start">
                    <h3 className="text-slate-600 font-bold uppercase text-xs tracking-wide">Monitor Only</h3>
                    <Eye className="w-4 h-4 text-slate-400" />
                </div>
                <p className="text-2xl font-bold text-slate-700 mt-2">{allMonitors.length}</p>
                <p className="text-xs text-slate-500 mt-1">Low priority or low confidence insights</p>
                <div className="mt-2 pt-2 border-t border-slate-200 flex items-center">
                    <Info className="w-3 h-3 text-slate-400 mr-1" />
                    <span className="text-[10px] text-slate-500">low volume OR low confidence flag = true</span>
                </div>
            </div>
        </div>
    );
};

const CompetitivePlaybook = ({ data }) => {
    const competitors = [...new Set(data.filter((d) => d.brand_group !== "OWN").map((d) => d.brand_group))];

    return (
        <div className="mb-8">
            <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center">
                <Target className="w-4 h-4 mr-2" /> Competitive Playbook by Brand
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {competitors.map((brand) => {
                    const brandData = data.filter((d) => d.brand_group === brand);
                    const fixes = brandData.filter((d) => d.competitive_action_tag === "FIX");
                    const attacks = brandData.filter((d) => d.competitive_action_tag === "ATTACK");
                    const monitors = brandData.filter((d) => d.competitive_action_tag === "MONITOR");

                    return (
                        <div key={brand} className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
                            <h4 className="font-bold text-slate-800 mb-3 border-b border-slate-100 pb-2">{brand}</h4>
                            <div className="space-y-3">
                                {fixes.length > 0 && (
                                    <div>
                                        <div className="flex items-center text-xs font-bold text-red-600 mb-1">
                                            <div className="w-2 h-2 rounded-full bg-red-500 mr-2"></div> Fix (they outperform us)
                                        </div>
                                        <ul className="pl-4 text-xs text-slate-600 space-y-1">
                                            {fixes.map((f) => (
                                                <li key={`${brand}-${f.aspect_label}`}>{f.aspect_label}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {attacks.length > 0 && (
                                    <div>
                                        <div className="flex items-center text-xs font-bold text-emerald-600 mb-1">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500 mr-2"></div> Attack
                                        </div>
                                        <ul className="pl-4 text-xs text-slate-600 space-y-1">
                                            {attacks.map((f) => (
                                                <li key={`${brand}-${f.aspect_label}`}>{f.aspect_label}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {monitors.length > 0 && (
                                    <div>
                                        <div className="flex items-center text-xs font-bold text-slate-400 mb-1">
                                            <div className="w-2 h-2 rounded-full bg-slate-300 mr-2"></div> Monitor
                                        </div>
                                        <div className="pl-4 text-xs text-slate-400">{monitors.length} aspects</div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

/* -----------------------------
   Friction components
------------------------------ */

const ActionStatusBadge = ({ status }) => {
    let style = "bg-slate-100 text-slate-600";
    let tooltip = "Default status. No critical conditions met.";
    if (status === "Fix Now") {
        style = "bg-red-600 text-white shadow-md shadow-red-200 animate-pulse";
        tooltip = "Critical conditions met (high neg rate & high rating impact).";
    } else if (status === "Priority Improve") {
        style = "bg-orange-500 text-white shadow-md shadow-orange-200";
        tooltip = "High friction score vs other journey stages.";
    } else if (status === "Low Sample") {
        style = "bg-amber-100 text-amber-700";
        tooltip = "Low sample size. Interpret carefully.";
    }

    return (
        <div className="group relative inline-block">
            <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${style}`}>{status}</span>
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-900 text-white text-[10px] rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 leading-tight text-center font-normal normal-case">
                {tooltip}
                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
            </div>
        </div>
    );
};

const FrictionStageCard = ({ stageData, onDeepDive }) => {
    const impact = toNumber(stageData.impact_rating_v2, 0);
    const negRate = toNumber(stageData.neg_rate, 0);

    let impactBadge = null;
    let impactColor = "text-slate-700";

    if (stageData.action_status === "Low Sample") {
        impactBadge = (
            <span className="text-[10px] text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">
                Low Sample
            </span>
        );
        impactColor = "text-slate-400";
    } else if (impact <= -3.0) {
        impactBadge = (
            <span className="text-[10px] text-red-600 bg-red-50 px-1.5 py-0.5 rounded font-bold border border-red-100">
                Critical
            </span>
        );
        impactColor = "text-slate-800";
    } else if (impact <= -2.5) {
        impactBadge = (
            <span className="text-[10px] text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded font-bold border border-orange-100">
                High
            </span>
        );
        impactColor = "text-slate-800";
    } else if (impact <= -1.5) {
        impactBadge = (
            <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded font-bold border border-amber-100">
                Moderate
            </span>
        );
        impactColor = "text-slate-800";
    } else {
        impactBadge = (
            <span className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                Low
            </span>
        );
    }

    const Icon = stageData.icon || HelpCircle;

    return (
        <div
            className={`bg-white border rounded-xl p-4 shadow-sm flex flex-col justify-between transition-all hover:shadow-md ${stageData.isCritical ? "border-red-200 ring-1 ring-red-100" : "border-slate-200"
                }`}
        >
            <div>
                <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-2">
                        <div className={`p-2 rounded-lg ${stageData.isCritical ? "bg-red-50 text-red-600" : "bg-slate-50 text-slate-500"}`}>
                            <Icon className="w-5 h-5" />
                        </div>

                        <div>
                            <div className="group relative">
                                <h4 className="font-bold text-slate-800 text-sm cursor-help">{stageData.stage}</h4>
                                <div className="absolute bottom-full left-0 mb-2 w-48 p-2 bg-slate-900 text-white text-[10px] rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                    {stageData.sub_label}
                                </div>
                            </div>
                            <p className="text-[10px] text-slate-500">{safePct(stageData.mention_share, 1)} Share</p>
                        </div>
                    </div>

                    <ActionStatusBadge status={stageData.action_status} />
                </div>

                <div className="space-y-2 mt-4">
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Neg Rate:</span>
                        <span className={`font-bold ${negRate >= 0.5 ? "text-red-600" : negRate >= 0.3 ? "text-orange-500" : "text-slate-700"}`}>
                            {safePct(negRate, 1)}
                        </span>
                    </div>

                    <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Impact:</span>
                        <div className="flex items-center">
                            <span className={`font-bold mr-2 ${impactColor}`}>{safeFixed(impact, 2)}⭐</span>
                            {impactBadge}
                        </div>
                    </div>

                    {stageData.isCritical && (
                        <div className="pt-2 mt-2 border-t border-red-50">
                            <div className="flex items-start text-[10px] text-red-700 mb-1">
                                <AlertTriangle className="w-3 h-3 mr-1 mt-0.5 flex-shrink-0" />
                                <span>Critical stage: high negative exposure + high rating impact.</span>
                            </div>
                            <div className="flex items-start text-[10px] text-red-700">
                                <Target className="w-3 h-3 mr-1 mt-0.5 flex-shrink-0" />
                                <span>Use Deep Dive to add market/retailer/SKU hotspot story for this template.</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100">
                <div className="flex justify-between items-center">
                    <span className="text-[10px] text-slate-400 font-medium">Friction: {safeFixed(stageData.friction_score, 4)}</span>
                    <button
                        onClick={() => onDeepDive(stageData)}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center disabled:opacity-40 disabled:cursor-not-allowed"
                        disabled={stageData.stage === "Sustainability"}
                    >
                        Deep Dive <ArrowUpRight className="w-3 h-3 ml-1" />
                    </button>
                </div>
            </div>
        </div>
    );
};

const DeepDiveView = ({ stage, onBack }) => {
    const content = DEEP_DIVE_CONTENT?.[stage?.stage] || {};
    const Icon = stage?.icon || HelpCircle;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={onBack}
        >
            <div
                className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col relative"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="p-6 border-b border-slate-100 flex justify-between items-start sticky top-0 bg-white z-10">
                    <div>
                        <div className="flex items-center space-x-3 mb-1">
                            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                                <Icon className="w-6 h-6" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-slate-900">{stage?.stage || "Stage"}</h2>
                                <p className="text-sm font-medium text-indigo-600">{content.subtitle || "Deep dive insights"}</p>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={onBack}
                        className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="p-6 space-y-8">
                    <section>
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center">
                            <Activity className="w-4 h-4 mr-2" /> Business Impact
                        </h3>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                            <div className="bg-slate-50 p-3 rounded border border-slate-100">
                                <p className="text-[10px] uppercase text-slate-500 font-bold">Volume Share</p>
                                <p className="text-xl font-bold text-slate-800">{safePct(stage?.mention_share, 1)}</p>
                            </div>

                            <div className="bg-slate-50 p-3 rounded border border-slate-100">
                                <p className="text-[10px] uppercase text-slate-500 font-bold">Negative Rate</p>
                                <p className={`text-xl font-bold ${toNumber(stage?.neg_rate, 0) > 0.2 ? "text-red-600" : "text-slate-800"}`}>
                                    {safePct(stage?.neg_rate, 1)}
                                </p>
                            </div>

                            <div className="bg-slate-50 p-3 rounded border border-slate-100">
                                <p className="text-[10px] uppercase text-slate-500 font-bold">Rating Impact</p>
                                <p className={`text-xl font-bold ${toNumber(stage?.impact_rating_v2, 0) < -2.5 ? "text-red-600" : "text-slate-800"}`}>
                                    {safeFixed(stage?.impact_rating_v2, 2)}★
                                </p>
                            </div>

                            <div className="bg-slate-50 p-3 rounded border border-slate-100">
                                <p className="text-[10px] uppercase text-slate-500 font-bold">Friction Score</p>
                                <p className="text-xl font-bold text-slate-800">{safeFixed(stage?.friction_score, 4)}</p>
                            </div>
                        </div>

                        <div className="bg-indigo-50 border border-indigo-100 p-3 rounded text-sm text-indigo-800 leading-relaxed font-medium">
                            {content.insight || "No narrative configured for this stage yet."}
                        </div>
                    </section>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <section>
                            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center">
                                <MapIcon className="w-4 h-4 mr-2" /> Where it happens
                            </h3>

                            <p className="text-sm text-slate-600 mb-4 leading-relaxed">{content.hotspots?.text || "No hotspot narrative configured."}</p>

                            {content.hotspots?.data && (
                                <div className="bg-white border border-slate-200 rounded overflow-hidden text-sm">
                                    {content.hotspots.data.map((row, idx) => (
                                        <div key={idx} className="flex justify-between p-2 border-b border-slate-100 last:border-0">
                                            <span className="text-slate-500">{row.label}</span>
                                            <span className="font-bold text-slate-800">{row.value}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        <section>
                            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center">
                                <ShoppingBag className="w-4 h-4 mr-2" /> Products affected
                            </h3>

                            <p className="text-sm text-slate-600 mb-4 leading-relaxed">{content.products?.text || "No product concentration narrative configured."}</p>

                            {content.products?.table && (
                                <table className="w-full text-sm border border-slate-200 rounded overflow-hidden">
                                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold">
                                        <tr>
                                            <th className="p-2 text-left">SKU</th>
                                            <th className="p-2 text-right">Neg Rate</th>
                                            <th className="p-2 text-right">Share</th>
                                            <th className="p-2 text-right">Impact</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-slate-700">
                                        {content.products.table.map((row, idx) => (
                                            <tr key={idx} className="border-t border-slate-100">
                                                <td className="p-2 font-mono text-xs">{row.sku}</td>
                                                <td className="p-2 text-right text-red-600 font-bold">{row.neg_rate}</td>
                                                <td className="p-2 text-right">{row.neg_share}</td>
                                                <td className="p-2 text-right font-bold">{row.impact}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </section>
                    </div>

                    <section>
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center">
                            <MessageCircle className="w-4 h-4 mr-2" /> Evidence
                        </h3>

                        <div className="bg-amber-50 border border-amber-100 p-3 rounded mb-4 flex items-start">
                            <Info className="w-4 h-4 text-amber-500 mr-2 mt-0.5 flex-shrink-0" />
                            <p className="text-xs text-amber-800">{content.evidence?.tooltip || "No evidence note configured."}</p>
                        </div>

                        {content.evidence?.verbatims ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {content.evidence.verbatims.map((text, idx) => (
                                    <div key={idx} className="bg-slate-50 p-3 rounded border border-slate-200 text-sm text-slate-600 italic">
                                        "{text}"
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400 italic">Verbatim analysis available in full report.</p>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
};

/* -----------------------------
   Emerging trends deep dive
   (FIX: verbatims vienen por props)
------------------------------ */

const EmergingTrendsDeepDive = ({ item, verbatims = [], onBack }) => {
    const vSorted = useMemo(() => {
        const copy = Array.isArray(verbatims) ? [...verbatims] : [];

        // ✅ Solo mostrar verbatims si corresponden al aspecto del deep dive
        const filtered = copy.filter(
            (v) => !v?.aspect_label || v.aspect_label === item?.aspect_label
        );

        filtered.sort((a, b) => String(b?.date || "").localeCompare(String(a?.date || "")));
        return filtered.slice(0, 20);
    }, [verbatims, item?.aspect_label]);


    const deltaNegMentions = toNumber(item?.delta_neg_mentions, 0);
    const deltaNegRate = toNumber(item?.delta_neg_rate, 0);
    const deltaSent = toNumber(item?.delta_sentiment, 0);

    const colorNegMentions =
        deltaNegMentions < 0 ? "text-emerald-600" : deltaNegMentions > 0 ? "text-red-600" : "text-slate-500";
    const colorNegRate =
        deltaNegRate < 0 ? "text-emerald-600" : deltaNegRate > 0 ? "text-red-600" : "text-slate-500";
    const colorSent = deltaSent > 0 ? "text-emerald-600" : deltaSent < 0 ? "text-red-600" : "text-slate-500";

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={onBack}
        >
            <div
                className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col relative"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="p-6 border-b border-slate-100 flex justify-between items-start sticky top-0 bg-white z-10">
                    <div>
                        <div className="flex items-center space-x-2 mb-1">
                            <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${item?.severity === "HIGH"
                                    ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                                    : item?.severity === "MEDIUM"
                                        ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                                        : "bg-slate-100 text-slate-600 border-slate-200"
                                    }`}
                            >
                                {item?.severity || "—"} Opportunity
                            </span>
                            <h2 className="text-2xl font-bold text-slate-900">{item?.aspect_label || "Aspect"}</h2>
                        </div>

                        <div className="flex items-center text-sm text-slate-500 space-x-4 flex-wrap gap-y-1">
                            <span>Now vs Prev Window</span>
                            <span>
                                Score: <strong>{safeFixed(item?.opportunity_score, 2)}</strong>
                            </span>
                            <span>
                                Rating Risk (Impact v2):{" "}
                                <strong className="text-slate-800">{safeFixed(item?.impact_rating_v2, 3)}⭐</strong>
                            </span>
                            {item?.volume_flag === "coverage_drop" && (
                                <span className="flex items-center text-amber-600 bg-amber-50 px-1 rounded text-xs">
                                    <AlertTriangle className="w-3 h-3 mr-1" /> Coverage Drop
                                </span>
                            )}
                        </div>
                    </div>

                    <button
                        onClick={onBack}
                        className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="p-6 space-y-8">
                    {/* KPIs */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div className="bg-slate-50 p-3 rounded border border-slate-200">
                            <div className="text-[10px] uppercase text-slate-400 font-bold flex items-center mb-1">
                                Mentions <TooltipIcon text="Total mentions of this aspect in each window." />
                            </div>
                            <div className="flex items-baseline">
                                <span className="text-lg font-bold text-slate-800">{toInt(item?.mentions_now, 0)}</span>
                                <span className="text-xs text-slate-400 ml-1">vs {toInt(item?.mentions_prev, 0)}</span>
                            </div>
                            <p className={`text-xs ${item?.volume_flag === "coverage_drop" ? "text-amber-600" : "text-slate-500"}`}>
                                {toNumber(item?.mentions_prev, 0) > 0
                                    ? safeFixed(((toNumber(item?.mentions_now, 0) - toNumber(item?.mentions_prev, 0)) / toNumber(item?.mentions_prev, 1)) * 100, 1) + "%"
                                    : "—"}
                            </p>
                        </div>

                        <div className="bg-slate-50 p-3 rounded border border-slate-200">
                            <div className="text-[10px] uppercase text-slate-400 font-bold flex items-center mb-1">
                                Neg Mentions <TooltipIcon text="Number of negative mentions in each window." />
                            </div>
                            <div className="flex items-baseline">
                                <span className="text-lg font-bold text-slate-800">{toInt(item?.neg_mentions_now, 0)}</span>
                                <span className="text-xs text-slate-400 ml-1">vs {toInt(item?.neg_mentions_prev, 0)}</span>
                            </div>
                            <p className={`text-xs ${colorNegMentions}`}>{safeDelta(deltaNegMentions, 0)}</p>
                        </div>

                        <div className="bg-slate-50 p-3 rounded border border-slate-200">
                            <div className="text-[10px] uppercase text-slate-400 font-bold flex items-center mb-1">
                                Neg Rate <TooltipIcon text="Negative mentions as a share of total mentions." />
                            </div>
                            <div className="flex items-baseline">
                                <span className="text-lg font-bold text-slate-800">{safePct(item?.neg_rate_now, 1)}</span>
                                <span className="text-xs text-slate-400 ml-1">vs {safePct(item?.neg_rate_prev, 1)}</span>
                            </div>
                            <p className={`text-xs ${colorNegRate}`}>{safeDelta(deltaNegRate * 100, 1)} pp</p>
                        </div>

                        <div className="bg-slate-50 p-3 rounded border border-slate-200">
                            <div className="text-[10px] uppercase text-slate-400 font-bold flex items-center mb-1">
                                Sentiment <TooltipIcon text="Sentiment balance = (Positive − Negative) / Total mentions." />
                            </div>
                            <div className="flex items-baseline">
                                <span className="text-lg font-bold text-slate-800">{safeFixed(item?.sentiment_now, 2)}</span>
                                <span className="text-xs text-slate-400 ml-1">vs {safeFixed(item?.sentiment_prev, 2)}</span>
                            </div>
                            <p className={`text-xs ${colorSent}`}>{safeDelta(deltaSent, 2)}</p>
                        </div>

                        <div className="bg-slate-50 p-3 rounded border border-slate-200">
                            <div className="text-[10px] uppercase text-slate-400 font-bold flex items-center mb-1">
                                Rating Risk <TooltipIcon text="Estimated rating drop when this aspect is mentioned negatively." />
                            </div>
                            <div className="flex items-baseline">
                                <span className="text-lg font-bold text-slate-800">{safeFixed(item?.impact_rating_v2, 3)}⭐</span>
                            </div>
                            <p className="text-[10px] text-slate-400">
                                Avg {safeFixed(item?.rating_with_neg, 2)} vs {safeFixed(item?.rating_with_nonneg, 2)}
                            </p>
                        </div>
                    </div>

                    <div className="bg-indigo-50 border border-indigo-100 p-3 rounded text-sm text-indigo-800 leading-relaxed font-medium">
                        This view is template-friendly: if you want hotspot breakdown (market/retailer/SKU), add those fields to your CSVs
                        and we can render them here automatically.
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <section>
                            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center">
                                <MapIcon className="w-4 h-4 mr-2" /> Hotspots (Where)
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                Hotspot breakdown is not included in the current schema. If you want, we can add an optional dataset for
                                hotspots by market/retailer per aspect.
                            </p>
                        </section>

                        <section>
                            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center">
                                <MessageCircle className="w-4 h-4 mr-2" /> Negative Evidence (Why)
                            </h3>

                            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-2">
                                {vSorted.length > 0 ? (
                                    vSorted.map((v, i) => (
                                        <div key={`${v?.date || "na"}-${i}`} className="bg-white border border-slate-200 p-2 rounded text-sm shadow-sm">
                                            <div className="flex items-center space-x-2 mb-1 text-[10px] text-slate-400 flex-wrap">
                                                <span>{v?.date || "—"}</span>
                                                <span>•</span>
                                                <span className="flex text-amber-400">
                                                    {Array.from({ length: Math.max(0, toInt(v?.rating, 0)) }).map((_, k) => (
                                                        <Star key={k} className="w-2 h-2" />
                                                    ))}
                                                </span>
                                                <span>•</span>
                                                <span>{v?.retailer || "—"}</span>
                                                <span>•</span>
                                                <span>{v?.country || "—"}</span>
                                            </div>
                                            <p className="text-slate-600 italic">"{v?.text || ""}"</p>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-xs text-slate-400 italic">
                                        No aspect-specific verbatims available for "{item?.aspect_label}".
                                    </p>
                                )}
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </div>
    );
};

/* -----------------------------
   Main Dashboard
------------------------------ */

export default function AspectsAnalysisDashboard({
    rawData: rawDataInput = DEFAULT_RAW_DATA,
    datasetA: datasetAInput = DEFAULT_DATASET_A,
    datasetB: datasetBInput = DEFAULT_DATASET_B,
    datasetCompetitive: datasetCompetitiveInput = DEFAULT_DATASET_COMPETITIVE,
    datasetFriction: datasetFrictionInput = DEFAULT_DATASET_FRICTION,
    datasetEmerging: datasetEmergingInput = DEFAULT_DATASET_EMERGING,
    datasetTrendsVerbatims: datasetTrendsVerbatimsInput = DEFAULT_DATASET_TRENDS_VERBATIMS,
} = {}) {
    const [selectedAspect, setSelectedAspect] = useState(null);
    const [activeTab, setActiveTab] = useState("summary");
    const [frictionDeepDive, setFrictionDeepDive] = useState(null);
    const [trendsDeepDive, setTrendsDeepDive] = useState(null);
    const [trendsTableTab, setTrendsTableTab] = useState("opportunities"); // "opportunities" | "risks"

    // --- Axis tooltip copy (Impact Matrix) ---
    const TOOLTIP_SENTIMENT_BALANCE =
        "Measures overall customer sentiment for this aspect.\n\nIt is calculated as:\n(Positive mentions − Negative mentions) ÷ Total mentions";

    const TOOLTIP_SHARE_OF_VOICE =
        "Indicates how much of the total customer conversation is about this aspect.\n\nIt is calculated as:\nAspect mentions ÷ Total mentions across all aspects";

    // Normalize datasets (robusto para CSV con strings)
    const RAW_DATA = useMemo(() => {
        const rows = Array.isArray(rawDataInput) ? rawDataInput : [];
        return rows.map((r) => {
            const normalized = {
                ...r,
                mentions: toNumber(r?.mentions, 0),
                reviews_with_mention: toNumber(r?.reviews_with_mention, 0),
                pos_mentions: toNumber(r?.pos_mentions, 0),
                neg_mentions: toNumber(r?.neg_mentions, 0),
                neu_mentions: toNumber(r?.neu_mentions, 0),
                mention_share: toNumber(r?.mention_share, 0),
                sentiment_balance: toNumber(r?.sentiment_balance, 0),
                neg_rate: toNumber(r?.neg_rate, 0),
                impact_rating_v2: toNumber(r?.impact_rating_v2, 0),
                driver_score_v2: toNumber(r?.driver_score_v2, 0),
            };
            return { ...normalized, rating_risk_calc: calcRatingRisk(normalized) };
        });
    }, [rawDataInput]);

    const DATASET_A = useMemo(() => normalizeDatasetA(datasetAInput), [datasetAInput]);

    const DATASET_B = useMemo(
        () =>
            normalizeArrayNumbers(datasetBInput, [
                "mentions_now",
                "reviews_with_neg_now",
                "mention_share_now",
                "delta_share_pp",
                "sentiment_balance_now",
                "delta_sentiment_balance",
                "neg_rate_now",
                "delta_neg_rate",
                "impact_rating_v2_now",
                "delta_impact_rating",
                "rating_risk_now",
                "delta_rating_risk",
            ]),
        [datasetBInput]
    );

    const DATASET_COMPETITIVE = useMemo(
        () =>
            normalizeArrayNumbers(datasetCompetitiveInput, [
                "mentions",
                "mention_share",
                "sentiment_balance",
                "neg_rate",
                "impact_rating_v2",
                "delta_score_vs_own",
            ]),
        [datasetCompetitiveInput]
    );

    const DATASET_FRICTION = useMemo(
        () =>
            normalizeArrayNumbers(datasetFrictionInput, [
                "mentions",
                "mention_share",
                "sentiment_balance",
                "neg_rate",
                "impact_rating_v2",
                "friction_score",
            ]),
        [datasetFrictionInput]
    );

    const DATASET_EMERGING = useMemo(
        () =>
            normalizeArrayNumbers(datasetEmergingInput, [
                "opportunity_score",
                "delta_neg_mentions",
                "delta_neg_rate",
                "delta_sentiment",
                "impact_rating_v2",
                "mentions_now",
                "mentions_prev",
                "neg_mentions_now",
                "neg_mentions_prev",
                "neg_rate_now",
                "neg_rate_prev",
                "sentiment_now",
                "sentiment_prev",
                "rating_with_neg",
                "rating_with_nonneg",
            ]),
        [datasetEmergingInput]
    );

    const DATASET_TRENDS_VERBATIMS = useMemo(() => {
        const rows = Array.isArray(datasetTrendsVerbatimsInput) ? datasetTrendsVerbatimsInput : [];
        return rows.map((v) => ({
            ...v,
            rating: toInt(v?.rating, 0),
        }));
    }, [datasetTrendsVerbatimsInput]);

    // Global modal UX (ESC + scroll lock)
    const modalOpen = Boolean(selectedAspect || frictionDeepDive || trendsDeepDive);

    useEffect(() => {
        if (!modalOpen) return;

        const onKeyDown = (e) => {
            if (e.key !== "Escape") return;
            if (frictionDeepDive) setFrictionDeepDive(null);
            else if (trendsDeepDive) setTrendsDeepDive(null);
            else if (selectedAspect) setSelectedAspect(null);
        };

        window.addEventListener("keydown", onKeyDown);
        const prevOverflow = document?.body?.style?.overflow;
        if (document?.body?.style) document.body.style.overflow = "hidden";

        return () => {
            window.removeEventListener("keydown", onKeyDown);
            if (document?.body?.style) document.body.style.overflow = prevOverflow || "";
        };
    }, [modalOpen, frictionDeepDive, trendsDeepDive, selectedAspect]);

    // Tab change handler (cierra modals al cambiar)
    const handleTabChange = useCallback((tab) => {
        setActiveTab(tab);
        setSelectedAspect(null);
        setFrictionDeepDive(null);
        setTrendsDeepDive(null);
    }, []);

    /* -----------------------------
       Derived metrics (memoizados)
    ------------------------------ */

    const totalMentions = useMemo(() => RAW_DATA.reduce((acc, curr) => acc + toNumber(curr.mentions, 0), 0), [RAW_DATA]);

    const topDriver = useMemo(() => {
        if (!RAW_DATA.length) return null;
        return RAW_DATA.reduce((prev, current) =>
            toNumber(prev.driver_score_v2, 0) > toNumber(current.driver_score_v2, 0) ? prev : current
        );
    }, [RAW_DATA]);

    const topConcern = useMemo(() => {
        if (!RAW_DATA.length) return null;
        return RAW_DATA.reduce((prev, current) =>
            toNumber(prev.sentiment_balance, 0) < toNumber(current.sentiment_balance, 0) ? prev : current
        );
    }, [RAW_DATA]);

    const avgSentiment = useMemo(() => {
        if (!RAW_DATA.length || totalMentions <= 0) return 0;
        const weighted = RAW_DATA.reduce(
            (acc, curr) => acc + toNumber(curr.sentiment_balance, 0) * toNumber(curr.mentions, 0),
            0
        );
        return weighted / totalMentions;
    }, [RAW_DATA, totalMentions]);

    const ratingAtRisk = useMemo(() => {
        // 1) si hay menos datos, baja el umbral automáticamente
        const maxMentions = RAW_DATA.reduce((m, r) => Math.max(m, Number(r.mentions || 0)), 0);
        const minMentionsThreshold = Math.max(50, Math.floor(maxMentions * 0.4)); // ejemplo: 40% del máximo, mínimo 50

        // 2) criterio de “severidad”: impacto fuerte
        const severeImpactThreshold = -1.5; // antes era -2.5 (demasiado estricto para pet-food demo)

        const risks = RAW_DATA.filter(
            (d) => Number(d.mentions || 0) >= minMentionsThreshold && Number(d.impact_rating_v2 || 0) <= severeImpactThreshold
        );

        if (risks.length === 0) return null;
        return Math.min(...risks.map((d) => Number(d.impact_rating_v2 || 0)));
    }, [RAW_DATA]);


    const strategicDrivers = useMemo(() => {
        return [...RAW_DATA]
            .filter((d) => toNumber(d.sentiment_balance, 0) > 0)
            .sort((a, b) => toNumber(b.driver_score_v2, 0) - toNumber(a.driver_score_v2, 0))
            .slice(0, 3);
    }, [RAW_DATA]);

    const strategicFixes = useMemo(() => {
        return [...RAW_DATA]
            .filter(
                (d) =>
                    toNumber(d.sentiment_balance, 0) < 0 ||
                    toNumber(d.neg_rate, 0) > 0.3 ||
                    (toNumber(d.impact_rating_v2, 0) < -2.5 && toNumber(d.mentions, 0) >= 500)
            )
            .sort((a, b) => toNumber(a.impact_rating_v2, 0) - toNumber(b.impact_rating_v2, 0))
            .slice(0, 3);
    }, [RAW_DATA]);

    const rawDataByMentions = useMemo(() => [...RAW_DATA].sort((a, b) => toNumber(b.mentions, 0) - toNumber(a.mentions, 0)), [RAW_DATA]);

    const datasetBByDeltaRisk = useMemo(() => [...DATASET_B].sort((a, b) => toNumber(b.delta_rating_risk, 0) - toNumber(a.delta_rating_risk, 0)), [DATASET_B]);

    const datasetBByRisk = useMemo(() => [...DATASET_B].sort((a, b) => toNumber(b.rating_risk_now, 0) - toNumber(a.rating_risk_now, 0)), [DATASET_B]);

    const biggestRisk = datasetBByRisk[0] || null;
    const biggestDeterioration = datasetBByDeltaRisk[0] || null;

    const bestImprovement = useMemo(() => {
        const improving = [...DATASET_B].filter((d) => toNumber(d.delta_rating_risk, 0) < 0);
        improving.sort((a, b) => toNumber(a.delta_rating_risk, 0) - toNumber(b.delta_rating_risk, 0));
        return improving[0] || null;
    }, [DATASET_B]);

    const competitiveGroups = useMemo(() => {
        const groups = new Map();

        for (const item of DATASET_COMPETITIVE) {
            const key = item?.aspect_label || "—";
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push({ ...item });
        }

        const groupsArray = Array.from(groups.entries()).map(([key, rows]) => {
            const sortedRows = [...rows].sort((a, b) => {
                if (a.brand_group === "OWN") return -1;
                if (b.brand_group === "OWN") return 1;
                return toNumber(b.mentions, 0) - toNumber(a.mentions, 0);
            });

            const ownRow = sortedRows.find((r) => r.brand_group === "OWN");
            let priority = 3;
            if (ownRow?.own_action_tag === "FIX_INTERNAL") priority = 0;
            else if (ownRow?.own_action_tag === "DEFEND") priority = 1;
            else if (ownRow?.own_action_tag === "MONITOR") priority = 2;

            return { key, rows: sortedRows, priority, ownMentions: toNumber(ownRow?.mentions, 0) };
        });

        groupsArray.sort((a, b) => {
            if (a.priority !== b.priority) return a.priority - b.priority;
            return b.ownMentions - a.ownMentions;
        });

        return groupsArray;
    }, [DATASET_COMPETITIVE]);

    const frictionByScore = useMemo(() => [...DATASET_FRICTION].sort((a, b) => toNumber(b.friction_score, 0) - toNumber(a.friction_score, 0)), [DATASET_FRICTION]);
    const topFriction = frictionByScore[0] || null;
    const criticalFriction = frictionByScore.find((s) => Boolean(s.isCritical)) || null;

    const emergingSorted = useMemo(() => [...DATASET_EMERGING].sort((a, b) => toNumber(b.opportunity_score, 0) - toNumber(a.opportunity_score, 0)), [DATASET_EMERGING]);

    const emergingRisks = useMemo(() => {
        return emergingSorted.filter((d) => toNumber(d.delta_neg_mentions, 0) > 0 || toNumber(d.delta_neg_rate, 0) > 0 || toNumber(d.delta_sentiment, 0) < 0);
    }, [emergingSorted]);

    const emergingOpportunities = useMemo(() => {
        return emergingSorted.filter((d) => !(toNumber(d.delta_neg_mentions, 0) > 0 || toNumber(d.delta_neg_rate, 0) > 0 || toNumber(d.delta_sentiment, 0) < 0));
    }, [emergingSorted]);

    const topEmergingOpportunity = emergingOpportunities[0] || null;
    const topCoverageDrop = emergingOpportunities.find((d) => d.volume_flag === "coverage_drop") || null;

    /* -----------------------------
       Render helpers
    ------------------------------ */

    const handlePointClick = (data) => {
        const payload = data?.payload ?? data;
        setSelectedAspect(payload);
    };

    const renderTrendBadge = (delta) => {
        const d = toNumber(delta, 0);
        if (d >= 0.005)
            return (
                <span className="flex items-center text-red-600 bg-red-50 px-2 py-0.5 rounded text-xs font-bold border border-red-100">
                    Worsening
                </span>
            );
        if (d <= -0.005)
            return (
                <span className="flex items-center text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded text-xs font-bold border border-emerald-100">
                    Improving
                </span>
            );
        return (
            <span className="flex items-center text-slate-500 bg-slate-100 px-2 py-0.5 rounded text-xs font-bold border border-slate-200">
                Stable
            </span>
        );
    };

    const renderRiskBadge = (risk) => {
        const r = toNumber(risk, 0);
        if (r >= 0.15) return <span className="w-3 h-3 rounded-full bg-red-500 inline-block mr-2" title="High Risk"></span>;
        if (r >= 0.08) return <span className="w-3 h-3 rounded-full bg-orange-500 inline-block mr-2" title="Medium Risk"></span>;
        return <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block mr-2" title="Low Risk"></span>;
    };

    const getImpactColor = (val) => {
        const v = toNumber(val, 0);
        if (v <= -3.0) return "text-red-600 font-bold";
        if (v <= -2.5) return "text-orange-500 font-bold";
        if (v <= -1.5) return "text-amber-500 font-medium";
        return "text-slate-500";
    };

    /* -----------------------------
       UI
    ------------------------------ */

    return (
        <div className="bg-slate-50 min-h-screen font-sans text-slate-800 p-6 md:p-8">
            {/* HEADER & TABS */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">360 Signal AI by AI Compass</h1>
                    <p className="text-slate-500 mt-1">Voice of Customer • Strategic Priorities</p>
                </div>

                <div className="bg-slate-200 p-1 rounded-lg flex space-x-1 mt-4 md:mt-0 overflow-x-auto">
                    <button
                        onClick={() => handleTabChange("summary")}
                        className={`cursor-pointer select-none px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center whitespace-nowrap ${activeTab === "summary" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        <LayoutDashboard className="w-4 h-4 mr-2" /> Executive Summary
                    </button>

                    <button
                        onClick={() => handleTabChange("impact")}
                        className={`cursor-pointer select-none px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center whitespace-nowrap ${activeTab === "impact" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        <LineChart className="w-4 h-4 mr-2" /> Impact on Product
                    </button>

                    <button
                        onClick={() => handleTabChange("competitive")}
                        className={`cursor-pointer select-none px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center whitespace-nowrap ${activeTab === "competitive" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        <Swords className="w-4 h-4 mr-2" /> Competitive Comparison
                    </button>

                    <button
                        onClick={() => handleTabChange("friction")}
                        className={`cursor-pointer select-none px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center whitespace-nowrap ${activeTab === "friction" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        <Layers className="w-4 h-4 mr-2" /> Friction Journey
                    </button>

                    <button
                        onClick={() => handleTabChange("trends")}
                        className={`cursor-pointer select-none px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center whitespace-nowrap ${activeTab === "trends" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        <Radar className="w-4 h-4 mr-2" /> Emerging Trends
                    </button>
                </div>
            </div>

            {/* FILTER BAR */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-8 flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
                <div className="flex-shrink-0">
                    {activeTab === "impact" || activeTab === "competitive" || activeTab === "friction" ? (
                        <div className="flex items-center space-x-2 px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-md text-sm font-bold text-indigo-700">
                            <Calendar className="w-4 h-4" />
                            <span>Last 360 Days {activeTab === "impact" ? "vs Previous" : ""}</span>
                        </div>
                    ) : activeTab === "trends" ? (
                        <div className="flex flex-col text-xs font-medium text-slate-500 px-3">
                            <div className="flex items-center space-x-1">
                                <span>Emerging Trends highlights how customer perception is changing compared to the previous period — identifying emerging risks and improvement opportunities before they impact the business.</span>
                            </div>
                        </div>
                    ) : (
                        <DateFilter />
                    )}
                </div>

                <div className="h-8 w-px bg-slate-200 hidden lg:block mx-2"></div>

                <div className="flex flex-wrap gap-3 w-full lg:w-auto">
                    {activeTab === "impact" || activeTab === "friction" || activeTab === "trends" ? (
                        <>
                            <div className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-500 cursor-not-allowed flex items-center">
                                <Lock className="w-3 h-3 mr-1" /> Market: USA
                            </div>
                            <div className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-500 cursor-not-allowed flex items-center">
                                <Lock className="w-3 h-3 mr-1" /> Brand: Own Brand
                            </div>
                        </>
                    ) : activeTab === "competitive" ? (
                        <>
                            <div className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-500 cursor-not-allowed flex items-center">
                                <Lock className="w-3 h-3 mr-1" /> Period: Last 360 Days
                            </div>
                            <div className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-500 cursor-not-allowed flex items-center">
                                <Lock className="w-3 h-3 mr-1" /> Market: USA
                            </div>
                            <div className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-500 cursor-not-allowed flex items-center">
                                <Lock className="w-3 h-3 mr-1" /> Source: Walmart
                            </div>
                            <div className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-500 cursor-not-allowed flex items-center">
                                <Lock className="w-3 h-3 mr-1" /> Focus: OWN vs Top 3
                            </div>
                        </>
                    ) : (
                        <>
                            <FilterDropdown label="Brand" defaultValue="All Brands" options={["Parents Choice", "Babylove", "Huggies", "Pampers"]} />
                            <FilterDropdown label="Market" defaultValue="Global" options={["Global", "USA", "UK", "DE"]} />
                            <FilterDropdown label="Retailer" defaultValue="All Retailers" options={["Walmart", "DM", "Sainsburys"]} />
                            <FilterDropdown label="Category" defaultValue="Diaper" options={["Diaper", "Pants"]} />
                        </>
                    )}
                </div>
            </div>

            {/* CONTENT */}

            {activeTab === "summary" && (
                <div className="animate-in fade-in duration-300">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                        <KpiCard
                            title="Total Mentions"
                            value={totalMentions.toLocaleString()}
                            icon={MessageCircle}
                            subtext={`${safeDeltaPct(DATASET_A?.mentions?.delta_pct, 1)} vs prev`}
                            trend={toNumber(DATASET_A?.mentions?.delta_pct, 0) >= 0 ? "up" : "down"}
                            trendColor={toNumber(DATASET_A?.mentions?.delta_pct, 0) >= 0 ? "green" : "red"}
                        />

                        <KpiCard
                            title="Net Sentiment"
                            value={avgSentiment.toFixed(2)}
                            icon={Activity}
                            subtext={`${safeDelta(DATASET_A?.net_sentiment_mentions?.delta, 3)} vs prev`}
                            trend={toNumber(DATASET_A?.net_sentiment_mentions?.delta, 0) >= 0 ? "up" : "down"}
                            trendColor={toNumber(DATASET_A?.net_sentiment_mentions?.delta, 0) >= 0 ? "green" : "red"}
                            tooltipText="Weighted avg sentiment from aspect-level sentiment_balance."
                        />

                        <KpiCard
                            title="Top Driver"
                            value={topDriver?.aspect_label || "—"}
                            icon={ThumbsUp}
                            subtext={`Score: ${safeFixed(topDriver?.driver_score_v2, 2)}`}
                            trend="up"
                            trendColor="green"
                        />

                        <KpiCard
                            title="Priority Fix"
                            value={topConcern?.aspect_label || "—"}
                            icon={AlertCircle}
                            subtext={`Neg Rate: ${safePct(topConcern?.neg_rate, 0)}`}
                            extraInfo={`Impact: ${safeFixed(topConcern?.impact_rating_v2, 2)}⭐`}
                            trend="down"
                            trendColor="red"
                        />

                        <KpiCard
                            title="Rating at Risk"
                            value={ratingAtRisk !== null ? `${ratingAtRisk.toFixed(1)}⭐` : "—"}
                            icon={AlertTriangle}
                            subtext="High-severity impact"
                            trend="down"
                            alertMode={true}
                            tooltipText="Worst rating impact observed among high-volume aspects (mentions >= 500 & impact < -2.5)."
                        />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col">
                            <div className="flex justify-between items-center mb-2">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-800">Impact Matrix: Volume vs. Sentiment</h2>
                                    <p className="text-sm text-slate-500">
                                        Strategic priorities map.
                                        <br />
                                        <span className="inline-flex items-center mt-1">
                                            <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1"></span> Driver
                                            <span className="w-2 h-2 rounded-full bg-red-500 ml-3 mr-1"></span> Detractor
                                            <span className="ml-3 w-3 h-3 rounded-full border-2 border-red-500 mr-1 display-block"></span> High Severity Risk
                                        </span>
                                    </p>
                                </div>
                            </div>

                            <div className="flex-1 h-[320px] w-full relative">
                                {/* Wrapper con padding para reservar espacio para labels fuera del área del gráfico */}
                                <div className="relative h-[320px] w-full pt-6 pb-6 px-4">
                                    {/* QUADRANT LABELS (overlay HTML, discretos y fuera del plot) */}
                                    <div className="pointer-events-none absolute inset-0">
                                        <span className="absolute top-2 left-2 text-[11px] font-semibold tracking-widest text-slate-700/80">
                                            MAINTAIN
                                        </span>
                                        <span className="absolute top-2 right-2 text-[11px] font-semibold tracking-widest text-emerald-700/80">
                                            CORE DRIVERS
                                        </span>
                                        <span className="absolute bottom-2 left-2 text-[11px] font-semibold tracking-widest text-amber-700/80">
                                            EMERGING RISKS
                                        </span>
                                        <span className="absolute bottom-2 right-2 text-[11px] font-semibold tracking-widest text-red-700/80">
                                            CRITICAL ISSUES
                                        </span>
                                    </div>

                                    {/* AXIS LABELS + TOOLTIPS (HTML overlay, outside the SVG) */}
                                    <div className="absolute inset-0 pointer-events-none">
                                        {/* Y axis label (vertical, aligned to axis) */}
                                        <div className="absolute left-1 top-1/2 -translate-y-1/2 -rotate-90 origin-left flex items-center gap-1 pointer-events-auto">
                                            <span className="text-[11px] font-medium text-slate-500">Sentiment Balance</span>
                                            <TooltipIcon text={TOOLTIP_SENTIMENT_BALANCE} />
                                        </div>

                                        {/* X axis label (bottom center) */}
                                        <div className="absolute left-1/2 bottom-2 -translate-x-1/2 flex items-center gap-1 pointer-events-auto">
                                            <span className="text-[11px] font-medium text-slate-500">Share of Voice (Volume)</span>
                                            <TooltipIcon text={TOOLTIP_SHARE_OF_VOICE} />
                                        </div>
                                    </div>

                                    <ResponsiveContainer width="100%" height="100%">
                                        <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />

                                            <XAxis
                                                type="number"
                                                dataKey="mention_share"
                                                name="Share of Voice"
                                                domain={[0, "dataMax + 0.02"]}
                                                tickFormatter={(value) => `${(toNumber(value, 0) * 100).toFixed(0)}%`}
                                            />

                                            <YAxis
                                                type="number"
                                                dataKey="sentiment_balance"
                                                name="Sentiment Balance"
                                                domain={[-1, 1]}
                                                ticks={[-1, -0.5, 0, 0.5, 1]}
                                            />

                                            <ZAxis type="number" dataKey="mentions" range={[60, 900]} name="Volume" />

                                            <RechartsTooltip content={<ScatterTooltip />} cursor={{ strokeDasharray: "3 3" }} />
                                            <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="3 3" />
                                            <ReferenceLine x={0.1} stroke="#94a3b8" strokeDasharray="3 3" />

                                            <Scatter name="Aspects" data={RAW_DATA} onClick={handlePointClick} cursor="pointer">
                                                {RAW_DATA.map((entry, index) => {
                                                    let fill = "#94a3b8";
                                                    if (toNumber(entry.sentiment_balance, 0) > 0.2) fill = "#10b981";
                                                    if (toNumber(entry.sentiment_balance, 0) < 0) fill = "#ef4444";
                                                    if (toNumber(entry.sentiment_balance, 0) >= 0 && toNumber(entry.sentiment_balance, 0) <= 0.2) fill = "#f59e0b";

                                                    const isSevere = toNumber(entry.impact_rating_v2, 0) < -2.5;
                                                    const stroke = isSevere
                                                        ? toNumber(entry.sentiment_balance, 0) > 0
                                                            ? "#f59e0b"
                                                            : "#b91c1c"
                                                        : "#64748b";
                                                    const strokeWidth = isSevere ? 3 : 1;

                                                    return (
                                                        <Cell
                                                            key={`cell-${index}`}
                                                            fill={fill}
                                                            stroke={stroke}
                                                            strokeWidth={strokeWidth}
                                                            fillOpacity={0.8}
                                                        />
                                                    );
                                                })}
                                            </Scatter>
                                        </ScatterChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                        </div>

                        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[420px]">
                            <div className="p-5 border-b border-slate-100 flex justify-between items-center">
                                <h2 className="text-lg font-bold text-slate-800">Aspect Details</h2>
                                <span className="text-xs text-slate-400">Sort: Vol</span>
                            </div>

                            <div className="flex-1 overflow-y-auto p-2">
                                <div className="space-y-2">
                                    {rawDataByMentions.map((aspect) => (
                                        <div
                                            key={aspect.aspect_id || aspect.aspect_label}
                                            onClick={() => setSelectedAspect(aspect)}
                                            className={`p-3 rounded-lg border transition-all cursor-pointer flex flex-col group ${selectedAspect?.aspect_id === aspect.aspect_id
                                                ? "bg-blue-50 border-blue-200 ring-1 ring-blue-100"
                                                : "bg-white border-transparent hover:bg-slate-50 hover:border-slate-200"
                                                }`}
                                        >
                                            <div className="flex justify-between items-start w-full">
                                                <div className="min-w-0 pr-2">
                                                    <p className="text-sm font-bold text-slate-800 truncate">{aspect.aspect_label}</p>
                                                    <div className="flex items-center mt-1 space-x-3">
                                                        <span className="text-xs text-slate-500">Vol: {toInt(aspect.mentions, 0).toLocaleString()}</span>
                                                        <span className="text-xs text-slate-500">Share: {safePct(aspect.mention_share, 1)}</span>
                                                    </div>
                                                </div>
                                                <SentimentBadge score={aspect.sentiment_balance} />
                                            </div>

                                            <div className="mt-2 pt-2 border-t border-slate-100 flex justify-between items-center">
                                                <ImpactStar value={aspect.impact_rating_v2} />
                                                {toNumber(aspect.neg_rate, 0) > 0.2 && (
                                                    <span className="text-[10px] text-red-500 font-medium">Neg: {safePct(aspect.neg_rate, 0)}</span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                            <div className="flex items-center mb-4">
                                <div className="bg-emerald-100 p-2 rounded-full mr-3">
                                    <ThumbsUp className="w-5 h-5 text-emerald-600" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">What Drives Satisfaction</h3>
                                    <p className="text-sm text-slate-500">Highest contribution to positive rating</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                {strategicDrivers.map((item) => (
                                    <div
                                        key={item.aspect_id || item.aspect_label}
                                        className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100"
                                    >
                                        <div>
                                            <p className="font-bold text-slate-800">{item.aspect_label}</p>
                                            <p className="text-xs text-slate-500 mt-1">
                                                Impact on Rating: <span className="text-emerald-600 font-medium">{safeFixed(item.impact_rating_v2, 2)}⭐</span>{" "}
                                                if failed
                                            </p>
                                        </div>

                                        <div className="text-right">
                                            <span className="block text-xl font-bold text-emerald-600">{safeFixed(toNumber(item.mention_share, 0) * 100, 0)}%</span>
                                            <span className="text-[10px] uppercase text-slate-400 font-bold">Share</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-red-50 rounded-bl-full -mr-10 -mt-10 z-0 pointer-events-none"></div>

                            <div className="flex items-center mb-4 relative z-10">
                                <div className="bg-red-100 p-2 rounded-full mr-3">
                                    <AlertTriangle className="w-5 h-5 text-red-600" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">Where We Are at Risk</h3>
                                    <p className="text-sm text-slate-500">Highest rating penalty severity</p>
                                </div>
                            </div>

                            <div className="space-y-4 relative z-10">
                                {strategicFixes.map((item) => (
                                    <div
                                        key={item.aspect_id || item.aspect_label}
                                        className="flex items-center justify-between p-3 bg-white rounded-lg border-l-4 border-l-red-500 border-y border-r border-slate-200 shadow-sm"
                                    >
                                        <div>
                                            <p className="font-bold text-slate-800">{item.aspect_label}</p>
                                            <div className="flex items-center mt-1">
                                                <span className="text-xs text-red-600 font-bold bg-red-50 px-1 rounded mr-2">
                                                    Impact: {safeFixed(item.impact_rating_v2, 2)}⭐
                                                </span>
                                                {toNumber(item.sentiment_balance, 0) > 0 && (
                                                    <span className="text-[10px] text-orange-600 font-bold border border-orange-200 px-1 rounded bg-orange-50">
                                                        Fragile Driver
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="text-right">
                                            <span className="block text-xl font-bold text-slate-700">{toInt(item.mentions, 0).toLocaleString()}</span>
                                            <span className="text-[10px] uppercase text-slate-400 font-bold">Vol</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "impact" && (
                <div className="animate-in fade-in duration-300">
                    <ImpactSummary datasetA={DATASET_A} datasetB={DATASET_B} />

                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-2">
                        <ImpactCard title="Reviews" valueNow={toInt(DATASET_A.reviews.now, 0).toLocaleString()} delta={DATASET_A.reviews.delta_pct} isPct={true} />
                        <ImpactCard title="Avg Rating" valueNow={safeFixed(DATASET_A.rating.now, 2)} delta={DATASET_A.rating.delta} />
                        <ImpactCard title="Net Sentiment (Reviews)" valueNow={safeFixed(DATASET_A.net_sentiment_reviews.now, 2)} delta={DATASET_A.net_sentiment_reviews.delta} />
                        <ImpactCard title="ABSA Mentions" valueNow={toInt(DATASET_A.mentions.now, 0).toLocaleString()} delta={DATASET_A.mentions.delta_pct} isPct={true} />
                        <ImpactCard title="Net Sentiment (Mentions)" valueNow={safeFixed(DATASET_A.net_sentiment_mentions.now, 2)} delta={DATASET_A.net_sentiment_mentions.delta} />
                    </div>

                    <div className="text-center mb-8">
                        <span className="text-xs text-slate-400 italic">
                            “360-day comparison shows overall business direction. Use drivers below to understand what changed.”
                        </span>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
                        <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                            <h2 className="text-lg font-bold text-slate-800">Aspect Movers & Rating Risk</h2>
                            <div className="flex items-center space-x-2">
                                <span className="text-xs font-bold text-slate-500 bg-white px-2 py-1 border rounded flex items-center">
                                    Sorted by: Deterioration (High to Low)
                                    <TooltipIcon text="Sorted by change in Rating Risk vs previous period." />
                                </span>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                                    <tr>
                                        <th className="px-4 py-3">Aspect</th>
                                        <th className="px-4 py-3 text-right">Share</th>
                                        <th className="px-4 py-3 text-right">Sentiment</th>
                                        <th className="px-4 py-3 text-right">Neg Rate</th>
                                        <th className="px-4 py-3 text-right">
                                            Impact
                                            <TooltipIcon text="Rating Impact (v2): average rating drop when this aspect is mentioned negatively, compared only against reviews that mention the same aspect in positive or neutral terms." />
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Rating Risk (Now)
                                            <TooltipIcon text="Current business risk score combining conversation volume, negative exposure and rating impact. Formula: mention_share × neg_rate × ABS(impact_rating_v2)" />
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Change (Trend)
                                            <TooltipIcon text="Trend based on change in Rating Risk compared to previous period. Improving: Δ <= -0.005, Stable: ±0.005, Worsening: Δ >= +0.005" />
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {datasetBByDeltaRisk.map((row, idx) => {
                                        const isLowConfidence = toNumber(row.mentions_now, 0) < 200 || toNumber(row.reviews_with_neg_now, 0) < 30;

                                        return (
                                            <tr key={`${row.aspect}-${idx}`} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-4 py-3">
                                                    <div className="font-bold text-slate-800">{row.aspect}</div>
                                                    {isLowConfidence && (
                                                        <span className="text-[10px] bg-slate-100 text-slate-500 px-1 rounded border border-slate-200 ml-0 mt-1 inline-block">
                                                            Low confidence
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3 text-right text-slate-600">
                                                    <div>{safePct(row.mention_share_now, 1)}</div>
                                                    <div className={`text-xs ${toNumber(row.delta_share_pp, 0) > 0 ? "text-emerald-600" : "text-slate-400"}`}>
                                                        {safeDelta(toNumber(row.delta_share_pp, 0) * 100, 1)}pp
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3 text-right text-slate-600">
                                                    <div>{safeFixed(row.sentiment_balance_now, 2)}</div>
                                                    <div className={`text-xs ${toNumber(row.delta_sentiment_balance, 0) > 0 ? "text-emerald-600" : "text-red-500"}`}>
                                                        {safeDelta(row.delta_sentiment_balance, 2)}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3 text-right text-slate-600">
                                                    <div>{safePct(row.neg_rate_now, 1)}</div>
                                                    <div className={`text-xs ${toNumber(row.delta_neg_rate, 0) < 0 ? "text-emerald-600" : "text-red-500"}`}>
                                                        {safeDelta(toNumber(row.delta_neg_rate, 0) * 100, 1)}pp
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3 text-right font-bold">
                                                    <span className={getImpactColor(row.impact_rating_v2_now)}>{safeFixed(row.impact_rating_v2_now, 2)}⭐</span>
                                                    <div className="text-[10px] text-slate-400 font-normal">Δ {safeDelta(row.delta_impact_rating, 2)}</div>
                                                </td>

                                                <td className="px-4 py-3 text-right">
                                                    <div className="flex items-center justify-end">
                                                        {renderRiskBadge(row.rating_risk_now)}
                                                        <span className="font-bold text-slate-800">{safeFixed(row.rating_risk_now, 4)}</span>
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 font-normal">Δ {safeDelta(row.delta_rating_risk, 4)}</div>
                                                </td>

                                                <td className="px-4 py-3 text-right">
                                                    <div className="flex justify-end">{renderTrendBadge(row.delta_rating_risk)}</div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-white p-4 rounded-lg border border-red-200 shadow-sm flex items-center justify-between">
                            <div>
                                <p className="text-xs uppercase font-bold text-red-400">Biggest Risk Today</p>
                                <p className="font-bold text-slate-800 text-lg mt-1">{biggestRisk?.aspect || "—"}</p>
                                <p className="text-xs text-slate-500 mt-1">Risk: {biggestRisk ? safeFixed(biggestRisk.rating_risk_now, 4) : "—"}</p>
                            </div>
                            <AlertTriangle className="w-6 h-6 text-red-500" />
                        </div>

                        <div className="bg-white p-4 rounded-lg border border-orange-200 shadow-sm flex items-center justify-between">
                            <div>
                                <p className="text-xs uppercase font-bold text-orange-400">Biggest Deterioration</p>
                                <p className="font-bold text-slate-800 text-lg mt-1">{biggestDeterioration?.aspect || "—"}</p>
                                <p className="text-xs text-slate-500 mt-1">Δ Risk: {biggestDeterioration ? safeDelta(biggestDeterioration.delta_rating_risk, 4) : "—"}</p>
                            </div>
                            <TrendingDown className="w-6 h-6 text-orange-500" />
                        </div>

                        <div className="bg-white p-4 rounded-lg border border-emerald-200 shadow-sm flex items-center justify-between">
                            <div>
                                <p className="text-xs uppercase font-bold text-emerald-600">Best Improvement</p>
                                <p className="font-bold text-slate-800 text-lg mt-1">{bestImprovement?.aspect || "None"}</p>
                                <p className="text-xs text-slate-500 mt-1">Δ Risk: {bestImprovement ? safeDelta(bestImprovement.delta_rating_risk, 4) : "—"}</p>
                            </div>
                            <TrendingUp className="w-6 h-6 text-emerald-500" />
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "competitive" && (
                <div className="animate-in fade-in duration-300">
                    <div className="bg-slate-900 border border-slate-800 p-4 rounded-lg mb-6 shadow-md text-slate-200 flex items-start">
                        <Info className="w-5 h-5 text-indigo-400 mr-3 mt-0.5 flex-shrink-0" />
                        <div>
                            <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-1">Strategic Overview</h3>
                            <p className="text-sm leading-relaxed">
                                This view highlights where we need to fix product issues, defend our strengths, or attack competitors in the attributes that most affect customer rating.
                            </p>
                        </div>
                    </div>

                    <CompetitiveActionCards data={DATASET_COMPETITIVE} />
                    <CompetitivePlaybook data={DATASET_COMPETITIVE} />

                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                                    <tr>
                                        <th className="px-4 py-3">Aspect / Brand</th>
                                        <th className="px-4 py-3 text-right">
                                            Mentions <TooltipIcon text="Total volume of mentions for this aspect." />
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Share <TooltipIcon text="Percentage of reviews mentioning this aspect within the brand." />
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Sentiment <TooltipIcon text="Net sentiment balance: positive minus negative mentions divided by total mentions." />
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Neg Rate <TooltipIcon text="Share of negative reviews among reviews mentioning this aspect." />
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Impact (v2) <TooltipIcon text="Estimated impact of this aspect on overall rating. More negative values indicate stronger rating risk. (Average rating with negative values ​​minus average rating with non-negative values)." />
                                        </th>
                                        <th className="px-4 py-3 text-center">
                                            Our Action <TooltipIcon text="Internal strategy based on OWN brand performance." />
                                        </th>
                                        <th className="px-4 py-3 text-center">
                                            Comp. Action <TooltipIcon text="Competitive strategy vs competitors." />
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {competitiveGroups.map(({ key: aspectName, rows }) => (
                                        <React.Fragment key={aspectName}>
                                            <tr className="bg-slate-50/80 border-b border-slate-100">
                                                <td colSpan="8" className="px-4 py-2 font-bold text-slate-700 uppercase text-xs tracking-wider">
                                                    {aspectName}
                                                </td>
                                            </tr>

                                            {rows.map((row) => {
                                                const isOwn = row.brand_group === "OWN";
                                                const isRisk = Boolean(row.rating_risk_flag);
                                                const isLowConf = Boolean(row.low_confidence_flag);

                                                return (
                                                    <tr
                                                        key={`${aspectName}-${row.brand_group}`}
                                                        className={`hover:bg-slate-50 transition-colors ${isOwn ? "bg-indigo-50/20" : ""}`}
                                                    >
                                                        <td className="px-4 py-3">
                                                            <div className="flex items-center">
                                                                {isOwn && <div className="w-1 h-8 bg-indigo-500 rounded-r mr-3 -ml-4"></div>}
                                                                <div>
                                                                    <div className={`font-bold ${isOwn ? "text-indigo-900" : "text-slate-700"}`}>
                                                                        {isOwn ? "Own Brand" : row.brand_group}
                                                                    </div>

                                                                    <div className="flex items-center mt-1 space-x-2">
                                                                        {isRisk && (
                                                                            <span
                                                                                className="flex items-center text-[10px] text-red-600 bg-red-50 border border-red-100 px-1.5 py-0.5 rounded font-bold cursor-help"
                                                                                title="High rating risk due to strong negative impact"
                                                                            >
                                                                                <AlertTriangle className="w-3 h-3 mr-1" /> Risk
                                                                            </span>
                                                                        )}
                                                                        {isLowConf && (
                                                                            <span
                                                                                className="flex items-center text-[10px] text-amber-600 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded cursor-help"
                                                                                title="Low data volume. Interpret with caution."
                                                                            >
                                                                                <HelpCircle className="w-3 h-3 mr-1" /> Low Conf
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        <td className="px-4 py-3 text-right text-slate-600">{toInt(row.mentions, 0).toLocaleString()}</td>

                                                        <td className="px-4 py-3 text-right">
                                                            <div className="text-slate-700 font-medium">{safePct(row.mention_share, 1)}</div>
                                                        </td>

                                                        <td className="px-4 py-3 text-right">
                                                            <div className={`${toNumber(row.sentiment_balance, 0) > 0 ? "text-emerald-600" : "text-red-600"} font-bold`}>
                                                                {toNumber(row.sentiment_balance, 0) > 0 ? "+" : ""}
                                                                {safeFixed(row.sentiment_balance, 2)}
                                                            </div>
                                                        </td>

                                                        <td className="px-4 py-3 text-right text-slate-600">{safePct(row.neg_rate, 1)}</td>

                                                        <td className="px-4 py-3 text-right font-bold">
                                                            <span className={getImpactColor(row.impact_rating_v2)}>{safeFixed(row.impact_rating_v2, 2)}⭐</span>
                                                        </td>

                                                        <td className="px-4 py-3 text-center">
                                                            {isOwn ? (
                                                                <div className="flex justify-center">
                                                                    <ActionTag type="own" text={row.own_action_tag} />
                                                                </div>
                                                            ) : (
                                                                <span className="text-slate-300 text-xs">-</span>
                                                            )}
                                                        </td>

                                                        <td className="px-4 py-3 text-center">
                                                            {!isOwn ? (
                                                                <div className="flex justify-center">
                                                                    <ActionTag type="comp" text={row.competitive_action_tag} />
                                                                </div>
                                                            ) : (
                                                                <span className="text-slate-300 text-xs">-</span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </React.Fragment>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "friction" && (
                frictionDeepDive ? (
                    <DeepDiveView stage={frictionDeepDive} onBack={() => setFrictionDeepDive(null)} />
                ) : (
                    <div className="animate-in fade-in duration-300">
                        <div className="bg-slate-900 border border-slate-800 p-4 rounded-lg mb-6 shadow-md text-slate-200 flex items-start">
                            <Info className="w-5 h-5 text-indigo-400 mr-3 mt-0.5 flex-shrink-0" />
                            <div>
                                <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-1">Friction Journey • Executive Summary</h3>
                                <p className="text-sm leading-relaxed">
                                    {criticalFriction
                                        ? `Critical stage: ${criticalFriction.stage} (share ${safePct(criticalFriction.mention_share, 1)}, neg rate ${safePct(criticalFriction.neg_rate, 1)}, impact ${safeFixed(criticalFriction.impact_rating_v2, 2)}⭐).`
                                        : topFriction
                                            ? `Top friction stage: ${topFriction.stage} (share ${safePct(topFriction.mention_share, 1)}, neg rate ${safePct(topFriction.neg_rate, 1)}, impact ${safeFixed(topFriction.impact_rating_v2, 2)}⭐).`
                                            : "No friction data available."}
                                </p>
                                <p className="text-sm leading-relaxed">Friction Score
                                    Measures how much a journey stage harms the customer experience by combining how often it appears, how negative it is, and how strongly it impacts ratings.

                                    A higher score means a bigger overall business risk.</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {frictionByScore.map((stage, idx) => (
                                <FrictionStageCard key={`${stage.stage}-${idx}`} stageData={stage} onDeepDive={setFrictionDeepDive} />
                            ))}
                        </div>
                    </div>
                )
            )}

            {activeTab === "trends" && (
                trendsDeepDive ? (
                    <EmergingTrendsDeepDive item={trendsDeepDive} verbatims={DATASET_TRENDS_VERBATIMS} onBack={() => setTrendsDeepDive(null)} />
                ) : (
                    <div className="animate-in fade-in duration-300">
                        {/* EXEC STATUS */}
                        <div className="flex space-x-4 mb-6">
                            <div className="flex-1 bg-emerald-50 border border-emerald-200 p-4 rounded-lg flex items-center shadow-sm">
                                <div className="p-2 bg-emerald-100 rounded-full mr-3">
                                    <ThumbsUp className="w-5 h-5 text-emerald-600" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-emerald-800">{emergingRisks.length === 0 ? "No Emerging Risks detected" : `${emergingRisks.length} Emerging Risks detected`}</h3>
                                    <p className="text-xs text-emerald-600">
                                        {emergingRisks.length === 0 ? "All tracked aspects improved or remained stable vs previous period." : "Some aspects worsened vs previous period. Review Deep Dives."}
                                    </p>
                                </div>
                            </div>

                            <div className="flex-1 bg-indigo-50 border border-indigo-200 p-4 rounded-lg flex items-center shadow-sm">
                                <div className="p-2 bg-indigo-100 rounded-full mr-3">
                                    <Zap className="w-5 h-5 text-indigo-600" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-indigo-800">{emergingOpportunities.length} Emerging Opportunities detected</h3>
                                    <p className="text-xs text-indigo-600">Reductions in negative rate and improved sentiment across drivers.</p>
                                </div>
                            </div>
                        </div>

                        {/* EXEC CARDS */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                            <div
                                className="bg-white border border-emerald-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer ring-1 ring-emerald-50"
                                onClick={() => topEmergingOpportunity && setTrendsDeepDive(topEmergingOpportunity)}
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Top Emerging Opportunity</span>
                                        <h3 className="text-lg font-bold text-slate-800 mt-1">{topEmergingOpportunity?.aspect_label || "—"}</h3>
                                    </div>
                                    <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded border border-emerald-200">
                                        {(topEmergingOpportunity?.severity || "—") + " Severity"}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-4 mb-3">
                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Score <TooltipIcon text="Opportunity Score reflects how meaningful an improvement is, based on how much negative feedback decreased and how important this aspect is for ratings.
                                            Higher score = bigger upside if the improvement is sustained." />
                                        </p>
                                        <p className="text-2xl font-bold text-emerald-600">{safeFixed(topEmergingOpportunity?.opportunity_score, 2)}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Impact v2 <TooltipIcon text="Estimated rating drop when this aspect is mentioned negatively." />
                                        </p>
                                        <p className="text-xl font-bold text-slate-700">{safeFixed(topEmergingOpportunity?.impact_rating_v2, 2)}⭐</p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    <span className="text-xs bg-slate-50 px-2 py-1 rounded text-slate-600 border border-slate-100">
                                        Neg: {safeDelta(topEmergingOpportunity?.delta_neg_mentions, 0)}
                                    </span>
                                    <span className="text-xs bg-slate-50 px-2 py-1 rounded text-slate-600 border border-slate-100">
                                        Rate: {safeDelta(toNumber(topEmergingOpportunity?.delta_neg_rate, 0) * 100, 1)} pp
                                    </span>
                                    <span className="text-xs bg-slate-50 px-2 py-1 rounded text-slate-600 border border-slate-100">
                                        Sent: {safeDelta(topEmergingOpportunity?.delta_sentiment, 2)}
                                    </span>
                                </div>
                            </div>

                            <div
                                className="bg-white border border-amber-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer ring-1 ring-amber-50"
                                onClick={() => topCoverageDrop && setTrendsDeepDive(topCoverageDrop)}
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Improvement with Coverage Warning</span>
                                        <h3 className="text-lg font-bold text-slate-800 mt-1">{topCoverageDrop?.aspect_label || "—"}</h3>
                                    </div>
                                    <span className="px-2 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded border border-amber-200 flex items-center">
                                        <AlertTriangle className="w-3 h-3 mr-1" /> Coverage Drop
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-4 mb-3">
                                    <div>
                                        <p className="text-xs text-slate-500">Score</p>
                                        <p className="text-2xl font-bold text-slate-700">{safeFixed(topCoverageDrop?.opportunity_score, 2)}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500">Mentions</p>
                                        <p className="text-xl font-bold text-red-500">
                                            {toNumber(topCoverageDrop?.mentions_prev, 0) > 0
                                                ? `${(((toNumber(topCoverageDrop?.mentions_now, 0) - toNumber(topCoverageDrop?.mentions_prev, 0)) / toNumber(topCoverageDrop?.mentions_prev, 1)) * 100).toFixed(1)}%`
                                                : "—"}
                                        </p>
                                    </div>
                                </div>

                                <p className="text-xs text-slate-500 italic">"Improvement detected, but with strong drop in mention volume. Verify data coverage."</p>
                            </div>
                        </div>

                        {/* RADAR TABLE */}
                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
                            <div className="border-b border-slate-200 flex">
                                <button
                                    className={`px-6 py-3 text-sm font-medium border-b-2 ${trendsTableTab === "risks" ? "text-red-600 border-red-600 bg-red-50/50" : "text-slate-400 border-transparent hover:text-slate-600"
                                        }`}
                                    onClick={() => setTrendsTableTab("risks")}
                                >
                                    Emerging Risks ({emergingRisks.length})
                                </button>
                                <button
                                    className={`px-6 py-3 text-sm font-medium border-b-2 ${trendsTableTab === "opportunities" ? "text-indigo-600 border-indigo-600 bg-indigo-50/50" : "text-slate-400 border-transparent hover:text-slate-600"
                                        }`}
                                    onClick={() => setTrendsTableTab("opportunities")}
                                >
                                    Emerging Opportunities ({emergingOpportunities.length})
                                </button>
                            </div>

                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                                    <tr>
                                        <th className="px-4 py-3">
                                            Aspect <TooltipIcon text="ABSA topic (normalized product attribute)." />
                                        </th>
                                        <th className="px-4 py-3">
                                            Severity <TooltipIcon text="Severity reflects the relative importance of an improvement compared to other detected opportunities.
                                            It is derived from the Opportunity Score ranking:
                                            - HIGH: Top 25% of opportunities
                                            - MEDIUM: Middle range
                                            - LOW: Lower-impact improvements" />
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Score <TooltipIcon text="Opportunity Score reflects how meaningful an improvement is, based on how much negative feedback decreased and how important this aspect is for ratings.
                                            Higher score = bigger upside if the improvement is sustained." />
                                        </th>
                                        <th className="px-4 py-3">Change Summary</th>
                                        <th className="px-4 py-3 text-right">
                                            Rating Risk (Impact v2) <TooltipIcon text="Estimated rating drop when this aspect is mentioned negatively." />
                                        </th>
                                        <th className="px-4 py-3 text-center">
                                            Vol Flag <TooltipIcon text="Coverage Drop = mentions decreased by ≥30% vs previous period." />
                                        </th>
                                        <th className="px-4 py-3"></th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {(trendsTableTab === "opportunities" ? emergingOpportunities : emergingRisks).map((row, idx) => (
                                        <tr key={`${row.aspect_label}-${idx}`} className="hover:bg-slate-50 transition-colors group">
                                            <td className="px-4 py-3 font-bold text-slate-800">{row.aspect_label}</td>
                                            <td className="px-4 py-3">
                                                <span
                                                    className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${row.severity === "HIGH"
                                                        ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                                                        : row.severity === "MEDIUM"
                                                            ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                                                            : "bg-slate-100 text-slate-600 border-slate-200"
                                                        }`}
                                                >
                                                    {row.severity}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono text-slate-600">{safeFixed(row.opportunity_score, 2)}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex space-x-2 text-[10px]">
                                                    <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 border border-slate-200 cursor-help" title="Change in number of negative mentions (Now vs Previous). Negative = improvement.">
                                                        Neg: {safeDelta(row.delta_neg_mentions, 0)}
                                                    </span>
                                                    <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 border border-slate-200 cursor-help" title="Change in negative rate (percentage points). Negative = improvement.">
                                                        Rate: {safeDelta(toNumber(row.delta_neg_rate, 0) * 100, 1)} pp
                                                    </span>
                                                    <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 border border-slate-200 cursor-help" title="Change in sentiment balance. Positive = improvement.">
                                                        Sent: {safeDelta(row.delta_sentiment, 2)}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-right font-bold text-slate-700">{safeFixed(row.impact_rating_v2, 3)}⭐</td>
                                            <td className="px-4 py-3 text-center">
                                                {row.volume_flag === "coverage_drop" ? <AlertTriangle className="w-4 h-4 text-amber-500 mx-auto" title="Coverage Drop" /> : <span className="text-slate-300">-</span>}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    onClick={() => setTrendsDeepDive(row)}
                                                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 opacity-0 group-hover:opacity-100 transition-opacity"
                                                >
                                                    Deep Dive &rarr;
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )
            )}

            {/* Shared overlay (summary/impact/competitive) */}
            {selectedAspect && activeTab !== "friction" && activeTab !== "trends" && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedAspect(null)}>
                    <div
                        className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-xl">
                            <div>
                                <h3 className="text-indigo-600 uppercase tracking-widest text-xs font-bold mb-1">Deep Dive</h3>
                                <h2 className="text-2xl font-bold text-slate-900">{selectedAspect.aspect_label || selectedAspect.aspect || "Aspect"}</h2>
                            </div>
                            <button
                                onClick={() => setSelectedAspect(null)}
                                className="px-3 py-1 bg-white border border-slate-300 rounded hover:bg-slate-100 text-sm font-medium"
                            >
                                Close
                            </button>
                        </div>

                        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                                <h4 className="font-bold text-slate-700 mb-2">Metrics</h4>
                                <div className="space-y-2 text-sm text-slate-600">
                                    <div className="flex justify-between">
                                        <span>Mentions:</span>{" "}
                                        <span className="font-bold">{toInt(selectedAspect.mentions ?? selectedAspect.mentions_now, 0).toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Sentiment:</span>{" "}
                                        <span className="font-bold">{safeFixed(selectedAspect.sentiment_balance ?? selectedAspect.sentiment_balance_now, 2)}</span>
                                    </div>
                                    {"neg_rate" in selectedAspect && (
                                        <div className="flex justify-between">
                                            <span>Neg Rate:</span> <span className="font-bold">{safePct(selectedAspect.neg_rate, 1)}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                                <h4 className="font-bold text-slate-700 mb-2">Impact</h4>
                                <p className="text-sm text-slate-600">
                                    Rating Impact:{" "}
                                    <span className="font-bold text-slate-800">
                                        {safeFixed(selectedAspect.impact_rating_v2 ?? selectedAspect.impact_rating_v2_now, 2)} Stars
                                    </span>
                                </p>
                                <p className="text-xs text-slate-400 mt-2">
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

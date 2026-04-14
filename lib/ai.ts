/**
 * Local keyword-based “AI” for categorization, priority, and UI styling.
 * (No network calls; safe to import from any layer.)
 */

export type ComplaintCategory = 'Garbage' | 'Water' | 'Electricity' | 'Safety' | 'Road' | 'Other';
export type ComplaintPriority = 'Normal' | 'Urgent';

export interface AIAnalysisResult {
    cleanText: string;
    category: ComplaintCategory;
    priority: ComplaintPriority;
    confidence: number;
    keywords: string[];
}

const CATEGORY_KEYWORDS: Record<Exclude<ComplaintCategory, 'Other'>, string[]> = {
    Garbage: ['garbage', 'trash', 'waste', 'dump', 'litter', 'sewage', 'smell', 'bin'],
    Water: ['water', 'pipe', 'leak', 'tap', 'supply', 'drain', 'flooding', 'tank'],
    Electricity: ['electric', 'power', 'blackout', 'wire', 'light', 'voltage', 'meter'],
    Safety: ['unsafe', 'accident', 'fire', 'theft', 'violence', 'harassment', 'danger', 'crime'],
    Road: ['road', 'pothole', 'street', 'traffic', 'bridge', 'footpath', 'highway'],
};

const URGENT_KEYWORDS = [
    'urgent', 'emergency', 'immediate', 'danger', 'unsafe', 'fire', 'accident',
    'death', 'injury', 'flood', 'collapse', 'electrocution',
];

function pickCategory(lower: string): ComplaintCategory {
    let best: ComplaintCategory = 'Other';
    let bestScore = 0;
    (Object.keys(CATEGORY_KEYWORDS) as (keyof typeof CATEGORY_KEYWORDS)[]).forEach((cat) => {
        const score = CATEGORY_KEYWORDS[cat].reduce((s, w) => s + (lower.includes(w) ? 1 : 0), 0);
        if (score > bestScore) {
            bestScore = score;
            best = cat;
        }
    });
    return bestScore === 0 ? 'Other' : best;
}

export function analyzeComplaint(text: string): AIAnalysisResult {
    const cleanText = text.trim().replace(/\s+/g, ' ');
    const lower = cleanText.toLowerCase();
    const category = pickCategory(lower);
    const urgent = URGENT_KEYWORDS.some((k) => lower.includes(k));
    const priority: ComplaintPriority = urgent ? 'Urgent' : 'Normal';
    const words = cleanText.split(/\s+/).filter((w) => w.length > 3);
    const keywords = [...new Set(words)].slice(0, 8);
    const confidence = Math.min(
        0.95,
        0.42 + (category !== 'Other' ? 0.28 : 0) + (urgent ? 0.12 : 0) + Math.min(0.1, words.length * 0.01),
    );
    return { cleanText, category, priority, confidence, keywords };
}

/** Demo-only: fake transcript from “recording” length. */
export function simulateSpeechToText(durationSeconds: number): string {
    const samples = [
        'Garbage has not been collected for a week near the market; the smell is unbearable.',
        'Water supply is irregular and the main pipe near our lane is leaking.',
        'Street lights are off and the crossing feels unsafe after dark.',
    ];
    return samples[Math.abs(Math.floor(durationSeconds)) % samples.length];
}

const CATEGORY_ICON: Record<ComplaintCategory, string> = {
    Garbage: 'delete-outline',
    Water: 'opacity',
    Electricity: 'bolt',
    Safety: 'warning',
    Road: 'edit-road',
    Other: 'category',
};

const CATEGORY_COLOR: Record<ComplaintCategory, string> = {
    Garbage: '#E65100',
    Water: '#0277BD',
    Electricity: '#F9A825',
    Safety: '#C62828',
    Road: '#4E342E',
    Other: '#546E7A',
};

const CATEGORY_BG: Record<ComplaintCategory, string> = {
    Garbage: '#FFF3E0',
    Water: '#E1F5FE',
    Electricity: '#FFFDE7',
    Safety: '#FFEBEE',
    Road: '#EFEBE9',
    Other: '#ECEFF1',
};

export function getCategoryIcon(category: ComplaintCategory): string {
    return CATEGORY_ICON[category] ?? 'help-outline';
}

export function getCategoryColor(category: ComplaintCategory): string {
    return CATEGORY_COLOR[category] ?? '#888';
}

export function getCategoryBg(category: ComplaintCategory): string {
    return CATEGORY_BG[category] ?? '#F5F5F5';
}

export function getPriorityColor(priority: ComplaintPriority): string {
    return priority === 'Urgent' ? '#C62828' : '#2E7D32';
}

export function getPriorityBg(priority: ComplaintPriority): string {
    return priority === 'Urgent' ? '#FFEBEE' : '#E8F5E9';
}

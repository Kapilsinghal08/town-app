import { supabase } from './supabase';

export interface Rule {
    id: string;
    title: string;
    description: string;
    created_at: string;
}

export interface ChatMessage {
    id: string;
    user_id: string;
    role: 'user' | 'ai';
    text: string;
    created_at: string;
}

// ===== RULES CRUD =====

export async function getRules(): Promise<Rule[]> {
    const { data, error } = await supabase.from('rules').select('*').order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map((r: any) => ({
        id: String(r.id),
        title: String(r.title || ''),
        description: String(r.description || ''),
        created_at: String(r.created_at || new Date().toISOString()),
    }));
}

export async function saveRules(rules: Rule[]): Promise<void> {
    await Promise.all(
        rules.map(rule => supabase.from('rules').upsert({
            id: rule.id,
            title: rule.title,
            description: rule.description,
            created_at: rule.created_at,
        }))
    );
}

export async function addRule(title: string, description: string): Promise<Rule> {
    const { data, error } = await supabase
        .from('rules')
        .insert({ title, description })
        .select('*')
        .single();
    if (error) throw error;
    return {
        id: String(data.id),
        title: String(data.title || ''),
        description: String(data.description || ''),
        created_at: String(data.created_at || new Date().toISOString()),
    };
}

export async function updateRule(id: string, title: string, description: string): Promise<Rule | null> {
    const { data, error } = await supabase
        .from('rules')
        .update({ title, description })
        .eq('id', id)
        .select('*')
        .maybeSingle();
    if (error || !data) return null;
    return {
        id: String(data.id),
        title: String(data.title || ''),
        description: String(data.description || ''),
        created_at: String(data.created_at || new Date().toISOString()),
    };
}

export async function deleteRule(id: string): Promise<boolean> {
    const { error } = await supabase.from('rules').delete().eq('id', id);
    return !error;
}

// ===== CHAT HISTORY =====

export async function getChatHistory(userId: string): Promise<ChatMessage[]> {
    const { data, error } = await supabase
        .from('feedback')
        .select('*')
        .eq('user_id', userId)
        .eq('type', 'chat')
        .order('created_at', { ascending: true })
        .limit(50);
    if (error) return [];
    return (data || []).map((m: any) => ({
        id: String(m.id),
        user_id: String(m.user_id || userId),
        role: (m.role || 'user') as 'user' | 'ai',
        text: String(m.message || ''),
        created_at: String(m.created_at || new Date().toISOString()),
    }));
}

export async function saveChatHistory(userId: string, messages: ChatMessage[]): Promise<void> {
    const trimmed = messages.slice(-50);
    await supabase.from('feedback').delete().eq('user_id', userId).eq('type', 'chat');
    if (trimmed.length === 0) return;
    await supabase.from('feedback').insert(
        trimmed.map(m => ({
            user_id: userId,
            type: 'chat',
            role: m.role,
            message: m.text,
            created_at: m.created_at,
        }))
    );
}

export async function clearChatHistory(userId: string): Promise<void> {
    await supabase.from('feedback').delete().eq('user_id', userId).eq('type', 'chat');
}

// ===== AI Q&A ENGINE (POST /ask-ai) =====

/**
 * Smart local AI engine that answers questions strictly from the rulebook.
 * 
 * In production, replace with:
 * ```
 * const response = await fetch('https://api.openai.com/v1/chat/completions', {
 *   method: 'POST',
 *   headers: { 'Authorization': `Bearer ${API_KEY}`, 'Content-Type': 'application/json' },
 *   body: JSON.stringify({
 *     model: 'gpt-4',
 *     messages: [
 *       { role: 'system', content: `You are a town information assistant. Answer ONLY using these rules:\n${rulesText}\nIf the answer is not found, say "Information not available, please contact the ward office."` },
 *       { role: 'user', content: question }
 *     ]
 *   })
 * });
 * ```
 */
export async function askAI(question: string): Promise<string> {
    const rules = await getRules();
    if (!rules.length) {
        return 'Rulebook data is not available right now. Please try again later or contact the ward office.';
    }

    // Normalize the question
    const q = question.toLowerCase()
        .replace(/[?!.,]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    // Transliteration map for common Hindi-English (Hinglish)
    const hinglishMap: Record<string, string[]> = {
        'dj': ['dj', 'loudspeaker', 'music', 'noise'],
        'paani': ['water', 'supply'],
        'pani': ['water', 'supply'],
        'kachra': ['garbage', 'waste', 'collection'],
        'kachara': ['garbage', 'waste'],
        'bijli': ['electricity', 'street light', 'power'],
        'sadak': ['road', 'pothole', 'repair'],
        'park': ['park', 'garden'],
        'gym': ['gym', 'sports', 'facility', 'swimming'],
        'swimming': ['swimming', 'pool'],
        'tax': ['property tax', 'payment'],
        'kitne baje': ['timing', 'time', 'hours', 'open'],
        'kab': ['when', 'timing', 'schedule', 'time'],
        'kaha': ['where', 'location'],
        'kaise': ['how', 'process', 'procedure'],
        'kitna': ['how much', 'fee', 'cost', 'price', 'charge'],
        'allowed': ['allowed', 'permitted', 'permission'],
        'timing': ['timing', 'time', 'hours', 'open', 'close', 'schedule'],
        'booking': ['booking', 'book', 'reserve', 'reservation'],
        'fine': ['fine', 'penalty', 'punishment'],
        'construction': ['construction', 'building', 'plan'],
        'hall': ['community hall', 'hall', 'booking'],
        'tanker': ['water tanker', 'tanker', 'emergency water'],
    };

    // Expand query with Hinglish translations
    let expandedTerms: string[] = q.split(' ');
    for (const [key, synonyms] of Object.entries(hinglishMap)) {
        if (q.includes(key)) {
            expandedTerms.push(...synonyms);
        }
    }
    const searchTerms = [...new Set(expandedTerms)].filter(t => t.length > 2);

    // Score each rule by relevance
    const scored = rules.map(rule => {
        const ruleText = (rule.title + ' ' + rule.description).toLowerCase();
        let score = 0;
        const matchedTerms: string[] = [];

        for (const term of searchTerms) {
            if (ruleText.includes(term)) {
                score += term.length > 4 ? 3 : 1;
                matchedTerms.push(term);
            }
        }

        // Bonus for title match
        for (const term of searchTerms) {
            if (rule.title.toLowerCase().includes(term)) {
                score += 5;
            }
        }

        return { rule, score, matchedTerms };
    });

    scored.sort((a, b) => b.score - a.score);

    // If no relevant rule found
    if (scored[0].score === 0) {
        return "I'm sorry, I couldn't find information about this in the town rulebook. Please contact the ward office directly for assistance.\n\n📞 Helpline: 1800-XXX-XXXX\n🏢 Visit your nearest ward office during working hours (10 AM - 5 PM).";
    }

    const bestRule = scored[0].rule;
    const secondRule = scored[1]?.score > 2 ? scored[1].rule : null;

    // Generate a natural-sounding answer from the matched rule
    let answer = formatAnswer(q, bestRule);

    // If there's a strong secondary match, append it
    if (secondRule && scored[1].score >= scored[0].score * 0.5) {
        answer += `\n\n📋 Related: **${secondRule.title}**\n${extractRelevantSentence(q, secondRule.description)}`;
    }

    return answer;
}

function formatAnswer(query: string, rule: Rule): string {
    const desc = rule.description;

    // Extract the most relevant sentences
    const sentences = desc.split(/[.!]/).map(s => s.trim()).filter(s => s.length > 10);
    const q = query.toLowerCase();

    // Score sentences by relevance to query
    const scoredSentences = sentences.map(s => {
        const sLow = s.toLowerCase();
        let score = 0;
        const qWords = q.split(' ').filter(w => w.length > 2);
        for (const w of qWords) {
            if (sLow.includes(w)) score += 2;
        }
        // Boost sentences with numbers (timings, fees, etc.)
        if (/\d/.test(s)) score += 1;
        return { sentence: s, score };
    });

    scoredSentences.sort((a, b) => b.score - a.score);

    // Take top relevant sentences (max 4)
    const topSentences = scoredSentences
        .filter(s => s.score > 0)
        .slice(0, 4)
        .map(s => s.sentence);

    // If no specific sentences matched well, use first 3 sentences
    const relevantText = topSentences.length > 0
        ? topSentences.join('. ') + '.'
        : sentences.slice(0, 3).join('. ') + '.';

    return `📌 **${rule.title}**\n\n${relevantText}`;
}

function extractRelevantSentence(query: string, description: string): string {
    const sentences = description.split(/[.!]/).map(s => s.trim()).filter(s => s.length > 10);
    const q = query.toLowerCase();

    for (const s of sentences) {
        const words = q.split(' ').filter(w => w.length > 2);
        for (const w of words) {
            if (s.toLowerCase().includes(w)) return s + '.';
        }
    }
    return sentences[0] + '.';
}

// ===== SUGGESTED QUESTIONS =====

export function getSuggestedQuestions(): string[] {
    return [
        'DJ kitne baje tak allowed hai?',
        'Water supply timing kya hai?',
        'Gym kab khulta hai?',
        'Garbage collection kab hoti hai?',
        'Community hall booking kaise karein?',
        'Property tax ka last date kya hai?',
        'Park timing kya hai?',
        'Road repair mein kitna time lagta hai?',
        'Construction rules kya hain?',
        'Noise complaint ka fine kitna hai?',
    ];
}

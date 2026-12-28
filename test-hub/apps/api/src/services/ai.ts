import { z } from 'zod';
import { insert } from '../store';
import { SUBJECTS } from '@testhub/shared';

// AI provider abstraction. Works with any OpenAI-compatible endpoint. When no key is
// configured, aiConfigured() is false and callers must degrade gracefully (rule-based paths).
export const aiConfigured = () => Boolean(process.env.AI_API_KEY);
export const aiStatus = () => ({
  configured: aiConfigured(), provider: process.env.AI_PROVIDER || 'openai-compatible',
  model: process.env.AI_MODEL || 'gpt-4o-mini',
  guidance: aiConfigured() ? 'AI features enabled.' : 'No AI key set — core practice, exams and rule-based guess papers work fully without it (zero cost). Optionally set AI_API_KEY to a FREE-tier key (e.g. Google Gemini or Groq) with AI_BASE_URL / AI_MODEL to enable the AI assistant; never use a paid key unless you accept its cost.',
});
const SyllabusSchema = z.object({
  subjects: z.array(z.object({ subject: z.string(), topics: z.array(z.string()).default([]), percentage: z.number().min(0).max(100) })).min(1),
});
export async function aiChat(system: string, user: string, feature: string, userId = 'anonymous'): Promise<string> {
  if (!aiConfigured()) throw Object.assign(new Error('AI is not configured on this server.'), { status: 503 });
  const base = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const r = await fetch(`${base}/chat/completions`, {
      method: 'POST', signal: controller.signal,
      headers: { Authorization: `Bearer ${process.env.AI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.AI_MODEL || 'gpt-4o-mini', temperature: 0.3, messages: [{ role: 'system', content: system }, { role: 'user', content: user.slice(0, 24000) }] }),
    });
    if (!r.ok) throw Object.assign(new Error(`AI provider error (${r.status}). Please try again later.`), { status: 502 });
    const json: any = await r.json();
    await insert('aiUsage', { userId, feature, tokens: json.usage?.total_tokens || 0, model: process.env.AI_MODEL || 'gpt-4o-mini', status: 'completed' }).catch(() => {});
    return json.choices?.[0]?.message?.content || '';
  } finally { clearTimeout(timer); }
}
/** Rule-based syllabus parser: matches known subjects/topics and explicit percentages in text. */
export function parseSyllabusRules(text: string) {
  const lower = text.toLowerCase();
  const found: { subject: string; topics: string[]; percentage: number }[] = [];
  for (const s of SUBJECTS) {
    const topics = s.topics.filter(t => lower.includes(t.toLowerCase()));
    const nameHit = lower.includes(s.name.toLowerCase());
    if (!nameHit && topics.length < 2) continue;
    const pctMatch = text.match(new RegExp(`${s.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^0-9%]{0,30}(\\d{1,3})\\s*%`, 'i'));
    found.push({ subject: s.name, topics, percentage: pctMatch ? Number(pctMatch[1]) : 0 });
  }
  const specified = found.reduce((a, f) => a + f.percentage, 0);
  const unspecified = found.filter(f => !f.percentage);
  if (found.length && specified < 100 && unspecified.length) {
    const each = Math.floor(((100 - specified) / unspecified.length) * 100) / 100;
    unspecified.forEach(f => { f.percentage = each; });
    const drift = Math.round((100 - found.reduce((a, f) => a + f.percentage, 0)) * 100) / 100;
    found[found.length - 1].percentage = Math.round((found[found.length - 1].percentage + drift) * 100) / 100;
  }
  return found;
}
export async function analyzeSyllabus(text: string, userId = 'anonymous') {
  if (aiConfigured()) {
    try {
      const raw = await aiChat(
        'You extract exam syllabi. Reply with ONLY JSON: {"subjects":[{"subject":string,"topics":[string],"percentage":number}]}. Percentages must sum to 100. Do not invent subjects not present in the text.',
        text, 'syllabus-analysis', userId);
      const parsed = SyllabusSchema.parse(JSON.parse(raw.replace(/```json|```/g, '').trim()));
      return { method: 'ai', subjects: parsed.subjects, needsReview: true };
    } catch { /* fall through to rules, clearly labelled */ }
  }
  const subjects = parseSyllabusRules(text);
  return { method: 'rule-based', subjects, needsReview: true, note: subjects.length ? 'Extracted by keyword matching. Review and edit before generating.' : 'No known subjects recognised. Add subjects manually or configure an AI provider.' };
}

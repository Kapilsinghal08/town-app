import { getComplaints } from './storage';
import type { Complaint } from './storage';
import type { ComplaintCategory } from './ai';

// ===== GET /analytics/overview =====
export interface AnalyticsOverview {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  escalated: number;
  urgent: number;
  avgResolutionHours: number;
  resolutionRate: number;
  totalUpvotes: number;
}

export async function getAnalyticsOverview(): Promise<AnalyticsOverview> {
  const all = await getComplaints();
  const pending = all.filter(c => c.status === 'Pending').length;
  const inProgress = all.filter(c => c.status === 'In Progress').length;
  const completed = all.filter(c => c.status === 'Completed').length;
  const escalated = all.filter(c => c.escalated).length;
  const urgent = all.filter(c => c.priority === 'Urgent').length;
  const totalUpvotes = all.reduce((s, c) => s + (c.upvote_count || 0), 0);

  // Avg resolution time for completed complaints
  const completedItems = all.filter(c => c.status === 'Completed');
  let avgResolutionHours = 0;
  if (completedItems.length > 0) {
    const totalMs = completedItems.reduce((s, c) => {
      return s + (new Date(c.updated_at).getTime() - new Date(c.created_at).getTime());
    }, 0);
    avgResolutionHours = Math.round((totalMs / completedItems.length) / 3600000 * 10) / 10;
  }

  const resolutionRate = all.length > 0 ? Math.round((completed / all.length) * 100) : 0;

  return { total: all.length, pending, inProgress, completed, escalated, urgent, avgResolutionHours, resolutionRate, totalUpvotes };
}

// ===== GET /analytics/trends =====
export interface TrendPoint {
  label: string;
  count: number;
}

export async function getComplaintTrends(days: number = 7): Promise<TrendPoint[]> {
  const all = await getComplaints();
  const now = new Date();
  const points: TrendPoint[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dayStr = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const count = all.filter(c => c.created_at.slice(0, 10) === dayStr).length;
    points.push({ label, count });
  }
  return points;
}

export interface CategoryStat {
  category: ComplaintCategory;
  count: number;
  percentage: number;
  color: string;
}

const CAT_COLORS: Record<string, string> = {
  Garbage: '#E65100', Water: '#0277BD', Electricity: '#F9A825',
  Safety: '#C62828', Road: '#4E342E', Other: '#546E7A',
};

export async function getCategoryDistribution(): Promise<CategoryStat[]> {
  const all = await getComplaints();
  const cats: ComplaintCategory[] = ['Garbage', 'Water', 'Electricity', 'Safety', 'Road', 'Other'];
  const total = all.length || 1;
  return cats.map(cat => {
    const count = all.filter(c => c.category === cat).length;
    return { category: cat, count, percentage: Math.round((count / total) * 100), color: CAT_COLORS[cat] || '#888' };
  }).filter(c => c.count > 0).sort((a, b) => b.count - a.count);
}

// ===== GET /analytics/wards =====
export interface WardStat {
  ward: number;
  total: number;
  completed: number;
  pending: number;
  inProgress: number;
  avgResponseHours: number;
  resolutionRate: number;
  upvotes: number;
  score: number;
}

export async function getWardStats(): Promise<WardStat[]> {
  const all = await getComplaints();
  const wards: WardStat[] = [];

  for (let w = 1; w <= 20; w++) {
    const wc = all.filter(c => c.ward_number === w);
    if (wc.length === 0) continue;
    const completed = wc.filter(c => c.status === 'Completed');
    const pending = wc.filter(c => c.status === 'Pending').length;
    const inProgress = wc.filter(c => c.status === 'In Progress').length;
    const upvotes = wc.reduce((s, c) => s + (c.upvote_count || 0), 0);

    let avgResponseHours = 0;
    if (completed.length > 0) {
      const totalMs = completed.reduce((s, c) =>
        s + (new Date(c.updated_at).getTime() - new Date(c.created_at).getTime()), 0);
      avgResponseHours = Math.round((totalMs / completed.length) / 3600000 * 10) / 10;
    }

    const resolutionRate = Math.round((completed.length / wc.length) * 100);

    // Score = completion_rate*0.5 + speed_score*0.3 + low_pending*0.2
    const speedScore = avgResponseHours > 0 ? Math.max(0, 100 - avgResponseHours) : 50;
    const pendingScore = Math.max(0, 100 - (pending / Math.max(wc.length, 1)) * 100);
    const score = Math.round(resolutionRate * 0.5 + speedScore * 0.3 + pendingScore * 0.2);

    wards.push({ ward: w, total: wc.length, completed: completed.length, pending, inProgress, avgResponseHours, resolutionRate, upvotes, score });
  }

  return wards;
}

// ===== GET /analytics/leaderboard =====
export interface LeaderboardEntry {
  rank: number;
  ward: number;
  score: number;
  resolutionRate: number;
  avgResponseHours: number;
  total: number;
  completed: number;
}

export async function getWardLeaderboard(): Promise<LeaderboardEntry[]> {
  const wards = await getWardStats();
  const sorted = [...wards].sort((a, b) => b.score - a.score);
  return sorted.map((w, i) => ({
    rank: i + 1,
    ward: w.ward,
    score: w.score,
    resolutionRate: w.resolutionRate,
    avgResponseHours: w.avgResponseHours,
    total: w.total,
    completed: w.completed,
  }));
}

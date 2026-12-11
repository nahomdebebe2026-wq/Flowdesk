import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { Ticket, AnalyticsData } from '../types';
import { CheckCircle2, Clock, Inbox, Target } from 'lucide-react';

interface AnalyticsDashboardProps {
  analyticsData: AnalyticsData | null;
  tickets: Ticket[];
  isLoading: boolean;
}

const PRIORITY_COLORS: Record<string, string> = {
  Urgent: '#f43f5e',
  High: '#f97316',
  Medium: '#38bdf8',
  Low: '#94a3b8'
};

const CATEGORY_COLORS = ['#6366f1', '#3b82f6', '#0ea5e9', '#10b981', '#8b5cf6'];

function buildFallbackMetrics(tickets: Ticket[]) {
  const total = tickets.length;
  const openCount = tickets.filter(
    (t) => t.status === 'Open' || t.status === 'In Progress' || t.status === 'Waiting for Customer'
  ).length;
  const resolvedList = tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed');
  const urgentCount = tickets.filter((t) => t.priority === 'Urgent').length;

  let avgHours = 0;
  let slaWithinTarget = 0;
  if (resolvedList.length > 0) {
    let totalHours = 0;
    resolvedList.forEach((t) => {
      const start = new Date(t.createdAt).getTime();
      const end = t.resolvedAt
        ? new Date(t.resolvedAt).getTime()
        : t.closedAt
        ? new Date(t.closedAt).getTime()
        : new Date(t.updatedAt).getTime();
      const hrs = Math.max(0.5, (end - start) / 3600000);
      totalHours += hrs;
      if (hrs <= 24) slaWithinTarget += 1;
    });
    avgHours = Math.round((totalHours / resolvedList.length) * 10) / 10;
  }

  const slaRate = resolvedList.length > 0 ? Math.round((slaWithinTarget / resolvedList.length) * 100) : 100;

  const priorityData = (['Urgent', 'High', 'Medium', 'Low'] as const).map((priority) => {
    const count = tickets.filter((t) => t.priority === priority).length;
    return {
      priority,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0
    };
  });

  const categoryCounts = new Map<string, number>();
  tickets.forEach((t) => {
    categoryCounts.set(t.category, (categoryCounts.get(t.category) || 0) + 1);
  });
  const categoryData = Array.from(categoryCounts.entries()).map(([category, count]) => ({
    category,
    count,
    percentage: total > 0 ? Math.round((count / total) * 100) : 0
  }));

  const now = new Date();
  const trends = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - idx));
    const dateStr = d.toISOString().split('T')[0];
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    return {
      date: dateStr,
      label,
      created: tickets.filter((t) => t.createdAt.startsWith(dateStr)).length,
      resolved: tickets.filter((t) => t.resolvedAt && t.resolvedAt.startsWith(dateStr)).length
    };
  });

  const agentMap = new Map<string, { activeCount: number; resolvedCount: number }>();
  tickets.forEach((t) => {
    const key = t.assignedAgentName || 'Unassigned';
    const current = agentMap.get(key) || { activeCount: 0, resolvedCount: 0 };
    if (t.status === 'Resolved' || t.status === 'Closed') {
      current.resolvedCount += 1;
    } else {
      current.activeCount += 1;
    }
    agentMap.set(key, current);
  });
  const agentWorkload = Array.from(agentMap.entries()).map(([agentName, counts]) => ({
    agentName,
    activeCount: counts.activeCount,
    resolvedCount: counts.resolvedCount
  }));

  return {
    total,
    openCount,
    resolvedCount: resolvedList.length,
    urgentCount,
    avgHours,
    slaRate,
    priorityData,
    categoryData,
    trends,
    agentWorkload
  };
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  analyticsData,
  tickets,
  isLoading
}) => {
  const fallback = buildFallbackMetrics(tickets);

  const total = analyticsData?.summary.totalTickets ?? fallback.total;
  const openCount = analyticsData?.summary.openTickets ?? fallback.openCount;
  const resolvedCount = analyticsData?.summary.resolvedTickets ?? fallback.resolvedCount;
  const urgentCount = analyticsData?.summary.urgentTickets ?? fallback.urgentCount;
  const avgHours = analyticsData?.summary.avgResolutionTimeHours ?? fallback.avgHours;
  const slaRate = analyticsData?.summary.slaComplianceRate ?? fallback.slaRate;

  const priorityData = analyticsData?.priorityBreakdown ?? fallback.priorityData;
  const categoryData = analyticsData?.categoryBreakdown ?? fallback.categoryData;
  const trends = analyticsData?.trends ?? fallback.trends;
  const agentWorkload = analyticsData?.agentWorkload ?? fallback.agentWorkload;

  const totalActiveAssignments = agentWorkload.reduce((sum, a) => sum + a.activeCount, 0);

  return (
    <div className={`space-y-6 transition-opacity ${isLoading ? 'opacity-70' : 'opacity-100'}`}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Volume
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Inbox className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">{total}</span>
            <span className="text-xs font-medium text-slate-500">Total records</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Calculated from live database</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Active Queue
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">{openCount}</span>
            <span className="text-xs font-medium text-amber-600">{urgentCount} Urgent SLA</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Open & In Progress tickets</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Resolved Tickets
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">{resolvedCount}</span>
            <span className="text-xs font-semibold text-emerald-600">{slaRate}% SLA Met</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Within 24h resolution target</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Avg Resolution SLA
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">{avgHours}h</span>
            <span className="text-xs font-medium text-slate-500">Target: 24h</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Creation to resolution</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Ticket Activity Trend (7 Days)</h3>
              <p className="text-xs text-slate-500">Comparison of incoming tickets vs resolved cases</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-indigo-500" />
                <span className="text-slate-600">Created</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500" />
                <span className="text-slate-600">Resolved</span>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorCreated)"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorResolved)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Tickets by Priority</h3>
            <p className="text-xs text-slate-500 mb-2">Severity distribution across database</p>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={priorityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="count"
                >
                  {priorityData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={PRIORITY_COLORS[entry.priority] || '#6366f1'}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val, _name, item) => [`${val} tickets`, item.payload.priority]}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
            {priorityData.map((p) => (
              <div key={p.priority} className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: PRIORITY_COLORS[p.priority] || '#6366f1' }}
                />
                <span className="text-slate-600 font-medium truncate">{p.priority}:</span>
                <span className="font-bold text-slate-900">{p.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div className="mb-4">
            <h3 className="font-bold text-slate-900 text-sm">Tickets by Category</h3>
            <p className="text-xs text-slate-500">Distribution by operational classification</p>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]}>
                  {categoryData.map((_, index) => (
                    <Cell key={`bar-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Agent Workload & Capacity</h3>
            <p className="text-xs text-slate-500 mb-4">Active queue distribution among support specialists</p>

            <div className="divide-y divide-slate-100">
              {agentWorkload.map((agent) => (
                <div key={agent.agentName} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-slate-100 font-bold text-slate-700 flex items-center justify-center text-[10px]">
                      {agent.agentName.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">{agent.agentName}</div>
                      <div className="text-[10px] text-slate-400">
                        {agent.activeCount === 0 ? 'Optimal capacity' : `${agent.activeCount} open assignments`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="font-bold text-slate-800 text-xs">{agent.activeCount}</span>
                      <span className="text-[10px] text-slate-400 block">Active</span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-emerald-600 text-xs">{agent.resolvedCount}</span>
                      <span className="text-[10px] text-slate-400 block">Resolved</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 mt-3 bg-slate-50 rounded-lg border border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Total Active Queue Assignments:</span>
            <span className="font-bold text-indigo-600">{totalActiveAssignments} Open</span>
          </div>
        </div>
      </div>
    </div>
  );
};

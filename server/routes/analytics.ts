import express, { Request, Response } from 'express';
import { authenticateUser, requireRole } from '../middleware/auth.js';
import { backendTickets } from './tickets.js';

export const analyticsRouter = express.Router();

analyticsRouter.get('/', authenticateUser, requireRole(['admin', 'agent']), (_req: Request, res: Response) => {
  const tickets = backendTickets;
  const totalTickets = tickets.length;

  const openTickets = tickets.filter(
    (t) => t.status === 'Open' || t.status === 'In Progress' || t.status === 'Waiting for Customer'
  ).length;
  const resolvedTickets = tickets.filter(
    (t) => t.status === 'Resolved' || t.status === 'Closed'
  ).length;
  const urgentTickets = tickets.filter((t) => t.priority === 'Urgent').length;

  const priorityCounts: Record<string, number> = {
    Low: 0,
    Medium: 0,
    High: 0,
    Urgent: 0
  };
  tickets.forEach((t) => {
    if (priorityCounts[t.priority] !== undefined) {
      priorityCounts[t.priority]++;
    }
  });

  const priorityBreakdown = Object.entries(priorityCounts).map(([priority, count]) => ({
    priority,
    count,
    percentage: totalTickets > 0 ? Math.round((count / totalTickets) * 100) : 0
  }));

  const categoryCounts: Record<string, number> = {};
  tickets.forEach((t) => {
    categoryCounts[t.category] = (categoryCounts[t.category] || 0) + 1;
  });

  const categoryBreakdown = Object.entries(categoryCounts).map(([category, count]) => ({
    category,
    count,
    percentage: totalTickets > 0 ? Math.round((count / totalTickets) * 100) : 0
  }));

  const resolvedList = tickets.filter((t) => t.resolvedAt && t.createdAt);
  let totalResolutionHours = 0;
  resolvedList.forEach((t) => {
    const created = new Date(t.createdAt).getTime();
    const resolved = new Date(t.resolvedAt!).getTime();
    totalResolutionHours += Math.max(0.1, (resolved - created) / (1000 * 60 * 60));
  });

  const avgResolutionTimeHours =
    resolvedList.length > 0 ? Number((totalResolutionHours / resolvedList.length).toFixed(1)) : 0;

  const agentWorkloadMap: Record<string, { agentName: string; activeCount: number; resolvedCount: number }> = {};
  tickets.forEach((t) => {
    const agentName = t.assignedAgentName || 'Unassigned';
    if (!agentWorkloadMap[agentName]) {
      agentWorkloadMap[agentName] = { agentName, activeCount: 0, resolvedCount: 0 };
    }
    if (t.status === 'Resolved' || t.status === 'Closed') {
      agentWorkloadMap[agentName].resolvedCount++;
    } else {
      agentWorkloadMap[agentName].activeCount++;
    }
  });

  const agentWorkload = Object.values(agentWorkloadMap);

  const days: { date: string; label: string; created: number; resolved: number }[] = [];
  const now = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const dateStr = d.toISOString().split('T')[0];
    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' });

    const createdOnDay = tickets.filter((t) => t.createdAt.startsWith(dateStr)).length;
    const resolvedOnDay = tickets.filter((t) => t.resolvedAt && t.resolvedAt.startsWith(dateStr)).length;

    days.push({
      date: dateStr,
      label: dayLabel,
      created: createdOnDay,
      resolved: resolvedOnDay
    });
  }

  const slaTargetHours = 24;
  let slaCompliantCount = 0;
  resolvedList.forEach((t) => {
    const created = new Date(t.createdAt).getTime();
    const resolved = new Date(t.resolvedAt!).getTime();
    if ((resolved - created) / (1000 * 60 * 60) <= slaTargetHours) {
      slaCompliantCount++;
    }
  });

  const slaComplianceRate =
    resolvedList.length > 0 ? Math.round((slaCompliantCount / resolvedList.length) * 100) : 100;

  res.json({
    success: true,
    data: {
      summary: {
        totalTickets,
        openTickets,
        resolvedTickets,
        urgentTickets,
        avgResolutionTimeHours,
        slaComplianceRate
      },
      priorityBreakdown,
      categoryBreakdown,
      agentWorkload,
      trends: days
    }
  });
});

export type UserRole = 'admin' | 'agent' | 'customer';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string;
  department?: string;
  createdAt: string;
  updatedAt?: string;
}

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TicketStatus = 'Open' | 'In Progress' | 'Waiting for Customer' | 'Resolved' | 'Closed';

export interface TicketAttachment {
  name: string;
  url: string;
  size?: number;
  type?: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  assignedAgentId: string | null;
  assignedAgentName: string | null;
  assignedAgentEmail: string | null;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  closedAt: string | null;
  attachmentUrls?: string[];
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  senderRole: UserRole;
  content: string;
  isInternal: boolean;
  attachmentUrls?: string[];
  createdAt: string;
}

export interface TicketHistoryItem {
  id: string;
  ticketId: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  details: string;
  fromStatus?: string;
  toStatus?: string;
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  description?: string;
  slaHours: number;
  color?: string;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  ticketId: string;
  title: string;
  message: string;
  type?: 'assignment' | 'status_change' | 'new_reply' | 'system';
  read: boolean;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalTickets: number;
  openTickets: number;
  resolvedTickets: number;
  urgentTickets: number;
  avgResolutionTimeHours: number;
  slaComplianceRate: number;
}

export interface AnalyticsData {
  summary: AnalyticsSummary;
  priorityBreakdown: { priority: string; count: number; percentage: number }[];
  categoryBreakdown: { category: string; count: number; percentage: number }[];
  agentWorkload: { agentName: string; activeCount: number; resolvedCount: number }[];
  trends: { date: string; label: string; created: number; resolved: number }[];
}

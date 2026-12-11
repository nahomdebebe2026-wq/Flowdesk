import express, { Request, Response } from 'express';
import { authenticateUser, requireRole } from '../middleware/auth.js';
import { logger } from '../logger.js';

export const ticketsRouter = express.Router();

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TicketStatus = 'Open' | 'In Progress' | 'Waiting for Customer' | 'Resolved' | 'Closed';

export interface TicketRecord {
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
  attachmentUrls: string[];
}

export interface TicketMessageRecord {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  senderRole: 'admin' | 'agent' | 'customer';
  content: string;
  isInternal: boolean;
  attachmentUrls: string[];
  createdAt: string;
}

export interface TicketHistoryRecord {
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

const VALID_PRIORITIES: ReadonlyArray<TicketPriority> = ['Low', 'Medium', 'High', 'Urgent'];
const VALID_STATUSES: ReadonlyArray<TicketStatus> = [
  'Open',
  'In Progress',
  'Waiting for Customer',
  'Resolved',
  'Closed'
];

export const backendTickets: TicketRecord[] = [];
export const backendMessages: TicketMessageRecord[] = [];
export const backendHistory: TicketHistoryRecord[] = [];

let ticketSequence = 1046;

function initializeInitialData() {
  if (backendTickets.length > 0) return;

  const now = new Date();
  const daysAgo = (d: number, hoursAgo = 0) =>
    new Date(now.getTime() - d * 86400000 - hoursAgo * 3600000).toISOString();

  const seedTickets: TicketRecord[] = [
    {
      id: 'flw-ticket-101',
      ticketNumber: 'FLW-1041',
      subject: 'SSO Authentication fails with Okta SAML error',
      description:
        'Our enterprise users are getting a SAML assertion signature mismatch when signing into the client portal through Okta SSO.',
      customerId: 'cust_enterprise_1',
      customerName: 'Marcus Vance',
      customerEmail: 'm.vance@acmecorp.com',
      assignedAgentId: 'agent_sarah_1',
      assignedAgentName: 'Sarah Chen',
      assignedAgentEmail: 'sarah.chen@flowdesk.io',
      category: 'Technical',
      priority: 'Urgent',
      status: 'In Progress',
      createdAt: daysAgo(2, 4),
      updatedAt: daysAgo(0, 1),
      resolvedAt: null,
      closedAt: null,
      attachmentUrls: []
    },
    {
      id: 'flw-ticket-102',
      ticketNumber: 'FLW-1042',
      subject: 'Invoice #2026-088 shows duplicated seat charge',
      description:
        'We were billed for 45 seats instead of 35 seats on our annual subscription renewal. Please review the attached invoice breakdown.',
      customerId: 'cust_fin_2',
      customerName: 'Elena Rostova',
      customerEmail: 'elena@novatech.co',
      assignedAgentId: 'agent_david_2',
      assignedAgentName: 'David Miller',
      assignedAgentEmail: 'david.miller@flowdesk.io',
      category: 'Billing',
      priority: 'High',
      status: 'Open',
      createdAt: daysAgo(3, 8),
      updatedAt: daysAgo(2, 3),
      resolvedAt: null,
      closedAt: null,
      attachmentUrls: []
    },
    {
      id: 'flw-ticket-103',
      ticketNumber: 'FLW-1043',
      subject: 'Requesting webhook integration for Zendesk migration',
      description:
        'We need webhooks triggered on ticket status transitions so our data lake can ingest real-time SLA metrics.',
      customerId: 'cust_dev_3',
      customerName: 'Liam O’Connor',
      customerEmail: 'liam@vertexcloud.net',
      assignedAgentId: 'agent_sarah_1',
      assignedAgentName: 'Sarah Chen',
      assignedAgentEmail: 'sarah.chen@flowdesk.io',
      category: 'Feature Request',
      priority: 'Medium',
      status: 'Waiting for Customer',
      createdAt: daysAgo(5, 2),
      updatedAt: daysAgo(1, 6),
      resolvedAt: null,
      closedAt: null,
      attachmentUrls: []
    },
    {
      id: 'flw-ticket-104',
      ticketNumber: 'FLW-1044',
      subject: 'Exporting ticket audit logs times out after 10,000 rows',
      description:
        'When running compliance export for Q3, the CSV generator times out with a 504 Gateway error.',
      customerId: 'cust_sec_4',
      customerName: 'Amina Al-Mansoor',
      customerEmail: 'amina.sec@finsecurity.org',
      assignedAgentId: 'agent_sarah_1',
      assignedAgentName: 'Sarah Chen',
      assignedAgentEmail: 'sarah.chen@flowdesk.io',
      category: 'Technical',
      priority: 'High',
      status: 'Resolved',
      createdAt: daysAgo(6, 10),
      updatedAt: daysAgo(1, 2),
      resolvedAt: daysAgo(1, 2),
      closedAt: null,
      attachmentUrls: []
    },
    {
      id: 'flw-ticket-105',
      ticketNumber: 'FLW-1045',
      subject: 'Need help updating credit card details on file',
      description:
        'Our corporate card expired last week and we would like to update payment information before the grace period ends.',
      customerId: 'cust_enterprise_1',
      customerName: 'Marcus Vance',
      customerEmail: 'm.vance@acmecorp.com',
      assignedAgentId: 'agent_david_2',
      assignedAgentName: 'David Miller',
      assignedAgentEmail: 'david.miller@flowdesk.io',
      category: 'Billing',
      priority: 'Low',
      status: 'Closed',
      createdAt: daysAgo(10, 5),
      updatedAt: daysAgo(8, 2),
      resolvedAt: daysAgo(8, 3),
      closedAt: daysAgo(8, 2),
      attachmentUrls: []
    },
    {
      id: 'flw-ticket-106',
      ticketNumber: 'FLW-1046',
      subject: 'Role permissions for Support Tier 1 not restricting refunds',
      description:
        'Tier 1 agents appear to have refund capabilities which should be restricted exclusively to Billing Admins.',
      customerId: 'cust_fin_2',
      customerName: 'Elena Rostova',
      customerEmail: 'elena@novatech.co',
      assignedAgentId: null,
      assignedAgentName: null,
      assignedAgentEmail: null,
      category: 'Account',
      priority: 'Urgent',
      status: 'Open',
      createdAt: daysAgo(0, 3),
      updatedAt: daysAgo(0, 3),
      resolvedAt: null,
      closedAt: null,
      attachmentUrls: []
    }
  ];

  backendTickets.push(...seedTickets);

  backendMessages.push(
    {
      id: 'msg_1',
      ticketId: 'flw-ticket-101',
      senderId: 'cust_enterprise_1',
      senderName: 'Marcus Vance',
      senderEmail: 'm.vance@acmecorp.com',
      senderRole: 'customer',
      content:
        'Here is the SAML response error message we received: StatusCode="urn:oasis:names:tc:SAML:2.0:status:Responder". Could this be an expired signing cert?',
      isInternal: false,
      attachmentUrls: [],
      createdAt: daysAgo(2, 3)
    },
    {
      id: 'msg_2',
      ticketId: 'flw-ticket-101',
      senderId: 'agent_sarah_1',
      senderName: 'Sarah Chen',
      senderEmail: 'sarah.chen@flowdesk.io',
      senderRole: 'agent',
      content:
        'INTERNAL NOTE: Checked the IdP metadata in Cloud KMS. Their Okta cert was renewed yesterday but not re-imported in Flowdesk tenant settings.',
      isInternal: true,
      attachmentUrls: [],
      createdAt: daysAgo(1, 8)
    },
    {
      id: 'msg_3',
      ticketId: 'flw-ticket-101',
      senderId: 'agent_sarah_1',
      senderName: 'Sarah Chen',
      senderEmail: 'sarah.chen@flowdesk.io',
      senderRole: 'agent',
      content:
        'Hi Marcus, thanks for the details. We identified that your Okta tenant certificate needs a quick certificate fingerprint refresh in the Admin Portal. We are applying the updated thumbprint now.',
      isInternal: false,
      attachmentUrls: [],
      createdAt: daysAgo(1, 4)
    }
  );

  backendHistory.push(
    {
      id: 'hist_1',
      ticketId: 'flw-ticket-101',
      actorId: 'cust_enterprise_1',
      actorName: 'Marcus Vance',
      actorRole: 'customer',
      action: 'ticket_created',
      details: 'Created ticket with Urgent priority',
      fromStatus: undefined,
      toStatus: 'Open',
      createdAt: daysAgo(2, 4)
    },
    {
      id: 'hist_2',
      ticketId: 'flw-ticket-101',
      actorId: 'agent_sarah_1',
      actorName: 'Sarah Chen',
      actorRole: 'agent',
      action: 'status_changed',
      details: 'Status transitioned from Open to In Progress',
      fromStatus: 'Open',
      toStatus: 'In Progress',
      createdAt: daysAgo(1, 10)
    }
  );
}

initializeInitialData();

ticketsRouter.get('/', authenticateUser, (req: Request, res: Response) => {
  const { status, priority, category, agentId, customerId, search, page = '1', limit = '10' } = req.query;
  const user = req.user!;

  let filtered = [...backendTickets];

  if (user.role === 'customer') {
    filtered = filtered.filter((t) => t.customerId === user.uid || t.customerEmail === user.email);
  }

  if (typeof status === 'string' && status !== 'all') {
    filtered = filtered.filter((t) => t.status.toLowerCase() === status.toLowerCase());
  }

  if (typeof priority === 'string' && priority !== 'all') {
    filtered = filtered.filter((t) => t.priority.toLowerCase() === priority.toLowerCase());
  }

  if (typeof category === 'string' && category !== 'all') {
    filtered = filtered.filter((t) => t.category.toLowerCase() === category.toLowerCase());
  }

  if (typeof agentId === 'string' && agentId) {
    if (agentId === 'unassigned') {
      filtered = filtered.filter((t) => !t.assignedAgentId);
    } else {
      filtered = filtered.filter((t) => t.assignedAgentId === agentId);
    }
  }

  if (typeof customerId === 'string' && customerId && user.role !== 'customer') {
    filtered = filtered.filter((t) => t.customerId === customerId);
  }

  if (typeof search === 'string' && search.trim()) {
    const q = search.toLowerCase().trim();
    filtered = filtered.filter(
      (t) =>
        t.ticketNumber.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        (t.assignedAgentName && t.assignedAgentName.toLowerCase().includes(q))
    );
  }

  filtered.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 10));
  const total = filtered.length;
  const totalPages = Math.ceil(total / limitNum) || 1;
  const startIndex = (pageNum - 1) * limitNum;
  const paginated = filtered.slice(startIndex, startIndex + limitNum);

  res.json({
    success: true,
    data: paginated,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages
    }
  });
});

ticketsRouter.get('/:id', authenticateUser, (req: Request, res: Response) => {
  const { id } = req.params;
  const user = req.user!;

  const ticket = backendTickets.find((t) => t.id === id || t.ticketNumber === id);
  if (!ticket) {
    return res.status(404).json({ success: false, error: 'Ticket not found' });
  }

  if (user.role === 'customer' && ticket.customerId !== user.uid && ticket.customerEmail !== user.email) {
    return res.status(403).json({ success: false, error: 'Access denied to this ticket' });
  }

  let messages = backendMessages.filter((m) => m.ticketId === ticket.id);
  if (user.role === 'customer') {
    messages = messages.filter((m) => !m.isInternal);
  }
  messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const history = backendHistory
    .filter((h) => h.ticketId === ticket.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return res.json({
    success: true,
    data: {
      ticket,
      messages,
      history: user.role === 'customer' ? [] : history
    }
  });
});

ticketsRouter.post('/', authenticateUser, (req: Request, res: Response) => {
  const user = req.user!;
  const { subject, description, category, priority = 'Medium', attachmentUrls = [] } = req.body;

  if (typeof subject !== 'string' || subject.trim().length < 3 || subject.trim().length > 256) {
    return res.status(400).json({
      success: false,
      error: 'Subject must be between 3 and 256 characters.'
    });
  }

  if (typeof description !== 'string' || description.trim().length < 5 || description.trim().length > 5000) {
    return res.status(400).json({
      success: false,
      error: 'Description must be between 5 and 5000 characters.'
    });
  }

  if (!VALID_PRIORITIES.includes(priority as TicketPriority)) {
    return res.status(400).json({
      success: false,
      error: `Invalid priority. Must be one of: ${VALID_PRIORITIES.join(', ')}`
    });
  }

  const sanitizedCategory =
    typeof category === 'string' && category.trim().length > 0
      ? category.trim().slice(0, 64)
      : 'General';

  const sanitizedAttachments = Array.isArray(attachmentUrls)
    ? attachmentUrls.filter((u): u is string => typeof u === 'string').slice(0, 10)
    : [];

  const now = new Date().toISOString();
  ticketSequence += 1;

  const newTicket: TicketRecord = {
    id: `flw-ticket-${Date.now()}`,
    ticketNumber: `FLW-${ticketSequence}`,
    subject: subject.trim(),
    description: description.trim(),
    customerId: user.uid,
    customerName: user.name,
    customerEmail: user.email,
    assignedAgentId: null,
    assignedAgentName: null,
    assignedAgentEmail: null,
    category: sanitizedCategory,
    priority: priority as TicketPriority,
    status: 'Open',
    createdAt: now,
    updatedAt: now,
    resolvedAt: null,
    closedAt: null,
    attachmentUrls: sanitizedAttachments
  };

  backendTickets.unshift(newTicket);

  backendHistory.push({
    id: `hist_${Date.now()}`,
    ticketId: newTicket.id,
    actorId: user.uid,
    actorName: user.name,
    actorRole: user.role,
    action: 'ticket_created',
    details: `Ticket created with ${newTicket.priority} priority in ${newTicket.category}`,
    fromStatus: undefined,
    toStatus: 'Open',
    createdAt: now
  });

  logger.info(`Ticket created: ${newTicket.ticketNumber} by ${user.email}`, 'TICKETS');

  return res.status(201).json({
    success: true,
    data: newTicket
  });
});

ticketsRouter.patch('/:id', authenticateUser, (req: Request, res: Response) => {
  const { id } = req.params;
  const user = req.user!;
  const { status, priority, assignedAgentId, assignedAgentName, assignedAgentEmail, category } = req.body;

  const ticketIndex = backendTickets.findIndex((t) => t.id === id || t.ticketNumber === id);
  if (ticketIndex === -1) {
    return res.status(404).json({ success: false, error: 'Ticket not found' });
  }

  const ticket = backendTickets[ticketIndex];

  if (user.role === 'customer') {
    if (ticket.customerId !== user.uid && ticket.customerEmail !== user.email) {
      return res.status(403).json({ success: false, error: 'Unauthorized to modify this ticket' });
    }
    if (priority !== undefined || assignedAgentId !== undefined || category !== undefined) {
      return res.status(403).json({
        success: false,
        error: 'Customers cannot change priority, category, or assignment'
      });
    }
  }

  const now = new Date().toISOString();
  const oldStatus = ticket.status;

  if (status && status !== ticket.status) {
    if (!VALID_STATUSES.includes(status as TicketStatus)) {
      return res.status(400).json({ success: false, error: 'Invalid status transition value' });
    }

    if (user.role === 'customer' && status !== 'Closed' && status !== 'In Progress') {
      return res.status(403).json({
        success: false,
        error: 'Customers may only close or reply to reopen tickets'
      });
    }

    ticket.status = status as TicketStatus;
    if (status === 'Resolved' && !ticket.resolvedAt) {
      ticket.resolvedAt = now;
    } else if (status === 'Closed' && !ticket.closedAt) {
      ticket.closedAt = now;
    }

    backendHistory.push({
      id: `hist_${Date.now()}`,
      ticketId: ticket.id,
      actorId: user.uid,
      actorName: user.name,
      actorRole: user.role,
      action: 'status_transition',
      details: `Status changed from ${oldStatus} to ${status}`,
      fromStatus: oldStatus,
      toStatus: status,
      createdAt: now
    });
  }

  if (priority !== undefined && (user.role === 'admin' || user.role === 'agent')) {
    if (!VALID_PRIORITIES.includes(priority as TicketPriority)) {
      return res.status(400).json({ success: false, error: 'Invalid priority value' });
    }
    if (priority !== ticket.priority) {
      ticket.priority = priority as TicketPriority;
      backendHistory.push({
        id: `hist_${Date.now()}_p`,
        ticketId: ticket.id,
        actorId: user.uid,
        actorName: user.name,
        actorRole: user.role,
        action: 'priority_updated',
        details: `Priority updated to ${priority}`,
        createdAt: now
      });
    }
  }

  if (assignedAgentId !== undefined && (user.role === 'admin' || user.role === 'agent')) {
    ticket.assignedAgentId = assignedAgentId || null;
    ticket.assignedAgentName = assignedAgentName || null;
    ticket.assignedAgentEmail = assignedAgentEmail || null;

    backendHistory.push({
      id: `hist_${Date.now()}_a`,
      ticketId: ticket.id,
      actorId: user.uid,
      actorName: user.name,
      actorRole: user.role,
      action: 'ticket_assigned',
      details: assignedAgentName ? `Assigned to ${assignedAgentName}` : 'Unassigned ticket',
      createdAt: now
    });
  }

  if (typeof category === 'string' && category.trim() && (user.role === 'admin' || user.role === 'agent')) {
    ticket.category = category.trim().slice(0, 64);
  }

  ticket.updatedAt = now;
  backendTickets[ticketIndex] = ticket;

  logger.info(`Ticket updated: ${ticket.ticketNumber}`, 'TICKETS', { status: ticket.status });

  return res.json({
    success: true,
    data: ticket
  });
});

ticketsRouter.delete('/:id', authenticateUser, requireRole(['admin']), (req: Request, res: Response) => {
  const { id } = req.params;
  const index = backendTickets.findIndex((t) => t.id === id || t.ticketNumber === id);

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Ticket not found' });
  }

  const removed = backendTickets.splice(index, 1)[0];

  // Clean up associated messages and history records
  for (let i = backendMessages.length - 1; i >= 0; i--) {
    if (backendMessages[i].ticketId === removed.id) {
      backendMessages.splice(i, 1);
    }
  }
  for (let i = backendHistory.length - 1; i >= 0; i--) {
    if (backendHistory[i].ticketId === removed.id) {
      backendHistory.splice(i, 1);
    }
  }

  logger.info(`Ticket deleted: ${removed.ticketNumber} by Admin ${req.user?.email}`, 'TICKETS');

  return res.json({
    success: true,
    message: `Ticket ${removed.ticketNumber} permanently deleted.`
  });
});

ticketsRouter.post('/:id/messages', authenticateUser, (req: Request, res: Response) => {
  const { id } = req.params;
  const user = req.user!;
  const { content, isInternal = false, attachmentUrls = [] } = req.body;

  const ticket = backendTickets.find((t) => t.id === id || t.ticketNumber === id);
  if (!ticket) {
    return res.status(404).json({ success: false, error: 'Ticket not found' });
  }

  if (typeof content !== 'string' || content.trim().length === 0 || content.trim().length > 4000) {
    return res.status(400).json({
      success: false,
      error: 'Message content must be between 1 and 4000 characters.'
    });
  }

  if (isInternal && user.role === 'customer') {
    return res.status(403).json({
      success: false,
      error: 'Customers are forbidden from creating internal notes.'
    });
  }

  if (user.role === 'customer' && ticket.customerId !== user.uid && ticket.customerEmail !== user.email) {
    return res.status(403).json({ success: false, error: 'Unauthorized to post to this ticket' });
  }

  const sanitizedAttachments = Array.isArray(attachmentUrls)
    ? attachmentUrls.filter((u): u is string => typeof u === 'string').slice(0, 10)
    : [];

  const now = new Date().toISOString();
  const newMessage: TicketMessageRecord = {
    id: `msg_${Date.now()}`,
    ticketId: ticket.id,
    senderId: user.uid,
    senderName: user.name,
    senderEmail: user.email,
    senderRole: user.role,
    content: content.trim(),
    isInternal: Boolean(isInternal),
    attachmentUrls: sanitizedAttachments,
    createdAt: now
  };

  backendMessages.push(newMessage);

  ticket.updatedAt = now;
  if (user.role === 'customer' && ticket.status === 'Waiting for Customer') {
    ticket.status = 'In Progress';
  } else if ((user.role === 'agent' || user.role === 'admin') && !isInternal && ticket.status === 'In Progress') {
    ticket.status = 'Waiting for Customer';
  }

  return res.status(201).json({
    success: true,
    data: newMessage,
    ticketStatus: ticket.status
  });
});

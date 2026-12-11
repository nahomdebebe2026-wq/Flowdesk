import { Ticket, TicketMessage, TicketHistoryItem, AnalyticsData, UserProfile } from '../types';
import { db } from './firebase';
import { collection, query, onSnapshot, orderBy, limit, where } from 'firebase/firestore';

export interface TicketFilterParams {
  status?: string;
  priority?: string;
  category?: string;
  agentId?: string;
  customerId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export function getAuthHeaders(userProfile?: UserProfile | null): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };

  if (userProfile) {
    headers['x-flowdesk-uid'] = userProfile.id;
    headers['x-flowdesk-role'] = userProfile.role;
    headers['x-flowdesk-email'] = userProfile.email;
    headers['x-flowdesk-name'] = userProfile.name;
  }

  return headers;
}

export const api = {
  async getTickets(filters: TicketFilterParams = {}, userProfile?: UserProfile | null) {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.priority) params.append('priority', filters.priority);
    if (filters.category) params.append('category', filters.category);
    if (filters.agentId) params.append('agentId', filters.agentId);
    if (filters.search) params.append('search', filters.search);
    if (filters.page) params.append('page', String(filters.page));
    if (filters.limit) params.append('limit', String(filters.limit));

    const res = await fetch(`/api/tickets?${params.toString()}`, {
      headers: getAuthHeaders(userProfile)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to fetch tickets: ${res.statusText}`);
    }

    return res.json();
  },

  async getTicket(id: string, userProfile?: UserProfile | null): Promise<{
    ticket: Ticket;
    messages: TicketMessage[];
    history: TicketHistoryItem[];
  }> {
    const res = await fetch(`/api/tickets/${id}`, {
      headers: getAuthHeaders(userProfile)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to fetch ticket: ${res.statusText}`);
    }

    const data = await res.json();
    return data.data;
  },

  async createTicket(
    ticketData: {
      subject: string;
      description: string;
      category: string;
      priority: string;
      attachmentUrls?: string[];
    },
    userProfile?: UserProfile | null
  ): Promise<Ticket> {
    const res = await fetch('/api/tickets', {
      method: 'POST',
      headers: getAuthHeaders(userProfile),
      body: JSON.stringify(ticketData)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to create ticket');
    }

    const data = await res.json();
    return data.data;
  },

  async updateTicket(
    id: string,
    updates: {
      status?: string;
      priority?: string;
      assignedAgentId?: string | null;
      assignedAgentName?: string | null;
      assignedAgentEmail?: string | null;
      category?: string;
    },
    userProfile?: UserProfile | null
  ): Promise<Ticket> {
    const res = await fetch(`/api/tickets/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(userProfile),
      body: JSON.stringify(updates)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update ticket');
    }

    const data = await res.json();
    return data.data;
  },

  async deleteTicket(id: string, userProfile?: UserProfile | null): Promise<void> {
    const res = await fetch(`/api/tickets/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(userProfile)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to delete ticket');
    }
  },

  async sendMessage(
    ticketId: string,
    payload: {
      content: string;
      isInternal: boolean;
      attachmentUrls?: string[];
    },
    userProfile?: UserProfile | null
  ): Promise<TicketMessage> {
    const res = await fetch(`/api/tickets/${ticketId}/messages`, {
      method: 'POST',
      headers: getAuthHeaders(userProfile),
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to post message');
    }

    const data = await res.json();
    return data.data;
  },

  async uploadAttachment(
    file: File,
    userProfile?: UserProfile | null
  ): Promise<{
    fileId: string;
    fileName: string;
    size: number;
    mimeType: string;
    url: string;
  }> {
    const formData = new FormData();
    formData.append('file', file);

    const headers: Record<string, string> = {};
    if (userProfile) {
      headers['x-flowdesk-uid'] = userProfile.id;
      headers['x-flowdesk-role'] = userProfile.role;
      headers['x-flowdesk-email'] = userProfile.email;
    }

    const res = await fetch('/api/upload', {
      method: 'POST',
      headers,
      body: formData
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Upload failed');
    }

    const json = await res.json();
    return json.data;
  },

  async getAnalytics(userProfile?: UserProfile | null): Promise<AnalyticsData> {
    const res = await fetch('/api/analytics', {
      headers: getAuthHeaders(userProfile)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to fetch analytics');
    }

    const data = await res.json();
    return data.data;
  },

  subscribeToTickets(
    userProfile: UserProfile,
    onUpdate: (tickets: Ticket[]) => void,
    onError?: (err: Error) => void
  ) {
    try {
      const ticketsRef = collection(db, 'tickets');
      const q =
        userProfile.role === 'customer'
          ? query(ticketsRef, where('customerId', '==', userProfile.id), limit(50))
          : query(ticketsRef, orderBy('updatedAt', 'desc'), limit(50));

      return onSnapshot(
        q,
        (snapshot) => {
          const items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Ticket);
          if (items.length > 0) {
            onUpdate(items);
          }
        },
        (err) => {
          console.warn('Firestore onSnapshot fallback:', err.message);
          if (onError) onError(err);
        }
      );
    } catch (e: unknown) {
      console.warn('Firestore subscribe error:', e instanceof Error ? e.message : String(e));
      return () => {};
    }
  }
};

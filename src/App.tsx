import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { Header } from './components/Header';
import { TicketList } from './components/TicketList';
import { TicketDetail } from './components/TicketDetail';
import { CreateTicketModal } from './components/CreateTicketModal';
import { AuthModal } from './components/AuthModal';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { UserManagement } from './components/UserManagement';
import { SettingsCategories } from './components/SettingsCategories';
import { AgentPerformance } from './components/AgentPerformance';
import { TestRunner } from './components/TestRunner';
import { Ticket, TicketMessage, TicketHistoryItem, AnalyticsData, NotificationItem, TicketStatus } from './types';
import { AlertCircle, X } from 'lucide-react';
import { api } from './lib/api';

function FlowdeskDashboard() {
  const { userProfile, isAdmin, isAgent, isStaff } = useAuth();

  const [activeTab, setActiveTab] = useState<ActiveTab>('tickets');
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [selectedTicketMessages, setSelectedTicketMessages] = useState<TicketMessage[]>([]);
  const [selectedTicketHistory, setSelectedTicketHistory] = useState<TicketHistoryItem[]>([]);

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [isLoadingTickets, setIsLoadingTickets] = useState(false);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTickets, setTotalTickets] = useState(0);

  // Modals & Mobile Drawer
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isCreateTicketModalOpen, setIsCreateTicketModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);

  // Real-time Notifications
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'notif_1',
      recipientId: 'all',
      ticketId: 'flw-ticket-101',
      title: 'Urgent Ticket Assignment',
      message: 'FLW-1041 has been routed to Tier 2 Okta SSO queue.',
      read: false,
      createdAt: new Date().toISOString()
    },
    {
      id: 'notif_2',
      recipientId: 'all',
      ticketId: 'flw-ticket-102',
      title: 'New Customer Billing Inquiry',
      message: 'Elena Rostova submitted a high-priority seat renewal invoice question.',
      read: false,
      createdAt: new Date(Date.now() - 3600000).toISOString()
    }
  ]);

  // Fetch Tickets from API
  const loadTickets = useCallback(async () => {
    setIsLoadingTickets(true);
    try {
      const res = await api.getTickets(
        {
          status: statusFilter,
          priority: priorityFilter,
          category: categoryFilter,
          search: searchQuery,
          page,
          limit: 10
        },
        userProfile
      );

      setTickets(res.data || []);
      if (res.pagination) {
        setTotalPages(res.pagination.totalPages);
        setTotalTickets(res.pagination.total);
      }
    } catch (err) {
      console.error('Failed to load tickets:', err);
    } finally {
      setIsLoadingTickets(false);
    }
  }, [statusFilter, priorityFilter, categoryFilter, searchQuery, page, userProfile]);

  // Fetch Analytics from API
  const loadAnalytics = useCallback(async () => {
    if (!isStaff) return;
    setIsLoadingAnalytics(true);
    try {
      const data = await api.getAnalytics(userProfile);
      setAnalyticsData(data);
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setIsLoadingAnalytics(false);
    }
  }, [isStaff, userProfile]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    if (activeTab === 'analytics') {
      loadAnalytics();
    }
  }, [activeTab, loadAnalytics]);

  // Real-time Firestore Subscription
  useEffect(() => {
    if (!userProfile) return;

    const unsubscribe = api.subscribeToTickets(userProfile, (realtimeTickets) => {
      // Merge or update without jarring full refresh
      setTickets((prev) => {
        const map = new Map(prev.map((t) => [t.id, t]));
        realtimeTickets.forEach((rt) => map.set(rt.id, rt));
        return Array.from(map.values());
      });
    });

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [userProfile]);

  // Select Ticket and fetch conversation
  const handleSelectTicket = async (ticket: Ticket) => {
    setSelectedTicket(ticket);
    try {
      const full = await api.getTicket(ticket.id, userProfile);
      setSelectedTicket(full.ticket);
      setSelectedTicketMessages(full.messages);
      setSelectedTicketHistory(full.history);
    } catch (err) {
      console.error('Failed to fetch ticket messages:', err);
    }
  };

  const handleUpdateTicket = (updated: Ticket) => {
    setSelectedTicket(updated);
    setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));

    // Emit live notification
    setNotifications((prev) => [
      {
        id: `notif_${Date.now()}`,
        recipientId: 'all',
        ticketId: updated.id,
        title: `Ticket Status Updated`,
        message: `${updated.ticketNumber} transitioned to ${updated.status}`,
        read: false,
        createdAt: new Date().toISOString()
      },
      ...prev
    ]);
  };

  const handleNewMessage = (msg: TicketMessage, updatedStatus?: TicketStatus) => {
    setSelectedTicketMessages((prev) => [...prev, msg]);
    if (updatedStatus && selectedTicket) {
      const updated = { ...selectedTicket, status: updatedStatus, updatedAt: msg.createdAt };
      handleUpdateTicket(updated);
    }
  };

  const handleTicketCreated = (newTicket: Ticket) => {
    setTickets((prev) => [newTicket, ...prev]);
    setSelectedTicket(newTicket);
    setSelectedTicketMessages([]);
    setSelectedTicketHistory([]);
    setActiveTab('tickets');

    // Add notification
    setNotifications((prev) => [
      {
        id: `notif_${Date.now()}`,
        recipientId: 'all',
        ticketId: newTicket.id,
        title: 'New Support Ticket Created',
        message: `${newTicket.ticketNumber}: ${newTicket.subject}`,
        read: false,
        createdAt: new Date().toISOString()
      },
      ...prev
    ]);
  };

  const handleDeleteTicket = async (ticketId: string) => {
    setAppError(null);
    try {
      await api.deleteTicket(ticketId, userProfile);
      setTickets((prev) => prev.filter((t) => t.id !== ticketId));
      if (selectedTicket?.id === ticketId) {
        setSelectedTicket(null);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to delete ticket';
      setAppError(`Delete failed: ${message}`);
    }
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const selectTicketById = async (ticketId: string) => {
    const existing = tickets.find((t) => t.id === ticketId);
    if (existing) {
      handleSelectTicket(existing);
    } else {
      try {
        const full = await api.getTicket(ticketId, userProfile);
        handleSelectTicket(full.ticket);
      } catch (e) {
        console.warn('Could not locate ticket by ID:', ticketId);
      }
    }
    setActiveTab('tickets');
  };

  // Ticket counts for badges
  const ticketCounts = {
    total: tickets.length,
    open: tickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').length,
    assignedToMe: tickets.filter((t) => t.assignedAgentId === userProfile?.id).length
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex font-sans">
      {/* Dark Navy Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'tickets') {
            setSelectedTicket(null);
          }
        }}
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
        ticketCounts={ticketCounts}
      />

      {/* Main Content Area (Offset for sidebar on desktop) */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-72 transition-all duration-300">
        {/* Header Bar */}
        <Header
          onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
          onOpenCreateTicket={() => setIsCreateTicketModalOpen(true)}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          notifications={notifications}
          onMarkNotificationRead={markNotificationRead}
          onSelectTicketById={selectTicketById}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {appError && (
            <div className="mb-4 px-4 py-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{appError}</span>
              </div>
              <button
                type="button"
                onClick={() => setAppError(null)}
                className="text-rose-500 hover:text-rose-800 p-0.5"
                aria-label="Dismiss error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {activeTab === 'tickets' && (
            selectedTicket ? (
              <TicketDetail
                ticket={selectedTicket}
                messages={selectedTicketMessages}
                history={selectedTicketHistory}
                onBack={() => setSelectedTicket(null)}
                onUpdateTicket={handleUpdateTicket}
                onNewMessage={handleNewMessage}
              />
            ) : (
              <TicketList
                tickets={tickets}
                selectedTicketId={null}
                onSelectTicket={handleSelectTicket}
                onOpenCreateTicket={() => setIsCreateTicketModalOpen(true)}
                onDeleteTicket={handleDeleteTicket}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                priorityFilter={priorityFilter}
                setPriorityFilter={setPriorityFilter}
                categoryFilter={categoryFilter}
                setCategoryFilter={setCategoryFilter}
                page={page}
                setPage={setPage}
                totalPages={totalPages}
                totalTickets={totalTickets}
                isLoading={isLoadingTickets}
              />
            )
          )}

          {activeTab === 'analytics' && isStaff && (
            <AnalyticsDashboard
              analyticsData={analyticsData}
              tickets={tickets}
              isLoading={isLoadingAnalytics}
            />
          )}

          {activeTab === 'performance' && isAgent && (
            <AgentPerformance
              tickets={tickets}
              onSelectTicket={(t) => {
                setActiveTab('tickets');
                handleSelectTicket(t);
              }}
            />
          )}

          {activeTab === 'users' && isAdmin && <UserManagement />}

          {activeTab === 'settings' && isAdmin && <SettingsCategories />}

          {activeTab === 'tests' && <TestRunner />}
        </main>
      </div>

      {/* Modals */}
      <CreateTicketModal
        isOpen={isCreateTicketModalOpen}
        onClose={() => setIsCreateTicketModalOpen(false)}
        onTicketCreated={handleTicketCreated}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <FlowdeskDashboard />
    </AuthProvider>
  );
}

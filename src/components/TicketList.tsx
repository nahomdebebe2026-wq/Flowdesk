import React, { useState } from 'react';
import { Ticket } from '../types';
import { StatusBadge, PriorityBadge } from './Badges';
import {
  Filter,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Eye,
  PlusCircle,
  AlertCircle,
  Tag
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface TicketListProps {
  tickets: Ticket[];
  selectedTicketId: string | null;
  onSelectTicket: (ticket: Ticket) => void;
  onOpenCreateTicket: () => void;
  onDeleteTicket?: (ticketId: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
  priorityFilter: string;
  setPriorityFilter: (priority: string) => void;
  categoryFilter: string;
  setCategoryFilter: (category: string) => void;
  page: number;
  setPage: (page: number) => void;
  totalPages: number;
  totalTickets: number;
  isLoading: boolean;
}

export const TicketList: React.FC<TicketListProps> = ({
  tickets,
  selectedTicketId,
  onSelectTicket,
  onOpenCreateTicket,
  onDeleteTicket,
  statusFilter,
  setStatusFilter,
  priorityFilter,
  setPriorityFilter,
  categoryFilter,
  setCategoryFilter,
  page,
  setPage,
  totalPages,
  totalTickets,
  isLoading
}) => {
  const { isAdmin, isCustomer } = useAuth();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const statusTabs: { label: string; value: string }[] = [
    { label: 'All Tickets', value: 'all' },
    { label: 'Open', value: 'Open' },
    { label: 'In Progress', value: 'In Progress' },
    { label: 'Waiting on Customer', value: 'Waiting for Customer' },
    { label: 'Resolved', value: 'Resolved' },
    { label: 'Closed', value: 'Closed' }
  ];

  const formatRelativeTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
      if (diffSec < 60) return 'Just now';
      if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
      if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
      return `${Math.floor(diffSec / 86400)}d ago`;
    } catch {
      return 'Recently';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden flex flex-col">
      {/* Status Tabs Navigation */}
      <div className="border-b border-slate-200 px-4 sm:px-6 pt-3 flex items-center justify-between overflow-x-auto gap-2 bg-slate-50/50">
        <div className="flex items-center gap-1">
          {statusTabs.map((tab) => {
            const isActive = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={`px-3 py-2.5 text-xs font-semibold rounded-t-lg transition-colors border-b-2 whitespace-nowrap ${
                  isActive
                    ? 'border-indigo-600 text-indigo-700 bg-white font-bold'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="hidden md:flex items-center gap-2 pb-2">
          <span className="text-xs text-slate-500 font-medium">
            Showing <strong className="text-slate-800">{tickets.length}</strong> of {totalTickets}
          </span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs py-1.5 px-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-700 focus:outline-hidden focus:border-indigo-500 font-medium"
          >
            <option value="all">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs py-1.5 px-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-700 focus:outline-hidden focus:border-indigo-500 font-medium"
          >
            <option value="all">All Categories</option>
            <option value="Technical">Technical</option>
            <option value="Billing">Billing</option>
            <option value="Account">Account</option>
            <option value="Feature Request">Feature Request</option>
            <option value="General">General</option>
          </select>

          {(priorityFilter !== 'all' || categoryFilter !== 'all' || statusFilter !== 'all') && (
            <button
              onClick={() => {
                setPriorityFilter('all');
                setCategoryFilter('all');
                setStatusFilter('all');
                setPage(1);
              }}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold px-2 py-1"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Action Button */}
        <button
          onClick={onOpenCreateTicket}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-colors"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Create Ticket</span>
        </button>
      </div>

      {/* Tickets Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-600">
          <thead className="bg-slate-50/80 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Ticket</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Priority</th>
              <th className="py-3 px-4">Status</th>
              {!isCustomer && <th className="py-3 px-4">Assigned Agent</th>}
              <th className="py-3 px-4">Updated</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  <div className="inline-flex items-center gap-2 font-medium">
                    <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                    <span>Loading tickets...</span>
                  </div>
                </td>
              </tr>
            ) : tickets.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center">
                  <div className="max-w-sm mx-auto flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <p className="font-semibold text-slate-800 text-sm">No tickets found</p>
                    <p className="text-slate-500 text-xs mt-1 mb-4">
                      {isCustomer
                        ? "You haven't submitted any tickets matching these filters."
                        : 'No support requests match the selected status or priority.'}
                    </p>
                    <button
                      onClick={onOpenCreateTicket}
                      className="px-3.5 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700"
                    >
                      Submit New Ticket
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              tickets.map((ticket) => {
                const isSelected = selectedTicketId === ticket.id;
                return (
                  <tr
                    key={ticket.id}
                    onClick={() => onSelectTicket(ticket)}
                    className={`hover:bg-slate-50/80 cursor-pointer transition-colors ${
                      isSelected ? 'bg-indigo-50/60 font-medium' : ''
                    }`}
                  >
                    {/* Ticket Subject & ID */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col">
                        <span className="font-mono text-[11px] font-bold text-indigo-600 tracking-tight">
                          {ticket.ticketNumber}
                        </span>
                        <span className="font-semibold text-slate-900 text-xs line-clamp-1 hover:text-indigo-600">
                          {ticket.subject}
                        </span>
                        <span className="text-slate-400 text-[11px] line-clamp-1 mt-0.5">
                          {ticket.description}
                        </span>
                      </div>
                    </td>

                    {/* Customer */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 font-bold text-[10px] flex items-center justify-center uppercase">
                          {ticket.customerName ? ticket.customerName.charAt(0) : 'C'}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-medium text-slate-800 text-xs">{ticket.customerName}</span>
                          <span className="text-[10px] text-slate-400">{ticket.customerEmail}</span>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200/60">
                        <Tag className="w-2.5 h-2.5 text-slate-400" />
                        {ticket.category}
                      </span>
                    </td>

                    {/* Priority */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PriorityBadge priority={ticket.priority} />
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={ticket.status} />
                    </td>

                    {/* Assigned Agent */}
                    {!isCustomer && (
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {ticket.assignedAgentName ? (
                          <div className="flex items-center gap-1.5 text-xs text-slate-700">
                            <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-bold text-[9px] flex items-center justify-center">
                              {ticket.assignedAgentName.charAt(0)}
                            </div>
                            <span className="truncate max-w-[120px]">{ticket.assignedAgentName}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Unassigned</span>
                        )}
                      </td>
                    )}

                    {/* Updated */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-400 text-[11px]">
                      {formatRelativeTime(ticket.updatedAt)}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => onSelectTicket(ticket)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                          title="View details"
                          aria-label={`View ticket ${ticket.ticketNumber}`}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {isAdmin && onDeleteTicket && (
                          confirmDeleteId === ticket.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => {
                                  onDeleteTicket(ticket.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold transition-colors"
                              >
                                Delete
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-[11px] font-semibold transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteId(ticket.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                              title="Delete ticket"
                              aria-label={`Delete ticket ${ticket.ticketNumber}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="border-t border-slate-200 px-4 py-3 bg-slate-50/70 flex items-center justify-between text-xs text-slate-500">
        <div>
          Page <strong className="text-slate-800">{page}</strong> of <strong className="text-slate-800">{totalPages}</strong>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-600"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 font-medium">{page}</span>
          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-600"
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

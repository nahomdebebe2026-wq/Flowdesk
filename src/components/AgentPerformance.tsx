import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Ticket } from '../types';
import { CheckCircle2, Clock, Inbox, AlertCircle } from 'lucide-react';

interface AgentPerformanceProps {
  tickets: Ticket[];
  onSelectTicket: (ticket: Ticket) => void;
}

export const AgentPerformance: React.FC<AgentPerformanceProps> = ({ tickets, onSelectTicket }) => {
  const { userProfile } = useAuth();

  const myTickets = tickets.filter(
    (t) => t.assignedAgentId === userProfile?.id || (userProfile?.name && t.assignedAgentName === userProfile.name)
  );

  const myResolved = myTickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed');
  const myActive = myTickets.filter((t) => t.status !== 'Resolved' && t.status !== 'Closed');
  const myUrgent = myActive.filter((t) => t.priority === 'Urgent' || t.priority === 'High');
  const resolutionRate = myTickets.length > 0 ? Math.round((myResolved.length / myTickets.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl text-white shadow-md border border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-600/30 border border-indigo-400/40 text-indigo-300 font-extrabold text-2xl flex items-center justify-center shadow-lg">
              {userProfile?.name?.charAt(0) || 'A'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-tight">{userProfile?.name}</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase">
                  Support Specialist
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {userProfile?.department || 'Customer Support'} • {userProfile?.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <div className="px-3 py-2 rounded-xl bg-white/10 backdrop-blur-xs border border-white/15">
              <span className="text-[10px] text-slate-300 uppercase block font-semibold">Queue Status</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Active & Online
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Total Assigned</span>
            <Inbox className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{myTickets.length}</span>
            <span className="text-xs font-medium text-slate-500">tickets</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">All tickets in your queue</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Resolved By You</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{myResolved.length}</span>
            <span className="text-xs font-semibold text-emerald-600">{resolutionRate}% rate</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Resolved or closed tickets</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Active Queue</span>
            <Clock className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{myActive.length}</span>
            <span className="text-xs font-medium text-slate-500">In Progress</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Requires attention</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>High / Urgent Active</span>
            <AlertCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{myUrgent.length}</span>
            <span className="text-xs font-medium text-rose-600">Priority</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">High-priority open items</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">Tickets Assigned to Your Queue ({myTickets.length})</h3>
          <span className="text-xs text-slate-500">Click a ticket to reply or update resolution state</span>
        </div>

        <div className="divide-y divide-slate-100">
          {myTickets.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No tickets currently assigned to you. Pick up unassigned tickets from the Ticket Inbox.
            </div>
          ) : (
            myTickets.map((t) => (
              <div
                key={t.id}
                onClick={() => onSelectTicket(t)}
                className="p-4 hover:bg-slate-50 cursor-pointer transition-colors flex items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-600">{t.ticketNumber}</span>
                    <span className="font-bold text-slate-900 text-xs">{t.subject}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1 line-clamp-1">{t.description}</div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700">
                    {t.status}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(t.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

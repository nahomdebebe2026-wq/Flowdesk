import React from 'react';
import { TicketPriority, TicketStatus } from '../types';
import {
  Clock,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Flame,
  ArrowUp,
  Minus,
  ArrowDown
} from 'lucide-react';

export const StatusBadge: React.FC<{ status: TicketStatus; className?: string }> = ({ status, className = '' }) => {
  switch (status) {
    case 'Open':
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200/60 ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
          Open
        </span>
      );
    case 'In Progress':
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/60 ${className}`}>
          <Clock className="w-3 h-3 text-amber-500" />
          In Progress
        </span>
      );
    case 'Waiting for Customer':
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200/60 ${className}`}>
          <HelpCircle className="w-3 h-3 text-purple-500" />
          Waiting for Customer
        </span>
      );
    case 'Resolved':
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60 ${className}`}>
          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
          Resolved
        </span>
      );
    case 'Closed':
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 ${className}`}>
          <XCircle className="w-3 h-3 text-slate-400" />
          Closed
        </span>
      );
    default:
      return <span className={`px-2 py-0.5 text-xs rounded bg-slate-100 text-slate-700 ${className}`}>{status}</span>;
  }
};

export const PriorityBadge: React.FC<{ priority: TicketPriority; className?: string }> = ({ priority, className = '' }) => {
  switch (priority) {
    case 'Urgent':
      return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 ${className}`}>
          <Flame className="w-3 h-3 text-rose-500" />
          Urgent
        </span>
      );
    case 'High':
      return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-orange-50 text-orange-700 border border-orange-200 ${className}`}>
          <ArrowUp className="w-3 h-3 text-orange-500" />
          High
        </span>
      );
    case 'Medium':
      return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200 ${className}`}>
          <Minus className="w-3 h-3 text-sky-500" />
          Medium
        </span>
      );
    case 'Low':
      return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 ${className}`}>
          <ArrowDown className="w-3 h-3 text-slate-400" />
          Low
        </span>
      );
    default:
      return <span className={`px-2 py-0.5 text-xs rounded bg-slate-100 ${className}`}>{priority}</span>;
  }
};

import React, { useState, useRef } from 'react';
import {
  Ticket,
  TicketMessage,
  TicketHistoryItem,
  TicketStatus,
  TicketPriority
} from '../types';
import { StatusBadge, PriorityBadge } from './Badges';
import {
  ArrowLeft,
  Send,
  Lock,
  Paperclip,
  CheckCircle2,
  Clock,
  User,
  UserCheck,
  History,
  FileText,
  Download,
  MessageSquare,
  AlertCircle,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

interface TicketDetailProps {
  ticket: Ticket;
  messages: TicketMessage[];
  history: TicketHistoryItem[];
  onBack: () => void;
  onUpdateTicket: (updated: Ticket) => void;
  onNewMessage: (msg: TicketMessage, updatedStatus?: TicketStatus) => void;
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'An unexpected error occurred';
}

export const TicketDetail: React.FC<TicketDetailProps> = ({
  ticket,
  messages,
  history,
  onBack,
  onUpdateTicket,
  onNewMessage
}) => {
  const { userProfile, isStaff, isCustomer } = useAuth();

  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [attachments, setAttachments] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'conversation' | 'history'>('conversation');
  const [actionError, setActionError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const availableStatuses: TicketStatus[] = ['Open', 'In Progress', 'Waiting for Customer', 'Resolved', 'Closed'];
  const availablePriorities: TicketPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

  const handleStatusChange = async (newStatus: TicketStatus) => {
    setActionError(null);
    try {
      const updated = await api.updateTicket(ticket.id, { status: newStatus }, userProfile);
      onUpdateTicket(updated);
    } catch (err: unknown) {
      setActionError(`Failed to update status: ${getErrorMessage(err)}`);
    }
  };

  const handlePriorityChange = async (newPriority: TicketPriority) => {
    setActionError(null);
    try {
      const updated = await api.updateTicket(ticket.id, { priority: newPriority }, userProfile);
      onUpdateTicket(updated);
    } catch (err: unknown) {
      setActionError(`Failed to update priority: ${getErrorMessage(err)}`);
    }
  };

  const handleAssignToMe = async () => {
    if (!userProfile) return;
    setActionError(null);
    try {
      const updated = await api.updateTicket(ticket.id, {
        assignedAgentId: userProfile.id,
        assignedAgentName: userProfile.name,
        assignedAgentEmail: userProfile.email,
        status: ticket.status === 'Open' ? 'In Progress' : ticket.status
      }, userProfile);
      onUpdateTicket(updated);
    } catch (err: unknown) {
      setActionError(`Failed to assign ticket: ${getErrorMessage(err)}`);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setActionError('File size exceeds maximum allowed of 10MB.');
      return;
    }

    setActionError(null);
    setIsUploading(true);
    try {
      const result = await api.uploadAttachment(file, userProfile);
      setAttachments((prev) => [...prev, result.url]);
    } catch (err: unknown) {
      setActionError(`Upload failed: ${getErrorMessage(err)}`);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;

    setActionError(null);
    setIsSending(true);
    try {
      const msg = await api.sendMessage(
        ticket.id,
        {
          content: replyText.trim(),
          isInternal: isInternalNote,
          attachmentUrls: attachments
        },
        userProfile
      );

      let newStatus = ticket.status;
      if (isCustomer && ticket.status === 'Waiting for Customer') {
        newStatus = 'In Progress';
      } else if (isStaff && !isInternalNote && ticket.status === 'In Progress') {
        newStatus = 'Waiting for Customer';
      }

      onNewMessage(msg, newStatus);
      setReplyText('');
      setAttachments([]);
      setIsInternalNote(false);
    } catch (err: unknown) {
      setActionError(`Failed to send message: ${getErrorMessage(err)}`);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden flex flex-col">
      {actionError && (
        <div className="px-4 py-2.5 bg-rose-50 border-b border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-rose-500 hover:text-rose-800 p-0.5"
            aria-label="Dismiss error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 rounded-lg transition-colors flex items-center gap-1 text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to list</span>
          </button>
          <div className="h-4 w-px bg-slate-200" />
          <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200/60">
            {ticket.ticketNumber}
          </span>
          <StatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
        </div>

        {/* Staff Quick Action Bar */}
        {isStaff && (
          <div className="flex items-center gap-2">
            {!ticket.assignedAgentId && (
              <button
                onClick={handleAssignToMe}
                className="px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Assign to Me</span>
              </button>
            )}

            {ticket.status !== 'Resolved' && (
              <button
                onClick={() => handleStatusChange('Resolved')}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Resolve Ticket</span>
              </button>
            )}

            {ticket.status === 'Resolved' && (
              <button
                onClick={() => handleStatusChange('Closed')}
                className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
              >
                Close Ticket
              </button>
            )}
          </div>
        )}

        {isCustomer && ticket.status !== 'Closed' && (
          <button
            onClick={() => handleStatusChange('Closed')}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-colors"
          >
            Close My Ticket
          </button>
        )}
      </div>

      {/* Main Grid: Ticket Details, Thread & Sidebar Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Left 2 Cols: Subject, Initial Description, and Message Thread */}
        <div className="lg:col-span-2 flex flex-col min-h-[500px]">
          {/* Header Info */}
          <div className="p-6 border-b border-slate-100 bg-white">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight leading-snug">
              {ticket.subject}
            </h2>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-400" />
                Submitted by <strong className="text-slate-700">{ticket.customerName}</strong>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {new Date(ticket.createdAt).toLocaleString()}
              </span>
            </div>

            {/* Original Problem Description */}
            <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap font-sans">
              {ticket.description}
            </div>

            {ticket.attachmentUrls && ticket.attachmentUrls.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {ticket.attachmentUrls.map((url, i) => (
                  <a
                    key={i}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-indigo-600 hover:bg-indigo-50 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Attachment #{i + 1}</span>
                    <Download className="w-3 h-3 text-slate-400" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Sub-tabs: Conversation vs Audit History */}
          <div className="border-b border-slate-200 px-6 flex items-center gap-4 bg-slate-50/50">
            <button
              onClick={() => setActiveTab('conversation')}
              className={`py-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === 'conversation'
                  ? 'border-indigo-600 text-indigo-700 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Conversation ({messages.length})</span>
            </button>
            {isStaff && (
              <button
                onClick={() => setActiveTab('history')}
                className={`py-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
                  activeTab === 'history'
                    ? 'border-indigo-600 text-indigo-700 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <History className="w-4 h-4" />
                <span>Audit History ({history.length})</span>
              </button>
            )}
          </div>

          {/* Tab 1: Conversation Stream */}
          {activeTab === 'conversation' && (
            <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[480px]">
              {messages.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No replies yet. Use the response composer below to communicate with the customer.
                </div>
              ) : (
                messages.map((msg) => {
                  const isCustomerMsg = msg.senderRole === 'customer';
                  const isNote = msg.isInternal;

                  return (
                    <div
                      key={msg.id}
                      className={`p-4 rounded-xl border transition-all ${
                        isNote
                          ? 'bg-amber-50/80 border-amber-200 text-amber-900 shadow-xs'
                          : isCustomerMsg
                          ? 'bg-slate-50 border-slate-200 text-slate-800'
                          : 'bg-indigo-50/50 border-indigo-200/70 text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
                              isNote
                                ? 'bg-amber-500 text-white'
                                : isCustomerMsg
                                ? 'bg-slate-700 text-white'
                                : 'bg-indigo-600 text-white'
                            }`}
                          >
                            {msg.senderName.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-xs">{msg.senderName}</span>
                            <span className="text-[10px] text-slate-400 ml-1.5 capitalize">
                              ({msg.senderRole})
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {isNote && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200/80 text-amber-800 border border-amber-300">
                              <Lock className="w-2.5 h-2.5" />
                              Internal Agent Note
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400">
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs leading-relaxed whitespace-pre-wrap font-sans pl-8">
                        {msg.content}
                      </div>

                      {msg.attachmentUrls && msg.attachmentUrls.length > 0 && (
                        <div className="mt-3 pl-8 flex flex-wrap gap-2">
                          {msg.attachmentUrls.map((attUrl, idx) => (
                            <a
                              key={idx}
                              href={attUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-200 rounded text-[11px] font-medium text-indigo-600 hover:bg-indigo-50"
                            >
                              <Paperclip className="w-3 h-3" />
                              <span>Attachment {idx + 1}</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Tab 2: Audit History Trail */}
          {activeTab === 'history' && isStaff && (
            <div className="flex-1 p-6 space-y-3 overflow-y-auto max-h-[480px]">
              {history.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No state transitions recorded yet.
                </div>
              ) : (
                history.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 text-xs">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                    <div className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                      <div className="flex items-center justify-between text-slate-800 font-semibold">
                        <span>{item.action.replace('_', ' ').toUpperCase()}</span>
                        <span className="text-[10px] text-slate-400 font-normal">
                          {new Date(item.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-slate-600 text-xs mt-1">{item.details}</div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        By: <span className="font-medium text-slate-600">{item.actorName}</span> ({item.actorRole})
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Reply Composer Box */}
          <div className="p-4 border-t border-slate-200 bg-white">
            <form onSubmit={handleSendMessage}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700">Compose Response</span>
                {isStaff && (
                  <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer select-none text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                      className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                    />
                    <Lock className="w-3 h-3 text-amber-600" />
                    <span>Internal Note (Hidden from Customer)</span>
                  </label>
                )}
              </div>

              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={
                  isInternalNote
                    ? 'Write an internal note for other agents or administrators...'
                    : 'Type your message or solution for the customer...'
                }
                rows={3}
                className={`w-full p-3 text-xs border rounded-xl focus:outline-hidden transition-all ${
                  isInternalNote
                    ? 'bg-amber-50/50 border-amber-300 focus:border-amber-500 focus:ring-1 focus:ring-amber-500'
                    : 'bg-slate-50/50 border-slate-300 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500'
                }`}
              />

              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 my-2">
                  {attachments.map((att, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] bg-slate-100 text-slate-700 border border-slate-200"
                    >
                      <Paperclip className="w-3 h-3 text-slate-400" />
                      <span>Attachment #{i + 1}</span>
                      <button
                        type="button"
                        onClick={() => setAttachments(attachments.filter((_, idx) => idx !== i))}
                        className="text-slate-400 hover:text-rose-600 ml-1 font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileUpload}
                    className="hidden"
                    accept="image/*,application/pdf,text/plain"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>{isUploading ? 'Uploading...' : 'Attach File / PDF'}</span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSending || !replyText.trim()}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-xs transition-all ${
                    isInternalNote
                      ? 'bg-amber-600 hover:bg-amber-700 disabled:opacity-50'
                      : 'bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSending ? 'Sending...' : isInternalNote ? 'Post Internal Note' : 'Send Reply'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Col: Ticket Properties, SLA, and Assignment Controls */}
        <div className="p-6 bg-slate-50/50 flex flex-col space-y-6 text-xs">
          <div>
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-3">
              Ticket Properties
            </h4>

            <div className="space-y-4">
              {/* Status Selector */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Status</label>
                {isStaff ? (
                  <select
                    value={ticket.status}
                    onChange={(e) => handleStatusChange(e.target.value as TicketStatus)}
                    className="w-full py-2 px-3 bg-white border border-slate-300 rounded-lg font-semibold text-slate-800 focus:outline-hidden focus:border-indigo-500 text-xs"
                  >
                    {availableStatuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                ) : (
                  <StatusBadge status={ticket.status} />
                )}
              </div>

              {/* Priority Selector */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Priority</label>
                {isStaff ? (
                  <select
                    value={ticket.priority}
                    onChange={(e) => handlePriorityChange(e.target.value as TicketPriority)}
                    className="w-full py-2 px-3 bg-white border border-slate-300 rounded-lg font-semibold text-slate-800 focus:outline-hidden focus:border-indigo-500 text-xs"
                  >
                    {availablePriorities.map((pr) => (
                      <option key={pr} value={pr}>
                        {pr}
                      </option>
                    ))}
                  </select>
                ) : (
                  <PriorityBadge priority={ticket.priority} />
                )}
              </div>

              {/* Category */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Category</label>
                <div className="py-2 px-3 bg-white border border-slate-200 rounded-lg font-medium text-slate-800">
                  {ticket.category}
                </div>
              </div>
            </div>
          </div>

          {/* Assigned Agent */}
          <div className="pt-4 border-t border-slate-200">
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-2.5">
              Assignment
            </h4>
            {ticket.assignedAgentName ? (
              <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
                  {ticket.assignedAgentName.charAt(0)}
                </div>
                <div className="truncate">
                  <div className="font-bold text-slate-900 text-xs">{ticket.assignedAgentName}</div>
                  <div className="text-[10px] text-slate-400">{ticket.assignedAgentEmail}</div>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-amber-800 text-xs">
                Ticket currently unassigned
              </div>
            )}
          </div>

          {/* Customer Metadata */}
          <div className="pt-4 border-t border-slate-200">
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-2.5">
              Customer Information
            </h4>
            <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
              <div className="font-bold text-slate-900 text-xs">{ticket.customerName}</div>
              <div className="text-[11px] text-slate-500">{ticket.customerEmail}</div>
              <div className="text-[10px] text-slate-400 mt-1">ID: {ticket.customerId}</div>
            </div>
          </div>

          {/* Resolution SLA Metres */}
          <div className="pt-4 border-t border-slate-200">
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-2.5">
              SLA & Timestamps
            </h4>
            <div className="space-y-2 text-[11px] text-slate-600">
              <div className="flex justify-between">
                <span>Created:</span>
                <span className="font-semibold text-slate-800">
                  {new Date(ticket.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Last Updated:</span>
                <span className="font-semibold text-slate-800">
                  {new Date(ticket.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              {ticket.resolvedAt && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Resolved:</span>
                  <span>{new Date(ticket.resolvedAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

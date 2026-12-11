import React from 'react';
import {
  LifeBuoy,
  Inbox,
  BarChart3,
  Users,
  Settings,
  ShieldCheck,
  Award,
  Zap,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type ActiveTab = 'tickets' | 'analytics' | 'users' | 'settings' | 'performance' | 'tests';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  isOpen: boolean;
  onClose: () => void;
  ticketCounts?: {
    total: number;
    open: number;
    assignedToMe: number;
  };
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isOpen,
  onClose,
  ticketCounts = { total: 6, open: 3, assignedToMe: 2 }
}) => {
  const { userProfile, switchDemoPersona, isAdmin, isAgent, isCustomer, isStaff } = useAuth();

  const navItems = [
    {
      id: 'tickets' as ActiveTab,
      label: isCustomer ? 'My Tickets' : 'Ticket Inbox',
      icon: Inbox,
      badge: isCustomer ? undefined : ticketCounts.open,
      visible: true
    },
    {
      id: 'analytics' as ActiveTab,
      label: 'Analytics & Insights',
      icon: BarChart3,
      visible: isStaff
    },
    {
      id: 'performance' as ActiveTab,
      label: 'Agent Scorecard',
      icon: Award,
      visible: isAgent
    },
    {
      id: 'users' as ActiveTab,
      label: 'User Management',
      icon: Users,
      badge: isAdmin ? 'Admin' : undefined,
      visible: isAdmin
    },
    {
      id: 'settings' as ActiveTab,
      label: 'Categories & SLA',
      icon: Settings,
      visible: isAdmin
    },
    {
      id: 'tests' as ActiveTab,
      label: 'System QA Tests',
      icon: ShieldCheck,
      badge: '6 Suites',
      visible: true
    }
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800/80 bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white font-bold">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-white flex items-center gap-1.5">
                FLOWDESK
                <span className="text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                  PRO
                </span>
              </span>
              <p className="text-[11px] text-slate-400 font-medium">Enterprise Helpdesk</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 mx-3 my-3 rounded-xl bg-slate-800/60 border border-slate-700/60 text-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Active Role</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                isAdmin
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : isAgent
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              {userProfile?.role}
            </span>
          </div>
          <div className="font-semibold text-slate-200 truncate">{userProfile?.name}</div>
          <div className="text-[11px] text-slate-400 truncate">{userProfile?.email}</div>
          {userProfile?.department && (
            <div className="text-[10px] text-slate-500 mt-1 truncate">Dept: {userProfile.department}</div>
          )}
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          <div className="px-3 py-1.5 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            Workspace
          </div>
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : typeof item.badge === 'number'
                          ? 'bg-indigo-500/20 text-indigo-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-1.5 mb-2.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Role Switcher
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={() => switchDemoPersona('admin')}
              className={`px-2 py-1.5 rounded text-xs font-semibold flex flex-col items-center justify-center transition-all ${
                isAdmin
                  ? 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-400/50'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/50'
              }`}
            >
              <span>Admin</span>
              <span className="text-[9px] opacity-70">Operations</span>
            </button>
            <button
              onClick={() => switchDemoPersona('agent')}
              className={`px-2 py-1.5 rounded text-xs font-semibold flex flex-col items-center justify-center transition-all ${
                isAgent
                  ? 'bg-amber-600 text-white shadow-sm ring-2 ring-amber-400/50'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/50'
              }`}
            >
              <span>Agent</span>
              <span className="text-[9px] opacity-70">Sarah Chen</span>
            </button>
            <button
              onClick={() => switchDemoPersona('customer')}
              className={`px-2 py-1.5 rounded text-xs font-semibold flex flex-col items-center justify-center transition-all ${
                isCustomer
                  ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-400/50'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/50'
              }`}
            >
              <span>Customer</span>
              <span className="text-[9px] opacity-70">Marcus</span>
            </button>
          </div>
          <p className="text-[10px] text-slate-500 mt-2 leading-tight">
            Switch between Administrator, Support Agent, and Customer workspaces.
          </p>
        </div>
      </aside>
    </>
  );
};

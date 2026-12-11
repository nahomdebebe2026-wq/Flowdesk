import React, { useState } from 'react';
import { UserProfile, UserRole } from '../types';
import { Plus, Search } from 'lucide-react';

export const UserManagement: React.FC = () => {

  const [users, setUsers] = useState<UserProfile[]>([
    {
      id: 'usr_admin_eagle',
      email: 'eaglemind2026@gmail.com',
      name: 'Administrator (Eaglemind)',
      role: 'admin',
      department: 'Platform Operations',
      createdAt: '2026-01-15T09:00:00.000Z'
    },
    {
      id: 'agent_sarah_1',
      email: 'sarah.chen@flowdesk.io',
      name: 'Sarah Chen',
      role: 'agent',
      department: 'Technical Support Tier 2',
      createdAt: '2026-02-10T11:30:00.000Z'
    },
    {
      id: 'agent_david_2',
      email: 'david.miller@flowdesk.io',
      name: 'David Miller',
      role: 'agent',
      department: 'Billing & Account Services',
      createdAt: '2026-02-14T15:00:00.000Z'
    },
    {
      id: 'cust_enterprise_1',
      email: 'm.vance@acmecorp.com',
      name: 'Marcus Vance',
      role: 'customer',
      department: 'Acme Corp Infrastructure',
      createdAt: '2026-03-01T14:20:00.000Z'
    },
    {
      id: 'cust_fin_2',
      email: 'elena@novatech.co',
      name: 'Elena Rostova',
      role: 'customer',
      department: 'NovaTech Financial',
      createdAt: '2026-03-05T10:15:00.000Z'
    }
  ]);

  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentEmail, setNewAgentEmail] = useState('');
  const [newAgentDept, setNewAgentDept] = useState('Technical Support');

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.department && u.department.toLowerCase().includes(search.toLowerCase()))
  );

  const handleAddAgent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgentName.trim() || !newAgentEmail.trim()) return;

    const newAgent: UserProfile = {
      id: `agent_${Date.now()}`,
      name: newAgentName.trim(),
      email: newAgentEmail.trim(),
      role: 'agent',
      department: newAgentDept,
      createdAt: new Date().toISOString()
    };

    setUsers([newAgent, ...users]);
    setNewAgentName('');
    setNewAgentEmail('');
    setShowAddModal(false);
  };

  const handleRoleChange = (userId: string, newRole: UserRole) => {
    setUsers(users.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
      {/* Header and Add Agent Button */}
      <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
        <div>
          <h2 className="font-bold text-slate-900 text-base">User Directory & Staff Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure system permissions, invite support agents, and audit member access.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users..."
              className="pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-hidden focus:border-indigo-500"
            />
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Support Agent</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-600">
          <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
            <tr>
              <th className="py-3 px-5">User</th>
              <th className="py-3 px-5">Email Address</th>
              <th className="py-3 px-5">Department</th>
              <th className="py-3 px-5">Access Role</th>
              <th className="py-3 px-5">Registered</th>
              <th className="py-3 px-5 text-right">Role Control</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                <td className="py-3.5 px-5 whitespace-nowrap">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center">
                      {u.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 text-xs">{u.name}</div>
                      <div className="text-[10px] text-slate-400">ID: {u.id}</div>
                    </div>
                  </div>
                </td>

                <td className="py-3.5 px-5 whitespace-nowrap text-slate-700 font-medium">
                  {u.email}
                </td>

                <td className="py-3.5 px-5 whitespace-nowrap text-slate-600">
                  {u.department || '—'}
                </td>

                <td className="py-3.5 px-5 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${
                      u.role === 'admin'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : u.role === 'agent'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {u.role}
                  </span>
                </td>

                <td className="py-3.5 px-5 whitespace-nowrap text-slate-400 text-[11px]">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>

                <td className="py-3.5 px-5 whitespace-nowrap text-right">
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                    disabled={u.email === 'eaglemind2026@gmail.com'}
                    className="py-1 px-2 border border-slate-200 rounded text-xs text-slate-700 bg-white hover:bg-slate-50 focus:outline-hidden disabled:opacity-50"
                  >
                    <option value="customer">Customer</option>
                    <option value="agent">Support Agent</option>
                    <option value="admin">Administrator</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Agent Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6">
            <h3 className="font-bold text-slate-900 text-base mb-1">Add Support Agent</h3>
            <p className="text-xs text-slate-500 mb-4">Grant helpdesk agent privileges to an employee.</p>

            <form onSubmit={handleAddAgent} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newAgentName}
                  onChange={(e) => setNewAgentName(e.target.value)}
                  placeholder="e.g. Jordan Lee"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Company Email</label>
                <input
                  type="email"
                  required
                  value={newAgentEmail}
                  onChange={(e) => setNewAgentEmail(e.target.value)}
                  placeholder="jordan.lee@flowdesk.io"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Department</label>
                <select
                  value={newAgentDept}
                  onChange={(e) => setNewAgentDept(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:border-indigo-500 bg-white"
                >
                  <option value="Tier 1 Helpdesk">Tier 1 Helpdesk</option>
                  <option value="Technical Support">Technical Support</option>
                  <option value="Billing & Invoicing">Billing & Invoicing</option>
                  <option value="Escalations / VIP">Escalations / VIP</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold"
                >
                  Save Agent
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

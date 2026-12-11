import React, { useState, useRef, useEffect } from 'react';
import { CategoryItem } from '../types';
import { Tag, Clock, Plus, Trash2, CheckCircle2, Settings } from 'lucide-react';

export const SettingsCategories: React.FC = () => {
  const [categories, setCategories] = useState<CategoryItem[]>([
    { id: 'cat_1', name: 'Technical', description: 'Bugs, platform errors, and API integration questions', slaHours: 4, color: '#6366f1' },
    { id: 'cat_2', name: 'Billing', description: 'Invoices, seat renewals, receipts, and refund requests', slaHours: 8, color: '#3b82f6' },
    { id: 'cat_3', name: 'Account', description: 'SSO configuration, user logins, and organization security', slaHours: 6, color: '#0ea5e9' },
    { id: 'cat_4', name: 'Feature Request', description: 'Product suggestions, feature enhancements, and roadmaps', slaHours: 48, color: '#10b981' },
    { id: 'cat_5', name: 'General', description: 'General support inquiries and customer onboarding', slaHours: 24, color: '#8b5cf6' }
  ]);

  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatSla, setNewCatSla] = useState(12);
  const [savedMsg, setSavedMsg] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const newCat: CategoryItem = {
      id: `cat_${Date.now()}`,
      name: newCatName.trim(),
      description: newCatDesc.trim() || 'Custom department category',
      slaHours: Number(newCatSla),
      color: '#6366f1'
    };

    setCategories([...categories, newCat]);
    setNewCatName('');
    setNewCatDesc('');
    setNewCatSla(12);
    setSavedMsg(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setSavedMsg(false), 2000);
  };

  const handleDeleteCategory = (id: string) => {
    setCategories(categories.filter((c) => c.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Category & SLA Rules */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-900 text-base">Categories & SLA Targets</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Define ticket routing categories and maximum allowed resolution times (SLA).
            </p>
          </div>
          {savedMsg && (
            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Changes saved
            </span>
          )}
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-xs text-slate-800">
                      <Tag className="w-3.5 h-3.5 text-indigo-500" />
                      {cat.name}
                    </span>
                    <button
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="text-slate-400 hover:text-rose-500 p-1"
                      aria-label={`Delete ${cat.name} category`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed mb-3">
                    {cat.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> SLA Limit:
                  </span>
                  <span className="font-bold text-slate-800">{cat.slaHours} Hours</span>
                </div>
              </div>
            ))}
          </div>

          {/* New Category Form */}
          <div className="mt-8 pt-6 border-t border-slate-200">
            <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-3">
              Add New Category
            </h3>
            <form onSubmit={handleAddCategory} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category Name"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-hidden focus:border-indigo-500"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="text"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="Description for routing"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-hidden focus:border-indigo-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={168}
                  value={newCatSla}
                  onChange={(e) => setNewCatSla(Number(e.target.value))}
                  placeholder="SLA (hours)"
                  className="w-24 px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-hidden focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Global Application Settings */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
        <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-2">
          <Settings className="w-4 h-4 text-slate-500" />
          <span>Platform Routing & Notification Rules</span>
        </h3>

        <div className="space-y-4 text-xs">
          <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl">
            <div>
              <div className="font-semibold text-slate-800">Auto-Assign Urgent Tickets</div>
              <div className="text-slate-500 text-[11px]">
                Immediately assign urgent tickets to online Tier 2 support agents
              </div>
            </div>
            <input type="checkbox" defaultChecked className="rounded text-indigo-600 w-4 h-4" />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl">
            <div>
              <div className="font-semibold text-slate-800">Customer Email Notifications</div>
              <div className="text-slate-500 text-[11px]">
                Send outbound notifications when agents post public ticket replies
              </div>
            </div>
            <input type="checkbox" defaultChecked className="rounded text-indigo-600 w-4 h-4" />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl">
            <div>
              <div className="font-semibold text-slate-800">Enforce Immutable Audit Trail</div>
              <div className="text-slate-500 text-[11px]">
                Log all ticket status changes and agent reassignment events permanently
              </div>
            </div>
            <input type="checkbox" defaultChecked disabled className="rounded text-indigo-600 w-4 h-4" />
          </div>
        </div>
      </div>
    </div>
  );
};

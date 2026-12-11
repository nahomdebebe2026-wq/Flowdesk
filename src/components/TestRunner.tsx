import React, { useState } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, Play, RotateCcw, Activity } from 'lucide-react';
import { getAuthHeaders } from '../lib/api';
import { UserProfile } from '../types';

interface TestCase {
  id: string;
  suite: string;
  name: string;
  description: string;
  status: 'idle' | 'running' | 'passed' | 'failed';
  durationMs?: number;
  assertionLog?: string[];
  error?: string;
}

const TEST_ADMIN: UserProfile = {
  id: 'qa_admin',
  email: 'qa-admin@flowdesk.io',
  name: 'QA Admin',
  role: 'admin',
  createdAt: new Date().toISOString()
};

const TEST_AGENT: UserProfile = {
  id: 'agent_sarah_1',
  email: 'sarah.chen@flowdesk.io',
  name: 'Sarah Chen',
  role: 'agent',
  createdAt: new Date().toISOString()
};

const TEST_CUSTOMER: UserProfile = {
  id: 'cust_enterprise_1',
  email: 'm.vance@acmecorp.com',
  name: 'Marcus Vance',
  role: 'customer',
  createdAt: new Date().toISOString()
};

const INITIAL_SUITES: TestCase[] = [
  {
    id: 'tc-1',
    suite: 'Health & Schema',
    name: 'TC-01: API Health & Ticket Listing Schema',
    description: 'Verifies /api/health responsiveness and validates ticket list response structure.',
    status: 'idle'
  },
  {
    id: 'tc-2',
    suite: 'Ticket Creation',
    name: 'TC-02: Ticket Submission & Admin Cleanup',
    description: 'Creates a ticket via POST /api/tickets, verifies FLW-XXXX ID & Open status, then deletes it.',
    status: 'idle'
  },
  {
    id: 'tc-3',
    suite: 'Lifecycle & Audit',
    name: 'TC-03: Agent Assignment & Status Transitions',
    description: 'Tests Open -> In Progress -> Resolved transitions, resolvedAt timestamp, and audit history.',
    status: 'idle'
  },
  {
    id: 'tc-4',
    suite: 'RBAC & Privacy',
    name: 'TC-04: Role Authorization & Internal Note Privacy',
    description: 'Verifies customers receive 403 on ticket delete and internal notes, and cannot read internal notes.',
    status: 'idle'
  },
  {
    id: 'tc-5',
    suite: 'Input Validation',
    name: 'TC-05: Payload Boundary & Validation Guard',
    description: 'Verifies POST /api/tickets rejects empty subjects, short descriptions, and invalid priorities (400).',
    status: 'idle'
  },
  {
    id: 'tc-6',
    suite: 'Analytics',
    name: 'TC-06: Live Analytics Aggregation Consistency',
    description: 'Fetches GET /api/analytics and checks that open + resolved totals and category sums match.',
    status: 'idle'
  }
];

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

export const TestRunner: React.FC = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [testCases, setTestCases] = useState<TestCase[]>(INITIAL_SUITES);

  const executeSuite = async (index: number): Promise<string[]> => {
    const logs: string[] = [];

    if (index === 0) {
      const healthRes = await fetch('/api/health');
      assert(healthRes.ok, `GET /api/health returned ${healthRes.status}`);
      const healthJson = await healthRes.json();
      assert(healthJson.status === 'ok', 'Health check status must be "ok"');
      logs.push(`GET /api/health -> 200 OK (uptime: ${healthJson.metrics?.uptimeSeconds ?? 0}s)`);

      const listRes = await fetch('/api/tickets?limit=5', { headers: getAuthHeaders(TEST_ADMIN) });
      assert(listRes.ok, `GET /api/tickets returned ${listRes.status}`);
      const listJson = await listRes.json();
      assert(Array.isArray(listJson.data), 'Ticket list payload must be an array');
      assert(typeof listJson.pagination?.total === 'number', 'Pagination metadata must include total');
      logs.push(`GET /api/tickets -> 200 OK (${listJson.pagination.total} total tickets verified)`);
    } else if (index === 1) {
      const createRes = await fetch('/api/tickets', {
        method: 'POST',
        headers: getAuthHeaders(TEST_CUSTOMER),
        body: JSON.stringify({
          subject: 'QA Verification Ticket Lifecycle Test',
          description: 'Automated check verifying sequential ticket ID generation and initial Open status.',
          category: 'Technical',
          priority: 'Medium'
        })
      });
      assert(createRes.status === 201, `POST /api/tickets returned ${createRes.status}, expected 201`);
      const createdJson = await createRes.json();
      const ticket = createdJson.data;
      assert(/^FLW-\d+$/.test(ticket.ticketNumber), `Unexpected ticketNumber: ${ticket.ticketNumber}`);
      assert(ticket.status === 'Open', `Initial status was "${ticket.status}", expected "Open"`);
      logs.push(`POST /api/tickets -> 201 Created (${ticket.ticketNumber}, status="Open")`);

      const delRes = await fetch(`/api/tickets/${ticket.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(TEST_ADMIN)
      });
      assert(delRes.ok, `Cleanup DELETE failed with ${delRes.status}`);
      logs.push(`DELETE /api/tickets/${ticket.id} -> 200 OK (cleanup completed)`);
    } else if (index === 2) {
      const createRes = await fetch('/api/tickets', {
        method: 'POST',
        headers: getAuthHeaders(TEST_CUSTOMER),
        body: JSON.stringify({
          subject: 'QA Lifecycle Transition Check',
          description: 'Verifies assignment and state transitions from Open to In Progress to Resolved.',
          category: 'Technical',
          priority: 'High'
        })
      });
      assert(createRes.status === 201, 'Setup ticket creation failed');
      const { data: ticket } = await createRes.json();

      try {
        const assignRes = await fetch(`/api/tickets/${ticket.id}`, {
          method: 'PATCH',
          headers: getAuthHeaders(TEST_AGENT),
          body: JSON.stringify({
            assignedAgentId: TEST_AGENT.id,
            assignedAgentName: TEST_AGENT.name,
            assignedAgentEmail: TEST_AGENT.email,
            status: 'In Progress'
          })
        });
        assert(assignRes.ok, `Assign PATCH returned ${assignRes.status}`);
        logs.push(`PATCH assignment -> 200 OK (agent="${TEST_AGENT.name}", status="In Progress")`);

        const resolveRes = await fetch(`/api/tickets/${ticket.id}`, {
          method: 'PATCH',
          headers: getAuthHeaders(TEST_AGENT),
          body: JSON.stringify({ status: 'Resolved' })
        });
        assert(resolveRes.ok, `Resolve PATCH returned ${resolveRes.status}`);
        const { data: resolvedTicket } = await resolveRes.json();
        assert(Boolean(resolvedTicket.resolvedAt), 'resolvedAt timestamp was not populated');
        logs.push(`PATCH status="Resolved" -> 200 OK (resolvedAt populated)`);

        const detailRes = await fetch(`/api/tickets/${ticket.id}`, {
          headers: getAuthHeaders(TEST_AGENT)
        });
        assert(detailRes.ok, 'Failed to fetch ticket audit history');
        const detailJson = await detailRes.json();
        assert(detailJson.data.history.length >= 3, 'Expected at least 3 audit trail entries');
        logs.push(`Audit history verified (${detailJson.data.history.length} immutable events recorded)`);
      } finally {
        await fetch(`/api/tickets/${ticket.id}`, {
          method: 'DELETE',
          headers: getAuthHeaders(TEST_ADMIN)
        });
      }
    } else if (index === 3) {
      const deleteRes = await fetch('/api/tickets/flw-ticket-101', {
        method: 'DELETE',
        headers: getAuthHeaders(TEST_CUSTOMER)
      });
      assert(deleteRes.status === 403, `Customer DELETE returned ${deleteRes.status}, expected 403`);
      logs.push('Customer DELETE /api/tickets/flw-ticket-101 -> 403 Forbidden');

      const internalRes = await fetch('/api/tickets/flw-ticket-101/messages', {
        method: 'POST',
        headers: getAuthHeaders(TEST_CUSTOMER),
        body: JSON.stringify({ content: 'Unauthorized internal note test', isInternal: true })
      });
      assert(internalRes.status === 403, `Customer internal note returned ${internalRes.status}, expected 403`);
      logs.push('Customer internal note POST -> 403 Forbidden');

      const getRes = await fetch('/api/tickets/flw-ticket-101', {
        headers: getAuthHeaders(TEST_CUSTOMER)
      });
      assert(getRes.ok, `Customer GET ticket returned ${getRes.status}`);
      const getJson = await getRes.json();
      const leakedInternal = getJson.data.messages.some((m: { isInternal: boolean }) => m.isInternal);
      assert(!leakedInternal, 'Internal notes were exposed to customer');
      logs.push('Customer GET ticket -> internal notes stripped from response');
    } else if (index === 4) {
      const emptySubjectRes = await fetch('/api/tickets', {
        method: 'POST',
        headers: getAuthHeaders(TEST_CUSTOMER),
        body: JSON.stringify({ subject: '', description: 'Valid description text', category: 'General', priority: 'Low' })
      });
      assert(emptySubjectRes.status === 400, `Empty subject returned ${emptySubjectRes.status}, expected 400`);
      logs.push('Empty subject payload -> 400 Bad Request');

      const shortDescRes = await fetch('/api/tickets', {
        method: 'POST',
        headers: getAuthHeaders(TEST_CUSTOMER),
        body: JSON.stringify({ subject: 'Valid Subject', description: 'abc', category: 'General', priority: 'Low' })
      });
      assert(shortDescRes.status === 400, `Short description returned ${shortDescRes.status}, expected 400`);
      logs.push('Description < 5 chars -> 400 Bad Request');

      const badPriorityRes = await fetch('/api/tickets', {
        method: 'POST',
        headers: getAuthHeaders(TEST_CUSTOMER),
        body: JSON.stringify({
          subject: 'Valid Subject',
          description: 'Valid description text',
          category: 'General',
          priority: 'CriticalUltra'
        })
      });
      assert(badPriorityRes.status === 400, `Invalid priority returned ${badPriorityRes.status}, expected 400`);
      logs.push('Invalid priority enum -> 400 Bad Request');
    } else if (index === 5) {
      const res = await fetch('/api/analytics', { headers: getAuthHeaders(TEST_ADMIN) });
      assert(res.ok, `GET /api/analytics returned ${res.status}`);
      const json = await res.json();
      const { summary, categoryBreakdown } = json.data;
      assert(
        summary.openTickets + summary.resolvedTickets === summary.totalTickets,
        'openTickets + resolvedTickets does not equal totalTickets'
      );
      const categorySum = categoryBreakdown.reduce((acc: number, c: { count: number }) => acc + c.count, 0);
      assert(categorySum === summary.totalTickets, 'Category breakdown counts do not sum to totalTickets');
      logs.push(`GET /api/analytics -> 200 OK (total=${summary.totalTickets}, SLA=${summary.slaComplianceRate}%)`);
      logs.push(`Verified open (${summary.openTickets}) + resolved (${summary.resolvedTickets}) = ${summary.totalTickets}`);
    }

    return logs;
  };

  const runAllTests = async () => {
    setIsRunning(true);
    const updated: TestCase[] = testCases.map((tc) => ({
      ...tc,
      status: 'idle',
      durationMs: undefined,
      assertionLog: undefined,
      error: undefined
    }));
    setTestCases(updated);

    for (let i = 0; i < updated.length; i++) {
      updated[i] = { ...updated[i], status: 'running' };
      setTestCases([...updated]);

      const startTime = performance.now();
      try {
        const logs = await executeSuite(i);
        const elapsed = Math.round(performance.now() - startTime);
        updated[i] = {
          ...updated[i],
          status: 'passed',
          durationMs: elapsed,
          assertionLog: logs
        };
      } catch (err: unknown) {
        const elapsed = Math.round(performance.now() - startTime);
        updated[i] = {
          ...updated[i],
          status: 'failed',
          durationMs: elapsed,
          error: err instanceof Error ? err.message : 'Test assertion failed'
        };
      }

      setTestCases([...updated]);
    }

    setIsRunning(false);
  };

  const resetTests = () => {
    setTestCases(INITIAL_SUITES.map((tc) => ({ ...tc })));
  };

  const passedCount = testCases.filter((tc) => tc.status === 'passed').length;
  const failedCount = testCases.filter((tc) => tc.status === 'failed').length;

  return (
    <div className="space-y-6">
      <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            Flowdesk API & RBAC Verification Suite
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Executes live checks against backend ticket lifecycle, RBAC rules, input validation, and analytics endpoints.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={resetTests}
            disabled={isRunning}
            className="px-3 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            onClick={runAllTests}
            disabled={isRunning}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-xs transition-colors disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{isRunning ? 'Running Suites...' : 'Run All 6 Suites'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block">Total Test Suites</span>
            <span className="text-2xl font-extrabold text-slate-900">{testCases.length}</span>
          </div>
          <ShieldCheck className="w-8 h-8 text-indigo-500" />
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block">Passed Suites</span>
            <span className="text-2xl font-extrabold text-emerald-600">
              {passedCount} / {testCases.length}
            </span>
          </div>
          <CheckCircle2 className="w-8 h-8 text-emerald-500" />
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold block">Failed Suites</span>
            <span className={`text-2xl font-extrabold ${failedCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {failedCount}
            </span>
          </div>
          <Activity className="w-8 h-8 text-indigo-500" />
        </div>
      </div>

      <div className="space-y-3">
        {testCases.map((tc) => {
          const isPassed = tc.status === 'passed';
          const isFailed = tc.status === 'failed';
          const isTesting = tc.status === 'running';

          return (
            <div
              key={tc.id}
              className={`p-4 rounded-xl border transition-all ${
                isPassed
                  ? 'bg-white border-emerald-200/80 shadow-xs'
                  : isFailed
                  ? 'bg-rose-50/40 border-rose-300'
                  : isTesting
                  ? 'bg-indigo-50/50 border-indigo-300'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {isPassed && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                    {isFailed && <XCircle className="w-5 h-5 text-rose-500 shrink-0" />}
                    {isTesting && (
                      <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                    )}
                    {tc.status === 'idle' && (
                      <div className="w-5 h-5 rounded-full border border-slate-300 shrink-0" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">{tc.name}</span>
                      <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                        {tc.suite}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{tc.description}</p>
                  </div>
                </div>

                {tc.durationMs !== undefined && (
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    {tc.durationMs}ms
                  </span>
                )}
              </div>

              {tc.error && (
                <div className="mt-3 pl-8">
                  <div className="p-3 bg-rose-950 text-rose-300 font-mono text-[11px] rounded-lg">
                    FAIL: {tc.error}
                  </div>
                </div>
              )}

              {tc.assertionLog && tc.assertionLog.length > 0 && (
                <div className="mt-3 pl-8">
                  <div className="p-3 bg-slate-900 text-emerald-400 font-mono text-[11px] rounded-lg space-y-1">
                    {tc.assertionLog.map((log, lIdx) => (
                      <div key={lIdx} className="leading-tight">
                        {log}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

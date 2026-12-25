import React, { useCallback, useEffect, useState } from 'react';
import { syncService } from '../../services/syncService';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [users, setUsers] = useState([]);

  const load = useCallback(async () => {
    const [logsRes, usersRes] = await Promise.all([
      syncService.getActivityLogs({ limit: 50 }),
      syncService.listUsers({ limit: 50 }),
    ]);
    setLogs(logsRes?.items || []);
    setUsers(usersRes?.items || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleUserStatus = async (user) => {
    const nextStatus = user.accountStatus === 'suspended' ? 'active' : 'suspended';
    await syncService.updateUserStatus(user.id, nextStatus);
    load();
  };

  return (
    <div className="space-y-8">
      <ModuleContextBanner
        photoKey="policeUnit"
        badge="Security & Accountability"
        title="Immutable Operational Audit Trail Across Every Action"
        purpose="Review every login, responder verification, atomic assignment, backup escalation, and emergency status change recorded securely with actor identity and timestamp."
        tamilSummary="இது எதற்கு: கணினி மற்றும் மீட்புப் பணிகளில் நடந்த ஒவ்வொரு முக்கிய மாற்றத்தையும் காலவரிசைப்படி சரிபார்க்க."
      />
      <div>
        <h1 className="text-2xl font-extrabold text-sb-navy">User Management & Activity Logs</h1>
        <p className="text-sm text-sb-muted">
          Manage account status and inspect audited security and administrative events.
        </p>
      </div>

      {/* User Management */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <h2 className="text-base font-bold text-sb-navy">Registered Users ({users.length})</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-sb-muted">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-3 font-semibold text-sb-navy">{u.name}</td>
                  <td className="py-2.5 pr-3">{u.email}</td>
                  <td className="py-2.5 pr-3 uppercase font-bold text-sb-blue">{u.role}</td>
                  <td className="py-2.5 pr-3 capitalize">{u.accountStatus}</td>
                  <td className="py-2.5">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => toggleUserStatus(u)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          u.accountStatus === 'suspended'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {u.accountStatus === 'suspended' ? 'Reactivate' : 'Suspend'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Activity Logs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <h2 className="text-base font-bold text-sb-navy">System Audit Logs</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-sb-muted">
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Entity</th>
                <th className="py-2">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className="py-2 pr-3 font-bold text-sb-navy">{log.action}</td>
                  <td className="py-2 pr-3">{log.actorId?.email || 'System/Guest'}</td>
                  <td className="py-2 pr-3 uppercase">{log.actorRole}</td>
                  <td className="py-2 pr-3 font-mono">
                    {log.entityType}:{String(log.entityId).slice(0, 14)}
                  </td>
                  <td className="py-2 text-sb-muted">{new Date(log.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

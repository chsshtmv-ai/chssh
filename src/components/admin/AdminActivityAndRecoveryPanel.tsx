import React, { useMemo, useState } from 'react';
import { useJournal } from '../../context/JournalContext';
import { AdminActivityOperation, CmsTrashItem } from '../../types';
import { AdminConfirmModal } from './AdminConfirmModal';
import {
  History,
  RotateCcw,
  Trash2,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ArchiveRestore,
  Clock,
  AlertTriangle
} from 'lucide-react';

const OPERATION_BADGE_STYLES: Record<AdminActivityOperation, string> = {
  Added: 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
  Edited: 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300',
  Replaced: 'bg-purple-100 text-purple-900 dark:bg-purple-950/60 dark:text-purple-300',
  Published: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300',
  Unpublished: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
  Deleted: 'bg-red-100 text-red-900 dark:bg-red-950/60 dark:text-red-300',
  Restored: 'bg-teal-100 text-teal-900 dark:bg-teal-950/60 dark:text-teal-300'
};

const TRASH_TYPE_LABELS: Record<CmsTrashItem['contentType'], string> = {
  publisher_consent: 'Publisher Consent Image',
  journal_asset: 'Journal Document',
  guideline: 'Guideline Document',
  article: 'Paper / Manuscript',
  editorial_member: 'Editorial Board Member',
  advisory_member: 'Advisory Board Member',
  reviewer: 'Peer Reviewer',
  volume: 'Journal Volume',
  issue: 'Journal Issue'
};

export const AdminActivityAndRecoveryPanel: React.FC = () => {
  const {
    activityLogs,
    trashItems,
    refreshActivityLogs,
    refreshTrashItems,
    restoreTrashItem,
    purgeTrashItem
  } = useJournal();

  const [activeView, setActiveView] = useState<'activity' | 'recovery'>('activity');
  const [searchQuery, setSearchQuery] = useState('');
  const [operationFilter, setOperationFilter] = useState<'all' | AdminActivityOperation>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'success' | 'failure'>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmPurgeTarget, setConfirmPurgeTarget] = useState<CmsTrashItem | null>(null);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setFeedback(null);
    try {
      await Promise.all([refreshActivityLogs(), refreshTrashItems()]);
    } finally {
      setIsRefreshing(false);
    }
  };

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activityLogs.filter((entry) => {
      if (operationFilter !== 'all' && entry.operation !== operationFilter) return false;
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      if (!q) return true;
      return (
        entry.contentTitle.toLowerCase().includes(q) ||
        entry.contentType.toLowerCase().includes(q) ||
        entry.recordId.toLowerCase().includes(q) ||
        entry.adminEmail.toLowerCase().includes(q) ||
        (entry.details || '').toLowerCase().includes(q)
      );
    });
  }, [activityLogs, searchQuery, operationFilter, statusFilter]);

  const filteredTrash = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return trashItems;
    return trashItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.originalId.toLowerCase().includes(q) ||
        (TRASH_TYPE_LABELS[item.contentType] || item.contentType).toLowerCase().includes(q)
    );
  }, [trashItems, searchQuery]);

  const handleRestore = async (item: CmsTrashItem) => {
    setActionBusyId(item.id);
    setFeedback(null);
    try {
      const res = await restoreTrashItem(item.id);
      if (res.success) {
        setFeedback({
          type: 'success',
          text: `Restored "${item.title}" (${TRASH_TYPE_LABELS[item.contentType]}) back to Firestore.`
        });
      } else {
        setFeedback({
          type: 'error',
          text: res.error || `Could not restore "${item.title}".`
        });
      }
    } finally {
      setActionBusyId(null);
    }
  };

  const handleConfirmPurge = async () => {
    if (!confirmPurgeTarget) return;
    setActionBusyId(confirmPurgeTarget.id);
    setFeedback(null);
    try {
      const res = await purgeTrashItem(confirmPurgeTarget.id);
      if (res.success) {
        setFeedback({
          type: 'success',
          text: `Permanently removed backup for "${confirmPurgeTarget.title}" from the Recovery Bin.`
        });
        setConfirmPurgeTarget(null);
      } else {
        setFeedback({
          type: 'error',
          text: res.error || 'Failed to remove item from Recovery Bin.'
        });
      }
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200/90 dark:border-stone-800 p-6 shadow-2xs space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-serif font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#102344] dark:text-sky-400" />
            <span>Admin Activity History &amp; Recovery Bin</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Immutable audit log of all administrator CMS actions and recoverable backups of deleted content stored in Firestore.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 cursor-pointer transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{isRefreshing ? 'Refreshing...' : 'Refresh from Firebase'}</span>
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-stone-100 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 text-xs">
          <button
            type="button"
            onClick={() => setActiveView('activity')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer transition ${
              activeView === 'activity'
                ? 'bg-[#102344] text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:text-stone-900'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Activity History ({activityLogs.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('recovery')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer transition ${
              activeView === 'recovery'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:text-stone-900'
            }`}
          >
            <ArchiveRestore className="w-3.5 h-3.5" />
            <span>Recovery Bin ({trashItems.length})</span>
          </button>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, ID, or type..."
              className="pl-8 pr-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850 text-stone-900 dark:text-stone-100 w-52"
            />
          </div>

          {activeView === 'activity' && (
            <>
              <select
                value={operationFilter}
                onChange={(e) => setOperationFilter(e.target.value as 'all' | AdminActivityOperation)}
                className="px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850 text-stone-800 dark:text-stone-200"
              >
                <option value="all">All Operations</option>
                <option value="Added">Added</option>
                <option value="Edited">Edited</option>
                <option value="Replaced">Replaced</option>
                <option value="Published">Published</option>
                <option value="Unpublished">Unpublished</option>
                <option value="Deleted">Deleted</option>
                <option value="Restored">Restored</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'success' | 'failure')}
                className="px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850 text-stone-800 dark:text-stone-200"
              >
                <option value="all">All Status</option>
                <option value="success">Success Only</option>
                <option value="failure">Failure Only</option>
              </select>
            </>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* VIEW 1: ACTIVITY HISTORY */}
      {activeView === 'activity' && (
        <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-800">
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-stone-500 dark:text-stone-400">
              No administrator activity records match the current filter yet. All new Add, Edit, Replace, Publish, Unpublish, Delete, and Restore actions will appear here automatically.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-stone-50 dark:bg-stone-850 text-stone-600 dark:text-stone-300 border-b border-stone-200 dark:border-stone-800">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Date &amp; Time</th>
                  <th className="px-3.5 py-2.5 font-semibold">Operation</th>
                  <th className="px-3.5 py-2.5 font-semibold">Content &amp; Record ID</th>
                  <th className="px-3.5 py-2.5 font-semibold">Administrator</th>
                  <th className="px-3.5 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-stone-50/70 dark:hover:bg-stone-850/40 transition-colors"
                  >
                    <td className="px-3.5 py-2.5 whitespace-nowrap font-mono text-[11px] text-stone-600 dark:text-stone-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-stone-400" />
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          OPERATION_BADGE_STYLES[log.operation] || 'bg-stone-100 text-stone-800'
                        }`}
                      >
                        {log.operation}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="font-semibold text-stone-900 dark:text-stone-100">
                        {log.contentTitle}
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400 flex flex-wrap items-center gap-2">
                        <span>{log.contentType}</span>
                        <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-stone-100 dark:bg-stone-800">
                          {log.recordId}
                        </span>
                      </div>
                      {log.details && (
                        <div className="text-[11px] text-stone-500 mt-0.5">{log.details}</div>
                      )}
                      {log.errorMessage && (
                        <div className="text-[11px] text-red-600 dark:text-red-400 mt-0.5">
                          {log.errorMessage}
                        </div>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[11px] text-stone-700 dark:text-stone-300">
                      {log.adminEmail}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      {log.status === 'success' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Success
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-semibold">
                          <XCircle className="w-3.5 h-3.5" />
                          Failed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* VIEW 2: RECOVERY BIN */}
      {activeView === 'recovery' && (
        <div className="space-y-3">
          {filteredTrash.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-stone-200 dark:border-stone-800 text-center text-xs text-stone-500 dark:text-stone-400">
              The Recovery Bin is currently empty. When an administrator deletes a paper, editorial board member, reviewer, document, guideline, volume, issue, or consent image, a recoverable snapshot is saved here automatically.
            </div>
          ) : (
            <div className="divide-y divide-stone-200 dark:divide-stone-800 rounded-xl border border-stone-200 dark:border-stone-800 overflow-hidden">
              {filteredTrash.map((item) => (
                <div
                  key={item.id}
                  className="p-4 bg-white dark:bg-stone-900 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-semibold text-[10px] uppercase tracking-wider">
                        {TRASH_TYPE_LABELS[item.contentType] || item.contentType}
                      </span>
                      <span className="font-mono text-[10px] text-stone-400">{item.originalId}</span>
                    </div>
                    <div className="font-bold text-stone-900 dark:text-stone-100 truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-stone-500">
                      Deleted {new Date(item.deletedAt).toLocaleString()} by{' '}
                      <span className="font-mono">{item.deletedBy}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.canRestore && (
                      <button
                        type="button"
                        disabled={actionBusyId === item.id}
                        onClick={() => handleRestore(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold cursor-pointer transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{actionBusyId === item.id ? 'Restoring...' : 'Restore'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={actionBusyId === item.id}
                      onClick={() => setConfirmPurgeTarget(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50 font-semibold cursor-pointer transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Purge</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <AdminConfirmModal
        isOpen={Boolean(confirmPurgeTarget)}
        title="Permanently Purge Backup"
        itemName={confirmPurgeTarget?.title || ''}
        itemType={
          confirmPurgeTarget
            ? TRASH_TYPE_LABELS[confirmPurgeTarget.contentType] || confirmPurgeTarget.contentType
            : undefined
        }
        description="This will permanently remove the backup snapshot from the Recovery Bin. This cannot be undone."
        confirmLabel="Permanently Purge"
        isLoading={Boolean(confirmPurgeTarget && actionBusyId === confirmPurgeTarget.id)}
        onConfirm={handleConfirmPurge}
        onCancel={() => setConfirmPurgeTarget(null)}
      />
    </div>
  );
};

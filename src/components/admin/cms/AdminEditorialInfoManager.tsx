import React, { useState } from 'react';
import { useJournal } from '../../../context/JournalContext';
import { Users, UserCheck, Plus, Trash2, Check, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { AdminConfirmModal } from '../AdminConfirmModal';

export const AdminEditorialInfoManager: React.FC = () => {
  const {
    draftContent,
    updateDraftContentText,
    editorialBoard,
    addEditorialMember,
    deleteEditorialMember,
    reviewers,
    addReviewer,
    deleteReviewer,
    acceptReviewer
  } = useJournal();

  const [activeRoster, setActiveRoster] = useState<'editorial' | 'reviewers'>('editorial');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('Editorial Board Member');
  const [newMemberAffiliation, setNewMemberAffiliation] = useState('');
  const [newMemberCountry, setNewMemberCountry] = useState('India');
  const [newMemberExpertise, setNewMemberExpertise] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberProfileUrl, setNewMemberProfileUrl] = useState('');
  const [pendingDelete, setPendingDelete] = useState<{
    kind: 'editorial' | 'reviewer';
    id: string;
    name: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [rosterNotice, setRosterNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleConfirmRosterDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    const res =
      pendingDelete.kind === 'editorial'
        ? await deleteEditorialMember(pendingDelete.id)
        : await deleteReviewer(pendingDelete.id);
    setIsDeleting(false);
    if (res && !res.success) {
      setDeleteError(res.error || 'Failed to delete record from Firebase.');
      return;
    }
    const label = pendingDelete.kind === 'editorial' ? 'Editorial Board member' : 'Peer reviewer';
    setRosterNotice({ type: 'success', text: `${label} "${pendingDelete.name}" permanently deleted (backup saved to Recovery Bin).` });
    setPendingDelete(null);
    setTimeout(() => setRosterNotice(null), 4000);
  };

  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;

    if (activeRoster === 'editorial') {
      addEditorialMember({
        name: newMemberName.trim(),
        role: /advisory/i.test(newMemberRole) ? 'Editorial Board Member' : newMemberRole.trim() || 'Editorial Board Member',
        affiliation: newMemberAffiliation.trim() || 'Academic Institution',
        country: newMemberCountry.trim() || 'India',
        expertise: newMemberExpertise.trim() || 'Social Sciences & Humanities',
        email: newMemberEmail.trim() || undefined,
        profileUrl: newMemberProfileUrl.trim() || undefined,
        isActive: true,
        isPublished: true
      });
    } else {
      addReviewer({
        name: newMemberName.trim(),
        email: newMemberEmail.trim() || 'reviewer@academic.org',
        affiliation: newMemberAffiliation.trim() || 'Research Institute',
        country: newMemberCountry.trim() || 'India',
        track: newMemberExpertise.trim() || 'Social Sciences',
        expertise: newMemberExpertise.trim() || 'Social Sciences',
        status: 'accepted'
      });
    }

    setNewMemberName('');
    setNewMemberAffiliation('');
    setNewMemberExpertise('');
    setNewMemberEmail('');
    setNewMemberProfileUrl('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* 1. Narrative & Section Header */}
      <div className="bg-white dark:bg-stone-900 rounded-xl p-5 border border-stone-200 dark:border-stone-800 shadow-xs space-y-4">
        <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base">
          <Users className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          <h3>Editorial Board Narrative &amp; Heading</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
              Badge Tag
            </label>
            <input
              type="text"
              value={draftContent.editorial_badge || ''}
              onChange={(e) => updateDraftContentText('editorial_badge', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
              Page Heading (Must be Editorial Board)
            </label>
            <input
              type="text"
              value={draftContent.editorial_title || ''}
              onChange={(e) => updateDraftContentText('editorial_title', e.target.value)}
              className="w-full px-3 py-2 text-xs font-serif font-bold rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
              Editorial Board Description
            </label>
            <textarea
              rows={2}
              value={draftContent.editorial_description || ''}
              onChange={(e) => updateDraftContentText('editorial_description', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
              Editor-in-Chief Name
            </label>
            <input
              type="text"
              value={draftContent.editor_in_chief_name || ''}
              onChange={(e) => updateDraftContentText('editor_in_chief_name', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
              Editor-in-Chief Affiliation &amp; Designation
            </label>
            <input
              type="text"
              value={draftContent.editor_in_chief_title || ''}
              onChange={(e) => updateDraftContentText('editor_in_chief_title', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
              Editor-in-Chief Statement
            </label>
            <textarea
              rows={3}
              value={draftContent.editor_in_chief_statement || ''}
              onChange={(e) => updateDraftContentText('editor_in_chief_statement', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
        </div>
      </div>

      {/* 2. Board Rosters Quick Overview */}
      <div className="bg-white dark:bg-stone-900 rounded-xl p-5 border border-stone-200 dark:border-stone-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveRoster('editorial')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeRoster === 'editorial'
                  ? 'bg-sky-700 text-white shadow-xs'
                  : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Editorial Board ({editorialBoard.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveRoster('reviewers')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeRoster === 'reviewers'
                  ? 'bg-sky-700 text-white shadow-xs'
                  : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Peer Reviewers ({reviewers.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add {activeRoster === 'editorial' ? 'Board Member' : 'Reviewer'}</span>
          </button>
        </div>

        {rosterNotice && (
          <div
            className={`p-3 rounded-lg text-xs flex items-center gap-2 border ${
              rosterNotice.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
            }`}
          >
            {rosterNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{rosterNotice.text}</span>
          </div>
        )}

        <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
          {activeRoster === 'editorial' &&
            editorialBoard.map((member) => (
              <div
                key={member.id}
                className="p-3 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-850/60 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <h4 className="font-bold text-stone-900 dark:text-stone-100">{member.name}</h4>
                  <p className="text-stone-600 dark:text-stone-400">
                    <span className="font-semibold text-sky-700 dark:text-sky-300">{member.role}</span> •{' '}
                    {member.affiliation}
                    {member.country ? `, ${member.country}` : ''}
                  </p>
                  {member.profileUrl && (
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono truncate">
                      {member.profileUrl}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setPendingDelete({ kind: 'editorial', id: member.id, name: member.name });
                  }}
                  className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition cursor-pointer"
                  title="Remove Member"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

          {activeRoster === 'reviewers' &&
            reviewers.map((rev) => (
              <div
                key={rev.id}
                className="p-3 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-850/60 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-stone-900 dark:text-stone-100">{rev.name}</h4>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        rev.status === 'accepted'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {rev.status || 'Active'}
                    </span>
                  </div>
                  <p className="text-stone-600 dark:text-stone-400">
                    {rev.affiliation}, {rev.country} • {rev.email}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {rev.status !== 'accepted' && (
                    <button
                      type="button"
                      onClick={() => acceptReviewer(rev.id)}
                      className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded transition cursor-pointer"
                      title="Approve Reviewer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null);
                      setPendingDelete({ kind: 'reviewer', id: rev.id, name: rev.name });
                    }}
                    className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded transition cursor-pointer"
                    title="Remove Reviewer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleAddNew}
            className="bg-white dark:bg-stone-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-stone-200 dark:border-stone-800 space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3 border-stone-100 dark:border-stone-800">
              <h3 className="font-serif font-bold text-base text-stone-900 dark:text-stone-100">
                Add New {activeRoster === 'editorial' ? 'Editorial Board Member' : 'Peer Reviewer'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-stone-400 hover:text-stone-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Full Name with Title:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Prof. Rajesh Kumar, Ph.D."
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Editorial Position / Role:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Associate Editor"
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">University / Institution:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Department of Sociology, University of Delhi"
                  value={newMemberAffiliation}
                  onChange={(e) => setNewMemberAffiliation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Country:</label>
                  <input
                    type="text"
                    placeholder="e.g. India / United Kingdom"
                    value={newMemberCountry}
                    onChange={(e) => setNewMemberCountry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Official Email:</label>
                  <input
                    type="email"
                    placeholder="faculty@univ.edu"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
                  />
                </div>
              </div>

              {activeRoster === 'editorial' && (
                <div>
                  <label className="block font-semibold mb-1">Official Institutional Profile URL:</label>
                  <input
                    type="url"
                    placeholder="https://university.edu/faculty/profile"
                    value={newMemberProfileUrl}
                    onChange={(e) => setNewMemberProfileUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold mb-1">Areas of Expertise:</label>
                <input
                  type="text"
                  placeholder="e.g. Public Policy, Political Economy, Cultural Studies"
                  value={newMemberExpertise}
                  onChange={(e) => setNewMemberExpertise(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100 dark:border-stone-800">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg text-xs font-bold bg-sky-700 hover:bg-sky-800 text-white cursor-pointer"
              >
                Save Member
              </button>
            </div>
          </form>
        </div>
      )}
      <AdminConfirmModal
        isOpen={Boolean(pendingDelete)}
        title={pendingDelete?.kind === 'editorial' ? 'Delete Editorial Board Member' : 'Delete Peer Reviewer'}
        itemName={pendingDelete?.name}
        itemType={pendingDelete?.kind === 'editorial' ? 'Editorial Board' : 'Peer Reviewer'}
        message="This will permanently remove this record from Firestore and the public directory."
        recoveryNote="A backup snapshot will be saved to the Recovery Bin and logged in Admin Activity History."
        confirmLabel="Delete Permanently"
        variant="danger"
        isProcessing={isDeleting}
        errorMessage={deleteError}
        onCancel={() => {
          setPendingDelete(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmRosterDelete}
      />
    </div>
  );
};

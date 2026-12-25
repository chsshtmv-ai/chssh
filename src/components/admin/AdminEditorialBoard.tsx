import React, { useMemo, useState } from 'react';
import { EditorialMember } from '../../types';
import { useJournal } from '../../context/JournalContext';
import {
  Plus,
  Edit3,
  Trash2,
  Mail,
  Search,
  X,
  ShieldCheck,
  Building,
  ExternalLink,
  Copy,
  Check,
  Globe,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  MapPin,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  Download
} from 'lucide-react';
import { ImageUploadField } from './ImageUploadField';
import { getInitials, getAvatarColor } from '../../utils/imageUtils';

interface AdminEditorialBoardProps {
  editorialBoard: EditorialMember[];
  addEditorialMember: (member: Omit<EditorialMember, 'id'>) => void;
  updateEditorialMember: (id: string, member: Partial<EditorialMember>) => void;
  deleteEditorialMember: (id: string) => void;
}

const isValidHttpUrl = (value?: string): boolean => {
  if (!value || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const normalizeNameKey = (name: string): string =>
  name
    .toLowerCase()
    .replace(/\b(prof|professor|dr|mrs|mr|ms|ph\.?d|d\.?litt)\b\.?/gi, '')
    .replace(/[().,\s]+/g, ' ')
    .trim();

const COMMON_EDITORIAL_ROLES = [
  'Editor-in-Chief',
  'Managing Editor',
  'Senior Associate Editor',
  'Associate Editor',
  'Section Editor (Social Sciences)',
  'Section Editor (Humanities)',
  'Editorial Board Member'
];

export const AdminEditorialBoard: React.FC<AdminEditorialBoardProps> = ({
  editorialBoard,
  addEditorialMember,
  updateEditorialMember,
  deleteEditorialMember
}) => {
  const { advisoryBoard } = useJournal();
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingMember, setEditingMember] = useState<EditorialMember | null>(null);
  const [confirmDeleteMember, setConfirmDeleteMember] = useState<EditorialMember | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const emptyMember: Omit<EditorialMember, 'id'> = {
    name: '',
    role: 'Editorial Board Member',
    designation: '',
    department: '',
    affiliation: '',
    institutionalAddress: '',
    country: 'India',
    expertise: '',
    email: '',
    profileUrl: '',
    orcid: '',
    bio: '',
    imageUrl: '',
    isInternational: false,
    order: editorialBoard.length + 1,
    isActive: true,
    isPublished: true,
    consentObtained: false
  };

  const [newMember, setNewMember] = useState<Omit<EditorialMember, 'id'>>(emptyMember);
  const [formError, setFormError] = useState<string | null>(null);

  const sortedMembers = useMemo(() => {
    return [...editorialBoard].sort((a, b) => {
      const orderA = typeof a.order === 'number' ? a.order : 999;
      const orderB = typeof b.order === 'number' ? b.order : 999;
      if (orderA !== orderB) return orderA - orderB;
      return a.name.localeCompare(b.name);
    });
  }, [editorialBoard]);

  const filteredMembers = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return sortedMembers.filter((m) => {
      return (
        m.name.toLowerCase().includes(term) ||
        m.role.toLowerCase().includes(term) ||
        (m.designation && m.designation.toLowerCase().includes(term)) ||
        (m.department && m.department.toLowerCase().includes(term)) ||
        m.affiliation.toLowerCase().includes(term) ||
        (m.institutionalAddress && m.institutionalAddress.toLowerCase().includes(term)) ||
        m.country.toLowerCase().includes(term) ||
        m.expertise.toLowerCase().includes(term) ||
        (m.email && m.email.toLowerCase().includes(term)) ||
        (m.profileUrl && m.profileUrl.toLowerCase().includes(term))
      );
    });
  }, [sortedMembers, searchTerm]);

  // Compliance Metrics for ISSN India
  const publishedMembers = useMemo(
    () => sortedMembers.filter((m) => m.isActive !== false && m.isPublished !== false),
    [sortedMembers]
  );
  const membersWithValidUrl = useMemo(
    () => publishedMembers.filter((m) => isValidHttpUrl(m.profileUrl)),
    [publishedMembers]
  );
  const internationalMembers = useMemo(
    () =>
      publishedMembers.filter(
        (m) =>
          m.isInternational ||
          (Boolean(m.country) && m.country.trim().toLowerCase() !== 'india')
      ),
    [publishedMembers]
  );

  // Legacy records in advisory_board not yet present in editorial_board (read-only view + optional copy)
  const unmigratedLegacyRecords = useMemo(() => {
    const existingKeys = new Set(editorialBoard.map((m) => normalizeNameKey(m.name)));
    return (advisoryBoard || []).filter((m) => !existingKeys.has(normalizeNameKey(m.name)));
  }, [editorialBoard, advisoryBoard]);

  const handleCopyText = async (text: string, id?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      if (id) {
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
      } else {
        setCopiedAll(true);
        setTimeout(() => setCopiedAll(false), 2500);
      }
    } catch {
      setStatusMessage('Clipboard copy blocked by browser. Please select and copy manually.');
      setTimeout(() => setStatusMessage(null), 3500);
    }
  };

  const handleCopyAllProfileLinks = () => {
    if (membersWithValidUrl.length === 0) return;
    const formatted = membersWithValidUrl
      .map(
        (m, idx) =>
          `${idx + 1}. ${m.name} (${m.role}) — ${m.affiliation}${m.country ? `, ${m.country}` : ''}\n   Profile URL: ${m.profileUrl?.trim()}`
      )
      .join('\n\n');
    handleCopyText(formatted);
  };

  const handleImportLegacyRecord = (legacy: (typeof advisoryBoard)[number]) => {
    addEditorialMember({
      name: legacy.name,
      role: /advisory/i.test(legacy.role) ? 'Editorial Board Member' : legacy.role,
      designation: legacy.designation || '',
      department: legacy.department || '',
      affiliation: legacy.affiliation,
      institutionalAddress: legacy.institutionalAddress || '',
      country: legacy.country || 'India',
      expertise: legacy.expertise || '',
      email: legacy.email || '',
      profileUrl: legacy.profileUrl || '',
      imageUrl: legacy.imageUrl || '',
      isInternational:
        legacy.category === 'international' ||
        (Boolean(legacy.country) && legacy.country.trim().toLowerCase() !== 'india'),
      order: editorialBoard.length + 1,
      isActive: true,
      isPublished: true
    });
    setStatusMessage(`Imported "${legacy.name}" into Editorial Board (original record preserved).`);
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleMoveOrder = (member: EditorialMember, direction: 'up' | 'down') => {
    const idx = sortedMembers.findIndex((m) => m.id === member.id);
    if (idx === -1) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sortedMembers.length) return;

    const currentOrder = idx + 1;
    const targetOrder = swapIdx + 1;
    const swapMember = sortedMembers[swapIdx];

    updateEditorialMember(member.id, { order: targetOrder });
    updateEditorialMember(swapMember.id, { order: currentOrder });
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMember.name.trim() || !newMember.role.trim() || !newMember.affiliation.trim()) {
      setFormError('Full Name, Editorial Position, and University / Institution are required.');
      return;
    }
    if (newMember.profileUrl && newMember.profileUrl.trim() && !isValidHttpUrl(newMember.profileUrl)) {
      setFormError('Official Institutional Profile URL must start with https:// or http://');
      return;
    }
    addEditorialMember({
      ...newMember,
      name: newMember.name.trim(),
      role: /advisory/i.test(newMember.role) ? 'Editorial Board Member' : newMember.role.trim(),
      designation: newMember.designation?.trim() || '',
      department: newMember.department?.trim() || '',
      affiliation: newMember.affiliation.trim(),
      institutionalAddress: newMember.institutionalAddress?.trim() || '',
      country: newMember.country.trim() || 'India',
      expertise: newMember.expertise.trim(),
      email: newMember.email?.trim() || '',
      profileUrl: newMember.profileUrl?.trim() || '',
      orcid: newMember.orcid?.trim() || '',
      bio: newMember.bio?.trim() || '',
      isInternational:
        Boolean(newMember.isInternational) ||
        (Boolean(newMember.country) && newMember.country.trim().toLowerCase() !== 'india'),
      order: editorialBoard.length + 1,
      updatedAt: new Date().toISOString()
    });
    setNewMember({ ...emptyMember, order: editorialBoard.length + 2 });
    setFormError(null);
    setShowAddForm(false);
    setStatusMessage('New Editorial Board member saved to Firestore.');
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    if (!editingMember.name.trim() || !editingMember.role.trim() || !editingMember.affiliation.trim()) {
      setEditError('Full Name, Editorial Position, and University / Institution are required.');
      return;
    }
    if (editingMember.profileUrl && editingMember.profileUrl.trim() && !isValidHttpUrl(editingMember.profileUrl)) {
      setEditError('Official Institutional Profile URL must start with https:// or http://');
      return;
    }
    updateEditorialMember(editingMember.id, {
      name: editingMember.name.trim(),
      role: /advisory/i.test(editingMember.role) ? 'Editorial Board Member' : editingMember.role.trim(),
      designation: editingMember.designation?.trim() || '',
      department: editingMember.department?.trim() || '',
      affiliation: editingMember.affiliation.trim(),
      institutionalAddress: editingMember.institutionalAddress?.trim() || '',
      country: editingMember.country.trim(),
      expertise: editingMember.expertise.trim(),
      email: editingMember.email?.trim() || '',
      profileUrl: editingMember.profileUrl?.trim() || '',
      orcid: editingMember.orcid?.trim() || '',
      bio: editingMember.bio?.trim() || '',
      imageUrl: editingMember.imageUrl || '',
      isInternational: Boolean(editingMember.isInternational),
      isActive: editingMember.isActive !== false,
      isPublished: editingMember.isPublished !== false,
      consentObtained: Boolean(editingMember.consentObtained),
      updatedAt: new Date().toISOString()
    });
    setEditError(null);
    setEditingMember(null);
    setStatusMessage('Editorial Board member updated in Firestore.');
    setTimeout(() => setStatusMessage(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1c355e] dark:text-sky-400 uppercase tracking-widest font-mono">
            <ShieldCheck className="w-4 h-4" />
            <span>ISSN India Compliant Editorial Board</span>
          </div>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
            Editorial Board Management
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl font-serif">
            Add, edit, reorder, publish/unpublish, and verify official institutional profile URLs for Editorial Board members. All &ldquo;Advisory&rdquo; labels have been unified into the Editorial Board.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAddForm(!showAddForm);
            setFormError(null);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1c355e] hover:bg-[#102344] dark:bg-[#23467d] dark:hover:bg-[#1c355e] text-white rounded-xl text-xs font-bold shadow-xs hover:shadow-md transition cursor-pointer shrink-0 border border-[#102344]"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAddForm ? 'Cancel New Member' : 'Add Editorial Member'}</span>
        </button>
      </div>

      {statusMessage && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* ISSN India Editorial Board Readiness & Profile Links Copy Panel */}
      <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
          <div>
            <h4 className="font-serif font-bold text-base text-slate-900 dark:text-slate-100">
              ISSN India Institutional Profile Links &amp; Board Readiness
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              ISSN National Centre (India) requires verified institutional profile URLs (at least 5 members) and at least 2 international members.
            </p>
          </div>
          <button
            type="button"
            disabled={membersWithValidUrl.length === 0}
            onClick={handleCopyAllProfileLinks}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white transition cursor-pointer shrink-0"
          >
            {copiedAll ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>
              {copiedAll
                ? 'Copied All Institutional Links!'
                : `Copy All ${membersWithValidUrl.length} Profile Links Together`}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-stone-850 border border-slate-200 dark:border-stone-800">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Published Editorial Board Members
            </div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              {publishedMembers.length}{' '}
              <span className="text-xs font-normal text-slate-500">/ {editorialBoard.length} total</span>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-xl border ${
              membersWithValidUrl.length >= 5
                ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
            }`}
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Verified Institutional Profile URLs (Target ≥ 5)
            </div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
              <span>{membersWithValidUrl.length}</span>
              <span className="text-[11px] font-semibold">
                {membersWithValidUrl.length >= 5 ? 'Target Met' : `Need ${5 - membersWithValidUrl.length} more`}
              </span>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-xl border ${
              internationalMembers.length >= 2
                ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
            }`}
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400">
              International Members (Target ≥ 2)
            </div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
              <span>{internationalMembers.length}</span>
              <span className="text-[11px] font-semibold">
                {internationalMembers.length >= 2 ? 'Target Met' : `Need ${2 - internationalMembers.length} more`}
              </span>
            </div>
          </div>
        </div>

        {/* Copyable List of Member Profile URLs */}
        {membersWithValidUrl.length > 0 ? (
          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Verified Official Institutional Profile URLs (Ready for ISSN Portal):
            </div>
            <div className="divide-y divide-stone-100 dark:divide-stone-800 border border-stone-200 dark:border-stone-800 rounded-xl overflow-hidden">
              {membersWithValidUrl.map((m) => (
                <div
                  key={`url-${m.id}`}
                  className="px-3.5 py-2.5 bg-slate-50/60 dark:bg-stone-850/60 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-bold text-slate-900 dark:text-slate-100">{m.name}</span>
                    <span className="text-slate-500"> — {m.affiliation}</span>
                    <a
                      href={m.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-[11px] font-mono text-[#1c355e] dark:text-sky-400 hover:underline truncate"
                    >
                      {m.profileUrl}
                    </a>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyText(m.profileUrl || '', m.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                    >
                      {copiedId === m.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                    <a
                      href={m.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-[#1c355e] dark:text-sky-400 hover:bg-stone-100 dark:hover:bg-stone-800"
                      title="Open institutional profile"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              No Editorial Board members currently have a verified Official Institutional Profile URL saved. Click <strong>Modify</strong> on each member below to enter their official university faculty page URL (starting with <code>https://</code>).
            </span>
          </div>
        )}
      </div>

      {/* Legacy Records Migration Helper (Preserves Existing Firestore Collection) */}
      {unmigratedLegacyRecords.length > 0 && (
        <div className="bg-sky-50/60 dark:bg-[#102344]/40 p-4 rounded-2xl border border-sky-200 dark:border-sky-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-[#1c355e] dark:text-sky-300 uppercase tracking-wider">
                Additional Preserved Board Records ({unmigratedLegacyRecords.length})
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                These scholars are currently displayed publicly under Editorial Board from legacy records. Import them into the main Editorial Board table to edit their Designation, Department, Institutional Address, and Official Profile URL.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {unmigratedLegacyRecords.map((rec) => (
              <div
                key={rec.id}
                className="p-3 bg-white dark:bg-stone-900 rounded-xl border border-sky-200/80 dark:border-stone-800 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-slate-100 truncate">{rec.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {rec.affiliation}
                    {rec.country ? `, ${rec.country}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleImportLegacyRecord(rec)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1c355e] hover:bg-[#102344] text-white text-[11px] font-bold cursor-pointer shrink-0"
                >
                  <Download className="w-3 h-3" />
                  <span>Import</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add New Member Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="bg-white dark:bg-stone-900 p-6 rounded-2xl border-2 border-[#1c355e]/30 dark:border-sky-500/40 shadow-sm space-y-4 transition-colors"
        >
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#1c355e] dark:text-sky-400 flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Add New Editorial Board Member
            </h4>
            <span className="text-[11px] text-slate-500">Saved directly to Firestore</span>
          </div>
          {formError && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs rounded-lg">
              {formError}
            </div>
          )}
          <div className="bg-slate-50/80 dark:bg-slate-850/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
            <ImageUploadField
              label="Editorial Board Member Photograph (Optional)"
              value={newMember.imageUrl || ''}
              personName={newMember.name}
              onChange={(imgUrl) => setNewMember({ ...newMember, imageUrl: imgUrl })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Full Name &amp; Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={newMember.name}
                onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                placeholder="e.g. Prof. Dr. Ananya Sen"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Editorial Position <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={newMember.role}
                onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                placeholder="e.g. Associate Editor"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {COMMON_EDITORIAL_ROLES.slice(0, 4).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setNewMember({ ...newMember, role: preset })}
                    className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Academic Designation
              </label>
              <input
                type="text"
                value={newMember.designation || ''}
                onChange={(e) => setNewMember({ ...newMember, designation: e.target.value })}
                placeholder="e.g. Professor / Associate Professor"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Department
              </label>
              <input
                type="text"
                value={newMember.department || ''}
                onChange={(e) => setNewMember({ ...newMember, department: e.target.value })}
                placeholder="e.g. Department of Sociology"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                University / Institution <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={newMember.affiliation}
                onChange={(e) => setNewMember({ ...newMember, affiliation: e.target.value })}
                placeholder="e.g. Vidyasagar University"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Country
              </label>
              <input
                type="text"
                value={newMember.country}
                onChange={(e) =>
                  setNewMember({
                    ...newMember,
                    country: e.target.value,
                    isInternational: e.target.value.trim().toLowerCase() !== 'india' && e.target.value.trim() !== ''
                  })
                }
                placeholder="e.g. India / United Kingdom"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Complete Institutional Address
              </label>
              <input
                type="text"
                value={newMember.institutionalAddress || ''}
                onChange={(e) => setNewMember({ ...newMember, institutionalAddress: e.target.value })}
                placeholder="Full campus / department postal address, city, state, postal code, country"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Official Institutional Email ID
              </label>
              <input
                type="email"
                value={newMember.email || ''}
                onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                placeholder="faculty@university.edu"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Official Institutional Profile URL (Required for ISSN verification)
              </label>
              <input
                type="url"
                value={newMember.profileUrl || ''}
                onChange={(e) => setNewMember({ ...newMember, profileUrl: e.target.value })}
                placeholder="https://university.edu/faculty/profile-page"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Fields of Research Expertise
              </label>
              <input
                type="text"
                value={newMember.expertise}
                onChange={(e) => setNewMember({ ...newMember, expertise: e.target.value })}
                placeholder="e.g. Sociology, Education Policy, Cultural History"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
              />
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center gap-5 pt-1 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(newMember.isInternational)}
                  onChange={(e) => setNewMember({ ...newMember, isInternational: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>International Member (Outside India)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newMember.isPublished !== false}
                  onChange={(e) => setNewMember({ ...newMember, isPublished: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Published on Public Website</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(newMember.consentObtained)}
                  onChange={(e) => setNewMember({ ...newMember, consentObtained: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Written Consent Obtained</span>
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold text-white bg-[#1c355e] hover:bg-[#102344] dark:bg-[#23467d] dark:hover:bg-[#1c355e] rounded-lg shadow-xs cursor-pointer transition"
            >
              Save Member to Editorial Board
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, role, designation, department, institution, country, or URL..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:ring-1 focus:ring-[#1c355e] text-slate-900 dark:text-slate-100"
          />
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
          Showing <strong className="text-slate-900 dark:text-slate-100">{filteredMembers.length}</strong> of {editorialBoard.length} members
        </div>
      </div>

      {/* Members Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredMembers.map((member, idx) => {
          const colors = getAvatarColor(member.name);
          const initials = getInitials(member.name);
          const hasValidUrl = isValidHttpUrl(member.profileUrl);
          const isVisible = member.isActive !== false && member.isPublished !== false;

          return (
            <div
              key={member.id}
              className={`bg-white dark:bg-stone-900 p-5 rounded-xl border shadow-2xs space-y-3 relative transition-all ${
                isVisible
                  ? 'border-stone-200/90 dark:border-stone-800 hover:border-[#1c355e]/40 dark:hover:border-sky-500/40'
                  : 'border-amber-300/80 dark:border-amber-800/70 opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="relative shrink-0">
                    {member.imageUrl ? (
                      <img
                        src={member.imageUrl}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border-2 border-[#1c355e]/30 dark:border-sky-500/40 shadow-xs bg-stone-100 dark:bg-stone-800"
                      />
                    ) : (
                      <div
                        className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl flex flex-col items-center justify-center font-serif font-bold text-base sm:text-lg border ${colors.bg} ${colors.text} ${colors.border} shadow-2xs`}
                      >
                        <span>{initials}</span>
                        <span className="text-[9px] uppercase tracking-tighter opacity-70 font-sans font-medium">
                          Board
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#1c355e] dark:text-sky-400">
                        {member.role}
                      </span>
                      {!isVisible && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                          Unpublished
                        </span>
                      )}
                      {(member.isInternational ||
                        (member.country && member.country.trim().toLowerCase() !== 'india')) && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                          <Globe className="w-2.5 h-2.5" />
                          Intl
                        </span>
                      )}
                    </div>
                    <h4 className="font-serif text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      {member.name}
                    </h4>
                    {member.designation && (
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1">
                        <Briefcase className="w-3 h-3 text-slate-400" />
                        <span>{member.designation}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveOrder(member, 'up')}
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 rounded cursor-pointer"
                    title="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === filteredMembers.length - 1}
                    onClick={() => handleMoveOrder(member, 'down')}
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 rounded cursor-pointer"
                    title="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateEditorialMember(member.id, {
                        isPublished: !isVisible,
                        isActive: !isVisible
                      })
                    }
                    className="p-1.5 text-slate-400 hover:text-[#1c355e] dark:hover:text-sky-400 rounded cursor-pointer"
                    title={isVisible ? 'Unpublish from public website' : 'Publish on public website'}
                  >
                    {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-amber-600" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditError(null);
                      setEditingMember(member);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#1c355e] dark:text-sky-300 bg-sky-50 dark:bg-[#102344]/80 hover:bg-sky-100 dark:hover:bg-[#1c355e] border border-sky-200 dark:border-sky-800 rounded-md transition cursor-pointer"
                    title="Modify details, institutional address, and profile URL"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Modify</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteMember(member)}
                    className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md transition cursor-pointer"
                    title="Delete member"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {member.department && (
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">
                    <strong>Department:</strong> {member.department}
                  </div>
                )}
                <div className="flex items-start gap-1.5">
                  <Building className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    {member.affiliation}
                    {member.country ? `, ${member.country}` : ''}
                  </span>
                </div>
                {member.institutionalAddress && (
                  <div className="flex items-start gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{member.institutionalAddress}</span>
                  </div>
                )}
              </div>

              {member.expertise && (
                <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 leading-relaxed font-sans">
                  <strong className="text-slate-900 dark:text-slate-200 font-semibold">Specialization: </strong>
                  {member.expertise}
                </div>
              )}

              <div className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-1.5">
                {member.email && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1.5 break-all">
                    <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{member.email}</span>
                  </div>
                )}
                {hasValidUrl ? (
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <a
                      href={member.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold hover:underline truncate"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span className="truncate">{member.profileUrl}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyText(member.profileUrl || '', member.id)}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 cursor-pointer shrink-0"
                    >
                      {copiedId === member.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                ) : (
                  <div className="text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>Institutional profile URL not added yet</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-stone-900 rounded-2xl max-w-md w-full border border-stone-200 dark:border-stone-800 shadow-2xl p-6 space-y-4">
            <h4 className="font-serif text-lg font-bold text-slate-900 dark:text-slate-100">
              Confirm Removal
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Are you sure you want to permanently remove <strong>{confirmDeleteMember.name}</strong> from the Editorial Board? Consider unpublishing the member instead if you wish to keep the record.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteMember(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteEditorialMember(confirmDeleteMember.id);
                  setConfirmDeleteMember(null);
                  setStatusMessage('Editorial Board member removed.');
                  setTimeout(() => setStatusMessage(null), 3000);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Remove Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Member Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-stone-900 rounded-2xl max-w-2xl w-full border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-[#102344] text-white p-5 flex items-center justify-between border-b border-[#1c355e] shrink-0">
              <div>
                <span className="text-[11px] font-mono text-sky-400 uppercase tracking-widest font-semibold">
                  Editorial Board Member
                </span>
                <h3 className="font-serif text-lg font-bold text-white mt-0.5">
                  Modify: {editingMember.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              {editError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs rounded-lg">
                  {editError}
                </div>
              )}
              <div className="bg-slate-50/80 dark:bg-slate-850/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <ImageUploadField
                  label="Member Photograph / Portrait"
                  value={editingMember.imageUrl || ''}
                  personName={editingMember.name}
                  onChange={(imgUrl) => setEditingMember({ ...editingMember, imageUrl: imgUrl })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Full Name &amp; Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingMember.name}
                    onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Editorial Position <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingMember.role}
                    onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {COMMON_EDITORIAL_ROLES.slice(0, 4).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setEditingMember({ ...editingMember, role: preset })}
                        className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Academic Designation
                  </label>
                  <input
                    type="text"
                    value={editingMember.designation || ''}
                    onChange={(e) => setEditingMember({ ...editingMember, designation: e.target.value })}
                    placeholder="e.g. Professor / Assistant Professor"
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    value={editingMember.department || ''}
                    onChange={(e) => setEditingMember({ ...editingMember, department: e.target.value })}
                    placeholder="e.g. Department of Political Science"
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    University / Institution <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingMember.affiliation}
                    onChange={(e) => setEditingMember({ ...editingMember, affiliation: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Country
                  </label>
                  <input
                    type="text"
                    value={editingMember.country}
                    onChange={(e) => setEditingMember({ ...editingMember, country: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Complete Institutional Address
                  </label>
                  <input
                    type="text"
                    value={editingMember.institutionalAddress || ''}
                    onChange={(e) => setEditingMember({ ...editingMember, institutionalAddress: e.target.value })}
                    placeholder="Complete official institutional postal address"
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Official Institutional Email ID
                  </label>
                  <input
                    type="email"
                    value={editingMember.email || ''}
                    onChange={(e) => setEditingMember({ ...editingMember, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Official Institutional Profile URL
                  </label>
                  <input
                    type="url"
                    value={editingMember.profileUrl || ''}
                    onChange={(e) => setEditingMember({ ...editingMember, profileUrl: e.target.value })}
                    placeholder="https://university.edu/faculty/profile"
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Fields of Research Expertise
                  </label>
                  <textarea
                    rows={2}
                    value={editingMember.expertise}
                    onChange={(e) => setEditingMember({ ...editingMember, expertise: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-[#1c355e]"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-wrap items-center gap-5 pt-1 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingMember.isInternational)}
                      onChange={(e) => setEditingMember({ ...editingMember, isInternational: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    <span>International Member</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingMember.isPublished !== false}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          isPublished: e.target.checked,
                          isActive: e.target.checked
                        })
                      }
                      className="rounded border-slate-300"
                    />
                    <span>Published on Public Website</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingMember.consentObtained)}
                      onChange={(e) => setEditingMember({ ...editingMember, consentObtained: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    <span>Written Consent Obtained</span>
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#1c355e] hover:bg-[#102344] dark:bg-[#23467d] dark:hover:bg-[#1c355e] rounded-lg shadow-xs cursor-pointer transition"
                >
                  Save Modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

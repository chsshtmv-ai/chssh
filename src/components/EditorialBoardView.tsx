import React, { useMemo } from 'react';
import { useJournal } from '../context/JournalContext';
import { EditableText } from './EditableText';
import { EditorialMember } from '../types';
import { motion } from 'motion/react';
import {
  Mail,
  ShieldCheck,
  ArrowRight,
  Settings,
  Award,
  ExternalLink,
  MapPin,
  Building2,
  Briefcase,
  Globe,
  BookOpen
} from 'lucide-react';
import { getInitials, getAvatarColor } from '../utils/imageUtils';

const normalizeMemberNameKey = (name: string): string =>
  name
    .toLowerCase()
    .replace(/\b(prof|professor|dr|mrs|mr|ms|ph\.?d|d\.?litt)\b\.?/gi, '')
    .replace(/[().,\s]+/g, ' ')
    .trim();

const sanitizeEditorialRole = (role: string): string => {
  const cleaned = (role || '').trim();
  if (!cleaned) return 'Editorial Board Member';
  if (/advisory/i.test(cleaned)) {
    return 'Editorial Board Member';
  }
  return cleaned;
};

const normalizeUrl = (url?: string): string | null => {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return null;
};

export const EditorialBoardView: React.FC = () => {
  const { editorialBoard, advisoryBoard, setActiveTab, setAdminActiveSubTab, isAdmin } = useJournal();

  // Merge active & published editorialBoard members with non-duplicate legacy records
  // so no real scholar record is lost while ensuring zero "Advisory" terminology on public UI
  const unifiedBoard = useMemo<EditorialMember[]>(() => {
    const primary = editorialBoard
      .filter((m) => m.isActive !== false && m.isPublished !== false)
      .map((m) => ({
        ...m,
        role: sanitizeEditorialRole(m.role)
      }));

    const seenNames = new Set(primary.map((m) => normalizeMemberNameKey(m.name)));

    const legacyUnified: EditorialMember[] = (advisoryBoard || [])
      .filter((m) => !seenNames.has(normalizeMemberNameKey(m.name)))
      .map((m, idx) => ({
        id: `eb-unified-${m.id}`,
        name: m.name,
        role: sanitizeEditorialRole(m.role),
        designation: m.designation,
        department: m.department,
        affiliation: m.affiliation,
        institutionalAddress: m.institutionalAddress,
        country: m.country,
        expertise: m.expertise,
        email: m.email,
        profileUrl: m.profileUrl,
        imageUrl: m.imageUrl,
        isInternational:
          m.category === 'international' ||
          (Boolean(m.country) && m.country.trim().toLowerCase() !== 'india'),
        order: 500 + idx,
        isActive: true,
        isPublished: true
      }));

    return [...primary, ...legacyUnified].sort((a, b) => {
      const aIsEic = /editor-in-chief|chief editor/i.test(a.role) ? 0 : 1;
      const bIsEic = /editor-in-chief|chief editor/i.test(b.role) ? 0 : 1;
      if (aIsEic !== bIsEic) return aIsEic - bIsEic;
      const orderA = typeof a.order === 'number' ? a.order : 999;
      const orderB = typeof b.order === 'number' ? b.order : 999;
      if (orderA !== orderB) return orderA - orderB;
      return a.name.localeCompare(b.name);
    });
  }, [editorialBoard, advisoryBoard]);

  const eicMember = unifiedBoard.find(
    (m) => m.role.toLowerCase().includes('editor-in-chief') || m.role.toLowerCase().includes('chief editor')
  );

  const eicProfileUrl = normalizeUrl(eicMember?.profileUrl);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 space-y-3 transition-colors"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1c355e] dark:text-sky-400 uppercase tracking-widest">
            <ShieldCheck className="w-4 h-4" />
            <span>
              <EditableText id="editorial_badge" placeholder="Editorial Governance" />
            </span>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setAdminActiveSubTab('board');
                setActiveTab('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#1c355e] hover:bg-[#23467d] text-white shadow-xs cursor-pointer transition w-fit"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Manage Editorial Board</span>
            </button>
          )}
        </div>
        <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-slate-100">
          <EditableText id="editorial_title" placeholder="Editorial Board" />
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-serif max-w-3xl leading-relaxed">
          <EditableText
            id="editorial_description"
            multiline
            placeholder="The Editorial Board of CHSSH : CONTEMPORARY HORIZON OF SOCIAL SCIENCE AND HUMANITIES comprises academic scholars overseeing peer review standards, editorial integrity, and interdisciplinary scholarship."
          />
        </p>
      </motion.div>

      {/* Editor-in-Chief Profile */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="bg-[#0f1f38] dark:bg-slate-850 text-white rounded-2xl p-6 sm:p-8 border border-[#1c355e]/50 dark:border-slate-750 shadow-md space-y-4 relative overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-sky-300 font-mono">
            <EditableText id="eic_badge" placeholder="Editor-in-Chief" />
          </span>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#1c355e] text-sky-200 border border-sky-400/40 font-mono">
            <EditableText id="eic_tenure_badge" placeholder="Chief Editor" />
          </span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">
          {eicMember?.imageUrl && (
            <div className="relative shrink-0">
              <img
                src={eicMember.imageUrl}
                alt={eicMember.name}
                referrerPolicy="no-referrer"
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-sky-400/60 shadow-lg"
              />
            </div>
          )}
          <div className="space-y-1.5 flex-1">
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white">
              <EditableText id="editor_in_chief_name" placeholder="Dr. Ajay Babu" />
            </h3>
            <p className="text-xs sm:text-sm text-slate-200 font-serif">
              <EditableText
                id="editor_in_chief_title"
                className="text-slate-200 font-medium"
                placeholder="Assistant Professor, Tamralipta Mahavidyalaya, Vidyasagar University"
              />
            </p>
            {eicMember && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-slate-300">
                {eicMember.department && (
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-sky-300" />
                    <span>{eicMember.department}</span>
                  </span>
                )}
                {eicMember.institutionalAddress && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-sky-300" />
                    <span>{eicMember.institutionalAddress}</span>
                  </span>
                )}
                {eicMember.email && (
                  <a
                    href={`mailto:${eicMember.email}`}
                    className="inline-flex items-center gap-1.5 text-sky-200 hover:text-white underline-offset-2 hover:underline font-mono"
                  >
                    <Mail className="w-3.5 h-3.5 text-sky-300" />
                    <span>{eicMember.email}</span>
                  </a>
                )}
                {eicProfileUrl && (
                  <a
                    href={eicProfileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-emerald-200 font-semibold underline-offset-2 hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Official Institutional Profile</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
        <p className="text-xs sm:text-sm text-stone-300 font-serif leading-relaxed text-justify max-w-3xl pt-3 border-t border-white/10">
          <EditableText
            id="editor_in_chief_statement"
            multiline
            placeholder="CHSSH : CONTEMPORARY HORIZON OF SOCIAL SCIENCE AND HUMANITIES is committed to transparent peer review, ethical publishing practices, and open-access dissemination of original scholarship across social sciences and humanities."
          />
        </p>
      </motion.div>

      {/* Editorial Board Members Directory */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200">
            <EditableText id="editorial_members_title" placeholder="Editorial Board Members" /> ({unifiedBoard.length})
          </h3>
          <span className="text-xs text-stone-500 dark:text-stone-400 font-mono">
            <EditableText id="editorial_members_sub" placeholder="Editorial Governance & Peer Review" />
          </span>
        </div>

        {unifiedBoard.length === 0 ? (
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-12 text-center space-y-3">
            <ShieldCheck className="w-10 h-10 mx-auto text-stone-400" />
            <h4 className="font-serif text-lg font-bold text-stone-800 dark:text-stone-200">
              Editorial Board information will be updated soon.
            </h4>
            <p className="text-xs text-stone-500 dark:text-stone-400 max-w-md mx-auto">
              Verified editorial board appointments will appear here once published by the journal administration.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {unifiedBoard.map((member, idx) => {
              const colors = getAvatarColor(member.name);
              const initials = getInitials(member.name);
              const profileHref = normalizeUrl(member.profileUrl);
              const isInternational =
                member.isInternational ||
                (Boolean(member.country) && member.country.trim().toLowerCase() !== 'india');

              return (
                <motion.article
                  key={member.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.25) }}
                  className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200/90 dark:border-stone-800 p-5 shadow-2xs space-y-3.5 hover:shadow-xs hover:border-[#1c355e]/40 dark:hover:border-sky-500/40 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Top Row: Photo + Name + Editorial Position */}
                    <div className="flex items-start gap-4">
                      <div className="relative shrink-0">
                        {member.imageUrl ? (
                          <img
                            src={member.imageUrl}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl object-cover border-2 border-[#1c355e]/25 dark:border-sky-500/35 shadow-xs bg-stone-100 dark:bg-stone-800"
                          />
                        ) : (
                          <div
                            className={`w-16 h-16 sm:w-18 sm:h-18 rounded-xl flex flex-col items-center justify-center font-serif font-bold text-lg border ${colors.bg} ${colors.text} ${colors.border} shadow-2xs`}
                          >
                            <span>{initials}</span>
                            <span className="text-[9px] uppercase tracking-tighter opacity-70 font-sans font-medium">
                              Board
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold text-[#1c355e] dark:text-sky-400 uppercase tracking-wide">
                            {member.role}
                          </span>
                          {isInternational && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              <Globe className="w-2.5 h-2.5" />
                              International
                            </span>
                          )}
                        </div>
                        <h4 className="font-serif text-lg font-bold text-stone-900 dark:text-stone-100 leading-snug">
                          {member.name}
                        </h4>
                        {member.designation && (
                          <div className="text-xs font-medium text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
                            <Briefcase className="w-3 h-3 text-stone-400 shrink-0" />
                            <span>{member.designation}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Institutional Details Block */}
                    <div className="space-y-1.5 text-xs text-stone-700 dark:text-stone-300 font-sans pt-1">
                      {member.department && (
                        <div className="flex items-start gap-2">
                          <BookOpen className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-stone-900 dark:text-stone-100">Department:</strong>{' '}
                            {member.department}
                          </span>
                        </div>
                      )}
                      <div className="flex items-start gap-2">
                        <Building2 className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-stone-900 dark:text-stone-100">Institution:</strong>{' '}
                          {member.affiliation}
                          {member.country ? `, ${member.country}` : ''}
                        </span>
                      </div>
                      {member.institutionalAddress && (
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-stone-900 dark:text-stone-100">Institutional Address:</strong>{' '}
                            {member.institutionalAddress}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Research Specialization */}
                    {member.expertise && (
                      <div className="text-xs text-stone-600 dark:text-stone-300 bg-stone-50 dark:bg-stone-850 p-3 rounded-lg border border-stone-200/70 dark:border-stone-800 leading-relaxed font-sans">
                        <span className="font-semibold text-stone-800 dark:text-stone-200">
                          Research Specialization:{' '}
                        </span>
                        {member.expertise}
                      </div>
                    )}
                  </div>

                  {/* Contact & Official Institutional Profile URL Footer */}
                  <div className="pt-3 border-t border-stone-100 dark:border-stone-800 space-y-2">
                    {member.email && (
                      <div className="text-[11px] text-stone-600 dark:text-stone-400 font-mono flex items-center gap-1.5 break-all">
                        <Mail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <a
                          href={`mailto:${member.email}`}
                          className="hover:text-[#1c355e] dark:hover:text-sky-400 hover:underline"
                        >
                          {member.email}
                        </a>
                      </div>
                    )}
                    {profileHref && (
                      <div>
                        <a
                          href={profileHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1c355e] dark:text-sky-400 hover:underline break-all"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span>Official Institutional Profile</span>
                        </a>
                      </div>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>

      {/* Peer Reviewers Directory Callout */}
      <div className="bg-gradient-to-r from-[#0f1f38] to-[#1c355e] text-white p-6 sm:p-8 rounded-2xl border border-[#1c355e] shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-300 uppercase tracking-widest font-mono">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Peer Reviewers Panel</span>
          </div>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-white">
            Peer Reviewers Directory &amp; Reviewer Applications
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl font-serif">
            Scholars with doctoral credentials and research experience in social sciences or humanities may consult our peer reviewers directory or apply to join the review panel.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setActiveTab('reviewers');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold shadow-md transition cursor-pointer shrink-0"
        >
          <span>View Peer Reviewers &amp; Apply</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

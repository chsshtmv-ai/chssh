import React, { useMemo } from 'react';
import { useJournal } from '../context/JournalContext';
import { EditableText } from './EditableText';
import { OFFICIAL_AIMS_SCOPE_AREAS, OFFICIAL_JOURNAL_TITLE } from '../data/defaultContent';
import { motion } from 'motion/react';
import {
  BookOpen,
  History,
  Target,
  ShieldCheck,
  Building2,
  Settings,
  ArrowRight,
  Calendar,
  Globe,
  FileText,
  Download,
  ExternalLink,
  Mail,
  Phone,
  MapPin,
  Layers
} from 'lucide-react';

export const AboutJournalView: React.FC = () => {
  const { content, uploadedAssets, setActiveTab, setAdminActiveSubTab, isAdmin } = useJournal();

  const scopeAreas = useMemo(() => {
    const raw = (content.aims_scope_areas || '').trim();
    if (!raw) return OFFICIAL_AIMS_SCOPE_AREAS;
    const lines = raw
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*\d+\.\s*/, '').trim())
      .filter(Boolean);
    return lines.length >= 6 ? lines : OFFICIAL_AIMS_SCOPE_AREAS;
  }, [content.aims_scope_areas]);

  // Check for Admin-Approved Publisher Consent Letter
  const consentAsset = useMemo(
    () =>
      Object.values(uploadedAssets || {}).find(
        (a) =>
          (a.id === 'publisher_consent' || a.category === 'publisher_consent') &&
          a.status !== 'inactive' &&
          a.status !== 'archived' &&
          Boolean(a.downloadURL || a.fileUrl)
      ),
    [uploadedAssets]
  );

  const consentUrl =
    content.publisher_consent_public === 'true'
      ? content.publisher_consent_url?.trim() || consentAsset?.downloadURL || consentAsset?.fileUrl || ''
      : '';

  const journalInfoRows = [
    {
      label: 'Full Journal Title',
      value: content.journal_name || OFFICIAL_JOURNAL_TITLE,
      emphasis: true
    },
    {
      label: 'Abbreviated Title',
      value: content.journal_abbreviation || 'CHSSH',
      mono: true
    },
    {
      label: 'ISSN (Online)',
      value: content.issn_online || 'Applied for',
      mono: true
    },
    {
      label: 'ISSN (Print)',
      value: content.issn_print || 'Not applicable (Online-only)',
      mono: true
    },
    {
      label: 'Starting Year',
      value: content.journal_starting_year || '2026'
    },
    {
      label: 'Publication Frequency',
      value: content.frequency || 'Biannual (2 issues per year)'
    },
    {
      label: 'Publication Language',
      value: content.publication_language || 'English'
    },
    {
      label: 'Publication Format',
      value: content.publication_format || 'Online (Open Access PDF)'
    },
    {
      label: 'Subject',
      value: content.journal_subject || 'Social Sciences and Humanities'
    },
    {
      label: 'Publisher',
      value: content.publisher_name || content.publisher || 'Tamralipta Mahavidyalaya'
    },
    {
      label: 'Complete Postal Address',
      value:
        content.publisher_address ||
        content.contact_address ||
        'Tamralipta Mahavidyalaya, Tamluk, Purba Medinipur, West Bengal – 721636, India'
    }
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 space-y-3 transition-colors"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1c355e] dark:text-sky-400 uppercase tracking-widest">
            <BookOpen className="w-4 h-4" />
            <span>
              <EditableText id="about_badge" placeholder="About the Journal" />
            </span>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setAdminActiveSubTab('texts');
                setActiveTab('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#1c355e] hover:bg-[#23467d] text-white shadow-xs cursor-pointer transition w-fit"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Edit About &amp; Publisher Info</span>
            </button>
          )}
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-slate-100 leading-tight">
          <EditableText
            id="about_title"
            placeholder={`About ${OFFICIAL_JOURNAL_TITLE}`}
          />
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-serif leading-relaxed">
          <EditableText
            id="about_subtitle"
            placeholder="An International, Peer-Reviewed, Open-Access Online Journal in Social Sciences and Humanities"
          />
        </p>
      </motion.div>

      {/* Main Structured Content */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 space-y-9 transition-colors"
      >
        {/* SECTION A: JOURNAL INFORMATION TABLE */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 pb-2.5">
            <span className="w-6 h-6 rounded-md bg-[#1c355e] text-white text-xs font-bold flex items-center justify-center shrink-0">
              A
            </span>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100">
              Journal Information
            </h2>
          </div>

          <div className="overflow-hidden rounded-xl border border-stone-200 dark:border-stone-800">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                {journalInfoRows.map((row) => (
                  <tr
                    key={row.label}
                    className="odd:bg-stone-50/70 dark:odd:bg-stone-850/60 even:bg-white dark:even:bg-stone-900"
                  >
                    <th className="w-44 sm:w-60 px-4 py-3 font-semibold text-stone-700 dark:text-stone-300 align-top">
                      {row.label}
                    </th>
                    <td
                      className={`px-4 py-3 text-stone-900 dark:text-stone-100 ${
                        row.emphasis
                          ? 'font-serif font-bold text-[#1c355e] dark:text-sky-300'
                          : row.mono
                          ? 'font-mono font-medium'
                          : 'font-sans'
                      }`}
                    >
                      {row.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION B: INTRODUCTION / ABOUT THE JOURNAL */}
        <section className="space-y-4 border-t border-stone-200 dark:border-stone-800 pt-7">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-[#1c355e] text-white text-xs font-bold flex items-center justify-center shrink-0">
              B
            </span>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100">
              Introduction / About the Journal
            </h2>
          </div>

          <div className="bg-blue-50/60 dark:bg-[#102344]/40 p-5 rounded-xl border border-blue-200/80 dark:border-sky-800/60 text-stone-800 dark:text-stone-200 text-xs sm:text-sm font-serif leading-relaxed text-justify">
            <EditableText
              id="about_description"
              multiline
              placeholder={`${OFFICIAL_JOURNAL_TITLE} is an international, peer-reviewed, open-access online academic journal publishing original research articles, review papers, and scholarly perspectives across the social sciences and humanities.`}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="p-4 bg-stone-50 dark:bg-stone-850 rounded-xl border border-stone-200/80 dark:border-stone-800 space-y-2">
              <h3 className="font-serif text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#1c355e] dark:text-sky-400" />
                <EditableText id="about_history_title" placeholder="Journal Background & Purpose" />
              </h3>
              <p className="text-xs text-stone-700 dark:text-stone-300 font-serif leading-relaxed text-justify">
                <EditableText
                  id="about_history_text"
                  multiline
                  placeholder="Established to foster rigorous interdisciplinary inquiry across social sciences and humanities, CHSSH provides an open-access scholarly platform grounded in independent peer review and transparent editorial standards."
                />
              </p>
            </div>
            <div className="p-4 bg-stone-50 dark:bg-stone-850 rounded-xl border border-stone-200/80 dark:border-stone-800 space-y-2">
              <h3 className="font-serif text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-[#1c355e] dark:text-sky-400" />
                <EditableText id="about_objectives_title" placeholder="Objectives & Mission" />
              </h3>
              <p className="text-xs text-stone-700 dark:text-stone-300 font-serif leading-relaxed text-justify">
                <EditableText
                  id="about_objectives_text"
                  multiline
                  placeholder="CHSSH aims to publish original empirical and conceptual scholarship, promote ethical research standards, and disseminate knowledge openly to scholars, educators, and policymakers."
                />
              </p>
            </div>
          </div>
        </section>

        {/* SECTION C: AIMS AND SCOPE (EXACT 12 RESEARCH AREAS) */}
        <section className="space-y-4 border-t border-stone-200 dark:border-stone-800 pt-7">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-[#1c355e] text-white text-xs font-bold flex items-center justify-center shrink-0">
              C
            </span>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <span>Aims and Scope</span>
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 font-serif leading-relaxed text-justify">
            <EditableText
              id="aims_p1"
              multiline
              placeholder={`${OFFICIAL_JOURNAL_TITLE} invites original research articles, conceptual papers, methodological studies, and review essays across the following core disciplinary and interdisciplinary areas:`}
            />
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {scopeAreas.map((area, idx) => (
              <div
                key={`about-scope-${idx}`}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200/80 dark:border-stone-800 text-xs sm:text-sm text-stone-800 dark:text-stone-200"
              >
                <span className="w-6 h-6 rounded-md bg-[#1c355e]/10 dark:bg-sky-900/50 text-[#1c355e] dark:text-sky-300 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="font-medium leading-snug pt-0.5">{area}</span>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION D & E: PUBLICATION FREQUENCY + LANGUAGE AND FORMAT */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-stone-200 dark:border-stone-800 pt-7">
          <section className="p-5 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-[#1c355e] text-white text-xs font-bold flex items-center justify-center shrink-0">
                D
              </span>
              <h2 className="font-serif text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#1c355e] dark:text-sky-400" />
                <span>Publication Frequency</span>
              </h2>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#1c355e] dark:text-sky-300">
              <EditableText id="frequency" placeholder="Biannual (2 issues per year)" />
            </p>
            <p className="text-xs text-stone-600 dark:text-stone-400 font-serif leading-relaxed">
              <EditableText
                id="publication_schedule_note"
                multiline
                placeholder="Issues are published regularly according to the declared publication schedule in clearly numbered Volumes and Issues."
              />
            </p>
          </section>

          <section className="p-5 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-[#1c355e] text-white text-xs font-bold flex items-center justify-center shrink-0">
                E
              </span>
              <h2 className="font-serif text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-[#1c355e] dark:text-sky-400" />
                <span>Language and Format</span>
              </h2>
            </div>
            <div className="text-xs sm:text-sm text-stone-800 dark:text-stone-200 space-y-1">
              <div>
                <strong>Language:</strong>{' '}
                <EditableText id="publication_language" placeholder="English" />
              </div>
              <div>
                <strong>Format:</strong>{' '}
                <EditableText id="publication_format" placeholder="Online (Open Access PDF)" />
              </div>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 font-serif leading-relaxed">
              <EditableText
                id="access_model_description"
                multiline
                placeholder="All published articles are freely accessible online in downloadable PDF format without subscription barriers."
              />
            </p>
          </section>
        </div>

        {/* SECTION F: PUBLISHER INFORMATION */}
        <section className="space-y-4 border-t border-stone-200 dark:border-stone-800 pt-7">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-[#1c355e] text-white text-xs font-bold flex items-center justify-center shrink-0">
              F
            </span>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#1c355e] dark:text-sky-400" />
              <span>Publisher Information</span>
            </h2>
          </div>

          <div className="bg-stone-50 dark:bg-stone-850 rounded-xl border border-stone-200 dark:border-stone-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start gap-5">
              {content.publisher_logo_url && (
                <img
                  src={content.publisher_logo_url}
                  alt="Publisher Logo"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-xl object-contain bg-white p-2 border border-stone-200 dark:border-stone-700 shrink-0"
                />
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 text-xs sm:text-sm">
                <div className="space-y-0.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500">
                    Publisher Name
                  </div>
                  <div className="font-bold text-stone-900 dark:text-stone-100">
                    <EditableText id="publisher_name" placeholder={content.publisher || 'Tamralipta Mahavidyalaya'} />
                  </div>
                </div>

                {content.publisher_organization && (
                  <div className="space-y-0.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500">
                      Publishing Organisation
                    </div>
                    <div className="font-semibold text-stone-800 dark:text-stone-200">
                      <EditableText id="publisher_organization" placeholder="Tamralipta Mahavidyalaya" />
                    </div>
                  </div>
                )}

                {content.publisher_designation && (
                  <div className="space-y-0.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500">
                      Publisher Designation
                    </div>
                    <div className="font-medium text-stone-800 dark:text-stone-200">
                      <EditableText id="publisher_designation" placeholder="Publisher" />
                    </div>
                  </div>
                )}

                <div className="space-y-0.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500">
                    Official Contact Email
                  </div>
                  <div className="font-mono text-[#1c355e] dark:text-sky-400 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <EditableText id="publisher_email" placeholder="chsshtmv@gmail.com" />
                  </div>
                </div>

                {content.publisher_phone && (
                  <div className="space-y-0.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500">
                      Contact Phone
                    </div>
                    <div className="font-mono text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <EditableText id="publisher_phone" placeholder="" />
                    </div>
                  </div>
                )}

                <div className="sm:col-span-2 space-y-0.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500">
                    Complete Postal Address
                  </div>
                  <div className="text-stone-800 dark:text-stone-200 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                    <EditableText
                      id="publisher_address"
                      multiline
                      placeholder="Tamralipta Mahavidyalaya, Tamluk, Purba Medinipur, West Bengal – 721636, India"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Admin-Approved Signed Publisher Consent Letter (Shown only when uploaded & approved) */}
            {consentUrl && (
              <div className="pt-4 border-t border-stone-200 dark:border-stone-700 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <FileText className="w-4 h-4 text-[#1c355e] dark:text-sky-400 shrink-0" />
                  <div>
                    <div className="font-bold text-stone-900 dark:text-stone-100">
                      {content.publisher_consent_filename || 'Signed Publisher Consent Letter'}
                    </div>
                    <div className="text-[11px] text-stone-500">
                      Official Publisher Authorization Document
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={consentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-[#1c355e] dark:text-sky-300 hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </a>
                  <a
                    href={consentUrl}
                    download={content.publisher_consent_filename || 'CHSSH-Publisher-Consent-Letter.pdf'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#1c355e] hover:bg-[#102344] text-white"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Publication Ethics & Peer Review Summary */}
        <section className="space-y-3 border-t border-stone-200 dark:border-stone-800 pt-7">
          <h2 className="font-serif text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1c355e] dark:text-sky-400" />
            <span>
              <EditableText id="about_policies_title" placeholder="Publication Ethics & Peer Review Standards" />
            </span>
          </h2>
          <div className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 font-serif leading-relaxed text-justify">
            <EditableText
              id="about_policies_text"
              multiline
              placeholder="All submitted manuscripts undergo editorial screening and double-blind peer review. Plagiarism, duplicate submission, and unethical research practices are strictly prohibited."
            />
          </div>
        </section>

        {/* Action Links */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-stone-200 dark:border-stone-800">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setActiveTab('aims');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-1.5 text-xs font-bold text-[#1c355e] dark:text-sky-400 hover:underline cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Aims &amp; Scope</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('editorial');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-1.5 text-xs font-bold text-[#1c355e] dark:text-sky-400 hover:underline cursor-pointer"
            >
              <span>Editorial Board</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab('submit');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#1c355e] hover:bg-[#102344] text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition"
          >
            <span>Submit Your Manuscript</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>
    </div>
  );
};

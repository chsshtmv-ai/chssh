import React, { useMemo, useState } from 'react';
import { useJournal } from '../../../context/JournalContext';
import { OFFICIAL_JOURNAL_TITLE, initialJournalContent } from '../../../data/defaultContent';
import { ImageUploadField } from '../ImageUploadField';
import { AdminConfirmModal } from '../AdminConfirmModal';
import { validatePublisherConsentImageFile } from '../../../services/publisherConsentService';
import {
  Settings,
  Building2,
  BookOpen,
  Send,
  ShieldCheck,
  Menu,
  Layout,
  Palette,
  Search,
  CheckCircle2,
  AlertTriangle,
  UploadCloud,
  Image as ImageIcon,
  Eye,
  EyeOff,
  Globe,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Megaphone,
  Loader2,
  Sparkles,
  Plus,
  Trash2
} from 'lucide-react';

export type IssnCmsMode =
  | 'general'
  | 'journal_info'
  | 'publisher'
  | 'submission'
  | 'policy'
  | 'navigation'
  | 'footer'
  | 'branding'
  | 'seo'
  | 'issn'
  | 'announcements';

interface NavMenuItemConfig {
  id: string;
  label: string;
  enabled: boolean;
}

const DEFAULT_NAV_ITEMS: NavMenuItemConfig[] = [
  { id: 'home', label: 'Home', enabled: true },
  { id: 'about', label: 'About the Journal', enabled: true },
  { id: 'current', label: 'Current Issue', enabled: true },
  { id: 'aims', label: 'Aims & Scope', enabled: true },
  { id: 'guidelines', label: 'Author Guidelines', enabled: true },
  { id: 'editorial', label: 'Editorial Board', enabled: true },
  { id: 'archive', label: 'Archives', enabled: true },
  { id: 'downloads', label: 'Downloads', enabled: true },
  { id: 'track', label: 'Track Status', enabled: true },
  { id: 'contact', label: 'Contact', enabled: true }
];

const isValidHttpUrl = (value?: string): boolean => {
  if (!value || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

export const AdminIssnPublisherSeoManager: React.FC<{ mode: IssnCmsMode }> = ({ mode }) => {
  const {
    draftContent,
    updateDraftContentText,
    publishDraftToFirestore,
    isPublishingDraft,
    editorialBoard,
    articles,
    issues,
    adminConsentImage,
    draftConsentImage,
    uploadPublisherConsentImage,
    publishPublisherConsentImage,
    unpublishPublisherConsentImage,
    deletePublisherConsentImage
  } = useJournal();

  const [consentUploading, setConsentUploading] = useState(false);
  const [consentActionLoading, setConsentActionLoading] = useState<'publish' | 'unpublish' | 'delete' | null>(null);
  const [showDeleteConsentModal, setShowDeleteConsentModal] = useState(false);
  const [deleteConsentError, setDeleteConsentError] = useState<string | null>(null);
  const [showConsentPreview, setShowConsentPreview] = useState(true);
  const [previewSource, setPreviewSource] = useState<'draft' | 'live'>('draft');
  const [consentMsg, setConsentMsg] = useState<string | null>(null);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [syncAppliedMsg, setSyncAppliedMsg] = useState<string | null>(null);
  const [headerSaveMsg, setHeaderSaveMsg] = useState<string | null>(null);
  const [headerSaveError, setHeaderSaveError] = useState<string | null>(null);

  // Parse nav items JSON safely
  const navItems: NavMenuItemConfig[] = useMemo(() => {
    try {
      if (draftContent.nav_items_json) {
        const parsed = JSON.parse(draftContent.nav_items_json);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((i: any) => i && i.id !== 'advisory' && !/advisory/i.test(String(i.label || '')));
        }
      }
    } catch {
      // fallback
    }
    return DEFAULT_NAV_ITEMS;
  }, [draftContent.nav_items_json]);

  const saveNavItems = (items: NavMenuItemConfig[]) => {
    updateDraftContentText('nav_items_json', JSON.stringify(items));
  };

  // Parse footer useful links JSON safely
  const footerLinks: Array<{ label: string; url: string }> = useMemo(() => {
    try {
      if (draftContent.footer_useful_links_json) {
        const parsed = JSON.parse(draftContent.footer_useful_links_json);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  }, [draftContent.footer_useful_links_json]);

  const saveFooterLinks = (links: Array<{ label: string; url: string }>) => {
    updateDraftContentText('footer_useful_links_json', JSON.stringify(links));
  };

  // Upload Original Publisher Consent Letter Image (any filename; validated by actual image bytes & size)
  const handleConsentImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setConsentError(null);
    setConsentMsg(null);

    const validation = await validatePublisherConsentImageFile(file);
    if (!validation.valid) {
      setConsentError(validation.error || 'Please upload a valid JPG, JPEG, PNG, or WEBP image.');
      e.target.value = '';
      return;
    }

    setConsentUploading(true);
    try {
      const result = await uploadPublisherConsentImage(file);
      if (result.success) {
        setPreviewSource('draft');
        setShowConsentPreview(true);
        const displayFileName = result.record?.fileName || file.name || 'image';
        setConsentMsg(
          `Uploaded "${displayFileName}" as a draft. Inspect the preview below, then click "Publish Image" to display it live on About the Journal → Publisher Information.`
        );
      } else {
        setConsentError(result.error || 'Failed to upload Publisher Consent Letter image.');
      }
    } catch (err: any) {
      setConsentError(err?.message || 'Failed to upload Publisher Consent Letter image.');
    } finally {
      setConsentUploading(false);
      e.target.value = '';
    }
  };

  const handlePublishConsentImage = async () => {
    setConsentError(null);
    setConsentMsg(null);
    setConsentActionLoading('publish');
    try {
      const source = draftConsentImage || adminConsentImage || undefined;
      const result = await publishPublisherConsentImage(source);
      if (result.success) {
        setPreviewSource('live');
        setShowConsentPreview(true);
        setConsentMsg(
          'Publisher Consent Letter image is now published live under About the Journal → Publisher Information.'
        );
      } else {
        setConsentError(result.error || 'Failed to publish Publisher Consent Letter image.');
      }
    } catch (err: any) {
      setConsentError(err?.message || 'Failed to publish Publisher Consent Letter image.');
    } finally {
      setConsentActionLoading(null);
    }
  };

  const handleUnpublishConsentImage = async () => {
    setConsentError(null);
    setConsentMsg(null);
    setConsentActionLoading('unpublish');
    try {
      const result = await unpublishPublisherConsentImage();
      if (result.success) {
        setConsentMsg(
          'Publisher Consent Letter image has been unpublished and hidden from the public website. You can republish or upload a replacement anytime.'
        );
      } else {
        setConsentError(result.error || 'Failed to unpublish Publisher Consent Letter image.');
      }
    } catch (err: any) {
      setConsentError(err?.message || 'Failed to unpublish Publisher Consent Letter image.');
    } finally {
      setConsentActionLoading(null);
    }
  };

  const handleConfirmDeleteConsentImage = async () => {
    setDeleteConsentError(null);
    setConsentError(null);
    setConsentMsg(null);
    setConsentActionLoading('delete');
    try {
      const result = await deletePublisherConsentImage();
      if (result.success) {
        setShowDeleteConsentModal(false);
        setShowConsentPreview(false);
        setConsentMsg(
          'Publisher Consent Letter image has been permanently deleted from Firebase Firestore and Storage. A metadata backup was recorded in the Recovery Bin.'
        );
      } else {
        setDeleteConsentError(result.error || 'Failed to delete Publisher Consent Letter image.');
      }
    } catch (err: any) {
      setDeleteConsentError(err?.message || 'Failed to delete Publisher Consent Letter image.');
    } finally {
      setConsentActionLoading(null);
    }
  };

  // Apply ISSN-compliant official defaults into Draft without touching existing papers/board
  const handleApplyOfficialIssnDefaults = () => {
    const keysToSync: Array<keyof typeof initialJournalContent> = [
      'journal_name',
      'journal_title',
      'journal_short_name',
      'journal_abbreviation',
      'top_announcement_bar_text',
      'hero_title',
      'editorial_title',
      'editorial_members_title',
      'about_title',
      'aims_scope_areas',
      'seo_title',
      'seo_description',
      'seo_og_title',
      'seo_og_description',
      'pdf_header_text',
      'pdf_footer_text',
      'footer_copyright'
    ];
    keysToSync.forEach((key) => {
      const val = initialJournalContent[key];
      if (typeof val === 'string') {
        updateDraftContentText(key, val);
      }
    });
    if (!draftContent.issn_online || /0000|3048|2583|yet to assign/i.test(draftContent.issn_online)) {
      updateDraftContentText('issn_online', 'Applied for');
    }
    if (!draftContent.issn_print || /0000|3048|2583|yet to assign/i.test(draftContent.issn_print)) {
      updateDraftContentText('issn_print', 'Not applicable (Online-only)');
    }
    setSyncAppliedMsg(
      'Official ISSN title, 12 Aims & Scope areas, Editorial Board heading, SEO metadata, and PDF template headers loaded into Draft. Click "Publish Changes" in the toolbar above to save them to Firestore.'
    );
    setTimeout(() => setSyncAppliedMsg(null), 8000);
  };

  // Live ISSN Compliance Audit Metrics
  const complianceChecks = useMemo(() => {
    const publishedBoard = editorialBoard.filter((m) => m.isActive !== false && m.isPublished !== false);
    const urlCount = publishedBoard.filter((m) => isValidHttpUrl(m.profileUrl)).length;
    const intlCount = publishedBoard.filter(
      (m) => m.isInternational || (m.country && m.country.trim().toLowerCase() !== 'india')
    ).length;
    const titleExact = (draftContent.journal_name || '').trim() === OFFICIAL_JOURNAL_TITLE;
    const hasPublisher = Boolean((draftContent.publisher_name || draftContent.publisher || '').trim());
    const hasPublisherAddress = Boolean((draftContent.publisher_address || '').trim());
    const hasFrequency = Boolean((draftContent.frequency || '').trim());
    const hasSubmissionEmail = Boolean((draftContent.submission_email || draftContent.contact_email || '').trim());
    const publishedPapersCount = articles.filter((a) => a.status === 'published').length;

    return [
      {
        label: 'Exact Official Journal Title',
        ok: titleExact,
        detail: titleExact
          ? OFFICIAL_JOURNAL_TITLE
          : `Current draft value differs ("${draftContent.journal_name || 'empty'}")`
      },
      {
        label: 'ISSN (Online & Print) Honesty Check',
        ok: !/0000|3048-9741|2583-942X/i.test(`${draftContent.issn_online || ''} ${draftContent.issn_print || ''}`),
        detail: `Online: ${draftContent.issn_online || 'Applied for'} | Print: ${draftContent.issn_print || 'Not applicable (Online-only)'}`
      },
      {
        label: 'Publisher Full Name & Complete Postal Address',
        ok: hasPublisher && hasPublisherAddress,
        detail: hasPublisher && hasPublisherAddress
          ? `${draftContent.publisher_name || draftContent.publisher}`
          : 'Confirm exact Publisher Name, Organisation, Designation, and Postal Address in Publisher Information.'
      },
      {
        label: 'Signed Publisher Consent Letter Image',
        ok: adminConsentImage?.status === 'published' && Boolean(adminConsentImage.imageUrl),
        detail:
          adminConsentImage?.status === 'published' && adminConsentImage.imageUrl
            ? `Published Live (${adminConsentImage.fileName})`
            : draftConsentImage?.imageUrl
            ? `Draft uploaded (${draftConsentImage.fileName}) — publish it in Publisher & Consent Image.`
            : adminConsentImage?.status === 'unpublished'
            ? `Unpublished (${adminConsentImage.fileName}) — hidden from public visitors.`
            : 'Not yet uploaded — upload original image in Publisher & Consent Image.'
      },
      {
        label: 'Editorial Board — 5+ Official Institutional Profile URLs',
        ok: urlCount >= 5,
        detail: `${urlCount} verified institutional URL(s) currently saved (ISSN target: at least 5).`
      },
      {
        label: 'Editorial Board — International Representation (≥ 2 Members)',
        ok: intlCount >= 2,
        detail: `${intlCount} international member(s) published (ISSN target: at least 2).`
      },
      {
        label: 'Publication Frequency Declared',
        ok: hasFrequency,
        detail: draftContent.frequency || 'Not configured'
      },
      {
        label: 'Official Submission Email & Author Guidelines (13 Sections)',
        ok: hasSubmissionEmail,
        detail: `Submission email: ${draftContent.submission_email || draftContent.contact_email || 'chsshtmv@gmail.com'}`
      },
      {
        label: 'Published Issues & Articles in Archives',
        ok: publishedPapersCount > 0 && issues.length > 0,
        detail: `${issues.length} issue(s) and ${publishedPapersCount} published article(s) preserved in Firestore.`
      }
    ];
  }, [draftContent, editorialBoard, articles, issues, adminConsentImage, draftConsentImage]);

  // =========================================================================
  // 1. GENERAL SETTINGS
  // =========================================================================
  if (mode === 'general') {
    return (
      <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base border-b border-stone-100 dark:border-stone-800 pb-3">
          <Settings className="w-5 h-5 text-[#1c355e] dark:text-sky-400" />
          <h3>1. General Settings</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="md:col-span-2 space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">
              Official Full Journal Title (Exact ISSN Title)
            </label>
            <input
              type="text"
              value={draftContent.journal_name || ''}
              onChange={(e) => {
                updateDraftContentText('journal_name', e.target.value);
                updateDraftContentText('journal_title', e.target.value);
              }}
              className="w-full px-3 py-2 font-serif font-bold rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
            <p className="text-[11px] text-stone-500">
              Mandatory ISSN title: <code>{OFFICIAL_JOURNAL_TITLE}</code>
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Abbreviated Title</label>
            <input
              type="text"
              value={draftContent.journal_abbreviation || draftContent.journal_short_name || 'CHSSH'}
              onChange={(e) => {
                updateDraftContentText('journal_abbreviation', e.target.value);
                updateDraftContentText('journal_short_name', e.target.value);
              }}
              className="w-full px-3 py-2 font-mono font-bold rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Journal Tagline</label>
            <input
              type="text"
              value={draftContent.journal_tagline || ''}
              onChange={(e) => updateDraftContentText('journal_tagline', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Primary Contact &amp; Submission Email</label>
            <input
              type="email"
              value={draftContent.contact_email || ''}
              onChange={(e) => updateDraftContentText('contact_email', e.target.value)}
              className="w-full px-3 py-2 font-mono rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">DOI Prefix (Zenodo / Assigned)</label>
            <input
              type="text"
              value={draftContent.doi_prefix || ''}
              onChange={(e) => updateDraftContentText('doi_prefix', e.target.value)}
              className="w-full px-3 py-2 font-mono rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. JOURNAL INFORMATION
  // =========================================================================
  if (mode === 'journal_info') {
    const currentEstYearRaw =
      draftContent.journal_starting_year !== undefined
        ? draftContent.journal_starting_year
        : draftContent.starting_year !== undefined
        ? draftContent.starting_year
        : '2026';
    const currentEstYear = currentEstYearRaw.trim() === '2019' ? '2026' : currentEstYearRaw;
    const currentHeaderBadge =
      draftContent.header_badge !== undefined
        ? draftContent.header_badge
        : 'INTERNATIONAL SCHOLARLY JOURNAL';

    const handleEstablishmentYearChange = (val: string) => {
      updateDraftContentText('journal_starting_year', val);
      updateDraftContentText('starting_year', val);
      const trimmed = val.trim();
      updateDraftContentText('header_established', trimmed ? `ESTABLISHED ${trimmed}` : '');
    };

    const handleSaveHeaderToFirebase = async () => {
      setHeaderSaveMsg(null);
      setHeaderSaveError(null);
      const res = await publishDraftToFirestore('Updated Journal Header Information');
      if (res.success) {
        setHeaderSaveMsg('Journal Header Information saved to Firebase and published live.');
        setTimeout(() => setHeaderSaveMsg(null), 6000);
      } else {
        setHeaderSaveError(res.error || 'Unable to save to Firebase. Please verify admin Google sign-in.');
      }
    };

    return (
      <div className="space-y-6">
        {/* Editable Journal Header Information Section */}
        <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-3">
            <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base">
              <Layout className="w-5 h-5 text-[#1c355e] dark:text-sky-400" />
              <h3>Journal Header Information</h3>
            </div>
            <button
              type="button"
              disabled={isPublishingDraft}
              onClick={handleSaveHeaderToFirebase}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1c355e] hover:bg-[#102344] disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
            >
              {isPublishingDraft ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving to Firebase...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Save &amp; Publish Header</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-stone-500 dark:text-stone-400">
            Edit the top masthead classification text and establishment year displayed directly above the official journal title in the public website header.
          </p>

          {headerSaveMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{headerSaveMsg}</span>
            </div>
          )}

          {headerSaveError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{headerSaveError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="md:col-span-2 space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">
                Header Label Text
              </label>
              <input
                type="text"
                value={currentHeaderBadge}
                onChange={(e) => updateDraftContentText('header_badge', e.target.value)}
                placeholder="INTERNATIONAL SCHOLARLY JOURNAL"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850 text-stone-900 dark:text-stone-100 uppercase tracking-wide font-semibold"
              />
              <p className="text-[11px] text-stone-500">
                Displayed on the left of the masthead badge line (e.g. INTERNATIONAL SCHOLARLY JOURNAL).
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">
                Establishment Year
              </label>
              <input
                type="text"
                value={currentEstYear}
                onChange={(e) => handleEstablishmentYearChange(e.target.value)}
                placeholder="2026"
                maxLength={10}
                className="w-full px-3 py-2 font-mono font-bold rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850 text-stone-900 dark:text-stone-100"
              />
              <p className="text-[11px] text-stone-500">
                Displays as <strong>ESTABLISHED {currentEstYear || '2026'}</strong> and syncs with About the Journal.
              </p>
            </div>
          </div>

          {/* Live Header Line Preview */}
          <div className="p-3.5 rounded-lg bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 space-y-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400">
              Live Public Header Preview
            </div>
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#1c355e] dark:text-sky-400 tracking-widest uppercase">
              <span>{currentHeaderBadge.trim() || 'INTERNATIONAL SCHOLARLY JOURNAL'}</span>
              <span className="text-slate-300 dark:text-slate-600">|</span>
              <span className="text-slate-500 dark:text-slate-400">
                ESTABLISHED {currentEstYear || '2026'}
              </span>
            </div>
          </div>
        </div>

        {/* Core Journal Information Fields */}
        <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
          <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base border-b border-stone-100 dark:border-stone-800 pb-3">
            <BookOpen className="w-5 h-5 text-[#1c355e] dark:text-sky-400" />
            <h3>2. Journal Information (Displayed on About Page &amp; Masthead)</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">ISSN (Online)</label>
              <input
                type="text"
                value={draftContent.issn_online || ''}
                onChange={(e) => {
                  updateDraftContentText('issn_online', e.target.value);
                  updateDraftContentText('issn', e.target.value);
                }}
                placeholder="Applied for (or issued ISSN once assigned)"
                className="w-full px-3 py-2 font-mono rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">ISSN (Print)</label>
              <input
                type="text"
                value={draftContent.issn_print || ''}
                onChange={(e) => updateDraftContentText('issn_print', e.target.value)}
                placeholder="Not applicable (Online-only)"
                className="w-full px-3 py-2 font-mono rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Starting / Establishment Year</label>
              <input
                type="text"
                value={currentEstYear}
                onChange={(e) => handleEstablishmentYearChange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Publication Frequency</label>
              <input
                type="text"
                value={draftContent.frequency || ''}
                onChange={(e) => updateDraftContentText('frequency', e.target.value)}
                placeholder="e.g. Biannual (2 issues per year) or Quarterly"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Publication Language</label>
              <input
                type="text"
                value={draftContent.publication_language || 'English'}
                onChange={(e) => updateDraftContentText('publication_language', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Publication Format</label>
              <input
                type="text"
                value={draftContent.publication_format || 'Online (Open Access PDF)'}
                onChange={(e) => updateDraftContentText('publication_format', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Subject Area</label>
              <input
                type="text"
                value={draftContent.journal_subject || 'Social Sciences and Humanities'}
                onChange={(e) => updateDraftContentText('journal_subject', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Publication Schedule Note</label>
              <textarea
                rows={2}
                value={draftContent.publication_schedule_note || ''}
                onChange={(e) => updateDraftContentText('publication_schedule_note', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Access Model Description</label>
              <textarea
                rows={2}
                value={draftContent.access_model_description || ''}
                onChange={(e) => updateDraftContentText('access_model_description', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. PUBLISHER INFORMATION & PUBLISHER CONSENT IMAGE
  // =========================================================================
  if (mode === 'publisher') {
    const isLivePublished =
      adminConsentImage?.status === 'published' && Boolean(adminConsentImage.imageUrl);
    const hasPendingDraft =
      Boolean(draftConsentImage?.imageUrl) &&
      (!isLivePublished || draftConsentImage?.imageUrl !== adminConsentImage?.imageUrl);
    const hasAnyImage = Boolean(draftConsentImage?.imageUrl || adminConsentImage?.imageUrl);

    const previewRecord =
      hasPendingDraft && isLivePublished
        ? previewSource === 'live'
          ? adminConsentImage
          : draftConsentImage
        : draftConsentImage?.imageUrl
        ? draftConsentImage
        : adminConsentImage;

    const statusBadge = hasPendingDraft
      ? {
          label: isLivePublished ? 'New Replacement Draft Ready' : 'Draft Uploaded (Not Yet Public)',
          classes:
            'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
        }
      : isLivePublished
      ? {
          label: 'Published Live on Website',
          classes:
            'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
        }
      : adminConsentImage?.status === 'unpublished'
      ? {
          label: 'Unpublished (Hidden from Public)',
          classes:
            'bg-stone-200 text-stone-800 dark:bg-stone-800 dark:text-stone-300 border-stone-300 dark:border-stone-700'
        }
      : {
          label: 'No Image Uploaded',
          classes:
            'bg-stone-100 text-stone-600 dark:bg-stone-850 dark:text-stone-400 border-stone-200 dark:border-stone-700'
        };

    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
          <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base border-b border-stone-100 dark:border-stone-800 pb-3">
            <Building2 className="w-5 h-5 text-[#1c355e] dark:text-sky-400" />
            <h3>3. Publisher Information (ISSN India Mandatory Section)</h3>
          </div>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Updates here automatically reflect on the About the Journal page, Contact page, Footer, and future article PDF templates once published.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Full Publisher Name *</label>
              <input
                type="text"
                value={draftContent.publisher_name || draftContent.publisher || ''}
                onChange={(e) => {
                  updateDraftContentText('publisher_name', e.target.value);
                  updateDraftContentText('publisher', e.target.value);
                }}
                placeholder="Official full name of the publisher or publishing institution"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Publishing Organisation</label>
              <input
                type="text"
                value={draftContent.publisher_organization || ''}
                onChange={(e) => updateDraftContentText('publisher_organization', e.target.value)}
                placeholder="e.g. Tamralipta Mahavidyalaya"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Publisher Designation</label>
              <input
                type="text"
                value={draftContent.publisher_designation || ''}
                onChange={(e) => updateDraftContentText('publisher_designation', e.target.value)}
                placeholder="e.g. Principal / Head of Publishing Unit"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Official Publisher Contact Email</label>
              <input
                type="email"
                value={draftContent.publisher_email || ''}
                onChange={(e) => updateDraftContentText('publisher_email', e.target.value)}
                placeholder="chsshtmv@gmail.com"
                className="w-full px-3 py-2 font-mono rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Publisher Phone Number</label>
              <input
                type="text"
                value={draftContent.publisher_phone || ''}
                onChange={(e) => updateDraftContentText('publisher_phone', e.target.value)}
                placeholder="e.g. +91-..."
                className="w-full px-3 py-2 font-mono rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Complete Postal Address *</label>
              <textarea
                rows={2}
                value={draftContent.publisher_address || ''}
                onChange={(e) => updateDraftContentText('publisher_address', e.target.value)}
                placeholder="Complete institutional street address, town/city, district, state, PIN code, India"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
          </div>

          <div className="pt-2">
            <ImageUploadField
              label="Publisher Logo (Optional)"
              value={draftContent.publisher_logo_url || ''}
              personName={draftContent.publisher_name || 'Publisher'}
              onChange={(url) => updateDraftContentText('publisher_logo_url', url)}
            />
          </div>
        </div>

        {/* Publisher Consent Image Management (Original Unmodified Letter Image) */}
        <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-3">
            <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base">
              <ImageIcon className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
              <h3>Publisher Consent Image</h3>
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border ${statusBadge.classes}`}
            >
              {statusBadge.label}
            </span>
          </div>

          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            Upload any valid signed and sealed Publisher Consent Letter image in{' '}
            <strong>JPG, JPEG, PNG, or WEBP</strong> format with <strong>any filename</strong> (spaces,
            brackets, hyphens, underscores, numbers, and special characters are all supported without
            renaming). The image is stored in its original aspect ratio without cropping or alteration,
            using a unique internal storage filename while preserving your original filename as metadata.
            Only a <strong>Published</strong> image is visible to public visitors under{' '}
            <strong>About the Journal &rarr; Publisher Information</strong> with the heading{' '}
            <strong>&ldquo;Publisher Consent and Declaration&rdquo;</strong> and no download or print buttons.
          </p>

          {consentError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{consentError}</span>
            </div>
          )}

          {consentMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{consentMsg}</span>
            </div>
          )}

          {/* Action Controls: Upload/Replace, Preview Toggle, Publish/Update, Unpublish */}
          <div className="flex flex-wrap items-center gap-2.5">
            <label
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1c355e] hover:bg-[#102344] text-white text-xs font-bold cursor-pointer shadow-xs transition touch-manipulation ${
                consentUploading || consentActionLoading !== null ? 'opacity-60 pointer-events-none' : ''
              }`}
            >
              {consentUploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UploadCloud className="w-4 h-4" />
              )}
              <span>
                {consentUploading
                  ? 'Uploading Original Image...'
                  : hasAnyImage
                  ? 'Upload Replacement Image'
                  : 'Upload Consent Letter Image'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                className="sr-only"
                disabled={consentUploading || consentActionLoading !== null}
                onChange={handleConsentImageUpload}
              />
            </label>

            {hasAnyImage && (
              <button
                type="button"
                onClick={() => setShowConsentPreview((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition cursor-pointer"
              >
                {showConsentPreview ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Hide Preview</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview Image</span>
                  </>
                )}
              </button>
            )}

            {hasAnyImage && (!isLivePublished || hasPendingDraft) && (
              <button
                type="button"
                disabled={consentUploading || consentActionLoading !== null}
                onClick={handlePublishConsentImage}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition cursor-pointer"
              >
                {consentActionLoading === 'publish' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Globe className="w-3.5 h-3.5" />
                )}
                <span>
                  {consentActionLoading === 'publish'
                    ? 'Publishing...'
                    : isLivePublished && hasPendingDraft
                    ? 'Update Live Published Image'
                    : 'Publish Image'}
                </span>
              </button>
            )}

            {isLivePublished && (
              <button
                type="button"
                disabled={consentUploading || consentActionLoading !== null}
                onClick={handleUnpublishConsentImage}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/40 disabled:opacity-60 text-amber-900 dark:text-amber-200 text-xs font-bold transition cursor-pointer"
              >
                {consentActionLoading === 'unpublish' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
                <span>{consentActionLoading === 'unpublish' ? 'Unpublishing...' : 'Unpublish Image'}</span>
              </button>
            )}

            {hasAnyImage && (
              <button
                type="button"
                disabled={consentUploading || consentActionLoading !== null}
                onClick={() => {
                  setDeleteConsentError(null);
                  setShowDeleteConsentModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-900/40 disabled:opacity-60 text-red-700 dark:text-red-300 text-xs font-bold transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Image</span>
              </button>
            )}
          </div>

          {/* Exact-Ratio Document Preview */}
          {showConsentPreview && previewRecord?.imageUrl && (
            <div className="space-y-3 pt-2 border-t border-stone-100 dark:border-stone-800">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="font-semibold text-stone-700 dark:text-stone-300">
                  Public Display Preview ({hasPendingDraft && previewSource === 'draft' ? 'Draft Replacement' : isLivePublished ? 'Currently Published Live' : 'Saved Unpublished Image'})
                </div>
                {hasPendingDraft && isLivePublished && (
                  <div className="inline-flex items-center rounded-lg border border-stone-200 dark:border-stone-700 overflow-hidden text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setPreviewSource('draft')}
                      className={`px-2.5 py-1 cursor-pointer transition ${
                        previewSource === 'draft'
                          ? 'bg-[#1c355e] text-white'
                          : 'bg-stone-50 dark:bg-stone-850 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      Draft Replacement
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewSource('live')}
                      className={`px-2.5 py-1 cursor-pointer transition ${
                        previewSource === 'live'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-stone-50 dark:bg-stone-850 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      Live Published
                    </button>
                  </div>
                )}
              </div>

              <div className="p-4 sm:p-6 rounded-xl bg-stone-50 dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 space-y-3">
                <h4 className="font-serif text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                  Publisher Consent and Declaration
                </h4>
                <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-3 sm:p-5">
                  <img
                    src={previewRecord.imageUrl}
                    alt="Publisher Consent and Declaration"
                    className="w-full h-auto max-w-2xl mx-auto block object-contain"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-500 dark:text-stone-400">
                  <span>
                    <strong>File:</strong>{' '}
                    <span className="font-mono">{previewRecord.fileName}</span>
                  </span>
                  {previewRecord.fileSize && (
                    <span>
                      <strong>Size:</strong> {previewRecord.fileSize}
                    </span>
                  )}
                  {previewRecord.publishedAt && previewRecord.status === 'published' && (
                    <span>
                      <strong>Published:</strong>{' '}
                      {new Date(previewRecord.publishedAt).toLocaleString()}
                    </span>
                  )}
                  {previewRecord.updatedAt && (
                    <span>
                      <strong>Updated:</strong>{' '}
                      {new Date(previewRecord.updatedAt).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          <p className="text-[11px] text-stone-500">
            Accepted formats: JPG, JPEG, PNG, WEBP (max 20 MB). Stored in existing Firebase Cloud Storage and Firestore (<code>publisher_consent/active</code>). Publish, Unpublish, Replace, and Delete take effect immediately.
          </p>
        </div>

        <AdminConfirmModal
          isOpen={showDeleteConsentModal}
          title="Delete Publisher Consent Image?"
          itemName={previewRecord?.fileName || draftConsentImage?.fileName || adminConsentImage?.fileName || 'Publisher Consent Letter Image'}
          itemType="Publisher Consent Image"
          description="This will permanently delete the uploaded Publisher Consent Letter image from Firebase Firestore and Firebase Storage, removing it from About the Journal → Publisher Information immediately."
          recoveryNote="A backup record will be saved in the Recovery Bin and logged in the Admin Activity History."
          confirmLabel="Delete Image Permanently"
          variant="danger"
          isLoading={consentActionLoading === 'delete'}
          errorMessage={deleteConsentError}
          onCancel={() => {
            if (consentActionLoading !== 'delete') {
              setShowDeleteConsentModal(false);
              setDeleteConsentError(null);
            }
          }}
          onConfirm={handleConfirmDeleteConsentImage}
        />
      </div>
    );
  }

  // =========================================================================
  // 9. SUBMISSION GUIDELINES
  // =========================================================================
  if (mode === 'submission') {
    return (
      <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base border-b border-stone-100 dark:border-stone-800 pb-3">
          <Send className="w-5 h-5 text-[#1c355e] dark:text-sky-400" />
          <h3>9. Submission Guidelines &amp; Manuscript Submission Details</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Section Heading</label>
            <input
              type="text"
              value={draftContent.submission_details_title || 'Manuscript Submission Details'}
              onChange={(e) => updateDraftContentText('submission_details_title', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Official Submission Email</label>
            <input
              type="email"
              value={draftContent.submission_email || 'chsshtmv@gmail.com'}
              onChange={(e) => updateDraftContentText('submission_email', e.target.value)}
              className="w-full px-3 py-2 font-mono rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Accepted File Formats</label>
            <textarea
              rows={2}
              value={draftContent.submission_accepted_formats || ''}
              onChange={(e) => updateDraftContentText('submission_accepted_formats', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Manuscript Preparation Requirements</label>
            <textarea
              rows={3}
              value={draftContent.submission_preparation_summary || ''}
              onChange={(e) => updateDraftContentText('submission_preparation_summary', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Required Author Information</label>
            <textarea
              rows={3}
              value={draftContent.submission_required_author_info || ''}
              onChange={(e) => updateDraftContentText('submission_required_author_info', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Submission Procedure</label>
            <textarea
              rows={3}
              value={draftContent.submission_procedure || ''}
              onChange={(e) => updateDraftContentText('submission_procedure', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Editorial Contact Box</label>
            <textarea
              rows={2}
              value={draftContent.submission_editorial_contact || ''}
              onChange={(e) => updateDraftContentText('submission_editorial_contact', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 10. PUBLICATION POLICY
  // =========================================================================
  if (mode === 'policy') {
    const policyFields = [
      { key: 'policy_peer_review', label: 'Peer Review Policy (Double-Blind)' },
      { key: 'policy_plagiarism', label: 'Plagiarism & Originality Policy' },
      { key: 'policy_open_access', label: 'Open Access Policy' },
      { key: 'policy_copyright', label: 'Copyright & Author Licensing Policy' },
      { key: 'policy_ethics_malpractice', label: 'Publication Ethics & Malpractice Statement' },
      { key: 'policy_archiving', label: 'Digital Archiving Policy' }
    ] as const;

    return (
      <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base border-b border-stone-100 dark:border-stone-800 pb-3">
          <ShieldCheck className="w-5 h-5 text-[#1c355e] dark:text-sky-400" />
          <h3>10. Publication Policy (Peer Review, Plagiarism, Ethics, Open Access &amp; Copyright)</h3>
        </div>
        <div className="space-y-4 text-xs">
          {policyFields.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">{field.label}</label>
              <textarea
                rows={3}
                value={draftContent[field.key] || ''}
                onChange={(e) => updateDraftContentText(field.key, e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850 leading-relaxed"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 16. NAVIGATION MENU MANAGEMENT
  // =========================================================================
  if (mode === 'navigation') {
    const moveNav = (idx: number, dir: -1 | 1) => {
      const target = idx + dir;
      if (target < 0 || target >= navItems.length) return;
      const copy = [...navItems];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      saveNavItems(copy);
    };

    return (
      <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base">
            <Menu className="w-5 h-5 text-[#1c355e] dark:text-sky-400" />
            <h3>16. Navigation Menu Management</h3>
          </div>
          <button
            type="button"
            onClick={() => saveNavItems(DEFAULT_NAV_ITEMS)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default Menu</span>
          </button>
        </div>
        <p className="text-xs text-stone-500">
          Rename, reorder, or show/hide items in the top navigation bar. (Legacy &ldquo;Advisory Board&rdquo; menu items are permanently excluded for ISSN compliance.)
        </p>

        <div className="space-y-2">
          {navItems.map((item, idx) => (
            <div
              key={item.id}
              className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-850 flex flex-wrap items-center gap-3 text-xs"
            >
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveNav(idx, -1)}
                  className="p-1 rounded hover:bg-stone-200 dark:hover:bg-stone-700 disabled:opacity-30 cursor-pointer"
                  title="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === navItems.length - 1}
                  onClick={() => moveNav(idx, 1)}
                  className="p-1 rounded hover:bg-stone-200 dark:hover:bg-stone-700 disabled:opacity-30 cursor-pointer"
                  title="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-stone-200/70 dark:bg-stone-800 text-stone-600 dark:text-stone-400">
                {item.id}
              </span>
              <input
                type="text"
                value={item.label}
                onChange={(e) => {
                  const copy = [...navItems];
                  copy[idx] = { ...copy[idx], label: e.target.value };
                  saveNavItems(copy);
                }}
                className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900"
              />
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={item.enabled}
                  onChange={(e) => {
                    const copy = [...navItems];
                    copy[idx] = { ...copy[idx], enabled: e.target.checked };
                    saveNavItems(copy);
                  }}
                />
                <span>{item.enabled ? 'Visible' : 'Hidden'}</span>
              </label>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 17. FOOTER MANAGEMENT
  // =========================================================================
  if (mode === 'footer') {
    return (
      <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base border-b border-stone-100 dark:border-stone-800 pb-3">
          <Layout className="w-5 h-5 text-[#1c355e] dark:text-sky-400" />
          <h3>17. Footer Management</h3>
        </div>
        <div className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Footer Journal Summary</label>
            <textarea
              rows={2}
              value={draftContent.footer_description || ''}
              onChange={(e) => updateDraftContentText('footer_description', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Copyright Notice</label>
            <input
              type="text"
              value={draftContent.footer_copyright || ''}
              onChange={(e) => updateDraftContentText('footer_copyright', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Academic &amp; Open Access Disclaimer</label>
            <textarea
              rows={2}
              value={draftContent.footer_disclaimer || ''}
              onChange={(e) => updateDraftContentText('footer_disclaimer', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>

          {/* Useful External Links */}
          <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-stone-700 dark:text-stone-300">
                Additional Useful / Social Links (Optional)
              </label>
              <button
                type="button"
                onClick={() => saveFooterLinks([...footerLinks, { label: '', url: 'https://' }])}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1c355e] text-white font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Link</span>
              </button>
            </div>
            {footerLinks.map((link, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Link Label (e.g. Institutional Website)"
                  value={link.label}
                  onChange={(e) => {
                    const copy = [...footerLinks];
                    copy[idx] = { ...copy[idx], label: e.target.value };
                    saveFooterLinks(copy);
                  }}
                  className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
                />
                <input
                  type="url"
                  placeholder="https://..."
                  value={link.url}
                  onChange={(e) => {
                    const copy = [...footerLinks];
                    copy[idx] = { ...copy[idx], url: e.target.value };
                    saveFooterLinks(copy);
                  }}
                  className="flex-1 min-w-[180px] px-3 py-1.5 font-mono rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
                />
                <button
                  type="button"
                  onClick={() => saveFooterLinks(footerLinks.filter((_, i) => i !== idx))}
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                  title="Remove link"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 18. LOGO & BRANDING MANAGEMENT
  // =========================================================================
  if (mode === 'branding') {
    return (
      <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base border-b border-stone-100 dark:border-stone-800 pb-3">
          <Palette className="w-5 h-5 text-[#1c355e] dark:text-sky-400" />
          <h3>18. Logo, Header Strip &amp; Branding Management</h3>
        </div>
        <div className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">
              Top Announcement Bar Text (Maroon Strip)
            </label>
            <input
              type="text"
              value={draftContent.top_announcement_bar_text || OFFICIAL_JOURNAL_TITLE}
              onChange={(e) => updateDraftContentText('top_announcement_bar_text', e.target.value)}
              className="w-full px-3 py-2 font-serif font-semibold rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>

          <ImageUploadField
            label="Official Journal Logo"
            value={draftContent.journal_logo_url || ''}
            personName="CHSSH"
            onChange={(url) => updateDraftContentText('journal_logo_url', url)}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Crest Initials</label>
              <input
                type="text"
                value={draftContent.journal_crest_text || 'CHSSH'}
                onChange={(e) => updateDraftContentText('journal_crest_text', e.target.value)}
                className="w-full px-3 py-2 font-mono font-bold uppercase rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Header Badge</label>
              <input
                type="text"
                value={draftContent.header_badge || ''}
                onChange={(e) => updateDraftContentText('header_badge', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">Header Access Tag</label>
              <input
                type="text"
                value={draftContent.header_access_badge || 'Open Access (Online)'}
                onChange={(e) => updateDraftContentText('header_access_badge', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 19. SEO & METADATA SETTINGS
  // =========================================================================
  if (mode === 'seo') {
    return (
      <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base border-b border-stone-100 dark:border-stone-800 pb-3">
          <Search className="w-5 h-5 text-[#1c355e] dark:text-sky-400" />
          <h3>19. SEO &amp; Metadata Settings</h3>
        </div>
        <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Google Search Console Verification Tag is permanently preserved in <code>index.html</code> for <code>https://chssh.vercel.app/</code>.
          </span>
        </div>
        <div className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Browser Page Title (&lt;title&gt;)</label>
            <input
              type="text"
              value={draftContent.seo_title || OFFICIAL_JOURNAL_TITLE}
              onChange={(e) => updateDraftContentText('seo_title', e.target.value)}
              className="w-full px-3 py-2 font-semibold rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Meta Description</label>
            <textarea
              rows={3}
              value={draftContent.seo_description || ''}
              onChange={(e) => updateDraftContentText('seo_description', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Meta Keywords (comma-separated)</label>
            <input
              type="text"
              value={draftContent.seo_keywords || ''}
              onChange={(e) => updateDraftContentText('seo_keywords', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">OpenGraph Social Title</label>
              <input
                type="text"
                value={draftContent.seo_og_title || OFFICIAL_JOURNAL_TITLE}
                onChange={(e) => updateDraftContentText('seo_og_title', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300">OpenGraph Preview Image URL</label>
              <input
                type="url"
                value={draftContent.seo_og_image || ''}
                onChange={(e) => updateDraftContentText('seo_og_image', e.target.value)}
                placeholder="https://chssh.vercel.app/..."
                className="w-full px-3 py-2 font-mono rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">OpenGraph Social Description</label>
            <textarea
              rows={2}
              value={draftContent.seo_og_description || ''}
              onChange={(e) => updateDraftContentText('seo_og_description', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ANNOUNCEMENTS
  // =========================================================================
  if (mode === 'announcements') {
    return (
      <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base border-b border-stone-100 dark:border-stone-800 pb-3">
          <Megaphone className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          <h3>Website Announcements &amp; Call for Papers</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Announcement Badge</label>
            <input
              type="text"
              value={draftContent.home_announcement_badge || ''}
              onChange={(e) => updateDraftContentText('home_announcement_badge', e.target.value)}
              placeholder="Call for Papers"
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Announcement Headline</label>
            <input
              type="text"
              value={draftContent.home_announcement_title || ''}
              onChange={(e) => updateDraftContentText('home_announcement_title', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">Announcement Details</label>
            <textarea
              rows={3}
              value={draftContent.home_announcement_text || ''}
              onChange={(e) => updateDraftContentText('home_announcement_text', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="md:col-span-2">
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={draftContent.show_announcements !== 'false'}
                onChange={(e) => updateDraftContentText('show_announcements', e.target.checked ? 'true' : 'false')}
              />
              <span>Display Announcement Banner on Homepage</span>
            </label>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 20. ISSN COMPLIANCE INFORMATION & ARTICLE PDF TEMPLATE SETTINGS
  // =========================================================================
  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base">
            <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3>20. ISSN India Compliance Readiness &amp; Sync</h3>
          </div>
          <button
            type="button"
            onClick={handleApplyOfficialIssnDefaults}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Sync Official ISSN Title &amp; Defaults to Draft</span>
          </button>
        </div>

        {syncAppliedMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200">
            {syncAppliedMsg}
          </div>
        )}

        <div className="divide-y divide-stone-100 dark:divide-stone-800 border border-stone-200 dark:border-stone-800 rounded-xl overflow-hidden text-xs">
          {complianceChecks.map((item) => (
            <div
              key={item.label}
              className="p-3.5 flex items-start justify-between gap-3 bg-stone-50/50 dark:bg-stone-850/50"
            >
              <div className="space-y-0.5">
                <div className="font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  {item.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <span>{item.label}</span>
                </div>
                <div className="text-[11px] text-stone-600 dark:text-stone-400 pl-6">{item.detail}</div>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                  item.ok
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                {item.ok ? 'READY' : 'ACTION NEEDED'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Article PDF Template Header / Footer Settings (Future Publications) */}
      <div className="bg-white dark:bg-stone-900 rounded-xl p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-4 text-xs">
        <h4 className="font-serif font-bold text-base text-stone-900 dark:text-stone-100 border-b border-stone-100 dark:border-stone-800 pb-2.5">
          Article PDF Template Settings (For Future Publications)
        </h4>
        <p className="text-stone-500">
          Customize the journal header, footer, and access line used in newly generated PDF templates. Previously uploaded published PDFs remain completely untouched.
        </p>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">PDF Header Title</label>
            <input
              type="text"
              value={draftContent.pdf_header_text || OFFICIAL_JOURNAL_TITLE}
              onChange={(e) => updateDraftContentText('pdf_header_text', e.target.value)}
              className="w-full px-3 py-2 font-serif font-bold rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">PDF Running Footer Text</label>
            <input
              type="text"
              value={draftContent.pdf_footer_text || `${OFFICIAL_JOURNAL_TITLE} | https://chssh.vercel.app/`}
              onChange={(e) => updateDraftContentText('pdf_footer_text', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-stone-700 dark:text-stone-300">PDF Open Access / License Line</label>
            <input
              type="text"
              value={draftContent.pdf_license_line || 'Open Access Online Publication'}
              onChange={(e) => updateDraftContentText('pdf_license_line', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

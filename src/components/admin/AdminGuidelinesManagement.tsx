import React, { useState, useEffect, useRef } from 'react';
import { useJournal } from '../../context/JournalContext';
import {
  GuidelineAttachment,
  GuidelineBlock,
  GuidelineBlockType,
  GuidelineDocument,
  GuidelineLinkItem,
  GuidelineSection,
  GuidelineSlug
} from '../../types';
import {
  GUIDELINE_META,
  GUIDELINE_SLUGS,
  buildDraftFromExistingCms,
  createEmptyGuidelineDocument,
  generateGuidelineId,
  sanitizeSafeHref
} from '../../utils/guidelineUtils';
import { GuidelineContentRenderer } from '../GuidelineContentRenderer';
import { AdminConfirmModal } from './AdminConfirmModal';
import {
  BookOpen,
  Send,
  ShieldCheck,
  FileSpreadsheet,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  UploadCloud,
  Download,
  Table as TableIcon,
  ListOrdered,
  List,
  Link as LinkIcon,
  Type,
  Heading2,
  Info,
  Bold,
  Italic,
  RefreshCw,
  FileText,
  Globe,
  X
} from 'lucide-react';

const TAB_ICONS: Record<GuidelineSlug, React.FC<{ className?: string }>> = {
  author_guidelines: BookOpen,
  submission_guidelines: Send,
  publication_ethics: ShieldCheck,
  manuscript_template: FileSpreadsheet
};

export const AdminGuidelinesManagement: React.FC = () => {
  const {
    content,
    uploadedAssets,
    publishedGuidelines,
    adminGuidelines,
    guidelineDrafts,
    saveGuidelineDraft,
    publishGuideline,
    unpublishGuideline,
    deleteGuideline,
    uploadGuidelineAttachment
  } = useJournal();

  const [activeSlug, setActiveSlug] = useState<GuidelineSlug>('author_guidelines');
  const [workingDoc, setWorkingDoc] = useState<GuidelineDocument>(() =>
    createEmptyGuidelineDocument('author_guidelines')
  );
  const [hasLocalEdits, setHasLocalEdits] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isUnpublishing, setIsUnpublishing] = useState(false);
  const [isDeletingGuideline, setIsDeletingGuideline] = useState(false);
  const [showDeleteGuidelineModal, setShowDeleteGuidelineModal] = useState(false);
  const [deleteGuidelineError, setDeleteGuidelineError] = useState<string | null>(null);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [replacingAttachmentId, setReplacingAttachmentId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Inline link inserter state (avoids browser prompt dialogs)
  const [linkModalTarget, setLinkModalTarget] = useState<{ sectionId: string; blockId: string } | null>(null);
  const [inlineLinkLabel, setInlineLinkLabel] = useState('');
  const [inlineLinkUrl, setInlineLinkUrl] = useState('https://');

  // External attachment link form
  const [showAddLinkAttachment, setShowAddLinkAttachment] = useState(false);
  const [extAttTitle, setExtAttTitle] = useState('');
  const [extAttDesc, setExtAttDesc] = useState('');
  const [extAttUrl, setExtAttUrl] = useState('https://');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync working editor document when switching tabs or when remote data loads (unless user has unsaved local edits)
  useEffect(() => {
    if (hasLocalEdits) return;
    const source =
      guidelineDrafts[activeSlug] ||
      adminGuidelines[activeSlug] ||
      publishedGuidelines[activeSlug] ||
      createEmptyGuidelineDocument(activeSlug);

    setWorkingDoc({
      ...source,
      sections: Array.isArray(source.sections) ? source.sections : [],
      attachments: Array.isArray(source.attachments) ? source.attachments : []
    });
  }, [activeSlug, guidelineDrafts, adminGuidelines, publishedGuidelines, hasLocalEdits]);

  const handleTabSwitch = (slug: GuidelineSlug) => {
    if (slug === activeSlug) return;
    setActiveSlug(slug);
    setHasLocalEdits(false);
    setIsPreviewMode(false);
    setStatusMessage(null);
    setLinkModalTarget(null);
  };

  const updateDoc = (updater: (prev: GuidelineDocument) => GuidelineDocument) => {
    setWorkingDoc((prev) => updater(prev));
    setHasLocalEdits(true);
    setStatusMessage(null);
  };

  // --- Section operations ---
  const addSection = () => {
    const newSection: GuidelineSection = {
      id: generateGuidelineId('sec'),
      heading: `Section ${workingDoc.sections.length + 1}`,
      order: workingDoc.sections.length,
      blocks: [
        {
          id: generateGuidelineId('blk'),
          type: 'paragraph',
          text: ''
        }
      ]
    };
    updateDoc((prev) => ({
      ...prev,
      sections: [...prev.sections, newSection]
    }));
  };

  const updateSectionHeading = (sectionId: string, heading: string) => {
    updateDoc((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === sectionId ? { ...s, heading } : s))
    }));
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= workingDoc.sections.length) return;
    updateDoc((prev) => {
      const next = [...prev.sections];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return {
        ...prev,
        sections: next.map((sec, idx) => ({ ...sec, order: idx }))
      };
    });
  };

  const deleteSection = (sectionId: string) => {
    updateDoc((prev) => ({
      ...prev,
      sections: prev.sections
        .filter((s) => s.id !== sectionId)
        .map((sec, idx) => ({ ...sec, order: idx }))
    }));
  };

  // --- Block operations ---
  const addBlock = (sectionId: string, type: GuidelineBlockType) => {
    const base: GuidelineBlock = {
      id: generateGuidelineId('blk'),
      type
    };
    if (type === 'paragraph' || type === 'subheading' || type === 'callout') {
      base.text = '';
    } else if (type === 'numbered_list' || type === 'bullet_list') {
      base.items = [''];
    } else if (type === 'table') {
      base.tableHeaders = ['Column 1', 'Column 2'];
      base.tableRows = [{ cells: ['', ''] }];
    } else if (type === 'links') {
      base.links = [{ id: generateGuidelineId('lnk'), label: '', url: 'https://', description: '' }];
    }

    updateDoc((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === sectionId ? { ...s, blocks: [...s.blocks, base] } : s
      )
    }));
  };

  const updateBlock = (sectionId: string, blockId: string, updater: (b: GuidelineBlock) => GuidelineBlock) => {
    updateDoc((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === sectionId
          ? { ...s, blocks: s.blocks.map((b) => (b.id === blockId ? updater(b) : b)) }
          : s
      )
    }));
  };

  const moveBlock = (sectionId: string, blockIndex: number, direction: -1 | 1) => {
    updateDoc((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => {
        if (s.id !== sectionId) return s;
        const target = blockIndex + direction;
        if (target < 0 || target >= s.blocks.length) return s;
        const nextBlocks = [...s.blocks];
        const [moved] = nextBlocks.splice(blockIndex, 1);
        nextBlocks.splice(target, 0, moved);
        return { ...s, blocks: nextBlocks };
      })
    }));
  };

  const deleteBlock = (sectionId: string, blockId: string) => {
    updateDoc((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === sectionId ? { ...s, blocks: s.blocks.filter((b) => b.id !== blockId) } : s
      )
    }));
  };

  const appendFormattingToBlock = (sectionId: string, blockId: string, snippet: string) => {
    updateBlock(sectionId, blockId, (b) => ({
      ...b,
      text: `${b.text || ''}${b.text && !b.text.endsWith(' ') ? ' ' : ''}${snippet}`
    }));
  };

  const handleInsertInlineLink = () => {
    if (!linkModalTarget) return;
    const safeUrl = sanitizeSafeHref(inlineLinkUrl);
    if (!inlineLinkLabel.trim() || !safeUrl) {
      setStatusMessage({
        type: 'error',
        text: 'Please provide link text and a valid https://, http://, or mailto: URL.'
      });
      return;
    }
    appendFormattingToBlock(
      linkModalTarget.sectionId,
      linkModalTarget.blockId,
      `[${inlineLinkLabel.trim()}](${safeUrl})`
    );
    setLinkModalTarget(null);
    setInlineLinkLabel('');
    setInlineLinkUrl('https://');
  };

  // --- Table helpers ---
  const addTableColumn = (sectionId: string, blockId: string) => {
    updateBlock(sectionId, blockId, (b) => {
      const headers = [...(b.tableHeaders || []), `Column ${(b.tableHeaders?.length || 0) + 1}`];
      const rows = (b.tableRows || []).map((r) => ({ cells: [...(r.cells || []), ''] }));
      return { ...b, tableHeaders: headers, tableRows: rows };
    });
  };

  const removeTableColumn = (sectionId: string, blockId: string, colIdx: number) => {
    updateBlock(sectionId, blockId, (b) => {
      const headers = (b.tableHeaders || []).filter((_, i) => i !== colIdx);
      const rows = (b.tableRows || []).map((r) => ({
        cells: (r.cells || []).filter((_, i) => i !== colIdx)
      }));
      return { ...b, tableHeaders: headers, tableRows: rows };
    });
  };

  const addTableRow = (sectionId: string, blockId: string) => {
    updateBlock(sectionId, blockId, (b) => {
      const colCount = Math.max(1, (b.tableHeaders || []).length);
      return {
        ...b,
        tableRows: [...(b.tableRows || []), { cells: Array(colCount).fill('') }]
      };
    });
  };

  const removeTableRow = (sectionId: string, blockId: string, rowIdx: number) => {
    updateBlock(sectionId, blockId, (b) => ({
      ...b,
      tableRows: (b.tableRows || []).filter((_, i) => i !== rowIdx)
    }));
  };

  // --- Attachment upload / replace / external link ---
  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>, replaceId?: string | null) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploadingFile(true);
    setStatusMessage(null);
    try {
      const existing = replaceId ? workingDoc.attachments.find((a) => a.id === replaceId) : undefined;
      const res = await uploadGuidelineAttachment(
        activeSlug,
        file,
        existing?.title,
        existing?.description
      );
      if (!res.success || !res.attachment) {
        setStatusMessage({ type: 'error', text: res.error || 'Failed to upload file.' });
        return;
      }

      const uploaded = res.attachment;
      updateDoc((prev) => ({
        ...prev,
        attachments: replaceId
          ? prev.attachments.map((a) => (a.id === replaceId ? { ...uploaded, id: replaceId } : a))
          : [...prev.attachments, uploaded]
      }));
      setStatusMessage({
        type: 'success',
        text: replaceId
          ? `Replaced file with "${file.name}". Remember to Save Draft or Publish.`
          : `Uploaded "${file.name}". Remember to Save Draft or Publish.`
      });
    } finally {
      setIsUploadingFile(false);
      setReplacingAttachmentId(null);
    }
  };

  const handleAddExternalAttachment = () => {
    const safeUrl = sanitizeSafeHref(extAttUrl);
    if (!extAttTitle.trim() || !safeUrl) {
      setStatusMessage({
        type: 'error',
        text: 'Provide a title and valid https:// or http:// link for the downloadable document.'
      });
      return;
    }
    const newAtt: GuidelineAttachment = {
      id: generateGuidelineId('att'),
      title: extAttTitle.trim(),
      description: extAttDesc.trim() || undefined,
      fileName: extAttTitle.trim(),
      downloadURL: safeUrl,
      uploadedAt: new Date().toISOString()
    };
    updateDoc((prev) => ({
      ...prev,
      attachments: [...prev.attachments, newAtt]
    }));
    setExtAttTitle('');
    setExtAttDesc('');
    setExtAttUrl('https://');
    setShowAddLinkAttachment(false);
  };

  // --- Import existing CMS text into draft (non-destructive) ---
  const handleImportFromExistingCms = () => {
    const imported = buildDraftFromExistingCms(activeSlug, content, uploadedAssets);
    if (imported.sections.length === 0 && imported.attachments.length === 0) {
      setStatusMessage({
        type: 'info',
        text: 'No existing CMS text was found for this section. Use "Add Section" to start building your guideline.'
      });
      return;
    }
    setWorkingDoc(imported);
    setHasLocalEdits(true);
    setStatusMessage({
      type: 'info',
      text: `Imported ${imported.sections.length} existing CMS section(s) into your private draft. Review, edit, and click Publish when ready.`
    });
  };

  // --- Save Draft / Publish / Unpublish ---
  const handleSaveDraft = async () => {
    setIsSavingDraft(true);
    setStatusMessage(null);
    const res = await saveGuidelineDraft(workingDoc);
    setIsSavingDraft(false);
    if (res.success) {
      setHasLocalEdits(false);
      setStatusMessage({
        type: 'success',
        text: 'Draft saved privately in Firebase. Public visitors will not see draft changes until you click Publish.'
      });
    } else {
      setStatusMessage({ type: 'error', text: res.error || 'Failed to save draft.' });
    }
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    setStatusMessage(null);
    const res = await publishGuideline(workingDoc);
    setIsPublishing(false);
    if (res.success) {
      setHasLocalEdits(false);
      setStatusMessage({
        type: 'success',
        text: `Published live! "${workingDoc.title}" is now updated across all public pages.`
      });
    } else {
      setStatusMessage({ type: 'error', text: res.error || 'Failed to publish guideline.' });
    }
  };

  const handleUnpublish = async () => {
    setIsUnpublishing(true);
    setStatusMessage(null);
    const res = await unpublishGuideline(activeSlug);
    setIsUnpublishing(false);
    if (res.success) {
      setHasLocalEdits(false);
      setStatusMessage({
        type: 'info',
        text: 'Guideline unpublished. It is now hidden from public visitors while preserved in your Admin Panel.'
      });
    } else {
      setStatusMessage({ type: 'error', text: res.error || 'Failed to unpublish guideline.' });
    }
  };

  const handleConfirmDeleteGuideline = async () => {
    setIsDeletingGuideline(true);
    setDeleteGuidelineError(null);
    const res = await deleteGuideline(activeSlug);
    setIsDeletingGuideline(false);
    if (res.success) {
      setShowDeleteGuidelineModal(false);
      setWorkingDoc(createEmptyGuidelineDocument(activeSlug));
      setHasLocalEdits(false);
      setStatusMessage({
        type: 'success',
        text: `Deleted "${workingDoc.title}" from Firebase and saved a backup in the Recovery Bin.`
      });
    } else {
      setDeleteGuidelineError(res.error || 'Failed to delete guideline.');
    }
  };

  const liveDoc = adminGuidelines[activeSlug] || publishedGuidelines[activeSlug];
  const liveStatus = liveDoc?.status || (guidelineDrafts[activeSlug] ? 'draft' : 'not_configured');
  const meta = GUIDELINE_META[activeSlug];

  return (
    <div className="space-y-5">
      {/* Header & 4 Dedicated Tabs */}
      <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200/90 dark:border-stone-800 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1c355e] dark:text-sky-400">
              <FileText className="w-3.5 h-3.5" />
              <span>Dynamic Guidelines Management (Single Source of Truth)</span>
            </div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              Journal Guidelines, Ethics &amp; Templates
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Edit structured headings, paragraphs, numbered &amp; bulleted lists, tables, hyperlinks, and downloadable files. Published changes sync immediately to the Author Guidelines, Submission Guidelines, and Submit Manuscript pages.
            </p>
          </div>

          <button
            type="button"
            onClick={handleImportFromExistingCms}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
            title="Import already-saved text from Journal CMS into this draft editor"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#1c355e] dark:text-sky-400" />
            <span>Import Existing CMS Text into Draft</span>
          </button>
        </div>

        {/* 4 Management Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {GUIDELINE_SLUGS.map((slug) => {
            const Icon = TAB_ICONS[slug];
            const isActive = activeSlug === slug;
            const status = adminGuidelines[slug]?.status || (guidelineDrafts[slug] ? 'draft' : 'empty');
            return (
              <button
                key={slug}
                type="button"
                onClick={() => handleTabSwitch(slug)}
                className={`flex items-start justify-between gap-2 p-3 rounded-xl border text-left transition cursor-pointer ${
                  isActive
                    ? 'bg-[#102344] text-white border-[#102344] shadow-xs'
                    : 'bg-stone-50/70 dark:bg-stone-850 border-stone-200 dark:border-stone-800 text-slate-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      isActive ? 'text-[#D9B56D]' : 'text-[#1c355e] dark:text-sky-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold leading-snug">
                      {GUIDELINE_META[slug].tabLabel}
                    </div>
                    <div
                      className={`text-[10px] mt-1 font-medium ${
                        isActive ? 'text-sky-200' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {status === 'published'
                        ? 'Published Live'
                        : status === 'unpublished'
                        ? 'Unpublished (Hidden)'
                        : status === 'draft'
                        ? 'Draft Saved'
                        : 'Not Published Yet'}
                    </div>
                  </div>
                </div>
                <span
                  className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${
                    status === 'published'
                      ? 'bg-emerald-400'
                      : status === 'unpublished'
                      ? 'bg-amber-400'
                      : status === 'draft'
                      ? 'bg-sky-400'
                      : 'bg-stone-400'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Action & Status Bar */}
      <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200/90 dark:border-stone-800 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="font-bold text-slate-900 dark:text-slate-100">{meta.tabLabel}</span>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
              liveStatus === 'published'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : liveStatus === 'unpublished'
                ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700'
            }`}
          >
            <Globe className="w-3 h-3" />
            <span>
              {liveStatus === 'published'
                ? 'Live on Website'
                : liveStatus === 'unpublished'
                ? 'Unpublished'
                : 'Private Draft'}
            </span>
          </span>
          {hasLocalEdits && (
            <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
              • Unsaved local edits
            </span>
          )}
          <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden md:inline">
            Displays on: {meta.publicLocations}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPreviewMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
              isPreviewMode
                ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-300 dark:border-sky-700 text-[#102344] dark:text-sky-200'
                : 'bg-white dark:bg-stone-800 border-stone-300 dark:border-stone-700 text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-stone-700'
            }`}
          >
            {isPreviewMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{isPreviewMode ? 'Back to Editor' : 'Preview'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={isSavingDraft || isPublishing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#1c355e]/30 dark:border-sky-700 bg-white dark:bg-stone-800 hover:bg-sky-50 dark:hover:bg-stone-700 text-[#1c355e] dark:text-sky-300 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {isSavingDraft ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Draft</span>
          </button>

          {liveStatus === 'published' && (
            <button
              type="button"
              onClick={handleUnpublish}
              disabled={isUnpublishing || isPublishing}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-200 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
            >
              {isUnpublishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>Unpublish</span>
            </button>
          )}

          {liveStatus !== 'not_configured' && (
            <button
              type="button"
              onClick={() => {
                setDeleteGuidelineError(null);
                setShowDeleteGuidelineModal(true);
              }}
              disabled={isDeletingGuideline || isPublishing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-700 dark:text-red-300 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          )}

          <button
            type="button"
            onClick={handlePublish}
            disabled={isPublishing || isSavingDraft}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-60"
          >
            {isPublishing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>{liveStatus === 'published' ? 'Publish Update' : 'Publish Live'}</span>
          </button>
        </div>
      </div>

      <AdminConfirmModal
        isOpen={showDeleteGuidelineModal}
        title="Delete Saved Guideline?"
        itemName={workingDoc.title || meta.defaultTitle}
        itemType={meta.tabLabel}
        description="This will remove the saved guideline document and its private draft from Firebase Firestore and remove unreferenced uploaded attachment files."
        recoveryNote="A full backup snapshot of this guideline will be saved in the Recovery Bin so you can restore it anytime."
        confirmLabel="Delete Guideline"
        variant="danger"
        isLoading={isDeletingGuideline}
        errorMessage={deleteGuidelineError}
        onCancel={() => {
          if (!isDeletingGuideline) {
            setShowDeleteGuidelineModal(false);
            setDeleteGuidelineError(null);
          }
        }}
        onConfirm={handleConfirmDeleteGuideline}
      />

      {/* Inline Status Notification */}
      {statusMessage && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : statusMessage.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
              : 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="p-1 rounded hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* PREVIEW MODE */}
      {isPreviewMode ? (
        <div className="bg-white dark:bg-stone-900 rounded-xl border-2 border-sky-300 dark:border-sky-800 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-200 dark:border-stone-800">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400 flex items-center gap-1.5">
              <Eye className="w-4 h-4" />
              <span>Exact Public Preview (Unsaved / Draft View)</span>
            </span>
            <button
              type="button"
              onClick={() => setIsPreviewMode(false)}
              className="text-xs font-semibold text-[#1c355e] dark:text-sky-400 hover:underline cursor-pointer"
            >
              Return to Editor
            </button>
          </div>
          <GuidelineContentRenderer document={workingDoc} showPrintButton={true} />
        </div>
      ) : (
        /* EDITOR MODE */
        <div className="space-y-5">
          {/* Document Title & Header Fields */}
          <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200/90 dark:border-stone-800 p-5 space-y-4">
            <h3 className="font-serif text-sm font-bold text-slate-900 dark:text-slate-100">
              1. Page Title &amp; Overview
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-1">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Guideline Title *
                </label>
                <input
                  type="text"
                  value={workingDoc.title}
                  onChange={(e) => updateDoc((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder={meta.defaultTitle}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-[#1c355e]/30 outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Section Badge Label
                </label>
                <input
                  type="text"
                  value={workingDoc.badge || ''}
                  onChange={(e) => updateDoc((prev) => ({ ...prev, badge: e.target.value }))}
                  placeholder={meta.defaultBadge}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-[#1c355e]/30 outline-none"
                />
              </div>
              <div className="md:col-span-3 space-y-1">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Subtitle / Short Introduction
                </label>
                <textarea
                  rows={2}
                  value={workingDoc.subtitle || ''}
                  onChange={(e) => updateDoc((prev) => ({ ...prev, subtitle: e.target.value }))}
                  placeholder={meta.defaultSubtitle}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-[#1c355e]/30 outline-none resize-y"
                />
              </div>
            </div>
          </div>

          {/* Structured Sections Editor */}
          <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200/90 dark:border-stone-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-sm font-bold text-slate-900 dark:text-slate-100">
                  2. Structured Sections &amp; Rich Content ({workingDoc.sections.length})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Add, reorder, or delete sections. Supports inline **bold**, *italic*, and [Link Text](https://...) formatting.
                </p>
              </div>
              <button
                type="button"
                onClick={addSection}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1c355e] hover:bg-[#102344] text-white text-xs font-semibold transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Section</span>
              </button>
            </div>

            {workingDoc.sections.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 p-8 text-center space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No sections added yet. Click <strong>Add Section</strong> to build from scratch, or click <strong>Import Existing CMS Text into Draft</strong> above to load your existing journal content.
                </p>
                <button
                  type="button"
                  onClick={addSection}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1c355e] hover:bg-[#102344] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add First Section</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {workingDoc.sections.map((section, sIdx) => (
                  <div
                    key={section.id}
                    className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-950/40 p-4 space-y-3.5"
                  >
                    {/* Section Header Row */}
                    <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-stone-200 dark:border-stone-800">
                      <span className="w-6 h-6 rounded-md bg-[#102344] text-white text-[11px] font-mono font-bold flex items-center justify-center shrink-0">
                        {sIdx + 1}
                      </span>
                      <input
                        type="text"
                        value={section.heading}
                        onChange={(e) => updateSectionHeading(section.id, e.target.value)}
                        placeholder="Section Heading (e.g., Manuscript Preparation, Citation Style...)"
                        className="flex-1 min-w-[200px] px-3 py-1.5 text-xs font-bold rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-[#1c355e]/30"
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveSection(sIdx, -1)}
                          disabled={sIdx === 0}
                          className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-slate-600 dark:text-slate-300 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                          title="Move section up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(sIdx, 1)}
                          disabled={sIdx === workingDoc.sections.length - 1}
                          className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-slate-600 dark:text-slate-300 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                          title="Move section down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSection(section.id)}
                          className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 hover:bg-red-100 cursor-pointer"
                          title="Delete section"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Section Blocks */}
                    <div className="space-y-3">
                      {section.blocks.map((block, bIdx) => (
                        <div
                          key={block.id}
                          className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-3.5 space-y-2.5"
                        >
                          {/* Block Controls Header */}
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold uppercase tracking-wider text-[#1c355e] dark:text-sky-400">
                              {block.type.replace('_', ' ')}
                            </span>
                            <div className="flex items-center gap-1">
                              {(block.type === 'paragraph' || block.type === 'callout') && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      appendFormattingToBlock(section.id, block.id, '**bold text**')
                                    }
                                    className="px-2 py-1 rounded border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-slate-700 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                                    title="Insert bold text"
                                  >
                                    <Bold className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      appendFormattingToBlock(section.id, block.id, '*italic text*')
                                    }
                                    className="px-2 py-1 rounded border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-slate-700 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                                    title="Insert italic text"
                                  >
                                    <Italic className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLinkModalTarget({ sectionId: section.id, blockId: block.id });
                                      setInlineLinkLabel('');
                                      setInlineLinkUrl('https://');
                                    }}
                                    className="px-2 py-1 rounded border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-slate-700 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                                    title="Insert hyperlink"
                                  >
                                    <LinkIcon className="w-3 h-3" />
                                    <span>Link</span>
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => moveBlock(section.id, bIdx, -1)}
                                disabled={bIdx === 0}
                                className="p-1 rounded border border-stone-200 dark:border-stone-700 text-slate-500 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                                title="Move block up"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveBlock(section.id, bIdx, 1)}
                                disabled={bIdx === section.blocks.length - 1}
                                className="p-1 rounded border border-stone-200 dark:border-stone-700 text-slate-500 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                                title="Move block down"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteBlock(section.id, block.id)}
                                className="p-1 rounded border border-red-200 dark:border-red-900/50 text-red-600 hover:bg-red-50 cursor-pointer"
                                title="Delete block"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {/* Inline Link Inserter Box */}
                          {linkModalTarget?.sectionId === section.id && linkModalTarget?.blockId === block.id && (
                            <div className="p-3 rounded-lg bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 flex flex-wrap items-center gap-2 text-xs">
                              <input
                                type="text"
                                value={inlineLinkLabel}
                                onChange={(e) => setInlineLinkLabel(e.target.value)}
                                placeholder="Link text (e.g., APA 7th Guide)"
                                className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs"
                              />
                              <input
                                type="url"
                                value={inlineLinkUrl}
                                onChange={(e) => setInlineLinkUrl(e.target.value)}
                                placeholder="https://..."
                                className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-mono"
                              />
                              <button
                                type="button"
                                onClick={handleInsertInlineLink}
                                className="px-3 py-1.5 rounded bg-[#1c355e] text-white font-semibold cursor-pointer"
                              >
                                Insert
                              </button>
                              <button
                                type="button"
                                onClick={() => setLinkModalTarget(null)}
                                className="px-2 py-1.5 rounded border border-stone-300 dark:border-stone-700 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          )}

                          {/* Block Body Editor */}
                          {block.type === 'subheading' && (
                            <input
                              type="text"
                              value={block.text || ''}
                              onChange={(e) =>
                                updateBlock(section.id, block.id, (b) => ({ ...b, text: e.target.value }))
                              }
                              placeholder="Enter subheading..."
                              className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-slate-100 outline-none"
                            />
                          )}

                          {(block.type === 'paragraph' || block.type === 'callout') && (
                            <textarea
                              rows={3}
                              value={block.text || ''}
                              onChange={(e) =>
                                updateBlock(section.id, block.id, (b) => ({ ...b, text: e.target.value }))
                              }
                              placeholder={
                                block.type === 'callout'
                                  ? 'Enter important notice or editorial note...'
                                  : 'Enter paragraph text... Use **bold**, *italic*, or [label](https://...)'
                              }
                              className="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-slate-100 outline-none resize-y"
                            />
                          )}

                          {(block.type === 'numbered_list' || block.type === 'bullet_list') && (
                            <div className="space-y-2">
                              {(block.items || []).map((item, iIdx) => (
                                <div key={`${block.id}-item-${iIdx}`} className="flex items-center gap-2">
                                  <span className="w-5 text-center text-[11px] font-mono text-slate-500 shrink-0">
                                    {block.type === 'numbered_list' ? `${iIdx + 1}.` : '•'}
                                  </span>
                                  <input
                                    type="text"
                                    value={item}
                                    onChange={(e) =>
                                      updateBlock(section.id, block.id, (b) => ({
                                        ...b,
                                        items: (b.items || []).map((val, idx) =>
                                          idx === iIdx ? e.target.value : val
                                        )
                                      }))
                                    }
                                    placeholder="List item text..."
                                    className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-slate-100 outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlock(section.id, block.id, (b) => ({
                                        ...b,
                                        items: (b.items || []).filter((_, idx) => idx !== iIdx)
                                      }))
                                    }
                                    className="p-1.5 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                                    title="Remove item"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(section.id, block.id, (b) => ({
                                    ...b,
                                    items: [...(b.items || []), '']
                                  }))
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-stone-300 dark:border-stone-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-stone-800 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Add List Item</span>
                              </button>
                            </div>
                          )}

                          {block.type === 'table' && (
                            <div className="space-y-2.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => addTableColumn(section.id, block.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 text-[11px] font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Add Column</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => addTableRow(section.id, block.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 text-[11px] font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Add Row</span>
                                </button>
                              </div>
                              <div className="overflow-x-auto border border-stone-200 dark:border-stone-700 rounded-lg">
                                <table className="w-full text-xs border-collapse">
                                  <thead>
                                    <tr className="bg-stone-100 dark:bg-stone-800">
                                      {(block.tableHeaders || []).map((header, cIdx) => (
                                        <th key={`${block.id}-eh-${cIdx}`} className="p-2 border-b border-stone-200 dark:border-stone-700">
                                          <div className="flex items-center gap-1">
                                            <input
                                              type="text"
                                              value={header}
                                              onChange={(e) =>
                                                updateBlock(section.id, block.id, (b) => ({
                                                  ...b,
                                                  tableHeaders: (b.tableHeaders || []).map((h, i) =>
                                                    i === cIdx ? e.target.value : h
                                                  )
                                                }))
                                              }
                                              placeholder={`Header ${cIdx + 1}`}
                                              className="w-full min-w-[100px] px-2 py-1 text-xs font-semibold rounded border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900"
                                            />
                                            {(block.tableHeaders || []).length > 1 && (
                                              <button
                                                type="button"
                                                onClick={() => removeTableColumn(section.id, block.id, cIdx)}
                                                className="p-1 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                                                title="Remove column"
                                              >
                                                <X className="w-3 h-3" />
                                              </button>
                                            )}
                                          </div>
                                        </th>
                                      ))}
                                      <th className="w-9 p-2 border-b border-stone-200 dark:border-stone-700" />
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                                    {(block.tableRows || []).map((row, rIdx) => (
                                      <tr key={`${block.id}-er-${rIdx}`}>
                                        {(row.cells || []).map((cell, cIdx) => (
                                          <td key={`${block.id}-ec-${rIdx}-${cIdx}`} className="p-1.5">
                                            <input
                                              type="text"
                                              value={cell}
                                              onChange={(e) =>
                                                updateBlock(section.id, block.id, (b) => ({
                                                  ...b,
                                                  tableRows: (b.tableRows || []).map((r, ri) =>
                                                    ri === rIdx
                                                      ? {
                                                          cells: (r.cells || []).map((c, ci) =>
                                                            ci === cIdx ? e.target.value : c
                                                          )
                                                        }
                                                      : r
                                                  )
                                                }))
                                              }
                                              placeholder="Cell value..."
                                              className="w-full min-w-[100px] px-2 py-1 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950"
                                            />
                                          </td>
                                        ))}
                                        <td className="p-1.5 text-center">
                                          <button
                                            type="button"
                                            onClick={() => removeTableRow(section.id, block.id, rIdx)}
                                            className="p-1 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                                            title="Remove row"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}

                          {block.type === 'links' && (
                            <div className="space-y-2.5">
                              {(block.links || []).map((lnk: GuidelineLinkItem, lIdx: number) => {
                                const isValidUrl = !lnk.url || Boolean(sanitizeSafeHref(lnk.url));
                                return (
                                  <div
                                    key={lnk.id}
                                    className="p-2.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/60 grid grid-cols-1 md:grid-cols-12 gap-2 items-start"
                                  >
                                    <input
                                      type="text"
                                      value={lnk.label}
                                      onChange={(e) =>
                                        updateBlock(section.id, block.id, (b) => ({
                                          ...b,
                                          links: (b.links || []).map((it, idx) =>
                                            idx === lIdx ? { ...it, label: e.target.value } : it
                                          )
                                        }))
                                      }
                                      placeholder="Link label"
                                      className="md:col-span-4 px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                                    />
                                    <div className="md:col-span-4 space-y-1">
                                      <input
                                        type="url"
                                        value={lnk.url}
                                        onChange={(e) =>
                                          updateBlock(section.id, block.id, (b) => ({
                                            ...b,
                                            links: (b.links || []).map((it, idx) =>
                                              idx === lIdx ? { ...it, url: e.target.value } : it
                                            )
                                          }))
                                        }
                                        placeholder="https://... or mailto:..."
                                        className={`w-full px-2.5 py-1.5 text-xs font-mono rounded border bg-white dark:bg-stone-900 ${
                                          isValidUrl
                                            ? 'border-stone-300 dark:border-stone-700'
                                            : 'border-red-400 text-red-700'
                                        }`}
                                      />
                                      {!isValidUrl && (
                                        <p className="text-[10px] text-red-600">
                                          Must start with https://, http://, or mailto:
                                        </p>
                                      )}
                                    </div>
                                    <input
                                      type="text"
                                      value={lnk.description || ''}
                                      onChange={(e) =>
                                        updateBlock(section.id, block.id, (b) => ({
                                          ...b,
                                          links: (b.links || []).map((it, idx) =>
                                            idx === lIdx ? { ...it, description: e.target.value } : it
                                          )
                                        }))
                                      }
                                      placeholder="Short description (optional)"
                                      className="md:col-span-3 px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlock(section.id, block.id, (b) => ({
                                          ...b,
                                          links: (b.links || []).filter((_, idx) => idx !== lIdx)
                                        }))
                                      }
                                      className="md:col-span-1 p-1.5 text-red-500 hover:bg-red-50 rounded justify-self-end cursor-pointer"
                                      title="Remove link"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                );
                              })}
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(section.id, block.id, (b) => ({
                                    ...b,
                                    links: [
                                      ...(b.links || []),
                                      { id: generateGuidelineId('lnk'), label: '', url: 'https://', description: '' }
                                    ]
                                  }))
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 text-[11px] font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Add Hyperlink</span>
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Add Content Block Toolbar */}
                    <div className="pt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400 font-medium mr-1">Add block:</span>
                      {(
                        [
                          { type: 'paragraph', label: 'Paragraph', icon: Type },
                          { type: 'subheading', label: 'Subheading', icon: Heading2 },
                          { type: 'numbered_list', label: 'Numbered List', icon: ListOrdered },
                          { type: 'bullet_list', label: 'Bullet List', icon: List },
                          { type: 'table', label: 'Table', icon: TableIcon },
                          { type: 'callout', label: 'Callout Note', icon: Info },
                          { type: 'links', label: 'Hyperlinks', icon: LinkIcon }
                        ] as Array<{ type: GuidelineBlockType; label: string; icon: React.FC<{ className?: string }> }>
                      ).map((btn) => {
                        const Icon = btn.icon;
                        return (
                          <button
                            key={btn.type}
                            type="button"
                            onClick={() => addBlock(section.id, btn.type)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-sky-50 dark:hover:bg-stone-800 text-slate-700 dark:text-slate-200 font-medium transition cursor-pointer"
                          >
                            <Icon className="w-3 h-3 text-[#1c355e] dark:text-sky-400" />
                            <span>{btn.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Downloadable Files & Templates Section */}
          <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200/90 dark:border-stone-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-sm font-bold text-slate-900 dark:text-slate-100">
                  3. Downloadable Files &amp; Templates ({workingDoc.attachments.length})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Upload PDF, DOC, DOCX, RTF, ODT, or TXT files (or attach a verified external document link). Existing files can be replaced in one click.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.rtf,.odt,.txt"
                  className="hidden"
                  onChange={(e) => handleAttachmentUpload(e, null)}
                />
                <input
                  ref={replaceFileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.rtf,.odt,.txt"
                  className="hidden"
                  onChange={(e) => handleAttachmentUpload(e, replacingAttachmentId)}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingFile}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1c355e] hover:bg-[#102344] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                >
                  {isUploadingFile ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5" />
                  )}
                  <span>{isUploadingFile ? 'Uploading...' : 'Upload File'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddLinkAttachment((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  <span>Add File Link</span>
                </button>
              </div>
            </div>

            {showAddLinkAttachment && (
              <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <input
                  type="text"
                  value={extAttTitle}
                  onChange={(e) => setExtAttTitle(e.target.value)}
                  placeholder="Document Title (e.g., Official DOCX Template)"
                  className="px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                />
                <input
                  type="url"
                  value={extAttUrl}
                  onChange={(e) => setExtAttUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono"
                />
                <input
                  type="text"
                  value={extAttDesc}
                  onChange={(e) => setExtAttDesc(e.target.value)}
                  placeholder="Short description (optional)"
                  className="px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                />
                <div className="md:col-span-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddLinkAttachment(false)}
                    className="px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAddExternalAttachment}
                    className="px-3.5 py-1.5 rounded-lg bg-[#1c355e] text-white font-semibold cursor-pointer"
                  >
                    Attach Document Link
                  </button>
                </div>
              </div>
            )}

            {workingDoc.attachments.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                No downloadable files attached to this guideline yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {workingDoc.attachments.map((att) => (
                  <div
                    key={att.id}
                    className="p-3.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/50 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex-1 min-w-[220px] grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={att.title}
                        onChange={(e) =>
                          updateDoc((prev) => ({
                            ...prev,
                            attachments: prev.attachments.map((a) =>
                              a.id === att.id ? { ...a, title: e.target.value } : a
                            )
                          }))
                        }
                        placeholder="Display title"
                        className="px-2.5 py-1.5 text-xs font-semibold rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                      />
                      <input
                        type="text"
                        value={att.description || ''}
                        onChange={(e) =>
                          updateDoc((prev) => ({
                            ...prev,
                            attachments: prev.attachments.map((a) =>
                              a.id === att.id ? { ...a, description: e.target.value } : a
                            )
                          }))
                        }
                        placeholder="Description (optional)"
                        className="px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                      />
                      <div className="sm:col-span-2 text-[10px] font-mono text-slate-500 flex items-center gap-2">
                        <Download className="w-3 h-3 shrink-0" />
                        <span className="truncate">{att.fileName}</span>
                        {att.fileSize && <span>({att.fileSize})</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setReplacingAttachmentId(att.id);
                          replaceFileInputRef.current?.click();
                        }}
                        disabled={isUploadingFile}
                        className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        Replace File
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateDoc((prev) => ({
                            ...prev,
                            attachments: prev.attachments.filter((a) => a.id !== att.id)
                          }))
                        }
                        className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Remove attachment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

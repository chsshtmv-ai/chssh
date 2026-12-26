import React, { useState } from 'react';
import {
  GuidelineAttachment,
  GuidelineBlock,
  GuidelineDocument,
  GuidelineSection
} from '../types';
import { sanitizeSafeHref } from '../utils/guidelineUtils';
import { fetchActivePdfFromFirestore } from '../services/pdfStorageService';
import { triggerBlobDownload, dataUrlToBinaryBlob } from '../services/documentStorageService';
import {
  Printer,
  Download,
  ExternalLink,
  FileText,
  Clock,
  AlertCircle,
  Loader2,
  Link as LinkIcon,
  Info,
  Edit3
} from 'lucide-react';

interface GuidelineContentRendererProps {
  document: GuidelineDocument | null | undefined;
  loading?: boolean;
  compact?: boolean;
  showPrintButton?: boolean;
  showHeader?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  isAdmin?: boolean;
  onAdminEdit?: () => void;
  extraAttachments?: GuidelineAttachment[];
  extraAttachmentsTitle?: string;
}

/**
 * Safely renders inline rich-text formatting (**bold**, *italic*, [label](url))
 * into pure React elements without ever using dangerouslySetInnerHTML.
 */
export function renderSafeInlineRichText(text: string): React.ReactNode[] {
  if (!text) return [];

  const tokenRegex = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const label = linkMatch[1];
        const safeUrl = sanitizeSafeHref(linkMatch[2]);
        if (safeUrl) {
          parts.push(
            <a
              key={`lnk-${keyCounter++}`}
              href={safeUrl}
              target={safeUrl.startsWith('mailto:') ? undefined : '_blank'}
              rel={safeUrl.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
              className="text-[#1c355e] dark:text-sky-400 underline decoration-[#1c355e]/40 dark:decoration-sky-400/50 underline-offset-2 hover:text-[#102344] dark:hover:text-sky-300 font-medium break-words"
            >
              {label}
            </a>
          );
        } else {
          parts.push(label);
        }
      } else {
        parts.push(token);
      }
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`b-${keyCounter++}`} className="font-semibold text-slate-900 dark:text-slate-100">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`i-${keyCounter++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      parts.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export const GuidelineContentRenderer: React.FC<GuidelineContentRendererProps> = ({
  document: guidelineDoc,
  loading = false,
  compact = false,
  showPrintButton = true,
  showHeader = true,
  emptyTitle = 'Guidelines Currently Being Updated',
  emptyMessage = 'This guideline section has not been published yet. Please check back shortly or contact the Editorial Office.',
  isAdmin = false,
  onAdminEdit,
  extraAttachments = [],
  extraAttachmentsTitle = 'Related Templates & Downloadable Forms'
}) => {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const handleDownloadAttachment = async (att: GuidelineAttachment) => {
    setDownloadError(null);
    const safeUrl = sanitizeSafeHref(att.downloadURL);
    if (safeUrl) {
      const link = document.createElement('a');
      link.href = safeUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = att.fileName || 'guideline_file';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    if (att.assetSlotId) {
      setDownloadingId(att.id);
      try {
        const asset = await fetchActivePdfFromFirestore(att.assetSlotId);
        const resolvedUrl = asset?.downloadURL || asset?.fileDataUrl || asset?.fileUrl;
        if (!resolvedUrl) {
          throw new Error('Attachment file could not be retrieved from cloud storage.');
        }
        if (resolvedUrl.startsWith('data:')) {
          const blob = dataUrlToBinaryBlob(resolvedUrl, att.fileType || asset?.fileType || 'application/octet-stream');
          triggerBlobDownload(blob, att.fileName || asset?.fileName || 'guideline_attachment');
        } else {
          const safeResolved = sanitizeSafeHref(resolvedUrl);
          if (safeResolved) {
            const link = document.createElement('a');
            link.href = safeResolved;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.download = att.fileName || 'guideline_attachment';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }
        }
      } catch (err: any) {
        setDownloadError(err?.message || 'Unable to download this file right now.');
      } finally {
        setDownloadingId(null);
      }
      return;
    }

    setDownloadError('No downloadable file is currently linked to this attachment.');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2.5 py-10 text-xs text-slate-500 dark:text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin text-[#1c355e] dark:text-sky-400" />
        <span>Loading published guidelines from journal database...</span>
      </div>
    );
  }

  if (!guidelineDoc || (guidelineDoc.sections.length === 0 && guidelineDoc.attachments.length === 0)) {
    return (
      <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/60 p-6 sm:p-8 text-center space-y-3">
        <div className="w-10 h-10 rounded-full bg-stone-200/70 dark:bg-stone-800 text-stone-500 dark:text-stone-400 flex items-center justify-center mx-auto">
          <FileText className="w-5 h-5" />
        </div>
        <h3 className="font-serif text-base font-bold text-slate-800 dark:text-slate-100">
          {emptyTitle}
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
          {emptyMessage}
        </p>
        {isAdmin && onAdminEdit && (
          <div className="pt-2">
            <button
              type="button"
              onClick={onAdminEdit}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1c355e] hover:bg-[#102344] text-white text-xs font-semibold transition cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Manage &amp; Publish in Guidelines Management</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  const orderedSections: GuidelineSection[] = [...(guidelineDoc.sections || [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

  const renderBlock = (block: GuidelineBlock) => {
    switch (block.type) {
      case 'subheading':
        if (!block.text?.trim()) return null;
        return (
          <h4
            key={block.id}
            className="font-serif text-sm sm:text-[15px] font-bold text-[#102344] dark:text-sky-300 pt-2"
          >
            {renderSafeInlineRichText(block.text)}
          </h4>
        );

      case 'paragraph':
        if (!block.text?.trim()) return null;
        return (
          <p
            key={block.id}
            className="text-xs sm:text-[13.5px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line"
          >
            {renderSafeInlineRichText(block.text)}
          </p>
        );

      case 'numbered_list': {
        const items = (block.items || []).filter((it) => it && it.trim());
        if (items.length === 0) return null;
        return (
          <ol
            key={block.id}
            className="list-decimal pl-5 space-y-1.5 text-xs sm:text-[13.5px] text-slate-700 dark:text-slate-300 leading-relaxed marker:font-semibold marker:text-[#1c355e] dark:marker:text-sky-400"
          >
            {items.map((item, i) => (
              <li key={`${block.id}-ol-${i}`} className="pl-1">
                {renderSafeInlineRichText(item)}
              </li>
            ))}
          </ol>
        );
      }

      case 'bullet_list': {
        const items = (block.items || []).filter((it) => it && it.trim());
        if (items.length === 0) return null;
        return (
          <ul
            key={block.id}
            className="list-disc pl-5 space-y-1.5 text-xs sm:text-[13.5px] text-slate-700 dark:text-slate-300 leading-relaxed marker:text-[#1c355e] dark:marker:text-sky-400"
          >
            {items.map((item, i) => (
              <li key={`${block.id}-ul-${i}`} className="pl-1">
                {renderSafeInlineRichText(item)}
              </li>
            ))}
          </ul>
        );
      }

      case 'callout':
        if (!block.text?.trim()) return null;
        return (
          <div
            key={block.id}
            className="rounded-lg border-l-4 border-[#1c355e] dark:border-sky-400 bg-sky-50/70 dark:bg-sky-950/30 px-4 py-3 text-xs sm:text-[13px] text-slate-800 dark:text-slate-200 leading-relaxed flex items-start gap-2.5"
          >
            <Info className="w-4 h-4 text-[#1c355e] dark:text-sky-400 shrink-0 mt-0.5" />
            <div className="whitespace-pre-line">{renderSafeInlineRichText(block.text)}</div>
          </div>
        );

      case 'table': {
        const headers = block.tableHeaders || [];
        const rows = block.tableRows || [];
        if (headers.length === 0 && rows.length === 0) return null;
        return (
          <div
            key={block.id}
            className="overflow-x-auto rounded-lg border border-stone-200 dark:border-stone-700 my-2"
          >
            <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
              {headers.length > 0 && (
                <thead>
                  <tr className="bg-[#102344] dark:bg-stone-800 text-white">
                    {headers.map((head, hIdx) => (
                      <th
                        key={`${block.id}-th-${hIdx}`}
                        className="px-3.5 py-2.5 font-semibold border-b border-stone-200/30 dark:border-stone-700"
                      >
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800 bg-white dark:bg-stone-900">
                {rows.map((row, rIdx) => (
                  <tr
                    key={`${block.id}-tr-${rIdx}`}
                    className={rIdx % 2 === 1 ? 'bg-stone-50/70 dark:bg-stone-850/40' : ''}
                  >
                    {(row.cells || []).map((cell, cIdx) => (
                      <td
                        key={`${block.id}-td-${rIdx}-${cIdx}`}
                        className="px-3.5 py-2.5 text-slate-700 dark:text-slate-300 align-top"
                      >
                        {renderSafeInlineRichText(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case 'links': {
        const validLinks = (block.links || []).filter((l) => l.label?.trim() && sanitizeSafeHref(l.url));
        if (validLinks.length === 0) return null;
        return (
          <div key={block.id} className="space-y-2 pt-1">
            {validLinks.map((lnk) => {
              const safeUrl = sanitizeSafeHref(lnk.url)!;
              const isMail = safeUrl.startsWith('mailto:');
              return (
                <a
                  key={lnk.id}
                  href={safeUrl}
                  target={isMail ? undefined : '_blank'}
                  rel={isMail ? undefined : 'noopener noreferrer'}
                  className="group flex items-start justify-between gap-3 p-3 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-900/60 hover:border-[#1c355e]/50 dark:hover:border-sky-500/50 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 transition"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <LinkIcon className="w-3.5 h-3.5 text-[#1c355e] dark:text-sky-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-semibold text-[#1c355e] dark:text-sky-300 group-hover:underline break-words">
                        {lnk.label}
                      </div>
                      {lnk.description && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                          {lnk.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1c355e] dark:group-hover:text-sky-300 shrink-0 mt-0.5" />
                </a>
              );
            })}
          </div>
        );
      }

      default:
        return null;
    }
  };

  const renderAttachmentList = (items: GuidelineAttachment[], headingText: string) => {
    if (!items || items.length === 0) return null;
    return (
      <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
        <h3 className="font-serif text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Download className="w-4 h-4 text-[#1c355e] dark:text-sky-400" />
          <span>{headingText}</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((att) => (
            <div
              key={att.id}
              className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/70"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {att.title || att.fileName}
                </div>
                {att.description && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                    {att.description}
                  </p>
                )}
                <div className="text-[10px] font-mono text-slate-400 dark:text-slate-500 truncate">
                  {att.fileName}
                  {att.fileSize ? ` · ${att.fileSize}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDownloadAttachment(att)}
                disabled={downloadingId === att.id}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c355e] hover:bg-[#102344] text-white text-[11px] font-semibold transition cursor-pointer disabled:opacity-60 print:hidden"
              >
                {downloadingId === att.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>Download</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const formattedUpdated = guidelineDoc.publishedAt || guidelineDoc.updatedAt;
  let formattedDateLabel = '';
  if (formattedUpdated) {
    try {
      formattedDateLabel = new Date(formattedUpdated).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      formattedDateLabel = '';
    }
  }

  return (
    <article className={`space-y-5 ${compact ? 'text-xs' : ''} print:space-y-4`}>
      {showHeader && (
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-stone-200 dark:border-stone-800">
          <div className="space-y-1.5 min-w-0">
            {guidelineDoc.badge && (
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1c355e] dark:text-sky-400">
                <span>{guidelineDoc.badge}</span>
              </div>
            )}
            <h2
              className={`font-serif font-bold text-slate-900 dark:text-slate-100 leading-tight ${
                compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
              }`}
            >
              {guidelineDoc.title}
            </h2>
            {guidelineDoc.subtitle && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-serif leading-relaxed max-w-3xl">
                {guidelineDoc.subtitle}
              </p>
            )}
            {formattedDateLabel && (
              <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                <Clock className="w-3 h-3" />
                <span>Last updated: {formattedDateLabel}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 print:hidden">
            {showPrintButton && (
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
                title="Print-friendly view"
              >
                <Printer className="w-3.5 h-3.5 text-[#1c355e] dark:text-sky-400" />
                <span>Print</span>
              </button>
            )}
            {isAdmin && onAdminEdit && (
              <button
                type="button"
                onClick={onAdminEdit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c355e] hover:bg-[#102344] text-white text-xs font-semibold transition cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            )}
          </div>
        </div>
      )}

      {downloadError && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center gap-2 print:hidden">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{downloadError}</span>
        </div>
      )}

      {/* Structured Sections */}
      <div className={compact ? 'space-y-4' : 'space-y-6'}>
        {orderedSections.map((section, idx) => (
          <section
            key={section.id}
            className={`${
              compact
                ? 'p-4 rounded-lg border border-stone-200/90 dark:border-stone-800 bg-white dark:bg-stone-900/70'
                : 'p-5 sm:p-6 rounded-xl border border-stone-200/90 dark:border-stone-800 bg-white dark:bg-stone-900 shadow-2xs'
            } space-y-3 print:border-stone-300 print:shadow-none print:break-inside-avoid`}
          >
            {section.heading && (
              <div className="flex items-start gap-2.5 pb-2 border-b border-stone-100 dark:border-stone-800">
                <span className="w-6 h-6 rounded-md bg-[#102344] dark:bg-sky-900/60 text-white dark:text-sky-200 text-[11px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <h3 className="font-serif text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  {section.heading}
                </h3>
              </div>
            )}
            <div className="space-y-2.5">
              {(section.blocks || []).map((block) => renderBlock(block))}
            </div>
          </section>
        ))}
      </div>

      {/* Document Attachments */}
      {renderAttachmentList(guidelineDoc.attachments || [], 'Downloadable Files & Resources')}

      {/* Optional Related Attachments (e.g. published Manuscript Templates) */}
      {extraAttachments.length > 0 && renderAttachmentList(extraAttachments, extraAttachmentsTitle)}
    </article>
  );
};

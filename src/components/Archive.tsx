import React, { useState, useMemo, useEffect } from 'react';
import { useJournal } from '../context/JournalContext';
import { EditableText } from './EditableText';
import { ArticleDoiBadge } from './ArticleDoiBadge';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  BookOpen,
  Download,
  X,
  Eye,
  Calendar,
  Layers,
  ChevronDown,
  ChevronUp,
  FileText,
  Filter,
  CheckCircle2,
  ExternalLink,
  Award,
  Clock,
  ArrowLeft,
  ListOrdered
} from 'lucide-react';
import { GoogleDrivePreviewModal } from './GoogleDrivePreviewModal';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { Article, JournalIssue } from '../types';
import { OFFICIAL_JOURNAL_TITLE } from '../data/defaultContent';

const formatIssueBannerLabel = (issue: JournalIssue): string => {
  const pubDate = (issue.publicationDate || '').trim();
  const yearStr = String(issue.year || 2026);
  let period = yearStr;
  if (pubDate) {
    period = pubDate.includes(yearStr) ? pubDate : `${pubDate} ${yearStr}`;
  }
  return `CHSSH | Volume ${issue.volumeNumber} | Issue ${issue.issueNumber} | ${period}`;
};

export const Archive: React.FC = () => {
  const {
    content,
    articles,
    issues,
    volumes,
    setSelectedArticleForView,
    requireAuthorAuth,
    downloadPublishedPaper,
    activeDisciplines,
    subjectTracks
  } = useJournal();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedVolume, setSelectedVolume] = useState<string>('all');
  const [selectedTrack, setSelectedTrack] = useState('all');

  const [previewArticle, setPreviewArticle] = useState<Article | null>(null);
  const [isArticlePreviewOpen, setIsArticlePreviewOpen] = useState(false);

  // Dedicated Issue Detail View state (when user clicks an Issue to view full Table of Contents & Articles)
  const [selectedIssueDetail, setSelectedIssueDetail] = useState<{
    issue: JournalIssue;
    articles: Article[];
  } | null>(null);

  // Expanded issues accordion state (default: all expanded)
  const [expandedIssues, setExpandedIssues] = useState<Record<string, boolean>>({});

  const toggleIssueExpanded = (issueId: string) => {
    setExpandedIssues(prev => ({
      ...prev,
      [issueId]: prev[issueId] === undefined ? false : !prev[issueId]
    }));
  };

  const isIssueExpanded = (issueId: string) => {
    return expandedIssues[issueId] !== false; // default true
  };

  // Dynamic Disciplines from Firestore
  const disciplineFilters = useMemo(() => {
    const list = [{ id: 'all', label: 'All Disciplines' }];
    activeDisciplines.forEach(d => {
      list.push({ id: d.id, label: d.name });
    });
    return list;
  }, [activeDisciplines]);

  useEffect(() => {
    if (selectedTrack !== 'all' && !activeDisciplines.some(d => d.id === selectedTrack)) {
      setSelectedTrack('all');
    }
  }, [selectedTrack, activeDisciplines]);

  const publishedArticles = useMemo(() => {
    return articles.filter((a) => a.status === 'published');
  }, [articles]);

  // All archived / published issues
  const publishedOrArchivedIssues = useMemo(() => {
    return issues.filter(i => i.status === 'published' || i.status === 'archived');
  }, [issues]);

  // Distinct Years
  const availableYears = useMemo(() => {
    const yearsSet = new Set<number>();
    publishedOrArchivedIssues.forEach(i => yearsSet.add(i.year));
    publishedArticles.forEach(a => {
      if (a.year) yearsSet.add(a.year);
    });
    return Array.from(yearsSet).sort((a, b) => b - a);
  }, [publishedOrArchivedIssues, publishedArticles]);

  // Distinct Volumes
  const availableVolumes = useMemo(() => {
    const volsSet = new Set<number>();
    volumes.forEach(v => volsSet.add(v.volumeNumber));
    publishedOrArchivedIssues.forEach(i => volsSet.add(i.volumeNumber));
    publishedArticles.forEach(a => {
      if (a.volume) volsSet.add(a.volume);
    });
    return Array.from(volsSet).sort((a, b) => b - a);
  }, [volumes, publishedOrArchivedIssues, publishedArticles]);

  // Hierarchical Data Structure: Year -> Volume -> Issues -> Articles
  const groupedHierarchy = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    // Group issues by year
    const yearsMap = new Map<number, Map<number, JournalIssue[]>>();

    publishedOrArchivedIssues.forEach(iss => {
      if (selectedYear !== 'all' && iss.year !== Number(selectedYear)) return;
      if (selectedVolume !== 'all' && iss.volumeNumber !== Number(selectedVolume)) return;

      if (!yearsMap.has(iss.year)) {
        yearsMap.set(iss.year, new Map());
      }
      const volMap = yearsMap.get(iss.year)!;
      if (!volMap.has(iss.volumeNumber)) {
        volMap.set(iss.volumeNumber, []);
      }
      volMap.get(iss.volumeNumber)!.push(iss);
    });

    // Sort issues inside each volume descending
    yearsMap.forEach(volMap => {
      volMap.forEach(issList => {
        issList.sort((a, b) => b.issueNumber - a.issueNumber);
      });
    });

    // Filter by search query & track
    const result: Array<{
      year: number;
      volumes: Array<{
        volumeNumber: number;
        volumeTitle?: string;
        issues: Array<{
          issue: JournalIssue;
          articles: Article[];
        }>;
      }>;
    }> = [];

    const sortedYears = Array.from(yearsMap.keys()).sort((a, b) => b - a);

    sortedYears.forEach(year => {
      const volMap = yearsMap.get(year)!;
      const sortedVolNumbers = Array.from(volMap.keys()).sort((a, b) => b - a);

      const volumesList: Array<{
        volumeNumber: number;
        volumeTitle?: string;
        issues: Array<{
          issue: JournalIssue;
          articles: Article[];
        }>;
      }> = [];

      sortedVolNumbers.forEach(volNum => {
        const issuesList = volMap.get(volNum)!;
        const matchingIssues: Array<{
          issue: JournalIssue;
          articles: Article[];
        }> = [];

        issuesList.forEach(iss => {
          // Resolve articles in this issue (merging explicitly ordered IDs with all matching published volume/issue articles)
          const seen = new Set<string>();
          let matchedArticles: Article[] = [];
          if (iss.articleIds && iss.articleIds.length > 0) {
            for (const id of iss.articleIds) {
              const found = publishedArticles.find(a => a.id === id);
              if (found && !seen.has(found.id)) {
                seen.add(found.id);
                matchedArticles.push(found);
              }
            }
          }
          for (const art of publishedArticles) {
            const artVol = typeof art.volume === 'number' ? art.volume : Number(art.volume) || 1;
            const artIss = typeof art.issue === 'number' ? art.issue : Number(art.issue) || 1;
            if (!seen.has(art.id) && artVol === iss.volumeNumber && artIss === iss.issueNumber) {
              seen.add(art.id);
              matchedArticles.push(art);
            }
          }

          // Apply discipline filter
          if (selectedTrack !== 'all') {
            const selectedDisc = activeDisciplines.find((d) => d.id === selectedTrack);
            const selNameLow = selectedDisc ? selectedDisc.name.toLowerCase().trim() : selectedTrack.toLowerCase().trim();

            matchedArticles = matchedArticles.filter((a) => {
              if (a.disciplineId && a.disciplineId === selectedTrack) return true;
              if (a.disciplineName && a.disciplineName.toLowerCase().trim() === selNameLow) return true;
              if (a.track) {
                const artTrackLow = a.track.toLowerCase().trim();
                if (artTrackLow === selNameLow || artTrackLow.includes(selNameLow) || selNameLow.includes(artTrackLow)) {
                  return true;
                }
                const foundTrack = subjectTracks.find(
                  (t) => t.id === a.trackId || t.name.toLowerCase().trim() === artTrackLow
                );
                if (foundTrack && foundTrack.disciplineIds && foundTrack.disciplineIds.includes(selectedTrack)) {
                  return true;
                }
              }
              return false;
            });
          }

          // Apply search term filter
          if (term) {
            const matchesIssueTitle = (iss.title || '').toLowerCase().includes(term);
            const matchesIssueToc = (iss.tableOfContentsSummary || '').toLowerCase().includes(term);

            const filteredArticlesBySearch = matchedArticles.filter(art => {
              return (
                art.title.toLowerCase().includes(term) ||
                art.abstract.toLowerCase().includes(term) ||
                (art.keywords && art.keywords.some(k => k.toLowerCase().includes(term))) ||
                art.authors.some(a => a.name.toLowerCase().includes(term) || a.affiliation.toLowerCase().includes(term)) ||
                art.trackingId.toLowerCase().includes(term) ||
                (art.doi && art.doi.toLowerCase().includes(term))
              );
            });

            if (matchesIssueTitle || matchesIssueToc) {
              matchingIssues.push({
                issue: iss,
                articles: matchedArticles
              });
            } else if (filteredArticlesBySearch.length > 0) {
              matchingIssues.push({
                issue: iss,
                articles: filteredArticlesBySearch
              });
            }
          } else {
            matchingIssues.push({
              issue: iss,
              articles: matchedArticles
            });
          }
        });

        if (matchingIssues.length > 0) {
          const volMeta = volumes.find(v => v.volumeNumber === volNum);
          volumesList.push({
            volumeNumber: volNum,
            volumeTitle: volMeta?.title,
            issues: matchingIssues
          });
        }
      });

      if (volumesList.length > 0) {
        result.push({
          year,
          volumes: volumesList
        });
      }
    });

    return result;
  }, [
    publishedOrArchivedIssues,
    publishedArticles,
    volumes,
    articles,
    searchTerm,
    selectedYear,
    selectedVolume,
    selectedTrack
  ]);

  const totalResultsCount = useMemo(() => {
    let count = 0;
    groupedHierarchy.forEach(y => {
      y.volumes.forEach(v => {
        v.issues.forEach(i => {
          count += i.articles.length;
        });
      });
    });
    return count;
  }, [groupedHierarchy]);

  // Dedicated Issue Detail View
  if (selectedIssueDetail) {
    const { issue, articles: issueArticles } = selectedIssueDetail;
    const issueLabel = formatIssueBannerLabel(issue);

    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <button
          type="button"
          onClick={() => {
            setSelectedIssueDetail(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-xs font-bold text-[#1c355e] dark:text-sky-300 hover:bg-stone-50 dark:hover:bg-stone-800 shadow-2xs cursor-pointer transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Archives</span>
        </button>

        {/* Issue Header Card */}
        <div className="bg-[#0f1f38] text-white rounded-2xl p-6 sm:p-8 border border-[#1c355e] shadow-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-widest text-sky-300 font-semibold">
                {content.journal_name || OFFICIAL_JOURNAL_TITLE}
              </div>
              <h1 className="font-serif text-xl sm:text-2xl lg:text-3xl font-bold text-white leading-snug">
                {issueLabel}
              </h1>
              {issue.title && (
                <p className="text-xs sm:text-sm text-slate-300 font-serif italic">{issue.title}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 font-mono pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-sky-300" />
                  <span>Publication Period: {issue.publicationDate || issue.year}</span>
                </span>
                <span>•</span>
                <span>ISSN (Online): {content.issn_online || 'Applied for'}</span>
                <span>•</span>
                <span>{issueArticles.length} Published Article(s)</span>
              </div>
            </div>
            {issue.coverImage && (
              <img
                src={issue.coverImage}
                alt={issueLabel}
                className="w-24 h-32 object-cover rounded-xl border border-white/20 shadow-md shrink-0"
              />
            )}
          </div>
          {issue.tableOfContentsSummary && (
            <p className="text-xs sm:text-sm text-slate-200 font-serif leading-relaxed pt-3 border-t border-white/15">
              {issue.tableOfContentsSummary}
            </p>
          )}
        </div>

        {/* Table of Contents Overview */}
        <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 sm:p-6 shadow-xs space-y-3">
          <h2 className="font-serif text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 pb-2.5">
            <ListOrdered className="w-4 h-4 text-[#1c355e] dark:text-sky-400" />
            <span>Table of Contents</span>
          </h2>
          {issueArticles.length === 0 ? (
            <p className="text-xs text-slate-500 font-serif italic py-4 text-center">
              No published articles are listed in this issue yet.
            </p>
          ) : (
            <ol className="divide-y divide-stone-100 dark:divide-stone-800 text-xs sm:text-sm">
              {issueArticles.map((art, idx) => (
                <li key={`toc-${art.id}`} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <a
                      href={`#issue-article-${art.id}`}
                      className="font-serif font-bold text-slate-900 dark:text-slate-100 hover:text-[#1c355e] dark:hover:text-sky-400"
                    >
                      {idx + 1}. {art.title}
                    </a>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                      {art.authors.map((a) => a.name).join(', ')}
                    </div>
                  </div>
                  <span className="font-mono text-xs text-slate-500 shrink-0">
                    {art.pages ? `pp. ${art.pages}` : `Article ${idx + 1}`}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Full Article Metadata Cards */}
        <div className="space-y-4">
          {issueArticles.map((article, idx) => (
            <article
              id={`issue-article-${article.id}`}
              key={article.id}
              className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 sm:p-6 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#1c355e]/10 dark:bg-sky-900/40 text-[#1c355e] dark:text-sky-300 font-semibold">
                    {article.track || 'Research Article'}
                  </span>
                  <span className="text-stone-500 dark:text-stone-400 font-mono">
                    Published: {article.publishedDate || issue.publicationDate || issue.year}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono text-stone-500 dark:text-stone-400">
                  <span>Pages: {article.pages || `${idx + 1}`}</span>
                  {article.doi && <ArticleDoiBadge doi={article.doi} size="sm" variant="badge" />}
                </div>
              </div>

              <h3
                onClick={() => setSelectedArticleForView(article)}
                className="font-serif text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 hover:text-[#1c355e] dark:hover:text-sky-400 cursor-pointer leading-snug"
              >
                {article.title}
              </h3>

              <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {article.authors.map((a, i) => (
                  <div key={a.id || i}>
                    <strong className="text-slate-900 dark:text-slate-100">{a.name}</strong>
                    {a.affiliation && (
                      <span className="text-slate-600 dark:text-slate-400"> — {a.affiliation}</span>
                    )}
                    {a.country && <span className="text-slate-500">, {a.country}</span>}
                  </div>
                ))}
              </div>

              {article.abstract && (
                <div className="bg-stone-50 dark:bg-stone-850 p-4 rounded-xl border border-stone-200/80 dark:border-stone-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Abstract
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-serif leading-relaxed text-justify">
                    {article.abstract}
                  </p>
                </div>
              )}

              {article.keywords && article.keywords.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-semibold text-stone-600 dark:text-stone-400">Keywords:</span>
                  {article.keywords.map((kw, i) => (
                    <span
                      key={i}
                      className="text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewArticle(article);
                    setIsArticlePreviewOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-750 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-semibold cursor-pointer border border-stone-200 dark:border-stone-700"
                >
                  <Eye className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Preview PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedArticleForView(article)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-semibold cursor-pointer border border-stone-200 dark:border-stone-700"
                >
                  Cite &amp; Details
                </button>
                <button
                  type="button"
                  onClick={() => downloadPublishedPaper(article)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold shadow-2xs cursor-pointer transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Article PDF</span>
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Preview Modals inside Issue Detail View */}
        {isArticlePreviewOpen && previewArticle && (previewArticle.driveUrl || previewArticle.driveFileId) ? (
          <GoogleDrivePreviewModal
            isOpen={isArticlePreviewOpen}
            onClose={() => {
              setIsArticlePreviewOpen(false);
              setPreviewArticle(null);
            }}
            title={previewArticle.title}
            authors={previewArticle.authors.map((a) => a.name).join(', ')}
            driveUrl={previewArticle.driveUrl}
            driveFileId={previewArticle.driveFileId}
            resourceType={previewArticle.driveResourceType as any}
            volumeInfo={`Vol. ${previewArticle.volume || issue.volumeNumber}, Issue ${previewArticle.issue || issue.issueNumber} (${previewArticle.year || issue.year})`}
            doi={previewArticle.doi}
            fileName={previewArticle.publishedFileName || `${previewArticle.trackingId}.pdf`}
            onDownload={() => downloadPublishedPaper(previewArticle)}
          />
        ) : isArticlePreviewOpen && previewArticle ? (
          <DocumentPreviewModal
            isOpen={isArticlePreviewOpen}
            onClose={() => {
              setIsArticlePreviewOpen(false);
              setPreviewArticle(null);
            }}
            asset={{
              id: previewArticle.id,
              title: previewArticle.title,
              description: `Vol. ${previewArticle.volume || issue.volumeNumber}, Issue ${previewArticle.issue || issue.issueNumber} (${previewArticle.year || issue.year})`,
              category: 'document',
              fileName: previewArticle.publishedFileName || previewArticle.fileName || `${previewArticle.trackingId}.pdf`,
              fileSize: previewArticle.publishedFileSize || previewArticle.fileSize || 'PDF Document',
              fileType: previewArticle.publishedMimeType || previewArticle.mimeType || 'application/pdf',
              storagePath: previewArticle.publishedStoragePath || previewArticle.storagePath,
              downloadURL: previewArticle.publishedDownloadURL || previewArticle.downloadURL || previewArticle.publishedFileUrl || previewArticle.fileUrl,
              fileDataUrl: previewArticle.publishedFileDataUrl || previewArticle.publishedDownloadURL || previewArticle.downloadURL || previewArticle.publishedFileUrl || previewArticle.fileUrl,
              uploadedAt: previewArticle.publishedUploadedAt || previewArticle.publishedDate || previewArticle.submissionDate
            }}
            onDownload={() => downloadPublishedPaper(previewArticle)}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Masthead Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 space-y-5 transition-colors"
      >
        <div>
          <div className="text-xs font-semibold text-[#1c355e] dark:text-sky-400 uppercase tracking-widest flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            <span>
              <EditableText id="archive_badge" placeholder="Journal Archives" />
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 mt-1">
            <EditableText id="archive_title" placeholder="Journal Archives &amp; Published Issues" />
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-serif max-w-3xl mt-1 leading-relaxed">
            <EditableText
              id="archive_description"
              multiline
              placeholder={`Browse all published volumes, issues, and peer-reviewed research articles of ${OFFICIAL_JOURNAL_TITLE}. Select any issue to view its complete Table of Contents and download individual article PDFs.`}
            />
          </p>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {/* Search Box */}
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by keywords, title, abstract, or author name..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all font-serif"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Year Filter */}
          <div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all cursor-pointer font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Publication Years</option>
              {availableYears.map(yr => (
                <option key={yr} value={yr}>Year {yr}</option>
              ))}
            </select>
          </div>

          {/* Volume Filter */}
          <div>
            <select
              value={selectedVolume}
              onChange={(e) => setSelectedVolume(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all cursor-pointer font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Volumes</option>
              {availableVolumes.map(vol => (
                <option key={vol} value={vol}>Volume {vol}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Dynamic Discipline Filter Tag Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span className="text-slate-500 font-semibold uppercase tracking-wider text-[10px]">Filter by Discipline:</span>
          {disciplineFilters.map((df) => (
            <button
              key={df.id}
              type="button"
              onClick={() => setSelectedTrack(df.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                selectedTrack === df.id
                  ? 'bg-amber-800 text-white shadow-2xs font-semibold'
                  : 'bg-stone-100 dark:bg-stone-800 text-slate-600 dark:text-slate-300 hover:bg-stone-200 dark:hover:bg-stone-700'
              }`}
            >
              {df.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Results Meta Bar */}
      <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400 font-medium px-1">
        <span className="font-bold uppercase tracking-wider">
          <EditableText id="archive_results_found" placeholder="Archived Publications Matching Query" /> ({totalResultsCount})
        </span>

        {(selectedYear !== 'all' || selectedVolume !== 'all' || selectedTrack !== 'all' || searchTerm) && (
          <button
            type="button"
            onClick={() => {
              setSelectedYear('all');
              setSelectedVolume('all');
              setSelectedTrack('all');
              setSearchTerm('');
            }}
            className="text-amber-800 dark:text-amber-400 hover:underline cursor-pointer flex items-center gap-1"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Hierarchical Archive Grouping: Year -> Volume -> Issue -> Articles */}
      {groupedHierarchy.length === 0 ? (
        <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 mx-auto text-stone-400" />
          <h3 className="font-serif text-lg font-bold text-stone-800 dark:text-stone-200">
            No Archived Issues Match Your Query
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400 max-w-sm mx-auto font-serif">
            Try broadening your search terms or clearing the selected filters.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedHierarchy.map(({ year, volumes: volList }) => (
            <div key={year} className="space-y-5">
              {/* Year Heading */}
              <div className="flex items-center gap-3">
                <span className="px-3.5 py-1 bg-[#102344] text-white rounded-xl font-serif font-bold text-sm shadow-xs">
                  {year}
                </span>
                <div className="h-px bg-stone-200 dark:bg-stone-800 flex-1" />
              </div>

              {/* Volumes under this year */}
              <div className="space-y-6 pl-0 sm:pl-3">
                {volList.map(({ volumeNumber, volumeTitle, issues: issList }) => (
                  <div key={volumeNumber} className="space-y-4">
                    {/* Volume Subheader */}
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                      <Layers className="w-3.5 h-3.5" />
                      <span>Volume {volumeNumber}</span>
                      {volumeTitle && <span className="text-slate-500 font-serif normal-case">• {volumeTitle}</span>}
                    </div>

                    {/* Issues under this volume */}
                    <div className="space-y-4">
                      {issList.map(({ issue, articles: issueArticles }) => {
                        const expanded = isIssueExpanded(issue.id);

                        return (
                          <div
                            key={issue.id}
                            className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/90 dark:border-stone-800 shadow-2xs overflow-hidden transition-colors"
                          >
                            {/* Issue Header Accordion */}
                            <div
                              onClick={() => toggleIssueExpanded(issue.id)}
                              className="p-4 sm:p-5 bg-stone-50/70 dark:bg-stone-800/40 border-b border-stone-200/80 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-stone-100/60 transition-colors"
                            >
                              <div className="flex items-start sm:items-center gap-3">
                                {issue.coverImage && (
                                  <img
                                    src={issue.coverImage}
                                    alt="Issue Cover"
                                    className="w-12 h-16 object-cover rounded shadow-2xs border border-stone-200 shrink-0"
                                  />
                                )}
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h4 className="font-serif font-bold text-base text-slate-900 dark:text-slate-100">
                                      {formatIssueBannerLabel(issue)}
                                    </h4>
                                    {issue.isCurrent && (
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white uppercase tracking-wider">
                                        Current Issue
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-serif mt-0.5">
                                    <span className="flex items-center gap-1">
                                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                      <span>Published: {issue.publicationDate || issue.year}</span>
                                    </span>
                                    <span>•</span>
                                    <span>{issueArticles.length} Research Paper(s)</span>
                                  </div>

                                  {issue.tableOfContentsSummary && (
                                    <p className="text-xs text-slate-600 dark:text-slate-300 font-serif italic mt-1 line-clamp-1">
                                      &ldquo;{issue.tableOfContentsSummary}&rdquo;
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2.5 self-end sm:self-center">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedIssueDetail({ issue, articles: issueArticles });
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-[#1c355e] hover:bg-[#102344] text-white text-xs font-bold shadow-2xs transition cursor-pointer"
                                >
                                  Open Full Issue View
                                </button>
                                <span className="text-xs font-semibold text-amber-800 dark:text-amber-400 flex items-center gap-1">
                                  <span>{expanded ? 'Collapse' : 'Expand'}</span>
                                  {expanded ? (
                                    <ChevronUp className="w-4 h-4 text-amber-800 dark:text-amber-400" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4 text-amber-800 dark:text-amber-400" />
                                  )}
                                </span>
                              </div>
                            </div>

                            {/* Issue Articles List */}
                            <AnimatePresence>
                              {expanded && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="divide-y divide-stone-200/80 dark:divide-stone-800 p-4 sm:p-6 space-y-4"
                                >
                                  {issueArticles.length === 0 ? (
                                    <p className="text-xs text-slate-500 font-serif italic py-3 text-center">
                                      No published articles associated with this issue.
                                    </p>
                                  ) : (
                                    issueArticles.map((article, idx) => (
                                      <motion.article
                                        key={article.id}
                                        initial={{ opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.2, delay: idx * 0.03 }}
                                        className="pt-4 first:pt-0 space-y-2.5"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <span className="px-2.5 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 text-xs font-medium border border-stone-200 dark:border-stone-700">
                                            {article.track}
                                          </span>
                                          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 font-mono flex-wrap">
                                            <span>Pages: {article.pages || 'N/A'}</span>
                                            {article.doi && (
                                              <>
                                                <span>•</span>
                                                <ArticleDoiBadge doi={article.doi} size="sm" variant="badge" />
                                              </>
                                            )}
                                          </div>
                                        </div>

                                        <h5
                                          onClick={() => setSelectedArticleForView(article)}
                                          className="font-serif text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 hover:text-amber-800 dark:hover:text-amber-400 transition-colors cursor-pointer leading-snug"
                                        >
                                          {article.title}
                                        </h5>

                                        <div className="text-xs text-slate-600 dark:text-slate-400">
                                          <strong className="text-slate-800 dark:text-slate-200">Authors:</strong>{' '}
                                          {article.authors.map((a, i) => (
                                            <span key={a.id || i} className="mr-2">
                                              {a.name} <span className="text-slate-400 dark:text-slate-500">({a.affiliation})</span>
                                              {i < article.authors.length - 1 ? ';' : ''}
                                            </span>
                                          ))}
                                        </div>

                                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-serif leading-relaxed line-clamp-3 text-justify">
                                          {article.abstract}
                                        </p>

                                        {article.keywords && article.keywords.length > 0 && (
                                          <div className="flex flex-wrap gap-1.5 pt-1">
                                            {article.keywords.map((kw, i) => (
                                              <span
                                                key={i}
                                                className="text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded font-sans"
                                              >
                                                {kw}
                                              </span>
                                            ))}
                                          </div>
                                        )}

                                        {/* Published Paper Google Drive Link if provided by Admin */}
                                        {article.driveUrl && (
                                          <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-850 text-xs">
                                            <span className="font-semibold text-slate-800 dark:text-slate-200 shrink-0">
                                              Drive Link:
                                            </span>
                                            <a
                                              href={article.driveUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100 hover:underline font-mono text-[11px] flex items-center gap-1.5 break-all"
                                              title={`Open uploaded paper in Google Drive: ${article.driveUrl}`}
                                            >
                                              <span className="truncate max-w-xs sm:max-w-md">{article.driveUrl}</span>
                                              <ExternalLink className="w-3 h-3 shrink-0" />
                                            </a>
                                          </div>
                                        )}

                                        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setPreviewArticle(article);
                                              setIsArticlePreviewOpen(true);
                                            }}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-750 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-semibold cursor-pointer border border-stone-200/80 dark:border-stone-700"
                                            title="Preview Article PDF"
                                          >
                                            <Eye className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                                            <span>Preview</span>
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => setSelectedArticleForView(article)}
                                            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-semibold cursor-pointer border border-stone-200/80 dark:border-stone-700"
                                          >
                                            <EditableText id="article_btn_read_cite" placeholder="Read Abstract &amp; Cite" />
                                          </button>

                                          {/* Publication Certificate Button */}
                                          {article.certificateUrl ? (
                                            <a
                                              href={article.certificateUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800 rounded-lg text-xs font-semibold shadow-2xs transition cursor-pointer"
                                              title="Download / Open Publication Certificate (Google Drive)"
                                            >
                                              <Award className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                              <span>Certificate</span>
                                              <ExternalLink className="w-2.5 h-2.5 opacity-80" />
                                            </a>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() => setSelectedArticleForView(article)}
                                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100/80 dark:bg-stone-800/80 text-stone-400 dark:text-stone-500 rounded-lg text-xs font-medium border border-stone-200/50 dark:border-stone-750 cursor-pointer"
                                              title="Your publication certificate will be available after it is uploaded by the admin."
                                            >
                                              <Award className="w-3.5 h-3.5 opacity-60" />
                                              <span>Certificate Pending</span>
                                            </button>
                                          )}

                                          {/* Download Published Paper PDF - Publicly accessible without login */}
                                          <button
                                            type="button"
                                            onClick={() => downloadPublishedPaper(article)}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white rounded-lg text-xs font-bold shadow-2xs hover:shadow-xs transition cursor-pointer"
                                            title={article.driveUrl ? `Download official published PDF (Google Drive: ${article.driveUrl})` : "Download official finalized published paper (PDF)"}
                                          >
                                            <Download className="w-3.5 h-3.5 text-emerald-200" />
                                            <span>Download PDF</span>
                                            {article.driveUrl && <ExternalLink className="w-2.5 h-2.5 opacity-80" />}
                                          </button>
                                        </div>
                                      </motion.article>
                                    ))
                                  )}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Published Paper Preview Modal */}
      {isArticlePreviewOpen && previewArticle && (previewArticle.driveUrl || previewArticle.driveFileId) ? (
        <GoogleDrivePreviewModal
          isOpen={isArticlePreviewOpen}
          onClose={() => {
            setIsArticlePreviewOpen(false);
            setPreviewArticle(null);
          }}
          title={previewArticle.title}
          authors={previewArticle.authors.map(a => a.name).join(', ')}
          driveUrl={previewArticle.driveUrl}
          driveFileId={previewArticle.driveFileId}
          resourceType={previewArticle.driveResourceType as any}
          volumeInfo={`Vol. ${previewArticle.volume || 1}, Issue ${previewArticle.issue || 1} (${previewArticle.year || 2026})`}
          doi={previewArticle.doi}
          fileName={previewArticle.publishedFileName || `${previewArticle.trackingId}.pdf`}
          onDownload={() => {
            downloadPublishedPaper(previewArticle);
          }}
        />
      ) : isArticlePreviewOpen && previewArticle && (
        <DocumentPreviewModal
          isOpen={isArticlePreviewOpen}
          onClose={() => {
            setIsArticlePreviewOpen(false);
            setPreviewArticle(null);
          }}
          asset={{
            id: previewArticle.id,
            title: previewArticle.title,
            description: `Vol. ${previewArticle.volume || 1}, Issue ${previewArticle.issue || 1} (${previewArticle.year || 2026}) • Track: ${previewArticle.track}`,
            category: 'document',
            fileName: previewArticle.publishedFileName || previewArticle.fileName || `${previewArticle.trackingId}.pdf`,
            fileSize: previewArticle.publishedFileSize || previewArticle.fileSize || 'Standard Document',
            fileType: previewArticle.publishedMimeType || previewArticle.mimeType || 'application/pdf',
            storagePath: previewArticle.publishedStoragePath || previewArticle.storagePath,
            downloadURL: previewArticle.publishedDownloadURL || previewArticle.downloadURL || previewArticle.publishedFileUrl || previewArticle.fileUrl,
            fileDataUrl: previewArticle.publishedFileDataUrl || previewArticle.publishedDownloadURL || previewArticle.downloadURL || previewArticle.publishedFileUrl || previewArticle.fileUrl,
            uploadedAt: previewArticle.publishedUploadedAt || previewArticle.publishedDate || previewArticle.submissionDate
          }}
          onDownload={() => {
            downloadPublishedPaper(previewArticle);
          }}
        />
      )}
    </div>
  );
};

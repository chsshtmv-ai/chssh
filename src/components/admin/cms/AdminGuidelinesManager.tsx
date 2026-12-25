import React from 'react';
import { useJournal } from '../../../context/JournalContext';
import { FileText, ListChecks } from 'lucide-react';

const GUIDELINE_SECTIONS = [
  { num: 1, titleKey: 'guidelines_s1_title', textKey: 'guidelines_s1_text', label: 'Section 1: Scope & Manuscript Types' },
  { num: 2, titleKey: 'guidelines_s2_title', textKey: 'guidelines_s2_text', label: 'Section 2: Originality & Exclusive Submission' },
  { num: 3, titleKey: 'guidelines_s3_title', textKey: 'guidelines_s3_text', label: 'Section 3: Language & Academic Style' },
  { num: 4, titleKey: 'guidelines_s4_title', textKey: 'guidelines_s4_text', label: 'Section 4: Manuscript Structure' },
  { num: 5, titleKey: 'guidelines_s5_title', textKey: 'guidelines_s5_text', label: 'Section 5: Formatting, Typography & Length' },
  { num: 6, titleKey: 'guidelines_s6_title', textKey: 'guidelines_s6_text', label: 'Section 6: Title Page & Anonymization' },
  { num: 7, titleKey: 'guidelines_s7_title', textKey: 'guidelines_s7_text', label: 'Section 7: Tables, Figures & Illustrations' },
  { num: 8, titleKey: 'guidelines_s8_title', textKey: 'guidelines_s8_text', label: 'Section 8: Citation & Referencing Style' },
  { num: 9, titleKey: 'guidelines_s9_title', textKey: 'guidelines_s9_text', label: 'Section 9: Plagiarism Policy & Similarity' },
  { num: 10, titleKey: 'guidelines_s10_title', textKey: 'guidelines_s10_text', label: 'Section 10: Peer Review Process' },
  { num: 11, titleKey: 'guidelines_s11_title', textKey: 'guidelines_s11_text', label: 'Section 11: Publication Ethics & Malpractice' },
  { num: 12, titleKey: 'guidelines_s12_title', textKey: 'guidelines_s12_text', label: 'Section 12: Copyright, Licensing & Open Access' },
  { num: 13, titleKey: 'guidelines_s13_title', textKey: 'guidelines_s13_text', label: 'Section 13: Revision, Proofreading & Publication Charges' }
] as const;

export const AdminGuidelinesManager: React.FC = () => {
  const { draftContent, updateDraftContentText } = useJournal();

  return (
    <div className="space-y-6">
      {/* Header & Overview */}
      <div className="bg-white dark:bg-stone-900 rounded-xl p-5 border border-stone-200 dark:border-stone-800 shadow-xs space-y-4">
        <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base">
          <FileText className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          <h3>Author Guidelines — Header &amp; Introduction</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">Badge Tag</label>
            <input
              type="text"
              value={draftContent.guidelines_badge || ''}
              onChange={(e) => updateDraftContentText('guidelines_badge', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850 text-stone-900 dark:text-stone-100"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">Page Heading</label>
            <input
              type="text"
              value={draftContent.guidelines_title || ''}
              onChange={(e) => updateDraftContentText('guidelines_title', e.target.value)}
              className="w-full px-3 py-2 text-xs font-serif font-bold rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850 text-stone-900 dark:text-stone-100"
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">Subtitle</label>
            <input
              type="text"
              value={draftContent.guidelines_subtitle || ''}
              onChange={(e) => updateDraftContentText('guidelines_subtitle', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-850 text-stone-900 dark:text-stone-100"
            />
          </div>
        </div>
      </div>

      {/* All 13 Editable Author Guideline Sections */}
      <div className="bg-white dark:bg-stone-900 rounded-xl p-5 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif font-bold text-base border-b border-stone-100 dark:border-stone-800 pb-3">
          <ListChecks className="w-5 h-5 text-[#1c355e] dark:text-sky-400" />
          <h3>All 13 Author Guideline Sections (Editable)</h3>
        </div>

        <div className="space-y-5">
          {GUIDELINE_SECTIONS.map((sec) => (
            <div
              key={sec.num}
              className="p-4 rounded-xl bg-stone-50/70 dark:bg-stone-850/60 border border-stone-200/80 dark:border-stone-800 space-y-2.5 text-xs"
            >
              <div className="font-semibold text-[#1c355e] dark:text-sky-400 uppercase tracking-wider text-[10px]">
                {sec.label}
              </div>
              <input
                type="text"
                value={draftContent[sec.titleKey] || ''}
                onChange={(e) => updateDraftContentText(sec.titleKey, e.target.value)}
                placeholder="Section Heading"
                className="w-full px-3 py-2 font-serif font-bold rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100"
              />
              <textarea
                rows={3}
                value={draftContent[sec.textKey] || ''}
                onChange={(e) => updateDraftContentText(sec.textKey, e.target.value)}
                placeholder="Section content..."
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 leading-relaxed"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

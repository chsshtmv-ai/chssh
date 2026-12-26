import React from 'react';
import { useJournal } from '../context/JournalContext';
import { GuidelineContentRenderer } from './GuidelineContentRenderer';
import {
  FileCheck,
  ArrowRight,
  Settings,
  Send,
  BookOpen
} from 'lucide-react';
import { motion } from 'motion/react';

export const SubmissionGuidelinesView: React.FC = () => {
  const {
    publishedGuidelines,
    guidelinesLoading,
    setActiveTab,
    setAdminActiveSubTab,
    isAdmin
  } = useJournal();

  const submissionDoc = publishedGuidelines.submission_guidelines;
  const templateDoc = publishedGuidelines.manuscript_template;

  const openAdminGuidelines = () => {
    setAdminActiveSubTab('guidelines-mgmt');
    setActiveTab('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Top Navigation & Admin Bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-wrap items-center justify-between gap-3 print:hidden"
      >
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setActiveTab('guidelines');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-stone-800 font-medium transition cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#1c355e] dark:text-sky-400" />
            <span>Author Guidelines</span>
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#102344] text-white font-semibold">
            <FileCheck className="w-3.5 h-3.5 text-[#D9B56D]" />
            <span>Submission Guidelines</span>
          </span>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openAdminGuidelines}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#1c355e] hover:bg-[#102344] text-white shadow-xs cursor-pointer transition"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Manage Guidelines in Admin Panel</span>
          </button>
        )}
      </motion.div>

      {/* Main Dynamic Submission Guidelines Content (Single Source of Truth from Firestore) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 transition-colors print:border-none print:shadow-none print:p-0"
      >
        <GuidelineContentRenderer
          document={submissionDoc}
          loading={guidelinesLoading}
          showPrintButton={true}
          isAdmin={isAdmin}
          onAdminEdit={openAdminGuidelines}
          extraAttachments={templateDoc?.attachments || []}
          extraAttachmentsTitle="Official Manuscript Templates & Downloadable Forms"
          emptyTitle="Submission Guidelines Currently Being Updated"
          emptyMessage="The Editorial Office has not published the updated Submission Guidelines yet. Please check back shortly or contact chsshtmv@gmail.com."
        />
      </motion.div>

      {/* Action Footer */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200/90 dark:border-stone-800 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="space-y-0.5">
          <div className="font-serif text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            Have you reviewed both Author Guidelines and Submission Guidelines?
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Proceed to the online manuscript submission portal to upload your anonymized manuscript.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('guidelines');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
          >
            <span>Read Author Guidelines</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('submit');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#1c355e] hover:bg-[#102344] text-white rounded-xl text-xs font-semibold shadow-2xs transition cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit Manuscript</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

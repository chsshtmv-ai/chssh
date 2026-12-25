import React from 'react';
import { useJournal } from '../context/JournalContext';
import { EditableText } from './EditableText';
import {
  FileCheck,
  ArrowRight,
  Settings,
  AlertCircle,
  Mail,
  Send,
  FileText,
  UserCheck,
  ClipboardList,
  PhoneCall
} from 'lucide-react';
import { motion } from 'motion/react';

const GUIDELINE_SECTIONS = [
  { num: 1, titleKey: 'guidelines_s1_title', textKey: 'guidelines_s1_text', defaultTitle: '1. Scope and Types of Manuscripts' },
  { num: 2, titleKey: 'guidelines_s2_title', textKey: 'guidelines_s2_text', defaultTitle: '2. Originality and Exclusive Submission Policy' },
  { num: 3, titleKey: 'guidelines_s3_title', textKey: 'guidelines_s3_text', defaultTitle: '3. Language and Academic Style' },
  { num: 4, titleKey: 'guidelines_s4_title', textKey: 'guidelines_s4_text', defaultTitle: '4. Manuscript Structure and Organization' },
  { num: 5, titleKey: 'guidelines_s5_title', textKey: 'guidelines_s5_text', defaultTitle: '5. Formatting, Typography, and Length' },
  { num: 6, titleKey: 'guidelines_s6_title', textKey: 'guidelines_s6_text', defaultTitle: '6. Title Page and Anonymization for Double-Blind Review' },
  { num: 7, titleKey: 'guidelines_s7_title', textKey: 'guidelines_s7_text', defaultTitle: '7. Tables, Figures, and Illustrations' },
  { num: 8, titleKey: 'guidelines_s8_title', textKey: 'guidelines_s8_text', defaultTitle: '8. Citation and Referencing Style' },
  { num: 9, titleKey: 'guidelines_s9_title', textKey: 'guidelines_s9_text', defaultTitle: '9. Plagiarism Policy and Similarity Standards' },
  { num: 10, titleKey: 'guidelines_s10_title', textKey: 'guidelines_s10_text', defaultTitle: '10. Peer Review Process' },
  { num: 11, titleKey: 'guidelines_s11_title', textKey: 'guidelines_s11_text', defaultTitle: '11. Publication Ethics and Malpractice Statement' },
  { num: 12, titleKey: 'guidelines_s12_title', textKey: 'guidelines_s12_text', defaultTitle: '12. Copyright, Licensing, and Open Access Policy' },
  { num: 13, titleKey: 'guidelines_s13_title', textKey: 'guidelines_s13_text', defaultTitle: '13. Revision, Proofreading, and Publication Charges' }
] as const;

export const AuthorGuidelines: React.FC = () => {
  const { content, setActiveTab, setAdminActiveSubTab, isAdmin } = useJournal();
  const submissionEmail = content.submission_email || content.contact_email || 'chsshtmv@gmail.com';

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
            <FileCheck className="w-4 h-4" />
            <span>
              <EditableText id="guidelines_badge" placeholder="Author Guidelines" />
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
              <span>Edit Guidelines in Admin Panel</span>
            </button>
          )}
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-slate-100">
          <EditableText id="guidelines_title" placeholder="Author Guidelines & Manuscript Submission" />
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-serif leading-relaxed">
          <EditableText
            id="guidelines_subtitle"
            placeholder="Official instructions for preparing, formatting, and submitting original manuscripts to CHSSH : CONTEMPORARY HORIZON OF SOCIAL SCIENCE AND HUMANITIES"
          />
        </p>
      </motion.div>

      {/* Mandatory Originality & No-Simultaneous-Submission Notice */}
      <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-800 rounded-2xl p-5 flex items-start gap-3.5 text-xs sm:text-sm">
        <AlertCircle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-amber-950 dark:text-amber-100">
          <div className="font-bold">Mandatory Originality &amp; Exclusive Submission Declaration</div>
          <p className="font-serif leading-relaxed">
            Manuscripts submitted to <strong>{content.journal_name}</strong> must be original, previously unpublished, and <strong>not under simultaneous consideration or review by any other journal, edited book, or publication venue</strong>.
          </p>
        </div>
      </div>

      {/* PART A: 13-SECTION AUTHOR GUIDELINES */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 space-y-6 transition-colors"
      >
        <div className="border-b border-stone-200 dark:border-stone-800 pb-3">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
            Author Guidelines (13 Sections)
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            Authors are requested to carefully review all 13 instructions prior to submitting their manuscript.
          </p>
        </div>

        <div className="space-y-6">
          {GUIDELINE_SECTIONS.map((sec) => (
            <section
              key={sec.num}
              className="space-y-2 pb-5 border-b border-stone-100 dark:border-stone-800/80 last:border-b-0 last:pb-0"
            >
              <h3 className="font-serif text-base sm:text-lg font-bold text-[#1c355e] dark:text-sky-300">
                <EditableText id={sec.titleKey} placeholder={sec.defaultTitle} />
              </h3>
              <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 font-serif leading-relaxed text-justify">
                <EditableText
                  id={sec.textKey}
                  multiline
                  placeholder="Refer to the official editorial guidelines maintained in the journal management portal."
                />
              </p>
            </section>
          ))}
        </div>
      </motion.div>

      {/* PART B: SEPARATE MANUSCRIPT SUBMISSION DETAILS */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.08 }}
        className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border-2 border-[#1c355e]/25 dark:border-sky-500/30 p-6 sm:p-8 space-y-6 transition-colors"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1c355e] dark:text-sky-400 uppercase tracking-widest font-mono">
              <Send className="w-3.5 h-3.5" />
              <span>Submission Details</span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              <EditableText id="submission_details_title" placeholder="Manuscript Submission Details" />
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab('submit');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1c355e] hover:bg-[#102344] text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition shrink-0"
          >
            <span>Open Online Submission Portal</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-[#102344]/40 border border-blue-200/80 dark:border-sky-800/60 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-[#1c355e] dark:text-sky-300">
              <Mail className="w-4 h-4 shrink-0" />
              <span>Official Submission Email</span>
            </div>
            <a
              href={`mailto:${submissionEmail}`}
              className="block font-mono text-sm font-bold text-slate-900 dark:text-white hover:underline break-all"
            >
              {submissionEmail}
            </a>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-serif">
              Authors may submit via the Online Submission Portal on this website or by email to the official editorial address above.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-stone-900 dark:text-stone-100">
              <FileText className="w-4 h-4 text-[#1c355e] dark:text-sky-400 shrink-0" />
              <span>Accepted File Formats</span>
            </div>
            <p className="text-xs text-stone-700 dark:text-stone-300 font-serif leading-relaxed">
              <EditableText
                id="submission_accepted_formats"
                multiline
                placeholder="Microsoft Word (.doc / .docx) for manuscript files (editable format required for peer review and copyediting); PDF (.pdf) accepted for supplementary signed declarations."
              />
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-stone-900 dark:text-stone-100">
              <ClipboardList className="w-4 h-4 text-[#1c355e] dark:text-sky-400 shrink-0" />
              <span>Manuscript Preparation Requirements</span>
            </div>
            <p className="text-xs text-stone-700 dark:text-stone-300 font-serif leading-relaxed">
              <EditableText
                id="submission_preparation_summary"
                multiline
                placeholder="Prepare two files: (1) A separate Title Page containing full author names, designations, institutional affiliations, complete addresses, and emails; and (2) an anonymized Main Manuscript containing title, abstract (150–250 words), 4–6 keywords, main text, and APA 7th references."
              />
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-stone-900 dark:text-stone-100">
              <UserCheck className="w-4 h-4 text-[#1c355e] dark:text-sky-400 shrink-0" />
              <span>Required Author Information</span>
            </div>
            <p className="text-xs text-stone-700 dark:text-stone-300 font-serif leading-relaxed">
              <EditableText
                id="submission_required_author_info"
                multiline
                placeholder="Full name(s) of all authors, academic designation, department, university/institution name, complete institutional postal address, official email ID, corresponding author indicator, and ORCID iD (if available)."
              />
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-stone-900 dark:text-stone-100">
              <Send className="w-4 h-4 text-[#1c355e] dark:text-sky-400 shrink-0" />
              <span>Submission Procedure</span>
            </div>
            <p className="text-xs text-stone-700 dark:text-stone-300 font-serif leading-relaxed">
              <EditableText
                id="submission_procedure"
                multiline
                placeholder="Register or sign in on the Online Submission Portal (or email chsshtmv@gmail.com with the subject line 'Manuscript Submission – CHSSH'), attach the anonymized manuscript and separate title page, and confirm the originality and no-simultaneous-submission declaration."
              />
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-stone-900 dark:text-stone-100">
              <PhoneCall className="w-4 h-4 text-[#1c355e] dark:text-sky-400 shrink-0" />
              <span>Editorial Office Contact</span>
            </div>
            <p className="text-xs text-stone-700 dark:text-stone-300 font-serif leading-relaxed">
              <EditableText
                id="submission_editorial_contact"
                multiline
                placeholder="Editorial Office, CHSSH : CONTEMPORARY HORIZON OF SOCIAL SCIENCE AND HUMANITIES, Tamralipta Mahavidyalaya, Tamluk, Purba Medinipur, West Bengal – 721636, India. Email: chsshtmv@gmail.com"
              />
            </p>
          </div>
        </div>
      </motion.div>

      {/* Editorial & Peer-Review Workflow */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 space-y-5 transition-colors">
        <div className="space-y-1">
          <h2 className="font-serif text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100">
            <EditableText id="review_policy_title" placeholder="Editorial & Double-Blind Peer Review Workflow" />
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400 font-serif">
            <EditableText
              id="review_policy_desc"
              placeholder="Every manuscript follows a structured, transparent, and double-blind peer review workflow."
            />
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-slate-50/90 dark:bg-slate-850 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="text-xs font-bold text-[#1c355e] dark:text-sky-400">
              <EditableText id="review_step1_title" placeholder="1. Initial Editorial Screening" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-serif leading-relaxed">
              <EditableText
                id="review_step1_desc"
                placeholder="The Editorial Office checks scope alignment, formatting guidelines, anonymization, and originality."
              />
            </p>
          </div>
          <div className="bg-slate-50/90 dark:bg-slate-850 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="text-xs font-bold text-[#1c355e] dark:text-sky-400">
              <EditableText id="review_step2_title" placeholder="2. Double-Blind Peer Review" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-serif leading-relaxed">
              <EditableText
                id="review_step2_desc"
                placeholder="Anonymized manuscripts are evaluated by at least two independent subject-matter reviewers."
              />
            </p>
          </div>
          <div className="bg-slate-50/90 dark:bg-slate-850 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="text-xs font-bold text-[#1c355e] dark:text-sky-400">
              <EditableText id="review_step3_title" placeholder="3. Editorial Decision & Revision" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-serif leading-relaxed">
              <EditableText
                id="review_step3_desc"
                placeholder="Based on reviewer reports, the Editor-in-Chief issues an Accept, Minor Revision, Major Revision, or Reject decision."
              />
            </p>
          </div>
          <div className="bg-slate-50/90 dark:bg-slate-850 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="text-xs font-bold text-[#1c355e] dark:text-sky-400">
              <EditableText id="review_step4_title" placeholder="4. Copyediting & Online Publication" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-serif leading-relaxed">
              <EditableText
                id="review_step4_desc"
                placeholder="Accepted papers undergo copyediting, author proofing, pagination, and open-access online PDF publication in the assigned Volume and Issue."
              />
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-4">
          <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
            <EditableText id="guidelines_cta_ready" placeholder="Ready to submit your original manuscript?" />
          </span>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setActiveTab('submit')}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-[#1c355e] hover:bg-[#102344] text-white rounded-xl text-xs font-semibold shadow-2xs transition cursor-pointer"
          >
            <span>
              <EditableText id="guidelines_cta_button" placeholder="Proceed to Submission Portal" />
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </motion.button>
        </div>
      </div>
    </div>
  );
};

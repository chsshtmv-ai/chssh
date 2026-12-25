import React, { useState } from 'react';
import { useJournal } from '../context/JournalContext';
import { EditableText } from './EditableText';
import { OFFICIAL_JOURNAL_TITLE } from '../data/defaultContent';
import { motion } from 'motion/react';
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  Settings,
  MessageSquare,
  Building2
} from 'lucide-react';

export const ContactView: React.FC = () => {
  const { setActiveTab, setAdminActiveSubTab, isAdmin, content } = useJournal();
  const [formSent, setFormSent] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormSent(true);
    setTimeout(() => {
      setFormSent(false);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    }, 6000);
  };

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
            <Mail className="w-4 h-4" />
            <span>
              <EditableText id="contact_badge" placeholder="Editorial Office & Publisher Contact" />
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
              <span>Edit Contact &amp; Publisher Info</span>
            </button>
          )}
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-slate-100">
          <EditableText id="contact_title" placeholder="Contact & Editorial Office" />
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-serif leading-relaxed">
          <EditableText
            id="contact_subtitle"
            placeholder={`Official contact details of the Editorial Office and Publisher for ${OFFICIAL_JOURNAL_TITLE}`}
          />
        </p>
      </motion.div>

      {/* Publisher Information Card */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200/90 dark:border-stone-800 p-6 sm:p-7 space-y-4">
        <div className="flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 pb-2.5">
          <Building2 className="w-4 h-4 text-[#1c355e] dark:text-sky-400" />
          <h2 className="font-serif text-lg font-bold text-stone-900 dark:text-stone-100">
            Publisher Information
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200/80 dark:border-stone-800 space-y-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500">
              Publisher Name
            </div>
            <div className="font-bold text-stone-900 dark:text-stone-100 text-sm">
              <EditableText id="publisher_name" placeholder={content.publisher || 'Tamralipta Mahavidyalaya'} />
            </div>
            {content.publisher_designation && (
              <div className="text-stone-600 dark:text-stone-400">{content.publisher_designation}</div>
            )}
          </div>
          <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200/80 dark:border-stone-800 space-y-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500">
              Publishing Organisation
            </div>
            <div className="font-semibold text-stone-900 dark:text-stone-100 text-sm">
              <EditableText id="publisher_organization" placeholder={content.publisher || 'Tamralipta Mahavidyalaya'} />
            </div>
            <div className="font-mono text-[#1c355e] dark:text-sky-400 pt-0.5">
              {content.publisher_email || content.contact_email || 'chsshtmv@gmail.com'}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200/80 dark:border-stone-800 space-y-1 sm:col-span-2 lg:col-span-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-stone-500">
              Complete Postal Address
            </div>
            <div className="text-stone-800 dark:text-stone-200 leading-relaxed font-serif">
              <EditableText
                id="publisher_address"
                multiline
                placeholder="Tamralipta Mahavidyalaya, Tamluk, Purba Medinipur, West Bengal – 721636, India"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Two-column Layout: Editorial Office & Inquiry Form */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Editorial Office Details Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 }}
          className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 space-y-6 transition-colors"
        >
          <h2 className="font-serif text-lg font-bold text-stone-900 dark:text-stone-100 border-b border-stone-200 dark:border-stone-800 pb-2">
            Editorial Office Details
          </h2>

          <div className="space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#1c355e] dark:text-sky-300 flex items-center justify-center shrink-0 mt-0.5 border border-blue-200 dark:border-blue-900">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <span className="font-semibold text-stone-500 uppercase text-[10px]">
                  Official Editorial &amp; Submission Email:
                </span>
                <div className="font-medium text-stone-800 dark:text-stone-200 text-sm mt-0.5 font-mono">
                  <EditableText id="contact_email" placeholder="chsshtmv@gmail.com" />
                </div>
              </div>
            </div>

            {content.contact_phone && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#1c355e] dark:text-sky-300 flex items-center justify-center shrink-0 mt-0.5 border border-blue-200 dark:border-blue-900">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-stone-500 uppercase text-[10px]">
                    Editorial Office Phone:
                  </span>
                  <div className="font-medium text-stone-800 dark:text-stone-200 text-sm mt-0.5 font-mono">
                    <EditableText id="contact_phone" placeholder="" />
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#1c355e] dark:text-sky-300 flex items-center justify-center shrink-0 mt-0.5 border border-blue-200 dark:border-blue-900">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <span className="font-semibold text-stone-500 uppercase text-[10px]">
                  Editorial Office Postal Address:
                </span>
                <div className="font-medium text-stone-800 dark:text-stone-200 text-xs mt-0.5 leading-relaxed font-serif">
                  <EditableText
                    id="contact_office"
                    multiline
                    placeholder="Tamralipta Mahavidyalaya, Abasbari, Tamluk, Purba Medinipur, West Bengal – 721636, India"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#1c355e] dark:text-sky-300 flex items-center justify-center shrink-0 mt-0.5 border border-blue-200 dark:border-blue-900">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <span className="font-semibold text-stone-500 uppercase text-[10px]">
                  Office Hours &amp; Response Time:
                </span>
                <div className="font-medium text-stone-800 dark:text-stone-200 text-xs mt-0.5 font-serif">
                  <EditableText id="contact_hours" placeholder="Monday – Friday: 10:00 – 17:00 IST" />
                </div>
                <div className="text-[11px] text-stone-500 mt-1 italic">
                  <EditableText
                    id="contact_response_time"
                    placeholder="Our editorial office responds to inquiries within 2–3 working days."
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 bg-stone-50 dark:bg-stone-850 rounded-xl border border-stone-200/80 dark:border-stone-800 text-xs text-stone-600 dark:text-stone-300 leading-relaxed font-serif">
            <EditableText
              id="contact_instructions"
              multiline
              placeholder="For manuscript inquiries, please mention your tracking ID (e.g., CHSSH-2026-XXXX) in the subject line or write directly to chsshtmv@gmail.com."
            />
          </div>
        </motion.div>

        {/* Inquiries Message Form */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.1 }}
          className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 space-y-4 transition-colors"
        >
          <h2 className="font-serif text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 pb-2">
            <MessageSquare className="w-4 h-4 text-[#1c355e] dark:text-sky-400" />
            <span>Send Editorial Inquiry</span>
          </h2>

          {formSent ? (
            <div className="p-6 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <div className="font-serif font-bold text-emerald-900 dark:text-emerald-200 text-sm">
                Inquiry Recorded
              </div>
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                Thank you for contacting the CHSSH Editorial Office. For direct email correspondence, you may also write to{' '}
                <strong>{content.contact_email || 'chsshtmv@gmail.com'}</strong>.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Full Name / Academic Title *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dr. Ananya Sen"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-1 focus:ring-[#1c355e]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Institutional Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="scholar@university.edu"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-1 focus:ring-[#1c355e]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Subject / Manuscript Tracking ID
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Inquiry on CHSSH-2026-0001"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-1 focus:ring-[#1c355e]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Message / Inquiry *
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="State your question or inquiry clearly..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-1 focus:ring-[#1c355e] leading-relaxed"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-[#1c355e] hover:bg-[#102344] text-white rounded-xl font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-xs transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Message to Editorial Office</span>
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
};

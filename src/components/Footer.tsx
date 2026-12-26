import React from 'react';
import { useJournal } from '../context/JournalContext';
import { EditableText } from './EditableText';
import { ThemeToggle } from './ThemeToggle';
import { JournalCrest } from './JournalCrest';
import { Mail, Phone, MapPin, Clock, Lock, Shield, Building2, ExternalLink } from 'lucide-react';

interface FooterProps {
  onOpenAdminLogin: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenAdminLogin }) => {
  const { setActiveTab, isAdmin, activeContent, content } = useJournal();
  const currentContent = activeContent || content;

  const navigate = (tab: string) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  let customSocialLinks: Array<{ label: string; url: string }> = [];
  if (currentContent.footer_social_links_json) {
    try {
      const parsed = JSON.parse(currentContent.footer_social_links_json);
      if (Array.isArray(parsed)) {
        customSocialLinks = parsed.filter((s) => s && s.label && s.url);
      }
    } catch {
      customSocialLinks = [];
    }
  }

  let customUsefulLinks: Array<{ label: string; url: string }> = [];
  if (currentContent.footer_useful_links_json) {
    try {
      const parsed = JSON.parse(currentContent.footer_useful_links_json);
      if (Array.isArray(parsed)) {
        customUsefulLinks = parsed.filter((l) => l && l.label && l.url);
      }
    } catch {
      customUsefulLinks = [];
    }
  }

  const publisherDisplay =
    currentContent.publisher_organisation ||
    currentContent.publisher_name ||
    (currentContent.publisher && !/to be confirmed/i.test(currentContent.publisher) ? currentContent.publisher : '');

  return (
    <footer className="bg-[#0a162b] text-slate-300 text-xs border-t border-[#1c355e]/60 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Col 1: Masthead & Publisher Info */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-3.5">
              <JournalCrest size="md" className="shrink-0" />
              <div>
                <div className="font-serif text-base sm:text-lg font-bold text-white leading-snug">
                  <EditableText
                    id="journal_name"
                    placeholder="CHSSH : CONTEMPORARY HORIZON OF SOCIAL SCIENCE AND HUMANITIES"
                  />
                </div>
                <div className="text-[11px] font-mono text-sky-400 font-semibold tracking-wider mt-0.5">
                  CHSSH  •  PEER-REVIEWED ACADEMIC JOURNAL
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-400 font-serif max-w-lg leading-relaxed">
              <EditableText
                id="footer_description"
                multiline
                placeholder="CHSSH : CONTEMPORARY HORIZON OF SOCIAL SCIENCE AND HUMANITIES is a peer-reviewed online academic journal publishing original research across Social Sciences and Humanities."
              />
            </p>
            <div className="pt-2 text-[11px] text-slate-300 space-y-1.5 border-t border-slate-800/80">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px]">
                <span>
                  ISSN (Online): <strong className="text-sky-300">{currentContent.issn_online || 'Applied for'}</strong>
                </span>
                <span>
                  Format: <strong className="text-slate-200">{currentContent.publication_format || 'Online'}</strong>
                </span>
              </div>
              {publisherDisplay && (
                <div className="flex items-start gap-1.5">
                  <Building2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-400" />
                  <span>
                    Publisher:{' '}
                    <strong className="text-white">
                      {currentContent.publisher_name ? `${currentContent.publisher_name}` : ''}
                      {currentContent.publisher_name && currentContent.publisher_designation ? ` (${currentContent.publisher_designation})` : ''}
                      {(currentContent.publisher_name && currentContent.publisher_organisation) ? ', ' : ''}
                      {currentContent.publisher_organisation || (!currentContent.publisher_name ? publisherDisplay : '')}
                    </strong>
                  </span>
                </div>
              )}
              <div>
                Publication Frequency:{' '}
                <strong className="text-slate-200">
                  <EditableText id="frequency" placeholder="Bi-annual" />
                </strong>
              </div>
              <div className="text-sky-300/90">
                <EditableText
                  id="footer_ethics_note"
                  multiline
                  placeholder="Committed to ethical scholarly publishing, double-blind peer review, and academic integrity."
                />
              </div>
            </div>
          </div>

          {/* Col 2: Navigation & Quick Links (Zero "Advisory" links) */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              <EditableText id="footer_links_heading" placeholder="Journal Navigation" />
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-400">
              {[
                { tab: 'home', key: 'nav_home', label: 'Home' },
                { tab: 'about', key: 'nav_about', label: 'About the Journal' },
                { tab: 'current', key: 'nav_current', label: 'Current Issue' },
                { tab: 'archive', key: 'nav_archive', label: 'Archives' },
                { tab: 'aims', key: 'nav_aims', label: 'Aims & Scope' },
                { tab: 'guidelines', key: 'nav_guidelines', label: 'Author Guidelines' },
                { tab: 'submission-guidelines', key: 'nav_submission_guidelines', label: 'Submission Guidelines' },
                { tab: 'editorial', key: 'nav_editorial', label: 'Editorial Board' },
                { tab: 'reviewers', key: 'nav_reviewers', label: 'Reviewers' },
                { tab: 'downloads', key: 'nav_downloads', label: 'Downloads' },
                { tab: 'submit', key: 'nav_submit', label: 'Submit Manuscript' },
                { tab: 'track', key: 'nav_track', label: 'Track Submission' },
                { tab: 'contact', key: 'nav_contact', label: 'Contact' }
              ].map((link) => (
                <li key={link.tab}>
                  <button
                    type="button"
                    onClick={() => navigate(link.tab)}
                    className="hover:text-sky-300 transition cursor-pointer"
                  >
                    <EditableText id={link.key} placeholder={link.label} />
                  </button>
                </li>
              ))}
            </ul>
            {customUsefulLinks.length > 0 && (
              <div className="pt-2 border-t border-slate-800 space-y-1">
                {customUsefulLinks.map((lnk, idx) => (
                  <a
                    key={idx}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-slate-400 hover:text-sky-300 transition"
                  >
                    <span>{lnk.label}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Col 3: Contact & Publisher Office */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              <EditableText id="footer_contact_heading" placeholder="Editorial & Publisher Office" />
            </h4>
            <div className="space-y-2 text-xs text-slate-400">
              <div className="flex items-start gap-2">
                <Mail className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-400" />
                <span>
                  <EditableText id="contact_email" placeholder="chsshtmv@gmail.com" />
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Phone className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-400" />
                <span>
                  <EditableText id="contact_phone" placeholder="+91-9708669600" />
                </span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-400" />
                <span className="leading-snug">
                  {currentContent.publisher_address || currentContent.contact_office || (
                    <EditableText
                      id="contact_office"
                      multiline
                      placeholder="Tamralipta Mahavidyalaya, Abasbari, Tamluk, Purba Medinipur, West Bengal 721636, India"
                    />
                  )}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-400" />
                <span>
                  <EditableText id="contact_hours" placeholder="Monday – Friday: 10:00 – 17:00 IST" />
                </span>
              </div>
            </div>
            {customSocialLinks.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-2">
                {customSocialLinks.map((soc, idx) => (
                  <a
                    key={idx}
                    href={soc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] transition"
                  >
                    {soc.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
          <div className="space-y-1">
            <div>
              <EditableText
                id="footer_copyright"
                multiline
                placeholder="© 2026 CHSSH : CONTEMPORARY HORIZON OF SOCIAL SCIENCE AND HUMANITIES. All rights reserved."
              />
            </div>
            {currentContent.footer_disclaimer && (
              <div className="text-[10px] text-slate-500">
                <EditableText id="footer_disclaimer" placeholder="Official journal website: https://chssh.vercel.app/" />
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle variant="pill" />
            {isAdmin ? (
              <span className="text-sky-400 font-semibold flex items-center gap-1">
                <Shield className="w-3 h-3" />
                Admin Session Active
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenAdminLogin}
                className="text-slate-400 hover:text-slate-200 flex items-center gap-1 transition cursor-pointer"
              >
                <Lock className="w-3 h-3 text-sky-400" />
                <span>Admin Login</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};

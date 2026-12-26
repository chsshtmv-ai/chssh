import React, { useState, useEffect } from 'react';
import { JournalProvider, useJournal } from './context/JournalContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { AdminBar } from './components/AdminBar';
import { AdminModal } from './components/AdminModal';
import { AuthorAuthModal } from './components/AuthorAuthModal';
import { ArticleModal } from './components/ArticleModal';
import { HomeHero } from './components/HomeHero';
import { CurrentIssue } from './components/CurrentIssue';
import { Archive } from './components/Archive';
import { AimsAndScope } from './components/AimsAndScope';
import { AuthorGuidelines } from './components/AuthorGuidelines';
import { SubmissionGuidelinesView } from './components/SubmissionGuidelinesView';
import { EditorialBoardView } from './components/EditorialBoardView';
import { ReviewersView } from './components/ReviewersView';
import { SubmitManuscript } from './components/SubmitManuscript';
import { TrackSubmission } from './components/TrackSubmission';
import { DownloadsView } from './components/DownloadsView';
import { AuthorDashboard } from './components/AuthorDashboard';
import { AdminPanel } from './components/admin/AdminPanel';
import { AboutJournalView } from './components/AboutJournalView';
import { ContactView } from './components/ContactView';
import { CmsPreviewBar } from './components/CmsPreviewBar';

const PAGE_TITLES: Record<string, string> = {
  home: '',
  about: 'About the Journal',
  current: 'Current Issue',
  archive: 'Archives',
  aims: 'Aims & Scope',
  guidelines: 'Author Guidelines',
  'submission-guidelines': 'Submission Guidelines',
  editorial: 'Editorial Board',
  reviewers: 'Reviewers',
  submit: 'Submit Manuscript',
  track: 'Track Submission',
  downloads: 'Downloads',
  contact: 'Contact',
  'author-dashboard': 'Author Dashboard',
  admin: 'Admin Panel'
};

function JournalApp() {
  const {
    activeTab,
    activeContent,
    content,
    selectedArticleForView,
    setSelectedArticleForView,
    isAuthorAuthModalOpen,
    closeAuthorAuthModal,
    authorAuthPromptMessage
  } = useJournal();

  const currentContent = activeContent || content;
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminModalMode, setAdminModalMode] = useState<'login' | 'retrieve'>('login');

  // Dynamic SEO synchronization from Admin Panel SEO Settings & Official Journal Title
  useEffect(() => {
    const baseTitle =
      currentContent.seo_title ||
      currentContent.journal_name ||
      'CHSSH : CONTEMPORARY HORIZON OF SOCIAL SCIENCE AND HUMANITIES';
    const sectionPrefix = PAGE_TITLES[activeTab];
    document.title = sectionPrefix ? `${sectionPrefix} | ${baseTitle}` : baseTitle;

    const setMeta = (selector: string, attr: string, value?: string) => {
      if (!value) return;
      const el = document.querySelector(selector);
      if (el) el.setAttribute(attr, value);
    };

    setMeta('meta[name="description"]', 'content', currentContent.seo_description);
    setMeta('meta[name="keywords"]', 'content', currentContent.seo_keywords);
    setMeta('meta[property="og:title"]', 'content', currentContent.seo_og_title || baseTitle);
    setMeta('meta[property="og:description"]', 'content', currentContent.seo_og_description || currentContent.seo_description);
    setMeta('meta[property="og:image"]', 'content', currentContent.seo_og_image);
    setMeta('meta[name="twitter:title"]', 'content', currentContent.seo_og_title || baseTitle);
    setMeta('meta[name="twitter:description"]', 'content', currentContent.seo_og_description || currentContent.seo_description);
  }, [
    activeTab,
    currentContent.seo_title,
    currentContent.journal_name,
    currentContent.seo_description,
    currentContent.seo_keywords,
    currentContent.seo_og_title,
    currentContent.seo_og_description,
    currentContent.seo_og_image
  ]);

  const renderActiveTabContent = () => {
    switch (activeTab) {
      case 'home':
        return <HomeHero />;
      case 'about':
        return <AboutJournalView />;
      case 'current':
        return <CurrentIssue />;
      case 'archive':
        return <Archive />;
      case 'aims':
        return <AimsAndScope />;
      case 'guidelines':
        return <AuthorGuidelines />;
      case 'submission-guidelines':
        return <SubmissionGuidelinesView />;
      case 'editorial':
      case 'advisory':
        return <EditorialBoardView />;
      case 'reviewers':
        return <ReviewersView />;
      case 'submit':
        return <SubmitManuscript />;
      case 'track':
        return <TrackSubmission />;
      case 'downloads':
        return <DownloadsView />;
      case 'contact':
        return <ContactView />;
      case 'author-dashboard':
        return <AuthorDashboard />;
      case 'admin':
        return <AdminPanel />;
      default:
        return <HomeHero />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fbfaf8] dark:bg-[#0c0d10] text-slate-800 dark:text-slate-200 font-sans selection:bg-[#102344] selection:text-white transition-colors duration-200">
      <CmsPreviewBar />
      <AdminBar />
      <Header
        onOpenAdminLogin={() => {
          setAdminModalMode('login');
          setIsAdminModalOpen(true);
        }}
      />

      <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        {renderActiveTabContent()}
      </main>

      <Footer
        onOpenAdminLogin={() => {
          setAdminModalMode('login');
          setIsAdminModalOpen(true);
        }}
      />

      {/* Global Modals */}
      <AdminModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        initialMode={adminModalMode}
      />

      <AuthorAuthModal
        isOpen={isAuthorAuthModalOpen}
        onClose={closeAuthorAuthModal}
        promptMessage={authorAuthPromptMessage}
      />

      <ArticleModal
        article={selectedArticleForView}
        onClose={() => setSelectedArticleForView(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <JournalProvider>
      <JournalApp />
    </JournalProvider>
  );
}

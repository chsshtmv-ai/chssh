import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { doc, setDoc } from 'firebase/firestore';
import { db, storage } from '../lib/firebase';
import { cleanForFirestore } from './cleanFirestore';
import {
  GuidelineAttachment,
  GuidelineBlock,
  GuidelineDocument,
  GuidelineSection,
  GuidelineSlug,
  JournalContent,
  JournalUploadedAsset
} from '../types';
import { detectMimeType, formatBytes, readFileAsDataUrl } from '../services/documentStorageService';
import { saveLargePdfToFirestoreChunks } from '../services/pdfStorageService';
import { saveAssetFile } from './fileStorage';

export const GUIDELINE_META: Record<
  GuidelineSlug,
  {
    slug: GuidelineSlug;
    tabLabel: string;
    defaultTitle: string;
    defaultSubtitle: string;
    defaultBadge: string;
    publicLocations: string;
  }
> = {
  author_guidelines: {
    slug: 'author_guidelines',
    tabLabel: 'Author Guidelines Management',
    defaultTitle: 'Author Guidelines',
    defaultSubtitle: 'Official standards for manuscript preparation, formatting, referencing, and authorship.',
    defaultBadge: 'For Authors',
    publicLocations: 'Author Guidelines page & Submit Manuscript page'
  },
  submission_guidelines: {
    slug: 'submission_guidelines',
    tabLabel: 'Submission Guidelines Management',
    defaultTitle: 'Submission Guidelines',
    defaultSubtitle: 'Step-by-step instructions, file formats, review checklist, and submission requirements.',
    defaultBadge: 'Manuscript Submission',
    publicLocations: 'Submission Guidelines page & Submit Manuscript page'
  },
  publication_ethics: {
    slug: 'publication_ethics',
    tabLabel: 'Publication Ethics Management',
    defaultTitle: 'Publication Ethics & Malpractice Statement',
    defaultSubtitle: 'Editorial integrity, originality screening, conflict of interest, corrections, and retractions.',
    defaultBadge: 'Editorial Standards',
    publicLocations: 'Author Guidelines page & Publication Policy reference'
  },
  manuscript_template: {
    slug: 'manuscript_template',
    tabLabel: 'Manuscript Template Management',
    defaultTitle: 'Manuscript Template & Formatting Files',
    defaultSubtitle: 'Official journal templates, style guides, and downloadable author forms.',
    defaultBadge: 'Templates & Downloads',
    publicLocations: 'Author Guidelines, Submission Guidelines & Submit Manuscript pages'
  }
};

export const GUIDELINE_SLUGS: GuidelineSlug[] = [
  'author_guidelines',
  'submission_guidelines',
  'publication_ethics',
  'manuscript_template'
];

export function generateGuidelineId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Strictly validates URLs to allow only safe navigation schemes (https, http, mailto).
 * Blocks javascript:, data:, vbscript:, and malformed protocols.
 */
export function sanitizeSafeHref(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function createEmptyGuidelineDocument(slug: GuidelineSlug): GuidelineDocument {
  const meta = GUIDELINE_META[slug];
  return {
    id: slug,
    slug,
    title: meta.defaultTitle,
    subtitle: meta.defaultSubtitle,
    badge: meta.defaultBadge,
    status: 'draft',
    sections: [],
    attachments: [],
    updatedAt: new Date().toISOString(),
    version: 1
  };
}

/**
 * Non-destructive helper that imports the journal's ALREADY-SAVED CMS content
 * from Firestore (journal_content/main & journal_assets) into a structured
 * GuidelineDocument draft so the administrator does not have to retype existing
 * live guidelines from scratch. Never generates fake or demo content.
 */
export function buildDraftFromExistingCms(
  slug: GuidelineSlug,
  content: JournalContent,
  uploadedAssets: Record<string, JournalUploadedAsset>
): GuidelineDocument {
  const now = new Date().toISOString();
  const sections: GuidelineSection[] = [];
  const attachments: GuidelineAttachment[] = [];

  const pushTextSection = (heading?: string, body?: string) => {
    const cleanHeading = (heading || '').trim();
    const cleanBody = (body || '').trim();
    if (!cleanHeading && !cleanBody) return;

    const blocks: GuidelineBlock[] = [];
    const lines = cleanBody.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    const bulletLines = lines.filter((l) => /^[-•*]\s+/.test(l));
    const numberedLines = lines.filter((l) => /^\d+[.)]\s+/.test(l));

    if (lines.length > 1 && bulletLines.length === lines.length) {
      blocks.push({
        id: generateGuidelineId('blk'),
        type: 'bullet_list',
        items: lines.map((l) => l.replace(/^[-•*]\s+/, '').trim())
      });
    } else if (lines.length > 1 && numberedLines.length === lines.length) {
      blocks.push({
        id: generateGuidelineId('blk'),
        type: 'numbered_list',
        items: lines.map((l) => l.replace(/^\d+[.)]\s+/, '').trim())
      });
    } else if (lines.length > 0) {
      lines.forEach((paragraph) => {
        blocks.push({
          id: generateGuidelineId('blk'),
          type: 'paragraph',
          text: paragraph
        });
      });
    }

    sections.push({
      id: generateGuidelineId('sec'),
      heading: cleanHeading || 'Section',
      order: sections.length,
      blocks
    });
  };

  if (slug === 'author_guidelines') {
    for (let i = 1; i <= 13; i++) {
      const titleVal = content[`guidelines_s${i}_title`];
      const textVal = content[`guidelines_s${i}_text`];
      if ((titleVal && titleVal.trim()) || (textVal && textVal.trim())) {
        pushTextSection(titleVal, textVal);
      }
    }

    if (sections.length === 0) {
      pushTextSection(content.guidelines_prep_heading, content.guidelines_prep_text);
      pushTextSection(content.guidelines_format_heading, content.guidelines_format_text);
      pushTextSection(content.guidelines_referencing_heading, content.guidelines_referencing_text);
      pushTextSection(content.guidelines_fee_heading, content.guidelines_fee_text);
    }

    if (content.guidelines_submission_checklist?.trim()) {
      pushTextSection('Submission Readiness Checklist', content.guidelines_submission_checklist);
    }
  } else if (slug === 'submission_guidelines') {
    pushTextSection('Manuscript Submission Procedure', content.submission_procedure);
    pushTextSection('Accepted File Formats', content.submission_file_formats);
    pushTextSection('Manuscript Preparation Requirements', content.submission_prep_requirements);
    pushTextSection('Author Information Requirements', content.submission_author_info);
    pushTextSection('Submission Checklist', content.guidelines_submission_checklist);
    if (content.submission_email?.trim() || content.submission_editorial_contact?.trim()) {
      const contactLines = [
        content.submission_editorial_contact?.trim(),
        content.submission_email?.trim() ? `Editorial Email: ${content.submission_email.trim()}` : ''
      ]
        .filter(Boolean)
        .join('\n');
      pushTextSection('Editorial Submission Contact', contactLines);
    }
  } else if (slug === 'publication_ethics') {
    pushTextSection(content.ethics_plagiarism_heading || 'Plagiarism & Originality Policy', content.ethics_plagiarism_text || content.guidelines_ethics_text);
    pushTextSection(content.ethics_coi_heading || 'Conflict of Interest Policy', content.ethics_coi_text);
    pushTextSection(content.ethics_correction_heading || 'Corrections & Errata Policy', content.ethics_correction_text);
    pushTextSection(content.ethics_retraction_heading || 'Retraction Policy', content.ethics_retraction_text);
    pushTextSection('Peer Review Policy', content.policy_peer_review_text || content.review_policy_desc);
    pushTextSection('Copyright & Open Access Policy', [content.policy_copyright_text, content.policy_open_access_text].filter(Boolean).join('\n'));
  } else if (slug === 'manuscript_template') {
    pushTextSection(content.item_template_title || 'Official Manuscript Template', content.item_template_desc);
    pushTextSection(content.guidelines_format_heading || 'Formatting Specifications', content.guidelines_format_text);

    const templateSlots = ['author_template', 'plagiarism_declaration'];
    templateSlots.forEach((slotKey) => {
      const asset = uploadedAssets[slotKey];
      const url = asset?.downloadURL || asset?.driveUrl || asset?.fileUrl;
      if (asset && (asset.isUploaded || url)) {
        attachments.push({
          id: generateGuidelineId('att'),
          title: asset.title || asset.fileName || 'Journal Template File',
          description: asset.description,
          fileName: asset.fileName || 'template_document',
          fileSize: asset.fileSize,
          fileType: asset.fileType,
          downloadURL: sanitizeSafeHref(url) || undefined,
          storagePath: asset.storagePath,
          assetSlotId: asset.id,
          uploadedAt: asset.uploadedAt || now
        });
      }
    });
  }

  const meta = GUIDELINE_META[slug];
  return {
    id: slug,
    slug,
    title:
      slug === 'author_guidelines'
        ? content.guidelines_title || meta.defaultTitle
        : slug === 'publication_ethics'
        ? content.ethics_title || meta.defaultTitle
        : meta.defaultTitle,
    subtitle:
      slug === 'author_guidelines'
        ? content.guidelines_subtitle || meta.defaultSubtitle
        : slug === 'publication_ethics'
        ? content.ethics_subtitle || meta.defaultSubtitle
        : meta.defaultSubtitle,
    badge:
      slug === 'author_guidelines'
        ? content.guidelines_badge || meta.defaultBadge
        : slug === 'publication_ethics'
        ? content.ethics_badge || meta.defaultBadge
        : meta.defaultBadge,
    status: 'draft',
    sections,
    attachments,
    updatedAt: now,
    version: 1
  };
}

const ALLOWED_ATTACHMENT_EXTENSIONS = ['.pdf', '.doc', '.docx', '.rtf', '.odt', '.txt'];
const MAX_ATTACHMENT_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export function validateGuidelineAttachmentFile(file: File | null | undefined): { valid: boolean; error?: string } {
  if (!file) return { valid: false, error: 'Please select a file to upload.' };
  const lower = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_ATTACHMENT_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      valid: false,
      error: `Unsupported file type. Allowed formats: ${ALLOWED_ATTACHMENT_EXTENSIONS.join(', ')}.`
    };
  }
  if (file.size === 0) {
    return { valid: false, error: 'The selected file is empty.' };
  }
  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    return { valid: false, error: 'File size exceeds the 25 MB limit.' };
  }
  return { valid: true };
}

/**
 * Uploads a downloadable guideline attachment (PDF/DOC/DOCX/etc.) to Firebase Storage
 * with graceful fallback to persistent Firestore chunk storage in journal_assets.
 */
export async function uploadGuidelineAttachmentFile(
  slug: GuidelineSlug,
  file: File,
  title?: string,
  description?: string
): Promise<GuidelineAttachment> {
  const validation = validateGuidelineAttachmentFile(file);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid attachment file.');
  }

  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  const extMatch = file.name.match(/\.([a-zA-Z0-9]{1,8})$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'bin';
  const timestamp = Date.now();
  const slotId = `guideline_${slug}_${timestamp}_${uniqueId}`;
  const storagePath = `guideline_attachments/${slug}/${timestamp}_${uniqueId}.${ext}`;
  const mimeType = detectMimeType(file.name, file.type);
  const fileSize = formatBytes(file.size);
  const now = new Date().toISOString();

  let downloadURL: string | undefined;
  let storedPath: string | undefined;

  // Attempt Firebase Storage upload first (with fast timeout so UI never hangs)
  try {
    const storageRef = ref(storage, storagePath);
    const uploadPromise = (async () => {
      await uploadBytes(storageRef, file, {
        contentType: mimeType,
        customMetadata: {
          originalName: file.name,
          guidelineSlug: slug,
          uploadedAt: now
        }
      });
      return await getDownloadURL(storageRef);
    })();

    const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000));
    const url = await Promise.race([uploadPromise, timeoutPromise]);
    if (url) {
      downloadURL = url;
      storedPath = storagePath;
    }
  } catch (err) {
    console.warn('Firebase Storage attachment upload unavailable, falling back to Firestore asset storage:', err);
  }

  // Fallback: store inside existing journal_assets collection (publicly readable, admin writable)
  if (!downloadURL) {
    const dataUrl = await readFileAsDataUrl(file);
    let totalParts: number | undefined;
    let chunkPrefix: string | undefined;

    if (dataUrl.length > 750 * 1024) {
      const chunkRes = await saveLargePdfToFirestoreChunks(slotId, dataUrl);
      totalParts = chunkRes.totalParts;
      chunkPrefix = chunkRes.chunkPrefix;
    }

    const assetPayload: JournalUploadedAsset = {
      id: slotId,
      title: (title || file.name).trim(),
      description: (description || `Downloadable attachment for ${GUIDELINE_META[slug].defaultTitle}`).trim(),
      category: slug === 'manuscript_template' ? 'template' : 'document',
      fileName: file.name,
      fileSize,
      fileType: mimeType,
      fileDataUrl: totalParts ? undefined : dataUrl,
      totalParts,
      chunkPrefix,
      storageType: 'firestore_cloud',
      uploadedAt: now,
      status: 'active',
      isUploaded: true
    };

    await setDoc(doc(db, 'journal_assets', slotId), cleanForFirestore(assetPayload), { merge: true });
    await saveAssetFile(slotId, dataUrl).catch(() => {});
  }

  return {
    id: generateGuidelineId('att'),
    title: (title || file.name.replace(/\.[^.]+$/, '')).trim(),
    description: description?.trim() || undefined,
    fileName: file.name,
    fileSize,
    fileType: mimeType,
    downloadURL,
    storagePath: storedPath,
    assetSlotId: downloadURL ? undefined : slotId,
    uploadedAt: now
  };
}

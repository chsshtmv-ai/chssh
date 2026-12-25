import { jsPDF } from 'jspdf';
import { Article, JournalContent } from '../types';
import { OFFICIAL_JOURNAL_TITLE } from '../data/defaultContent';

/**
 * Generates an ISSN-compliant, publication-grade academic PDF template
 * for future articles in CHSSH : CONTEMPORARY HORIZON OF SOCIAL SCIENCE AND HUMANITIES.
 * Existing uploaded PDFs and Google Drive PDFs are always downloaded verbatim and never replaced.
 */
export function generatePublishedArticlePdfBlob(
  article: Article,
  content: JournalContent
): Blob {
  const doc = new jsPDF({
    unit: 'pt',
    format: 'letter'
  });

  const pageWidth = 612;
  const pageHeight = 792;
  const margin = 45;
  const contentWidth = pageWidth - margin * 2;
  let cursorY = margin;

  const journalTitle = content.pdf_header_text?.trim() || content.journal_name || OFFICIAL_JOURNAL_TITLE;
  const shortName = content.journal_short_name || content.journal_abbreviation || 'CHSSH';
  const issnOnline = content.issn_online || 'Applied for';
  const issnPrint = content.issn_print || 'Not applicable (Online-only)';
  const publisherName = content.publisher_name || content.publisher || 'Tamralipta Mahavidyalaya';
  const licenseLine = content.pdf_license_line?.trim() || 'Open Access Online Publication';
  const customFooter = content.pdf_footer_text?.trim() || `${journalTitle} | https://chssh.vercel.app/`;

  const authorsString = article.authors.map((a) => a.name).join(', ');
  const year = article.year || 2026;
  const volume = article.volume || 1;
  const issue = article.issue || 1;
  const pubDateLabel = article.publishedDate || `${year}`;
  const pages = article.pages || '';
  const doi = article.doi || '';
  const trackingId = article.trackingId || '';

  const drawRunningHeader = () => {
    doc.setFont('times', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(95, 95, 95);
    doc.text(
      `${journalTitle} | Vol. ${volume}, Issue ${issue} (${pubDateLabel}) | ISSN (Online): ${issnOnline}`,
      margin,
      margin - 10
    );
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.line(margin, margin - 4, pageWidth - margin, margin - 4);
  };

  const checkPageBreak = (neededHeight: number) => {
    if (cursorY + neededHeight > pageHeight - margin - 30) {
      doc.addPage();
      cursorY = margin + 25;
      drawRunningHeader();
    }
  };

  // ==========================================
  // PAGE 1: OFFICIAL JOURNAL MASTHEAD & ARTICLE HEADER
  // ==========================================
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(28, 53, 94);
  doc.setLineWidth(1.2);
  doc.rect(margin, cursorY, contentWidth, 62, 'FD');

  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 53, 94);
  const mastheadLines = doc.splitTextToSize(journalTitle, contentWidth - 24);
  doc.text(mastheadLines, margin + 12, cursorY + 16);

  doc.setFont('times', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(65, 65, 65);
  doc.text(
    `ISSN (Online): ${issnOnline}  |  ISSN (Print): ${issnPrint}  |  Publisher: ${publisherName}`,
    margin + 12,
    cursorY + 34
  );

  const pubMetaParts: string[] = [`Volume ${volume}, Issue ${issue} (${pubDateLabel})`];
  if (pages) pubMetaParts.push(`Pages: ${pages}`);
  if (doi) {
    const cleanDoi = doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').trim();
    pubMetaParts.push(`DOI: https://doi.org/${cleanDoi}`);
  }
  pubMetaParts.push(licenseLine);
  doc.text(pubMetaParts.join('  |  '), margin + 12, cursorY + 49);

  cursorY += 78;

  // 2. Track & Metadata Bar
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(180, 83, 9);
  doc.text(
    `RESEARCH ARTICLE  •  ${(article.track || 'Social Sciences and Humanities').toUpperCase()}`,
    margin,
    cursorY
  );
  doc.setTextColor(115, 115, 115);
  doc.setFont('helvetica', 'normal');
  const rightMeta = [
    trackingId ? `Tracking ID: ${trackingId}` : '',
    article.publishedDate ? `Published: ${article.publishedDate}` : ''
  ]
    .filter(Boolean)
    .join('  |  ');
  if (rightMeta) {
    doc.text(rightMeta, pageWidth - margin, cursorY, { align: 'right' });
  }

  cursorY += 14;
  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.5);
  doc.line(margin, cursorY, pageWidth - margin, cursorY);
  cursorY += 18;

  // 3. Article Title
  doc.setFont('times', 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(article.title, contentWidth);
  doc.text(titleLines, margin, cursorY);
  cursorY += titleLines.length * 18 + 8;

  // 4. Authors and Institutional Affiliations
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 53, 94);
  const authorNameLines = doc.splitTextToSize(authorsString, contentWidth);
  doc.text(authorNameLines, margin, cursorY);
  cursorY += authorNameLines.length * 14 + 2;

  article.authors.forEach((author) => {
    doc.setFont('times', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(75, 75, 75);
    const affilParts = [
      author.name,
      author.affiliation ? author.affiliation : '',
      author.country ? author.country : ''
    ].filter(Boolean);
    const affilText =
      affilParts.join(', ') + (author.email ? ` (Email: ${author.email})` : '');
    const affilLines = doc.splitTextToSize(affilText, contentWidth);
    doc.text(affilLines, margin, cursorY);
    cursorY += affilLines.length * 11 + 2;
  });

  cursorY += 10;

  // 5. Abstract & Keywords Box
  const abstractText = article.abstract || 'Abstract provided in the published article record.';
  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  const abstractLines = doc.splitTextToSize(abstractText, contentWidth - 24);
  const keywordsStr = article.keywords?.length ? article.keywords.join('; ') : 'Social Sciences; Humanities';
  const keywordLines = doc.splitTextToSize(`Keywords: ${keywordsStr}`, contentWidth - 24);
  const abstractBoxHeight = abstractLines.length * 12.5 + keywordLines.length * 11.5 + 36;

  checkPageBreak(abstractBoxHeight + 16);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(28, 53, 94);
  doc.setLineWidth(1.2);
  doc.rect(margin, cursorY, contentWidth, abstractBoxHeight, 'FD');

  doc.setFont('times', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(28, 53, 94);
  doc.text('ABSTRACT', margin + 12, cursorY + 16);

  doc.setFont('times', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(abstractLines, margin + 12, cursorY + 30);

  doc.setFont('times', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(55, 65, 81);
  doc.text(keywordLines, margin + 12, cursorY + 36 + abstractLines.length * 12.5);

  cursorY += abstractBoxHeight + 18;

  // 6. Main Article Content & Declarations
  const printSection = (sectionTitle: string, paragraphs: string[]) => {
    checkPageBreak(36);
    doc.setFont('times', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(28, 53, 94);
    doc.text(sectionTitle, margin, cursorY);
    cursorY += 13;

    doc.setDrawColor(28, 53, 94);
    doc.setLineWidth(0.6);
    doc.line(margin, cursorY, margin + 160, cursorY);
    cursorY += 10;

    paragraphs.forEach((p) => {
      doc.setFont('times', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      const lines = doc.splitTextToSize(p, contentWidth);
      checkPageBreak(lines.length * 13 + 6);
      doc.text(lines, margin, cursorY, { align: 'justify', maxWidth: contentWidth });
      cursorY += lines.length * 13 + 6;
    });
  };

  if (article.fullText && article.fullText.trim()) {
    const bodyParagraphs = article.fullText
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    printSection('ARTICLE TEXT', bodyParagraphs);
  } else {
    printSection('PUBLICATION SUMMARY & ARCHIVAL RECORD', [
      `This official publication record corresponds to the peer-reviewed article "${article.title}" by ${authorsString}, published in ${journalTitle}, Volume ${volume}, Issue ${issue} (${pubDateLabel}).`,
      'The complete formatted full-text PDF manuscript uploaded by the editorial office is hosted in the official journal archive for open-access download.'
    ]);
  }

  const declarationLines = [
    `• Journal: ${journalTitle} (${shortName})`,
    `• Volume / Issue: Volume ${volume}, Issue ${issue} (${pubDateLabel})${pages ? `, Pages ${pages}` : ''}`,
    `• Publisher: ${publisherName}`,
    `• ISSN (Online): ${issnOnline}  |  ISSN (Print): ${issnPrint}`,
    `• Access & Licensing: ${licenseLine}`
  ];
  if (doi) {
    const cleanDoi = doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').trim();
    declarationLines.push(`• Digital Object Identifier (DOI): https://doi.org/${cleanDoi}`);
  }
  printSection('BIBLIOGRAPHIC & PUBLICATION DETAILS', declarationLines);

  // ==========================================
  // PAGE NUMBERS & FOOTERS ON ALL PAGES
  // ==========================================
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(210, 210, 210);
    doc.setLineWidth(0.5);
    doc.line(margin, pageHeight - margin + 12, pageWidth - margin, pageHeight - margin + 12);

    doc.setFont('times', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 100, 100);
    doc.text(customFooter, margin, pageHeight - margin + 24);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - margin + 24, {
      align: 'right'
    });
  }

  return doc.output('blob');
}

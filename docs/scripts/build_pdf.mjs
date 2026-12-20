import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.resolve(__dirname, '..');
const MD_PATH = path.join(DOCS_DIR, 'Al-Itqan_SRS.md');
const PDF_PATH = path.join(DOCS_DIR, 'Al-Itqan_SRS.pdf');
const SCRATCH_DIR = 'C:\\Users\\muham\\.gemini\\antigravity\\brain\\62e9ce26-ae95-49a1-b13c-ad96a8039604\\scratch';
const HTML_PATH = path.join(SCRATCH_DIR, 'Al-Itqan_SRS.html');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

fs.mkdirSync(SCRATCH_DIR, { recursive: true });

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function inline(text) {
  // Extract inline code first so markdown chars inside backticks stay untouched
  const codes = [];
  let out = String(text).replace(/`([^`]+)`/g, (_m, code) => {
    const idx = codes.length;
    codes.push(`<code>${esc(code)}</code>`);
    return `\uE000CODE${idx}\uE001`;
  });
  out = esc(out);
  // Bold + italic
  out = out.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  // Bold
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic (avoid matching inside words/underscores)
  out = out.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
  // Auto-link bare URLs
  out = out.replace(/(https?:\/\/[^\s<)]+)/g, '<a href="$1">$1</a>');
  // Restore code spans
  out = out.replace(/\uE000CODE(\d+)\uE001/g, (_m, i) => codes[Number(i)]);
  return out;
}

function slug(s) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function loadSvg(relPath) {
  const full = path.resolve(DOCS_DIR, relPath);
  if (!fs.existsSync(full)) throw new Error(`Missing diagram SVG: ${full}`);
  let svg = fs.readFileSync(full, 'utf8');
  svg = svg.replace(/<\?xml[^>]*\?>\s*/i, '');
  // Make responsive inside PDF container while preserving aspect ratio
  svg = svg.replace(/<svg\b([^>]*)>/i, (_m, attrs) => {
    const cleaned = attrs
      .replace(/\s+width="[^"]*"/i, '')
      .replace(/\s+height="[^"]*"/i, '');
    return `<svg${cleaned} class="diagram-svg">`;
  });
  return svg;
}

function parseTable(lines) {
  const rows = lines
    .map((l) => l.trim())
    .filter((l) => l.startsWith('|'))
    .map((l) =>
      l
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim()),
    );
  if (rows.length < 2) return '';
  const headers = rows[0];
  const body = rows.slice(2); // skip separator row
  const isUnified =
    headers.length === 6 &&
    headers[0] === 'ID' &&
    headers[5] === 'Implementation Level';
  const isUseCaseTable = headers.length === 2 && headers[0] === 'Attribute';

  const cls = isUnified
    ? 'req-table unified-table'
    : isUseCaseTable
      ? 'req-table uc-table'
      : 'req-table';

  const thead = `<thead><tr>${headers.map((h) => `<th>${inline(h)}</th>`).join('')}</tr></thead>`;
  const tbody = `<tbody>${body
    .map((row) => {
      return `<tr>${row
        .map((cell, ci) => {
          if (isUnified && ci === 5) {
            const lvl = cell.trim();
            const badgeCls =
              lvl === 'High'
                ? 'badge-high'
                : lvl === 'Medium'
                  ? 'badge-medium'
                  : 'badge-low';
            return `<td class="cell-level"><span class="badge ${badgeCls}">${esc(lvl)}</span></td>`;
          }
          if (isUnified && ci === 0) {
            return `<td class="cell-id"><strong>${inline(cell)}</strong></td>`;
          }
          if (isUnified && ci === 1) {
            return `<td class="cell-type">${inline(cell)}</td>`;
          }
          if (isUseCaseTable && ci === 0) {
            return `<td class="uc-attr">${inline(cell)}</td>`;
          }
          return `<td>${inline(cell)}</td>`;
        })
        .join('')}</tr>`;
    })
    .join('')}</tbody>`;

  return `<table class="${cls}">${thead}${tbody}</table>`;
}

function parseMarkdown(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const toc = [];
  const sections = []; // each entry: { html }
  let i = 0;

  // Extract metadata table from top cover block before first `---`
  let metaRows = [];
  while (i < lines.length && lines[i].trim() !== '---') {
    if (lines[i].trim().startsWith('|')) {
      const cells = lines[i].trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      if (cells.length === 2 && cells[0] !== 'Field' && !/^-+$/.test(cells[0])) {
        metaRows.push(cells);
      }
    }
    i++;
  }
  if (i < lines.length && lines[i].trim() === '---') i++;

  let htmlParts = [];
  let inLandscape = false;
  let currentH2 = '';
  let currentH3 = '';

  const closeLandscape = () => {
    if (inLandscape) {
      htmlParts.push('</div>');
      inLandscape = false;
    }
  };

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed === '---') {
      i++;
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{2,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const text = hMatch[2].trim();
      const id = slug(text);

      // Determine landscape wrapping for Section 9.2 (Unified Table) and Section 10.3 (Class Diagram)
      if (level === 2) {
        closeLandscape();
        currentH2 = text;
        currentH3 = '';
        toc.push({ level: 2, text, id });
        const noBreak = /^(2\.|4\.|5\.|14\.)/.test(text);
        const breakClass = /^([1-9]|1[0-4])\./.test(text) && !noBreak ? ' section-break' : '';
        htmlParts.push(`<h2 id="${id}" class="${breakClass.trim()}">${inline(text)}</h2>`);
      } else if (level === 3) {
        const needsLand = text.startsWith('9.2 ') || text.startsWith('10.3 ');
        if (needsLand && !inLandscape) {
          htmlParts.push('<div class="landscape-page">');
          inLandscape = true;
        } else if (!needsLand && inLandscape) {
          closeLandscape();
        }
        currentH3 = text;
        toc.push({ level: 3, text, id });
        htmlParts.push(`<h3 id="${id}">${inline(text)}</h3>`);
      } else {
        if (inLandscape) closeLandscape();
        const isUC = /^UC-0[1-4]:/.test(text);
        const isSD = /^SD-0[1-4]:/.test(text);
        const cls = isUC ? 'uc-heading' : isSD ? 'sd-heading' : '';
        htmlParts.push(`<h4 id="${id}" class="${cls}">${inline(text)}</h4>`);
      }
      i++;
      continue;
    }

    // Image / SVG Figure
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const alt = imgMatch[1];
      const src = imgMatch[2];
      let caption = alt;
      if (i + 1 < lines.length && lines[i + 1].trim() === '') {
        if (i + 2 < lines.length && /^\*Figure\s/.test(lines[i + 2].trim())) {
          caption = lines[i + 2].trim().replace(/^\*|\*$/g, '');
          i += 2;
        }
      } else if (i + 1 < lines.length && /^\*Figure\s/.test(lines[i + 1].trim())) {
        caption = lines[i + 1].trim().replace(/^\*|\*$/g, '');
        i += 1;
      }
      const svgContent = loadSvg(src);
      const figCls = src.includes('04_class_diagram') ? 'diagram-figure class-figure' : 'diagram-figure';
      htmlParts.push(`<figure class="${figCls}">${svgContent}<figcaption>${inline(caption)}</figcaption></figure>`);
      i++;
      continue;
    }

    // Table
    if (trimmed.startsWith('|')) {
      const tLines = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tLines.push(lines[i]);
        i++;
      }
      htmlParts.push(parseTable(tLines));
      continue;
    }

    // Blockquote / Callout
    if (trimmed.startsWith('>')) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      htmlParts.push(`<blockquote class="callout">${inline(qLines.join(' '))}</blockquote>`);
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      htmlParts.push(`<ul>${items.map((it) => `<li>${inline(it)}</li>`).join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      htmlParts.push(`<ol>${items.map((it) => `<li>${inline(it)}</li>`).join('')}</ol>`);
      continue;
    }

    // Paragraph
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('![') &&
      lines[i].trim() !== '---' &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i++;
    }
    htmlParts.push(`<p>${inline(pLines.join(' '))}</p>`);
  }

  closeLandscape();

  return { metaRows, toc, bodyHtml: htmlParts.join('\n') };
}

const md = fs.readFileSync(MD_PATH, 'utf8');
const { metaRows, toc, bodyHtml } = parseMarkdown(md);

const tocHtml = toc
  .filter((t) => t.level === 2 || /^([1-9]|1[0-4])\.\d+\s/.test(t.text))
  .map((t) => {
    const cls = t.level === 2 ? 'toc-h2' : 'toc-h3';
    return `<div class="${cls}"><a href="#${t.id}">${esc(t.text)}</a></div>`;
  })
  .join('\n');

const coverMetaHtml = metaRows
  .map(
    ([k, v]) =>
      `<div class="meta-row"><span class="meta-key">${esc(k)}</span><span class="meta-val">${inline(v)}</span></div>`,
  )
  .join('\n');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Al-Itqan Learning Platform — Software Requirements Specification</title>
<style>
  @page {
    size: A4 portrait;
    margin: 16mm 14mm 15mm 14mm;
    @top-left {
      content: "Al-Itqan Learning Platform";
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 8pt;
      font-weight: 600;
      color: #64748B;
      border-bottom: 0.5pt solid #CBD5E1;
      padding-bottom: 3pt;
      margin-bottom: 6pt;
    }
    @top-right {
      content: "Software Requirements Specification — Version 1.0";
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 8pt;
      color: #64748B;
      border-bottom: 0.5pt solid #CBD5E1;
      padding-bottom: 3pt;
      margin-bottom: 6pt;
    }
    @bottom-left {
      content: "Grounded in Repository Commit 3f4ee3a  •  December 20, 2026";
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 7.5pt;
      color: #64748B;
      border-top: 0.5pt solid #CBD5E1;
      padding-top: 3pt;
    }
    @bottom-right {
      content: "Page " counter(page) " of " counter(pages);
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 7.5pt;
      font-weight: 600;
      color: #334155;
      border-top: 0.5pt solid #CBD5E1;
      padding-top: 3pt;
    }
  }

  @page :first {
    size: 210mm 297mm;
    margin: 0;
    @top-left { content: none; border: none; }
    @top-right { content: none; border: none; }
    @bottom-left { content: none; border: none; }
    @bottom-right { content: none; border: none; }
  }

  @page landscape {
    size: A4 landscape;
    margin: 12mm 12mm 13mm 12mm;
  }

  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    font-family: "Segoe UI", Arial, Helvetica, sans-serif;
    font-size: 8.9pt;
    line-height: 1.42;
    color: #1E293B;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Cover Page */
  .cover {
    width: 100vw;
    height: 100vh;
    background: linear-gradient(155deg, #10253F 0%, #1E3A5F 58%, #1B6B52 100%);
    color: #FFFFFF;
    padding: 28mm 22mm 22mm 22mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    page-break-after: always;
    position: relative;
    overflow: hidden;
  }
  .cover-accent {
    position: absolute;
    right: -35mm;
    top: -35mm;
    width: 130mm;
    height: 130mm;
    border-radius: 50%;
    border: 2pt solid rgba(255,255,255,0.10);
  }
  .cover-accent-2 {
    position: absolute;
    right: -20mm;
    top: -20mm;
    width: 100mm;
    height: 100mm;
    border-radius: 50%;
    background: rgba(255,255,255,0.04);
  }
  .cover-brand {
    font-size: 11pt;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    font-weight: 700;
    color: #A7F3D0;
    margin-bottom: 18mm;
  }
  .cover-tag {
    display: inline-block;
    background: rgba(255,255,255,0.12);
    border: 1px solid rgba(255,255,255,0.28);
    padding: 4pt 10pt;
    border-radius: 20pt;
    font-size: 8.5pt;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    margin-bottom: 10mm;
  }
  .cover h1 {
    font-size: 32pt;
    line-height: 1.15;
    margin: 0 0 6mm 0;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .cover-sub {
    font-size: 14pt;
    line-height: 1.4;
    color: #E2E8F0;
    margin: 0 0 12mm 0;
    font-weight: 400;
    max-width: 155mm;
  }
  .cover-rule {
    width: 48mm;
    height: 3pt;
    background: #34D399;
    margin-bottom: 10mm;
    border-radius: 2pt;
  }
  .cover-summary {
    font-size: 10pt;
    color: #CBD5E1;
    max-width: 155mm;
    line-height: 1.6;
  }
  .cover-meta {
    background: rgba(15, 23, 42, 0.38);
    border: 1px solid rgba(255,255,255,0.18);
    border-radius: 8pt;
    padding: 12pt 16pt;
    backdrop-filter: blur(4px);
  }
  .meta-row {
    display: flex;
    padding: 4.5pt 0;
    border-bottom: 0.5pt solid rgba(255,255,255,0.12);
    font-size: 9.2pt;
  }
  .meta-row:last-child { border-bottom: none; }
  .meta-key {
    width: 44mm;
    font-weight: 700;
    color: #A7F3D0;
    flex-shrink: 0;
  }
  .meta-val { color: #F8FAFC; }
  .cover-meta code {
    background: rgba(255,255,255,0.14);
    color: #FFFFFF;
    padding: 0 4pt;
    border-radius: 3pt;
  }
  .cover-foot {
    font-size: 8.2pt;
    color: #94A3B8;
    display: flex;
    justify-content: space-between;
    border-top: 0.5pt solid rgba(255,255,255,0.18);
    padding-top: 6pt;
    margin-top: 8mm;
  }

  /* Table of Contents */
  .toc-page {
    page-break-after: always;
  }
  .toc-title {
    font-size: 18pt;
    font-weight: 800;
    color: #1E3A5F;
    border-bottom: 2.2pt solid #1E3A5F;
    padding-bottom: 5pt;
    margin: 0 0 10pt 0;
  }
  .toc-grid {
    column-count: 2;
    column-gap: 12mm;
  }
  .toc-h2 {
    font-weight: 700;
    font-size: 9.4pt;
    color: #1E3A5F;
    margin: 6pt 0 2pt 0;
    break-inside: avoid;
    border-bottom: 0.4pt solid #E2E8F0;
    padding-bottom: 1.5pt;
  }
  .toc-h3 {
    font-size: 8.4pt;
    color: #475569;
    margin: 1.8pt 0 1.8pt 8pt;
    break-inside: avoid;
  }
  .toc-page a {
    text-decoration: none;
    color: inherit;
  }
  .toc-box {
    margin-top: 14pt;
    background: #F8FAFC;
    border: 1pt solid #CBD5E1;
    border-left: 3.5pt solid #1B6B52;
    border-radius: 4pt;
    padding: 9pt 12pt;
    font-size: 8.6pt;
    color: #334155;
  }
  .toc-box strong { color: #1B6B52; }

  /* Headings & Body */
  h2 {
    font-size: 15.5pt;
    font-weight: 800;
    color: #1E3A5F;
    border-bottom: 2pt solid #1E3A5F;
    padding-bottom: 3.5pt;
    margin: 18pt 0 9pt 0;
    break-after: avoid;
    page-break-after: avoid;
  }
  h2.section-break {
    page-break-before: always;
    margin-top: 0;
  }
  /* Allow Preface + Intro flow gracefully? Keep major sections crisp */
  h2#1-preface { page-break-before: auto; }
  h2#3-glossary, h2#6-system-architecture, h2#7-system-functional-requirements,
  h2#8-interface-requirements, h2#9-non-functional-requirements,
  h2#10-system-models-and-diagrams, h2#11-system-evolution,
  h2#12-time-plan, h2#13-appendices {
    page-break-before: always;
    margin-top: 0;
  }
  h2#2-introduction, h2#4-system-users, h2#5-user-requirements-definition, h2#14-references {
    page-break-before: auto;
    margin-top: 14pt;
  }
  h2#2-introduction {
    page-break-before: always;
    margin-top: 0;
  }
  h2#4-system-users {
    page-break-before: always;
    margin-top: 0;
  }
  h2#5-user-requirements-definition {
    page-break-before: always;
    margin-top: 0;
  }

  h3 {
    font-size: 11.4pt;
    font-weight: 700;
    color: #1B6B52;
    margin: 12pt 0 5pt 0;
    break-after: avoid;
    page-break-after: avoid;
  }
  h4 {
    font-size: 10pt;
    font-weight: 700;
    color: #1E3A5F;
    margin: 11pt 0 4pt 0;
    break-after: avoid;
    page-break-after: avoid;
  }
  h3#72-detailed-use-case-scenarios {
    page-break-before: always;
    margin-top: 0;
  }
  h4.uc-heading {
    background: #EDF3FA;
    border-left: 3.5pt solid #1E3A5F;
    padding: 4pt 9pt;
    border-radius: 3pt;
    margin-top: 6pt;
    page-break-before: always;
    page-break-after: avoid;
  }
  h4#uc-01-user-authentication-password-recovery-and-parentchild-account-linking {
    page-break-before: auto;
    margin-top: 4pt;
  }
  h4.sd-heading {
    border-bottom: 0.75pt solid #CBD5E1;
    padding-bottom: 2.5pt;
    margin-top: 10pt;
  }

  p {
    margin: 0 0 4.2pt 0;
    text-align: justify;
  }
  ul, ol {
    margin: 2pt 0 5pt 0;
    padding-left: 15pt;
  }
  li {
    margin: 1.5pt 0;
  }
  code {
    font-family: Consolas, "Courier New", monospace;
    font-size: 8.3pt;
    background: #F1F5F9;
    color: #0F172A;
    padding: 0.5pt 3pt;
    border-radius: 2.5pt;
  }
  a {
    color: #1E3A5F;
    text-decoration: underline;
    word-break: break-word;
  }

  /* Callout */
  .callout {
    background: #FEF9EC;
    border: 0.75pt solid #FCD34D;
    border-left: 3.5pt solid #B45309;
    border-radius: 4pt;
    padding: 7pt 10pt;
    margin: 8pt 0;
    font-size: 8.8pt;
    color: #334155;
    break-inside: avoid;
  }

  /* Tables */
  table.req-table {
    width: 100%;
    border-collapse: collapse;
    margin: 5pt 0 8pt 0;
    font-size: 7.75pt;
    line-height: 1.33;
  }
  table.req-table thead {
    display: table-header-group;
  }
  table.req-table th {
    background: #1E3A5F;
    color: #FFFFFF;
    font-weight: 700;
    text-align: left;
    padding: 4pt 5.5pt;
    border: 0.5pt solid #1E3A5F;
    vertical-align: middle;
  }
  table.req-table td {
    padding: 3.3pt 5.5pt;
    border: 0.5pt solid #CBD5E1;
    vertical-align: top;
    text-align: left;
  }
  table.req-table tbody tr:nth-child(even) {
    background: #F8FAFC;
  }
  table.req-table tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  /* Use Case Card Table */
  table.uc-table {
    font-size: 8.1pt;
    line-height: 1.4;
    margin-bottom: 10pt;
    break-inside: avoid;
  }
  table.uc-table td {
    padding: 4.5pt 6pt;
  }
  table.uc-table td.uc-attr {
    width: 34mm;
    font-weight: 700;
    color: #1E3A5F;
    background: #F1F5F9;
  }

  /* Landscape sections */
  .landscape-page {
    page: landscape;
    page-break-before: always;
    page-break-after: always;
  }
  .landscape-page h3 {
    margin-top: 0;
  }

  /* Unified Requirements Table */
  table.unified-table {
    font-size: 6.65pt;
    line-height: 1.24;
    margin: 3pt 0 0 0;
  }
  table.unified-table th {
    padding: 3.5pt 4pt;
  }
  table.unified-table td {
    padding: 2.6pt 4pt;
  }
  table.unified-table code {
    font-size: 6.25pt;
    padding: 0 1.5pt;
  }
  table.unified-table th:nth-child(1), table.unified-table td:nth-child(1) { width: 5.5%; }
  table.unified-table th:nth-child(2), table.unified-table td:nth-child(2) { width: 9%; }
  table.unified-table th:nth-child(3), table.unified-table td:nth-child(3) { width: 13.5%; }
  table.unified-table th:nth-child(4), table.unified-table td:nth-child(4) { width: 33%; }
  table.unified-table th:nth-child(5), table.unified-table td:nth-child(5) { width: 30%; }
  table.unified-table th:nth-child(6), table.unified-table td:nth-child(6) { width: 9%; text-align: center; }
  td.cell-id { color: #1E3A5F; white-space: nowrap; }
  td.cell-type { font-weight: 600; color: #334155; }
  td.cell-level { text-align: center; vertical-align: middle !important; }

  .badge {
    display: inline-block;
    padding: 2pt 7pt;
    border-radius: 10pt;
    font-size: 7.8pt;
    font-weight: 700;
    letter-spacing: 0.02em;
  }
  .badge-high { background: #DCFCE7; color: #166534; border: 0.6pt solid #86EFAC; }
  .badge-medium { background: #FEF3C7; color: #92400E; border: 0.6pt solid #FCD34D; }
  .badge-low { background: #FEE2E2; color: #991B1B; border: 0.6pt solid #FCA5A5; }

  /* Diagrams */
  figure.diagram-figure {
    margin: 7pt 0 11pt 0;
    padding: 6pt;
    border: 0.75pt solid #CBD5E1;
    border-radius: 6pt;
    background: #FFFFFF;
    text-align: center;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  figure.diagram-figure svg.diagram-svg {
    width: 100%;
    height: auto;
    max-height: 215mm;
    display: block;
    margin: 0 auto;
  }
  h2#14-references, h2#14-references.section-break {
    page-break-before: auto !important;
    margin-top: 16pt;
  }
  h3#appendix-c-testing-and-verification-readiness-summary {
    margin-top: 4pt;
  }
  figure.class-figure svg.diagram-svg {
    width: 100%;
    height: auto;
    max-height: 162mm;
  }
  figcaption {
    font-size: 8.1pt;
    color: #475569;
    margin-top: 5pt;
    font-style: italic;
    text-align: center;
  }

  /* Compact sequence diagrams so 2 fit nicely or 1 generous per page */
  h4#sd-01-user-authentication-otp-password-recovery-and-parentchild-linking-uc-01,
  h4#sd-03-online-lecture-creation-automated-reminders-and-protected-join-uc-03 {
    page-break-before: auto;
  }
  h4#sd-02-course-configuration-weekly-scheduling-and-atomic-student-enrollment-uc-02,
  h4#sd-04-attendance-evaluations-quran-progress-revisions-and-parent-monitoring-uc-04 {
    page-break-before: auto;
  }
</style>
</head>
<body>

<section class="cover">
  <div class="cover-accent"></div>
  <div class="cover-accent-2"></div>
  <div>
    <div class="cover-brand">Al-Itqan Academy &bull; Software Engineering Documentation</div>
    <div class="cover-tag">Official Technical Specification</div>
    <h1>Software Requirements Specification</h1>
    <p class="cover-sub">Al-Itqan &mdash; Quran School Management and Learning Platform</p>
    <div class="cover-rule"></div>
    <p class="cover-summary">
      A complete, source-code-verified fourteen-section specification documenting system users,
      layered architecture, functional and non-functional requirements, four core use case scenarios,
      unified traceability matrix, Unified Modeling Language diagrams, evolution plan, and
      implementation completeness assessments derived from the live repository.
    </p>
  </div>
  <div>
    <div class="cover-meta">
      ${coverMetaHtml}
    </div>
    <div class="cover-foot">
      <span>Prepared in full alignment with the fourteen-section template</span>
      <span>Version 1.0 &bull; December 20, 2026</span>
    </div>
  </div>
</section>

<section class="toc-page">
  <h1 class="toc-title">Table of Contents</h1>
  <div class="toc-grid">
    ${tocHtml}
  </div>
  <div class="toc-box">
    <strong>Source-of-Truth Verification Note:</strong> Every functional requirement, non-functional requirement, use case scenario, interface specification, diagram, and implementation level rating in this document is derived strictly from direct inspection of the Al-Itqan repository at commit <code>3f4ee3a</code> (December 19, 2026). Unimplemented features from unrelated legacy drafts are excluded, and verified gaps are explicitly cross-referenced in Section 9.2 and Appendix B.
  </div>
  <div class="toc-box" style="margin-top:8pt; border-left-color:#1E3A5F;">
    <strong>Document Highlights:</strong>
    &bull; Exactly <strong>14 sections</strong> matching the course template &nbsp;
    &bull; Zero abbreviations or acronyms prior to Section 3 (Glossary) &nbsp;
    &bull; Exactly <strong>4 Functional Requirements</strong> (<code>FR-01</code>&ndash;<code>FR-04</code>) &amp; <strong>4 Non-Functional Requirements</strong> (<code>NFR-01</code>&ndash;<code>NFR-04</code>) &nbsp;
    &bull; Exactly <strong>4 Use Cases</strong> (<code>UC-01</code>&ndash;<code>UC-04</code>) with all 10 required attributes &nbsp;
    &bull; Unified 6-column matrix (landscape) &nbsp;
    &bull; <strong>8 vector diagrams</strong> (Architecture, Context, Use Case, Class, and 4 Sequence Diagrams)
  </div>
</section>

<main class="content">
${bodyHtml}
</main>

</body>
</html>`;

fs.writeFileSync(HTML_PATH, html, 'utf8');
console.log(`Wrote HTML: ${HTML_PATH} (${Buffer.byteLength(html)} bytes)`);

const fileUrl = pathToFileURL(HTML_PATH).href;
execFileSync(
  CHROME,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-pdf-header-footer',
    `--print-to-pdf=${PDF_PATH}`,
    fileUrl,
  ],
  { stdio: 'inherit', timeout: 60000 },
);

if (!fs.existsSync(PDF_PATH)) {
  throw new Error('Chrome did not produce the PDF file.');
}
const stats = fs.statSync(PDF_PATH);
console.log(`Generated PDF: ${PDF_PATH} (${stats.size} bytes)`);

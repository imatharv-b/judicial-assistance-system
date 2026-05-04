const fs = require('fs');
const path = require('path');

/**
 * Document Parser Service
 * Extracts text from PDF/DOCX files and identifies petitioner/respondent names
 * using regex pattern matching on Indian legal document formats.
 */

async function extractText(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  let text = '';

  try {
    if (ext === '.pdf') {
      const pdfParse = require('pdf-parse');
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      text = data.text;
    } else if (ext === '.docx') {
      const mammoth = require('mammoth');
      const result = await mammoth.extractRawText({ path: filePath });
      text = result.value;
    }
  } catch (err) {
    console.error('Document text extraction error:', err.message);
  }

  return text;
}

/**
 * Extract petitioner and respondent names from legal document text
 * using regex patterns common in Indian court documents.
 */
function extractPartyNames(text) {
  let petitioner = '';
  let respondent = '';

  if (!text || text.trim().length === 0) {
    return { petitioner, respondent };
  }

  // Normalize whitespace
  const normalized = text.replace(/\s+/g, ' ').trim();

  // ──────────────────────────────────────────────────
  // Pattern 1: "Name .... Petitioner" and "Name .... Respondent/Accused"
  // Common in Indian legal petitions
  // ──────────────────────────────────────────────────
  const petitionerPatterns = [
    /([A-Z][A-Za-z\s.\/(),']+?)\s*[…\.]{2,}\s*(?:Petitioner|Appellant|Complainant|Prosecution|Plaintiff)/i,
    /([A-Z][A-Za-z\s.\/(),']+?)\s*[-—]+\s*(?:Petitioner|Appellant|Complainant|Prosecution|Plaintiff)/i,
    /(?:Petitioner|Appellant|Complainant|Plaintiff)\s*[:—-]\s*([A-Z][A-Za-z\s.\/(),']+?)(?:\n|$|,\s*(?:Age|S\/o|D\/o|W\/o|R\/o))/i,
  ];

  const respondentPatterns = [
    /([A-Z][A-Za-z\s.\/(),']+?)\s*[…\.]{2,}\s*(?:Respondent|Accused|Defendant|Opposite Party)/i,
    /([A-Z][A-Za-z\s.\/(),']+?)\s*[-—]+\s*(?:Respondent|Accused|Defendant|Opposite Party)/i,
    /(?:Respondent|Accused|Defendant|Opposite Party)\s*[:—-]\s*([A-Z][A-Za-z\s.\/(),']+?)(?:\n|$|,\s*(?:Age|S\/o|D\/o|W\/o|R\/o))/i,
  ];

  // Try each petitioner pattern
  for (const pattern of petitionerPatterns) {
    const match = normalized.match(pattern);
    if (match && match[1]) {
      petitioner = cleanName(match[1]);
      break;
    }
  }

  // Try each respondent pattern
  for (const pattern of respondentPatterns) {
    const match = normalized.match(pattern);
    if (match && match[1]) {
      respondent = cleanName(match[1]);
      break;
    }
  }

  // ──────────────────────────────────────────────────
  // Pattern 2: "Name vs. Name" or "Name v/s Name"
  // ──────────────────────────────────────────────────
  if (!petitioner || !respondent) {
    const vsMatch = normalized.match(
      /([A-Z][A-Za-z\s.\/(),']+?)\s+(?:vs\.?|v\/s|versus|Vs\.?|VS\.?)\s+([A-Z][A-Za-z\s.\/(),']+?)(?:\n|$|\s{2,}|\.(?:\s|$))/i
    );
    if (vsMatch) {
      if (!petitioner) petitioner = cleanName(vsMatch[1]);
      if (!respondent) respondent = cleanName(vsMatch[2]);
    }
  }

  // ──────────────────────────────────────────────────
  // Pattern 3: "IN THE MATTER OF: Name"
  // ──────────────────────────────────────────────────
  if (!petitioner) {
    const matterMatch = normalized.match(
      /IN THE MATTER OF\s*[:—-]?\s*([A-Z][A-Za-z\s.\/(),']+?)(?:\n|$)/i
    );
    if (matterMatch) {
      petitioner = cleanName(matterMatch[1]);
    }
  }

  // ──────────────────────────────────────────────────
  // Pattern 4: "Between: Name ... and ... Name"
  // ──────────────────────────────────────────────────
  if (!petitioner || !respondent) {
    const betweenMatch = normalized.match(
      /Between\s*[:—-]?\s*([A-Z][A-Za-z\s.\/(),']+?)\s+(?:and|AND)\s+([A-Z][A-Za-z\s.\/(),']+?)(?:\n|$)/i
    );
    if (betweenMatch) {
      if (!petitioner) petitioner = cleanName(betweenMatch[1]);
      if (!respondent) respondent = cleanName(betweenMatch[2]);
    }
  }

  return { petitioner, respondent };
}

/**
 * Clean extracted name — remove trailing/leading junk
 */
function cleanName(name) {
  if (!name) return '';
  return name
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.\-—]+/, '')
    .replace(/[\s,.\-—]+$/, '')
    .replace(/\s*(S\/o|D\/o|W\/o|R\/o|son of|daughter of|wife of).*$/i, '')
    .trim()
    .slice(0, 100); // Cap length
}

/**
 * Extract statutes mentioned in the document
 */
function extractStatutes(text) {
  const statutes = new Set();
  if (!text) return [];

  const patterns = [
    /(?:Section|Sec\.?|S\.?)\s*(\d+[A-Za-z]?)\s*(?:of\s+)?(?:the\s+)?(?:IPC|Indian Penal Code)/gi,
    /IPC\s*(?:Section|Sec\.?)?\s*(\d+[A-Za-z]?)/gi,
    /(?:Section|Sec\.?|S\.?)\s*(\d+[A-Za-z]?)\s*(?:of\s+)?(?:the\s+)?(?:CrPC|Cr\.P\.C|Code of Criminal Procedure)/gi,
    /CrPC\s*(?:Section|Sec\.?)?\s*(\d+[A-Za-z]?)/gi,
    /(?:Section|Sec\.?|S\.?)\s*(\d+[A-Za-z]?)\s*(?:of\s+)?(?:the\s+)?(?:CPC|Civil Procedure Code)/gi,
    /RERA\s*(?:Act)?\s*(?:2016)?/gi,
    /POCSO\s*(?:Act)?/gi,
    /NDPS\s*(?:Act)?/gi,
    /(?:Domestic Violence|DV)\s*Act\s*(?:2005)?/gi,
    /(?:Companies Act)\s*(?:2013)?/gi,
    /(?:IT Act|Information Technology Act)\s*(?:2000)?/gi,
    /(?:Senior Citizens Act)\s*(?:2007)?/gi,
    /(?:Indian Contract Act)/gi,
    /(?:HMA|Hindu Marriage Act)\s*(?:1955)?/gi,
    /(?:RTI Act|Right to Information Act)\s*(?:2005)?/gi,
  ];

  patterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const statute = match[0].trim();
      statutes.add(statute);
    }
  });

  // Also look for direct IPC section references like "302, 120B of IPC"
  const ipcBatch = text.match(/(?:Sections?\s+)?([\d]+[A-Za-z]?(?:\s*,\s*[\d]+[A-Za-z]?)*)\s+(?:of\s+)?(?:the\s+)?IPC/gi);
  if (ipcBatch) {
    ipcBatch.forEach(match => {
      const nums = match.match(/\d+[A-Za-z]?/g);
      if (nums) nums.forEach(n => statutes.add(`IPC ${n}`));
    });
  }

  return [...statutes].slice(0, 10);
}

/**
 * Detect case type from document text
 */
function detectCaseType(text) {
  if (!text) return null;
  const lower = text.toLowerCase();

  const criminalKeywords = ['fir', 'accused', 'prosecution', 'ipc', 'crpc', 'bail', 'arrest', 'charge sheet', 'criminal', 'murder', 'theft', 'robbery', 'ndps', 'pocso'];
  const familyKeywords = ['divorce', 'maintenance', 'custody', 'domestic violence', 'matrimonial', 'alimony', 'hma', 'dv act', 'dowry'];
  const corporateKeywords = ['company', 'shareholder', 'board', 'merger', 'companies act', 'nclt', 'arbitration', 'intellectual property', 'trademark'];
  const civilKeywords = ['plaintiff', 'defendant', 'suit', 'property', 'rera', 'injunction', 'decree', 'civil', 'encroachment', 'demolition'];

  const scores = {
    Criminal: criminalKeywords.filter(k => lower.includes(k)).length,
    Family: familyKeywords.filter(k => lower.includes(k)).length,
    Corporate: corporateKeywords.filter(k => lower.includes(k)).length,
    Civil: civilKeywords.filter(k => lower.includes(k)).length
  };

  const maxType = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return maxType[1] > 0 ? maxType[0] : null;
}

module.exports = {
  extractText,
  extractPartyNames,
  extractStatutes,
  detectCaseType
};

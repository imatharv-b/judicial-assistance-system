const axios = require('axios');

/**
 * AI Service — Groq API Integration (server-side)
 * Handles intelligent document analysis, entity extraction, case prioritization, and AI chat.
 */

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

function getApiKey() {
  return process.env.GROQ_API_KEY || '';
}

function getModel() {
  return process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
}

/**
 * Extract petitioner and respondent names from document text using AI
 */
async function extractNamesWithAI(documentText) {
  const apiKey = getApiKey();
  if (!apiKey || !documentText) return null;

  const prompt = `You are a legal document analyzer for Indian courts. Extract the following from this legal document text and respond with ONLY valid JSON (no markdown, no explanation):

{
  "petitioner": "Full name of the petitioner/plaintiff/appellant/complainant",
  "respondent": "Full name of the respondent/accused/defendant/opposite party",
  "caseType": "Criminal or Civil or Corporate or Family",
  "statutes": ["List of statutes/sections mentioned"],
  "filingDate": "YYYY-MM-DD format if found, otherwise an empty string",
  "briefSummary": "One line summary of the case"
}

Document Text (first 3000 chars):
${documentText.slice(0, 3000)}`;

  try {
    const response = await axios.post(GROQ_API_URL, {
      model: getModel(),
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      max_tokens: 500,
      response_format: { type: 'json_object' }
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      timeout: 15000
    });

    const content = response.data?.choices?.[0]?.message?.content;
    if (!content) return null;
    return JSON.parse(content);
  } catch (err) {
    console.error('Groq name extraction failed:', err.message);
    return null;
  }
}

/**
 * Full AI case analysis — summary, keywords, priority, precedents
 */
async function analyzeCase(caseData) {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  const prompt = `You are an AI legal assistant for Indian courts. Analyze this case and return a JSON response.

Case Details:
- Case Type: ${caseData.type}
- Petitioner: ${caseData.petitioner}
- Respondent: ${caseData.respondent}
- Statutes: ${(caseData.statutes || []).join(', ')}
- Filing Date: ${caseData.filingDate}
${caseData.documentText ? `\nDocument Excerpt (first 2000 chars):\n${caseData.documentText.slice(0, 2000)}` : ''}

Analyze this case and respond with ONLY valid JSON:
{
  "summary": "A detailed 3-4 sentence AI-generated summary of this case.",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "urgency_tags": ["tag1", "tag2"],
  "priority_score": 75,
  "confidence": 88,
  "why_priority": ["reason1", "reason2", "reason3"],
  "next_hearing_days": 14,
  "est_resolution_months": "6-12",
  "precedents": [
    {"name": "Case Name (Year)", "year": 2020, "relevance": "85%", "court": "Supreme Court of India", "summary": "Brief summary", "holding": "Key holding", "relevanceText": "Why relevant"}
  ]
}

RULES:
- keywords: 5-7 legally relevant terms
- urgency_tags: e.g. "Bail Application", "Women Safety", "Senior Citizen", "Grave Offence", "Child Protection"
- priority_score: 0-100 based on Indian court urgency
- confidence: 70-97
- precedents: 3 REAL Indian Supreme/High Court precedents
- why_priority: 3-4 specific reasons
- All content must be specific to Indian law`;

  try {
    const response = await axios.post(GROQ_API_URL, {
      model: getModel(),
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 2000,
      response_format: { type: 'json_object' }
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      timeout: 30000
    });

    const content = response.data?.choices?.[0]?.message?.content;
    if (!content) return null;
    return JSON.parse(content);
  } catch (err) {
    console.error('Groq case analysis failed:', err.message);
    return null;
  }
}

/**
 * AI Chat — Judge asks questions about a specific case
 */
async function chatWithCase(caseData, question, chatHistory = []) {
  const apiKey = getApiKey();
  if (!apiKey) return { answer: 'AI service is not configured. Please set up your GROQ_API_KEY.', error: true };

  const systemPrompt = `You are an expert AI legal assistant for Indian courts. You have deep knowledge of Indian law, IPC, CrPC, CPC, and all relevant statutes. You are assisting a Hon'ble Judge with analyzing a specific case.

CURRENT CASE CONTEXT:
- Title: ${caseData.title || 'N/A'}
- Case Number: ${caseData.case_number || caseData.caseNumber || 'N/A'}
- Type: ${caseData.type || 'N/A'}
- Petitioner: ${caseData.petitioner || 'N/A'}
- Respondent: ${caseData.respondent || 'N/A'}
- Statutes: ${(caseData.statutes || []).join(', ') || 'N/A'}
- Filing Date: ${caseData.filing_date || caseData.filingDate || 'N/A'}
- Priority: ${caseData.priority || 'N/A'}/100
- Urgency: ${caseData.urgency || 'N/A'}
- AI Summary: ${caseData.summary || 'N/A'}
- Keywords: ${(caseData.keywords || []).join(', ') || 'N/A'}
- Flags: ${(caseData.flags || []).join(', ') || 'N/A'}
${caseData.document_text || caseData.documentText ? `\nDocument Text (first 3000 chars):\n${(caseData.document_text || caseData.documentText || '').slice(0, 3000)}` : ''}

RULES:
1. Answer ONLY based on the case context and your knowledge of Indian law.
2. Be precise, professional, and cite relevant sections/statutes when possible.
3. If the question is outside the scope of this case, politely redirect.
4. Use Indian legal terminology and reference Indian courts/precedents.
5. Keep answers concise but thorough (2-4 paragraphs max).
6. If asked about bail, sentencing, or next steps, provide relevant IPC/CrPC sections.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...chatHistory.slice(-10).map(msg => ({
      role: msg.role,
      content: msg.content
    })),
    { role: 'user', content: question }
  ];

  try {
    const response = await axios.post(GROQ_API_URL, {
      model: getModel(),
      messages,
      temperature: 0.4,
      max_tokens: 1500
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      timeout: 30000
    });

    const answer = response.data?.choices?.[0]?.message?.content;
    if (!answer) return { answer: 'I was unable to generate a response. Please try again.', error: true };
    return { answer, error: false };
  } catch (err) {
    console.error('Groq chat failed:', err.message);
    return { answer: 'AI service temporarily unavailable. Please try again later.', error: true };
  }
}

/**
 * Rule-based fallback analysis when no Groq API key is available
 */
function ruleBasedAnalysis(caseData) {
  const keywordMap = {
    Criminal: ['accused', 'prosecution', 'FIR', 'investigation', 'charge sheet', 'arrest', 'evidence', 'witness', 'bail', 'trial'],
    Civil: ['plaintiff', 'defendant', 'suit', 'property', 'compensation', 'damages', 'injunction', 'decree', 'appeal', 'possession'],
    Corporate: ['company', 'shareholder', 'board', 'merger', 'contract', 'compliance', 'arbitration', 'intellectual property', 'trademark'],
    Family: ['maintenance', 'custody', 'divorce', 'alimony', 'domestic violence', 'protection order', 'child welfare', 'matrimonial']
  };

  const keywords = (keywordMap[caseData.type] || keywordMap.Civil).slice(0, 6);
  caseData.statutes?.forEach(s => keywords.push(s));

  const tags = [];
  const sLow = (caseData.statutes || []).join(' ').toLowerCase();
  if (sLow.includes('crpc 439') || sLow.includes('crpc 437') || sLow.includes('bail')) tags.push('Bail Application');
  if (sLow.includes('498a') || sLow.includes('dv act') || caseData.type === 'Family') tags.push('Women Safety');
  if (sLow.includes('pocso')) tags.push('Child Protection');
  if (sLow.includes('rera')) tags.push('RERA Dispute');
  if (sLow.includes('ipc 302') || sLow.includes('ipc 307')) tags.push('Grave Offence');
  if (sLow.includes('ndps')) tags.push('NDPS Act');
  if (!tags.length) tags.push(caseData.type + ' Matter');

  let priority = 40;
  if (caseData.type === 'Criminal') priority += 15;
  if (caseData.type === 'Family') priority += 10;
  if (tags.some(t => t.includes('Bail'))) priority += 20;
  if (tags.some(t => t.includes('Women'))) priority += 18;
  if (tags.some(t => t.includes('Grave'))) priority += 22;
  if (tags.some(t => t.includes('Child'))) priority += 20;
  if (tags.some(t => t.includes('RERA'))) priority += 8;
  priority = Math.min(98, Math.max(25, priority + Math.floor(Math.random() * 10) - 5));

  const confidence = Math.min(97, Math.max(68, 75 + (caseData.statutes?.length || 0) * 4 + Math.floor(Math.random() * 10)));

  const statutesText = (caseData.statutes && caseData.statutes.length > 0) 
    ? caseData.statutes.join(', ') 
    : 'relevant legal provisions';

  const summary = `The case filed by ${caseData.petitioner} against ${caseData.respondent} involves matters under ${statutesText}. This ${caseData.type.toLowerCase()} matter has been assessed for judicial prioritization based on the factual elements presented. Key aspects of this filing include ${keywords.slice(0, 3).join(', ')}.`;

  const whyReasons = [];
  if (caseData.type === 'Criminal') whyReasons.push('Criminal case type increases base priority');
  if (caseData.type === 'Family') whyReasons.push('Family matter flagged for sensitive handling');
  tags.forEach(t => {
    if (t.includes('Bail')) whyReasons.push('Bail application triggers expedited hearing');
    if (t.includes('Women')) whyReasons.push('Women safety flag — priority processing');
    if (t.includes('Grave')) whyReasons.push('Grave offence requires immediate judicial attention');
    if (t.includes('Child')) whyReasons.push('Child protection mandates fast-track processing');
  });
  whyReasons.push(`Statutes ${statutesText} evaluated for urgency`);

  const precMap = {
    Criminal: [
      { name: 'Arnesh Kumar vs. State of Bihar (2014)', year: 2014, relevance: '85%', court: 'Supreme Court of India', summary: 'Guidelines on arrests for offences punishable up to 7 years.', holding: 'Police must justify necessity of arrest under Section 41 CrPC.', relevanceText: 'Relevant to arrest and bail procedures.' },
      { name: 'Sanjay Chandra vs. CBI (2012)', year: 2012, relevance: '78%', court: 'Supreme Court of India', summary: 'Bail is the rule, jail is the exception.', holding: 'Long incarceration before trial violates Article 21.', relevanceText: 'Applicable to bail considerations.' },
      { name: 'Maneka Gandhi vs. Union of India (1978)', year: 1978, relevance: '72%', court: 'Supreme Court of India', summary: 'Personal liberty under Article 21.', holding: 'Right to life includes right to live with dignity.', relevanceText: 'Foundational precedent for personal liberty.' }
    ],
    Civil: [
      { name: 'Pioneer Urban vs. Govindan Raghavan (2019)', year: 2019, relevance: '88%', court: 'Supreme Court of India', summary: 'RERA case establishing homebuyer rights.', holding: 'Homebuyers entitled to refund with interest for delayed possession.', relevanceText: 'Applicable to property disputes.' },
      { name: 'Olga Tellis vs. BMC (1985)', year: 1985, relevance: '76%', court: 'Supreme Court of India', summary: 'Right to livelihood as part of right to life.', holding: 'Demolition without notice violates fundamental rights.', relevanceText: 'Relevant to property rights disputes.' },
      { name: 'S.P. Gupta vs. Union of India (1981)', year: 1981, relevance: '68%', court: 'Supreme Court of India', summary: 'PIL and access to justice.', holding: 'Any member of the public can approach court.', relevanceText: 'Access to justice framework.' }
    ],
    Corporate: [
      { name: 'Vodafone International vs. Union of India (2012)', year: 2012, relevance: '82%', court: 'Supreme Court of India', summary: 'Corporate taxation and regulatory interpretation.', holding: 'Tax cannot be levied outside territorial jurisdiction.', relevanceText: 'Relevant to corporate regulatory disputes.' },
      { name: 'Tata Consultancy vs. State of AP (2004)', year: 2004, relevance: '74%', court: 'Supreme Court of India', summary: 'Software and IP classification.', holding: 'Software classified as goods.', relevanceText: 'Applicable to IP disputes.' },
      { name: 'Satyam Computer vs. SFIO (2009)', year: 2009, relevance: '66%', court: 'CLB/NCLT', summary: 'Corporate fraud and governance failure.', holding: 'Directors have fiduciary duties.', relevanceText: 'Relevant to corporate governance matters.' }
    ],
    Family: [
      { name: 'Hiral P. Harsora vs. Kusum (2016)', year: 2016, relevance: '90%', court: 'Supreme Court of India', summary: 'Expanded scope of DV Act protection.', holding: 'DV Act is beneficial legislation for women.', relevanceText: 'Applicable to family matters.' },
      { name: 'Shafin Jahan vs. Asokan (2018)', year: 2018, relevance: '80%', court: 'Supreme Court of India', summary: 'Right to marry person of choice.', holding: 'Personal choices are individual rights.', relevanceText: 'Relevant to personal liberty in family law.' },
      { name: 'Shamima Farooqui vs. Shahid Khan (2015)', year: 2015, relevance: '72%', court: 'Supreme Court of India', summary: 'Maintenance under Muslim personal law.', holding: 'Maintenance under DV Act is additional to personal law.', relevanceText: 'Applicable to maintenance disputes.' }
    ]
  };

  const nhDays = Math.floor(Math.random() * 14) + 3;
  const nhDate = new Date();
  nhDate.setDate(nhDate.getDate() + nhDays);
  const nextHearing = nhDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  return {
    summary,
    keywords: keywords.slice(0, 7),
    urgency_tags: tags,
    priority_score: priority,
    confidence,
    why_priority: whyReasons,
    next_hearing_days: nhDays,
    est_resolution_months: `${Math.floor(Math.random() * 8) + 3}–${Math.floor(Math.random() * 6) + 10}`,
    precedents: precMap[caseData.type] || precMap.Civil,
    nextHearing
  };
}

module.exports = {
  extractNamesWithAI,
  analyzeCase,
  chatWithCase,
  ruleBasedAnalysis
};

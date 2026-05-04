const supabase = require('../supabaseClient');
const { extractText, extractPartyNames, extractStatutes, detectCaseType } = require('../services/documentParser');
const { extractNamesWithAI, analyzeCase, chatWithCase, ruleBasedAnalysis } = require('../services/aiService');

// GET /api/cases — List cases for user's court
exports.getCases = async (req, res) => {
  try {
    const { search, type, urgency } = req.query;
    
    let query = supabase
      .from('cases')
      .select('*, created_by(id, username, full_name, role), court:courts(id, name, code)')
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false });

    // Filter by user's court
    if (req.user.court_id) {
      query = query.eq('court_id', req.user.court_id);
    }

    if (type) query = query.eq('type', type);
    if (urgency) query = query.eq('urgency', urgency);
    if (search) {
      query = query.or(`case_number.ilike.%${search}%,title.ilike.%${search}%,petitioner.ilike.%${search}%,respondent.ilike.%${search}%`);
    }

    const { data: cases, error } = await query;
    if (error) throw error;

    const formattedCases = cases.map(c => ({
      ...c,
      _id: c.id,
      createdBy: c.created_by,
      caseNumber: c.case_number,
      filingDate: c.filing_date,
      whyPriority: c.why_priority,
      nextHearing: c.next_hearing,
      estResolution: c.est_resolution,
      overrideScore: c.override_score,
      overrideReason: c.override_reason,
      documentPath: c.document_path,
      documentText: c.document_text,
      evidenceImages: c.evidence_images,
      aiPowered: c.ai_powered
    }));

    res.json(formattedCases);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/cases/:id — Get single case
exports.getCase = async (req, res) => {
  try {
    const { data: caseDoc, error } = await supabase
      .from('cases')
      .select('*, created_by(id, username, full_name, role), court:courts(id, name, code)')
      .eq('id', req.params.id)
      .single();

    if (error || !caseDoc) {
      return res.status(404).json({ message: 'Case not found' });
    }

    const formattedCase = {
      ...caseDoc,
      _id: caseDoc.id,
      createdBy: caseDoc.created_by,
      caseNumber: caseDoc.case_number,
      filingDate: caseDoc.filing_date,
      whyPriority: caseDoc.why_priority,
      nextHearing: caseDoc.next_hearing,
      estResolution: caseDoc.est_resolution,
      overrideScore: caseDoc.override_score,
      overrideReason: caseDoc.override_reason,
      documentPath: caseDoc.document_path,
      documentText: caseDoc.document_text,
      evidenceImages: caseDoc.evidence_images,
      aiPowered: caseDoc.ai_powered
    };

    res.json(formattedCase);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/cases/scan-document — Upload and scan document
exports.scanDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const text = await extractText(req.file.path);
    if (!text || text.trim().length === 0) {
      return res.json({
        success: true,
        petitioner: '',
        respondent: '',
        statutes: [],
        caseType: null,
        filingDate: '',
        message: 'Could not extract text from document. Please enter details manually.',
        filePath: req.file.path
      });
    }

    const { petitioner, respondent } = extractPartyNames(text);
    const statutes = extractStatutes(text);
    const caseType = detectCaseType(text);

    let aiResult = null;
    if (process.env.GROQ_API_KEY) {
      aiResult = await extractNamesWithAI(text);
    }

    const finalPetitioner = aiResult?.petitioner || petitioner || '';
    const finalRespondent = aiResult?.respondent || respondent || '';
    const finalStatutes = (aiResult?.statutes && aiResult.statutes.length > 0) ? aiResult.statutes : statutes;
    const finalType = aiResult?.caseType || caseType || null;
    const finalFilingDate = aiResult?.filingDate || '';

    res.json({
      success: true,
      petitioner: finalPetitioner,
      respondent: finalRespondent,
      statutes: finalStatutes,
      caseType: finalType,
      filingDate: finalFilingDate,
      briefSummary: aiResult?.briefSummary || '',
      extractedText: text.slice(0, 500),
      filePath: req.file.path,
      extractionMethod: aiResult ? 'ai' : (petitioner ? 'regex' : 'none')
    });
  } catch (error) {
    console.error('Document scan error:', error);
    res.status(500).json({ message: 'Document scanning failed: ' + error.message });
  }
};

// POST /api/cases — Create new case with AI analysis
exports.createCase = async (req, res) => {
  try {
    const { type, filingDate, petitioner, respondent, statutes, documentPath, documentText, evidenceImages, nextHearingDate } = req.body;

    if (!type || !filingDate || !petitioner || !respondent) {
      return res.status(400).json({ message: 'Type, filing date, petitioner, and respondent are required' });
    }

    const caseData = { type, filingDate, petitioner, respondent, statutes: statutes || [], documentText, nextHearingDate };

    let analysis = await analyzeCase(caseData);
    let aiPowered = !!analysis;

    if (!analysis) {
      analysis = ruleBasedAnalysis(caseData);
    }

    const priority = Math.min(98, Math.max(10, analysis.priority_score || 50));
    const confidence = Math.min(97, Math.max(60, analysis.confidence || 80));

    const nhDays = analysis.next_hearing_days || (Math.floor(Math.random() * 14) + 3);
    const nhDate = new Date();
    nhDate.setDate(nhDate.getDate() + nhDays);
    const nextHearing = nextHearingDate || analysis.nextHearing || nhDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

    const precedents = (analysis.precedents || []).slice(0, 3).map(p => ({
      name: p.name || 'Unknown Case',
      year: p.year || 2020,
      relevance: String(p.relevance || '70%').replace('%', '') + '%',
      court: p.court || 'Supreme Court of India',
      summary: p.summary || 'Relevant precedent.',
      holding: p.holding || 'Key legal holding.',
      relevanceText: p.relevanceText || 'Relevant to the current case.'
    }));

    const newCasePayload = {
      title: `${petitioner} vs. ${respondent}`,
      type,
      filing_date: filingDate,
      petitioner,
      respondent,
      statutes: statutes || [],
      priority,
      urgency: priority >= 75 ? 'high' : priority >= 50 ? 'medium' : 'low',
      confidence,
      keywords: (analysis.keywords || []).slice(0, 7),
      summary: analysis.summary || '',
      flags: analysis.urgency_tags || [],
      tags: analysis.urgency_tags || [],
      why_priority: analysis.why_priority || [],
      precedents: precedents,
      next_hearing: nextHearing,
      est_resolution: analysis.est_resolution_months ? `${analysis.est_resolution_months} months` : '6-12 months',
      document_path: documentPath || '',
      document_text: (documentText || '').slice(0, 5000),
      evidence_images: evidenceImages || [],
      ai_powered: aiPowered,
      court_id: req.user.court_id,
      created_by: req.user.id
    };

    const { data: newCase, error } = await supabase
      .from('cases')
      .insert([newCasePayload])
      .select('*, created_by(id, username, full_name, role), court:courts(id, name, code)')
      .single();

    if (error) throw error;

    const formattedCase = {
      ...newCase,
      _id: newCase.id,
      createdBy: newCase.created_by,
      caseNumber: newCase.case_number,
      filingDate: newCase.filing_date,
      whyPriority: newCase.why_priority,
      nextHearing: newCase.next_hearing,
      estResolution: newCase.est_resolution,
      overrideScore: newCase.override_score,
      overrideReason: newCase.override_reason,
      documentPath: newCase.document_path,
      documentText: newCase.document_text,
      evidenceImages: newCase.evidence_images,
      aiPowered: newCase.ai_powered
    };

    res.status(201).json(formattedCase);
  } catch (error) {
    console.error('Create case error:', error);
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/cases/:id/confirm — Judge confirms priority
exports.confirmPriority = async (req, res) => {
  try {
    const { data: caseDoc, error } = await supabase
      .from('cases')
      .update({ confirmed: true })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error || !caseDoc) {
      return res.status(404).json({ message: 'Case not found' });
    }
    
    caseDoc._id = caseDoc.id;
    res.json(caseDoc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/cases/:id/override — Judge overrides priority
exports.overridePriority = async (req, res) => {
  try {
    const { score, reason } = req.body;
    if (score === undefined || !reason) {
      return res.status(400).json({ message: 'Score and reason are required' });
    }

    const { data: caseDoc, error } = await supabase
      .from('cases')
      .update({
        override_score: score,
        override_reason: reason,
        priority: score,
        urgency: score >= 75 ? 'high' : score >= 50 ? 'medium' : 'low',
        confirmed: true
      })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error || !caseDoc) {
      return res.status(404).json({ message: 'Case not found' });
    }
    
    caseDoc._id = caseDoc.id;
    res.json(caseDoc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/cases/:id/chat — AI chat about a case (judge only)
exports.chatWithCaseAI = async (req, res) => {
  try {
    const { question, history } = req.body;
    if (!question) {
      return res.status(400).json({ message: 'Question is required' });
    }

    // Fetch the case
    const { data: caseDoc, error } = await supabase
      .from('cases')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error || !caseDoc) {
      return res.status(404).json({ message: 'Case not found' });
    }

    const result = await chatWithCase(caseDoc, question, history || []);
    res.json(result);
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ message: error.message });
  }
};

// POST /api/cases/:id/evidence — Upload evidence images
exports.uploadEvidence = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    const imagePaths = req.files.map(f => `/uploads/${f.filename}`);

    // Get current evidence images
    const { data: caseDoc, error: fetchErr } = await supabase
      .from('cases')
      .select('evidence_images')
      .eq('id', req.params.id)
      .single();

    if (fetchErr || !caseDoc) {
      return res.status(404).json({ message: 'Case not found' });
    }

    const currentImages = caseDoc.evidence_images || [];
    const updatedImages = [...currentImages, ...imagePaths];

    const { data: updated, error } = await supabase
      .from('cases')
      .update({ evidence_images: updatedImages })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, evidenceImages: updated.evidence_images });
  } catch (error) {
    console.error('Evidence upload error:', error);
    res.status(500).json({ message: error.message });
  }
};

// GET /api/cases/stats/overview — Court-scoped analytics
exports.getStats = async (req, res) => {
  try {
    const courtFilter = req.user.court_id;

    let totalQ = supabase.from('cases').select('*', { count: 'exact', head: true });
    let urgentQ = supabase.from('cases').select('*', { count: 'exact', head: true }).eq('urgency', 'high');
    let mediumQ = supabase.from('cases').select('*', { count: 'exact', head: true }).eq('urgency', 'medium');
    let normalQ = supabase.from('cases').select('*', { count: 'exact', head: true }).eq('urgency', 'low');

    if (courtFilter) {
      totalQ = totalQ.eq('court_id', courtFilter);
      urgentQ = urgentQ.eq('court_id', courtFilter);
      mediumQ = mediumQ.eq('court_id', courtFilter);
      normalQ = normalQ.eq('court_id', courtFilter);
    }

    const { count: total } = await totalQ;
    const { count: urgent } = await urgentQ;
    const { count: medium } = await mediumQ;
    const { count: normal } = await normalQ;

    let confirmedQ = supabase.from('cases').select('*', { count: 'exact', head: true }).eq('confirmed', true).is('override_score', null);
    let overriddenQ = supabase.from('cases').select('*', { count: 'exact', head: true }).not('override_score', 'is', null);

    if (courtFilter) {
      confirmedQ = confirmedQ.eq('court_id', courtFilter);
      overriddenQ = overriddenQ.eq('court_id', courtFilter);
    }

    const { count: confirmed } = await confirmedQ;
    const { count: overridden } = await overriddenQ;
    
    const reviewed = (confirmed || 0) + (overridden || 0);
    const accuracy = reviewed > 0 ? Math.round(((confirmed || 0) / reviewed) * 100) : 92;

    let typesQ = supabase.from('cases').select('type');
    if (courtFilter) typesQ = typesQ.eq('court_id', courtFilter);
    const { data: typesData } = await typesQ;
    
    const typeCounts = {};
    (typesData || []).forEach(row => {
      typeCounts[row.type] = (typeCounts[row.type] || 0) + 1;
    });
    const typeDistribution = Object.keys(typeCounts).map(k => ({ type: k, count: typeCounts[k] }));

    let recentQ = supabase
      .from('cases')
      .select('id, case_number, title, type, priority, urgency, confirmed, next_hearing, created_at, created_by(username, role)')
      .order('created_at', { ascending: false })
      .limit(10);
    if (courtFilter) recentQ = recentQ.eq('court_id', courtFilter);

    const { data: recentCases } = await recentQ;

    const formattedRecent = (recentCases || []).map(c => ({
      _id: c.id,
      caseNumber: c.case_number,
      title: c.title,
      type: c.type,
      priority: c.priority,
      urgency: c.urgency,
      confirmed: c.confirmed,
      nextHearing: c.next_hearing,
      createdAt: c.created_at,
      createdBy: c.created_by
    }));

    res.json({
      total: total || 0, 
      urgent: urgent || 0, 
      medium: medium || 0, 
      normal: normal || 0,
      accuracy,
      typeDistribution,
      recentCases: formattedRecent
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

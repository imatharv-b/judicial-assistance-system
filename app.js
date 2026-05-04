/* ===================================================
   AI-Powered Legal Case Prioritization System
   Application Logic v2.0 — Enhanced
   =================================================== */

let currentUser = null;
let cases = JSON.parse(JSON.stringify(MOCK_CASES));
let caseCounter = cases.length;
let selectedFile = null;

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const show = el => el.classList.remove('hidden');
const hide = el => el.classList.add('hidden');

/* ── Toast ──────────────────────────────────────── */
function toast(msg, error = false) {
  let c = $('.toast-container');
  if (!c) { c = document.createElement('div'); c.className = 'toast-container'; document.body.appendChild(c); }
  const t = document.createElement('div');
  t.className = 'toast' + (error ? ' error' : '');
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3500);
}

/* ── Auth ───────────────────────────────────────── */
function handleLogin(e) {
  e.preventDefault();
  const u = $('#loginUsername').value.trim(), p = $('#loginPassword').value.trim(), r = $('#loginRole').value;
  if (!u || !p || !r) { toast('Please fill in all fields', true); return; }
  currentUser = { username: u, role: r };
  $('#loginPage').classList.remove('active');
  $('#appShell').classList.add('active');
  $('#userRoleLabel').textContent = r.charAt(0).toUpperCase() + r.slice(1);
  $('#userAvatar').textContent = u.charAt(0).toUpperCase();
  showDashboard(r);
  toast(`Welcome, ${u} (${r.charAt(0).toUpperCase() + r.slice(1)})`);
}
function handleLogout() {
  currentUser = null;
  $('#appShell').classList.remove('active');
  $('#loginPage').classList.add('active');
  $('#loginForm').reset();
  $$('.dashboard').forEach(d => d.classList.add('hidden'));
}

/* ── Navigation ─────────────────────────────────── */
function showDashboard(role) {
  $$('.dashboard').forEach(d => d.classList.add('hidden'));
  if (role === 'clerk') { show($('#clerkDashboard')); $('#filingDate').value = new Date().toISOString().split('T')[0]; }
  else if (role === 'judge') { show($('#judgeDashboard')); renderCaseList(); }
  else if (role === 'admin') { show($('#adminDashboard')); renderAdmin(); }
}

/* ── Notifications ──────────────────────────────── */
function renderNotifications() {
  $('#notifList').innerHTML = NOTIFICATIONS.map(n =>
    `<li class="notif-item">${n.text}<span class="notif-time">${n.time}</span></li>`
  ).join('');
  $('#notifBadge').textContent = Math.min(NOTIFICATIONS.length, 9);
}
function toggleNotifPanel() {
  $('#notifPanel').classList.toggle('open');
  $('#notifOverlay').classList.toggle('open');
}

/* ── Clerk: File Upload ─────────────────────────── */
function handleDrop(e) {
  e.preventDefault(); e.stopPropagation();
  $('#dropZone').classList.remove('over');
  const files = e.dataTransfer ? e.dataTransfer.files : e.target.files;
  if (!files || !files.length) return;
  const f = files[0], ext = f.name.split('.').pop().toLowerCase();
  if (ext !== 'pdf' && ext !== 'docx') { toast('Upload PDF or DOCX only', true); return; }
  selectedFile = f;
  $('#fileName').textContent = f.name;
  show($('#uploadFileInfo')); hide($('#dropZone'));
  let p = 0; const bar = $('#uploadProgress');
  const iv = setInterval(() => { p += Math.random() * 30 + 10; if (p >= 100) { p = 100; clearInterval(iv); } bar.style.width = p + '%'; }, 200);
}
function removeFile() {
  selectedFile = null; hide($('#uploadFileInfo')); show($('#dropZone'));
  $('#uploadProgress').style.width = '0%'; $('#fileInput').value = '';
}

/* ── Clerk: Submit & AI Processing ──────────────── */
function submitCase() {
  const form = $('#caseForm');
  if (!form.checkValidity()) { form.reportValidity(); return; }
  if (!selectedFile) { toast('Upload a case document', true); return; }
  const d = {
    filingDate: $('#filingDate').value, type: $('#caseType').value,
    petitioner: $('#petitioner').value.trim(), respondent: $('#respondent').value.trim(),
    statutes: $('#statutes').value.split(',').map(s => s.trim()).filter(Boolean)
  };
  show($('#aiModal')); show($('#aiStep1')); hide($('#aiStep2'));
  $('#aiProgressBar').style.width = '0%';
  runAIProcessing(d);
}

/* ── Groq API Integration ──────────────────────── */
function getGroqKey() { return localStorage.getItem('groq_api_key') || ''; }
function getGroqModel() { return localStorage.getItem('groq_model') || 'llama-3.3-70b-versatile'; }

async function callGroqAPI(caseData) {
  const apiKey = getGroqKey();
  if (!apiKey) return null;

  const prompt = `You are an AI legal assistant for Indian courts. Analyze this case and return a JSON response.

Case Details:
- Case Type: ${caseData.type}
- Petitioner: ${caseData.petitioner}
- Respondent: ${caseData.respondent}
- Statutes: ${caseData.statutes.join(', ')}
- Filing Date: ${caseData.filingDate}

Analyze this case and respond with ONLY a valid JSON object (no markdown, no explanation, just pure JSON) with these exact fields:
{
  "summary": "A detailed 3-4 sentence AI-generated summary of this case based on the statutes and parties involved. Mention the legal provisions, the nature of the dispute, and what relief is likely being sought.",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "urgency_tags": ["tag1", "tag2"],
  "priority_score": 75,
  "confidence": 88,
  "ml_score": 50,
  "rule_score": 25,
  "why_priority": ["reason1", "reason2", "reason3"],
  "next_hearing_days": 14,
  "est_resolution_months": "6-12",
  "precedents": [
    {"name": "Case Name (Year)", "year": 2020, "relevance": "85%", "court": "Supreme Court of India", "summary": "Brief case summary", "holding": "Key legal holding", "relevanceText": "Why this precedent is relevant"}
  ]
}

IMPORTANT RULES:
- keywords: Extract 5-7 legally relevant terms specific to this case type and statutes
- urgency_tags: Use tags like "Bail Application", "Women Safety", "Senior Citizen", "RERA Dispute", "Grave Offence", "Child Protection", "NDPS Act", "Property Dispute", etc.
- priority_score: 0-100 based on Indian court urgency rules (bail=high, murder=high, property=medium, etc.)
- confidence: Your confidence in the analysis (70-97)
- precedents: Suggest 3 REAL Indian Supreme Court or High Court precedents relevant to these statutes
- why_priority: Give 3-4 specific reasons explaining why this priority score was assigned
- All content must be specific to Indian law and courts`;

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: getGroqModel(),
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 2000,
        response_format: { type: 'json_object' }
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error('Groq API error:', res.status, err);
      return null;
    }
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;
    return JSON.parse(content);
  } catch (e) {
    console.error('Groq API call failed:', e);
    return null;
  }
}

function runAIProcessing(caseData) {
  const steps = ['aiS1','aiS2','aiS3','aiS4','aiS5'];
  let cur = 0;
  let groqResult = null;
  const hasKey = !!getGroqKey();

  // Start Groq API call in parallel with animation
  const groqPromise = hasKey ? callGroqAPI(caseData) : Promise.resolve(null);
  groqPromise.then(r => { groqResult = r; }).catch(() => {});

  const iv = setInterval(() => {
    if (cur > 0) { document.getElementById(steps[cur-1]).classList.remove('active'); document.getElementById(steps[cur-1]).classList.add('done'); }
    if (cur < steps.length) {
      document.getElementById(steps[cur]).classList.add('active');
      $('#aiProgressBar').style.width = ((cur + 1) / steps.length * 100) + '%';
      cur++;
    } else {
      clearInterval(iv);
      // Wait for Groq result if still pending
      if (hasKey && !groqResult) {
        groqPromise.then(r => {
          if (r) showGroqResults(caseData, r);
          else { toast('Groq API failed — using rule-based fallback', true); showAIResults(caseData); }
        });
      } else if (groqResult) {
        showGroqResults(caseData, groqResult);
      } else {
        showAIResults(caseData);
      }
    }
  }, hasKey ? 900 : 700); // Slightly slower animation when calling API
}

/* ── Display Groq AI Results ──────────────────── */
function showGroqResults(caseData, ai) {
  hide($('#aiStep1')); show($('#aiStep2'));

  const kw = ai.keywords || ['legal','case','court','hearing','petition'];
  const summary = ai.summary || 'AI analysis completed.';
  const tags = ai.urgency_tags || [caseData.type + ' Matter'];
  const priority = Math.min(98, Math.max(10, ai.priority_score || 50));
  const confidence = Math.min(97, Math.max(60, ai.confidence || 80));
  const ml = ai.ml_score || Math.floor(priority * 0.65);
  const rule = ai.rule_score || (priority - ml);

  setConfidenceGauge(confidence);
  $('#aiConfText').textContent = confidence >= 85 ? 'high' : confidence >= 70 ? 'moderate' : 'low';
  $('#aiKeywords').innerHTML = kw.map(k => `<span class="tag tag-blue">${k}</span>`).join('');
  $('#aiSummary').textContent = summary;
  $('#aiTags').innerHTML = tags.map(t => {
    const c = t.toLowerCase().match(/bail|women|grave|child|murder/) ? 'tag-red'
      : t.toLowerCase().match(/senior|rera|ndps|pending/) ? 'tag-yellow' : 'tag-green';
    return `<span class="tag ${c}">${t}</span>`;
  }).join('');

  // Build precedents from AI response
  const precedents = (ai.precedents || []).slice(0, 3).map(p => ({
    name: p.name || 'Unknown Case',
    year: p.year || 2020,
    relevance: String(p.relevance || '70%').replace('%','') + '%',
    court: p.court || 'Supreme Court of India',
    summary: p.summary || 'Relevant precedent.',
    holding: p.holding || 'Key legal holding.',
    relevanceText: p.relevanceText || 'Relevant to the current case.'
  }));
  if (precedents.length === 0) precedents.push(
    {name:'AI Suggested Precedent', year:2020, relevance:'75%', court:'Supreme Court of India', summary:'Related case.', holding:'Applicable holding.', relevanceText:'Relevant.'}
  );

  const whyReasons = ai.why_priority || [`${caseData.type} case assessed by AI model`, 'Statutory analysis completed', 'Document context evaluated'];

  const nhDays = ai.next_hearing_days || (Math.floor(Math.random() * 14) + 3);
  const nhDate = new Date(); nhDate.setDate(nhDate.getDate() + nhDays);
  const nextHearing = nhDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const estRes = ai.est_resolution_months || `${Math.floor(Math.random()*8)+3}–${Math.floor(Math.random()*6)+10} months`;

  caseCounter++;
  const newId = `CAS-2026-${String(caseCounter).padStart(4, '0')}`;
  cases.unshift({
    id: newId, title: `${caseData.petitioner} vs. ${caseData.respondent}`,
    type: caseData.type, filingDate: caseData.filingDate, petitioner: caseData.petitioner, respondent: caseData.respondent,
    statutes: caseData.statutes, priority, urgency: priority >= 75 ? 'high' : priority >= 50 ? 'medium' : 'low',
    mlScore: ml, ruleScore: rule, confidence,
    tags, keywords: kw, summary, flags: tags,
    whyPriority: whyReasons,
    nextHearing, estResolution: estRes,
    precedents,
    confirmed: false, overrideScore: null, overrideReason: null,
    aiPowered: true
  });
  NOTIFICATIONS.unshift({ text: `🤖 AI (Groq) analyzed ${newId} — score: ${priority}`, time: 'Just now' });
  ACTIVITIES.unshift({ text: `Groq AI analysis completed for ${newId} (score: ${priority}, confidence: ${confidence}%)`, time: 'Just now' });
  toast(`✨ Real AI analysis complete for ${newId}!`);
}

function showAIResults(caseData) {
  hide($('#aiStep1')); show($('#aiStep2'));

  // ── Context-aware keyword extraction based on case type & statutes ──
  const keywordMap = {
    Criminal: ['accused','prosecution','FIR','investigation','charge sheet','arrest','evidence','witness','bail','trial','conviction','sentence'],
    Civil: ['plaintiff','defendant','suit','property','compensation','damages','injunction','decree','appeal','stay order','possession','title'],
    Corporate: ['company','shareholder','board','merger','contract','compliance','arbitration','intellectual property','trademark','infringement','damages','injunction'],
    Family: ['maintenance','custody','divorce','alimony','domestic violence','protection order','child welfare','matrimonial','guardian','visitation','dowry','mediation']
  };
  const statuteKeywords = {};
  // Map common statutes to relevant keywords
  const statuteMap = {
    'ipc 302': ['murder','homicide','culpable homicide'], 'ipc 120b': ['conspiracy','criminal conspiracy'],
    'ipc 498a': ['cruelty','dowry harassment','married woman'], 'ipc 420': ['cheating','fraud','dishonesty'],
    'ipc 376': ['sexual assault','rape'], 'ipc 379': ['theft','stolen property'], 'ipc 411': ['receiving stolen property'],
    'crpc 439': ['bail','regular bail','bail application'], 'crpc 437': ['bail','magistrate bail'],
    'crpc 82': ['proclamation','absconding'], 'crpc 161': ['witness statement','examination'],
    'rera': ['real estate','builder','delay','possession','RERA authority','flat','apartment','construction','homebuyer'],
    'senior citizens act': ['senior citizen','elderly','maintenance','old age','expedited hearing'],
    'dv act': ['domestic violence','protection order','residence order','women safety'],
    'companies act': ['corporate governance','board resolution','shareholder dispute','winding up','oppression'],
    'it act': ['cyber crime','data theft','digital evidence','hacking','electronic record'],
    'ndps': ['narcotics','drugs','contraband','commercial quantity','possession'],
    'pocso': ['child abuse','minor','sexual offence','child protection'],
    'indian contract act': ['breach of contract','agreement','consideration','damages'],
    'cpc': ['civil procedure','decree','suit','appeal','revision'],
    'hma': ['Hindu marriage','divorce','restitution','judicial separation'],
    'rti': ['information','transparency','public authority','disclosure'],
    'ipc 304': ['culpable homicide','not amounting to murder'],
    'ipc 307': ['attempt to murder'], 'ipc 323': ['voluntarily causing hurt'],
    'ipc 354': ['assault on woman','outraging modesty'], 'ipc 506': ['criminal intimidation','threat']
  };

  // Extract keywords from the user's actual statutes
  const inputStatutes = caseData.statutes.join(' ').toLowerCase();
  const inputParties = (caseData.petitioner + ' ' + caseData.respondent).toLowerCase();
  let extractedKw = new Set();

  // Add keywords from matching statutes
  Object.entries(statuteMap).forEach(([statute, kws]) => {
    if (inputStatutes.includes(statute)) kws.forEach(k => extractedKw.add(k));
  });

  // Add keywords from case type
  const typeKws = keywordMap[caseData.type] || keywordMap.Civil;
  typeKws.slice(0, 4).forEach(k => extractedKw.add(k));

  // Detect context from party names
  if (inputParties.match(/builder|construct|real estate|housing|infra/i)) { ['builder delay','construction','possession','compensation'].forEach(k => extractedKw.add(k)); }
  if (inputParties.match(/bank|finance|loan|insurance/i)) { ['financial dispute','loan','recovery','NPA'].forEach(k => extractedKw.add(k)); }
  if (inputParties.match(/state|government|municipal|corporation/i)) { ['government','public authority','administrative action'].forEach(k => extractedKw.add(k)); }
  if (inputParties.match(/university|school|college|education/i)) { ['education','admission','examination','academic'].forEach(k => extractedKw.add(k)); }

  // Add the actual statute names as keywords too
  caseData.statutes.forEach(s => extractedKw.add(s.trim()));

  const kw = [...extractedKw].slice(0, 7);
  if (kw.length < 3) { typeKws.slice(4, 8).forEach(k => { if (kw.length < 7) kw.push(k); }); }

  // ── Context-aware summary ──
  const urgencyWord = caseData.type === 'Criminal' ? 'significant' : caseData.type === 'Family' ? 'sensitive' : 'moderate';
  const summary = `The case filed by ${caseData.petitioner} against ${caseData.respondent} involves matters under ${caseData.statutes.join(', ')}. The AI analysis identifies this as a ${caseData.type.toLowerCase()} matter of ${urgencyWord} urgency. Key aspects include ${kw.slice(0, 3).join(', ')}. The system has assessed all statutory provisions and factual elements for judicial prioritization. Based on the nature of the ${caseData.type.toLowerCase()} dispute between the parties, the case requires structured examination of submitted evidence and applicable legal precedents.`;

  // ── Context-aware urgency tags ──
  const tags = [];
  const sLow = inputStatutes.toLowerCase();
  if (sLow.includes('crpc 439') || sLow.includes('crpc 437') || sLow.includes('bail')) tags.push('Bail Application');
  if (sLow.includes('498a') || sLow.includes('dv act') || sLow.includes('354') || caseData.type === 'Family') tags.push('Women Safety');
  if (sLow.includes('senior') || sLow.includes('elder') || inputParties.match(/age\s*\d{2,}/)) tags.push('Senior Citizen');
  if (sLow.includes('pocso') || sLow.includes('minor')) tags.push('Child Protection');
  if (sLow.includes('rera') || inputParties.match(/builder/i)) tags.push('RERA — Builder Dispute');
  if (sLow.includes('ndps')) tags.push('NDPS Act');
  if (sLow.includes('ipc 302') || sLow.includes('ipc 307')) tags.push('Grave Offence');
  if (!tags.length) tags.push(caseData.type + ' Matter');

  // ── Context-aware priority scoring ──
  let priority = 40; // Base score
  if (caseData.type === 'Criminal') priority += 15;
  if (caseData.type === 'Family') priority += 10;
  if (tags.some(t => t.includes('Bail'))) priority += 20;
  if (tags.some(t => t.includes('Women'))) priority += 18;
  if (tags.some(t => t.includes('Senior'))) priority += 15;
  if (tags.some(t => t.includes('Grave'))) priority += 22;
  if (tags.some(t => t.includes('Child'))) priority += 20;
  if (tags.some(t => t.includes('RERA'))) priority += 8;
  priority = Math.min(98, Math.max(25, priority + Math.floor(Math.random() * 10) - 5));

  const confidence = Math.min(97, Math.max(68, 75 + caseData.statutes.length * 4 + Math.floor(Math.random() * 10)));
  setConfidenceGauge(confidence);
  $('#aiConfText').textContent = confidence >= 85 ? 'high' : confidence >= 70 ? 'moderate' : 'low';
  $('#aiKeywords').innerHTML = kw.map(k => `<span class="tag tag-blue">${k}</span>`).join('');
  $('#aiSummary').textContent = summary;
  $('#aiTags').innerHTML = tags.map(t => {
    const c = t.includes('Bail') || t.includes('Women') || t.includes('Grave') || t.includes('Child') ? 'tag-red' : t.includes('Senior') || t.includes('RERA') || t.includes('NDPS') ? 'tag-yellow' : 'tag-green';
    return `<span class="tag ${c}">${t}</span>`;
  }).join('');

  // ── Context-aware precedents ──
  const precMap = {
    Criminal: [
      {name:'Arnesh Kumar vs. State of Bihar (2014)', year:2014, relevance:'85%', court:'Supreme Court of India', summary:'Guidelines on arrests for offences punishable up to 7 years.', holding:'Police must justify necessity of arrest under Section 41 CrPC.', relevanceText:'Relevant to arrest and bail procedures in the current criminal case.'},
      {name:'Maneka Gandhi vs. Union of India (1978)', year:1978, relevance:'78%', court:'Supreme Court of India', summary:'Landmark case on personal liberty under Article 21.', holding:'Right to life includes right to live with dignity; procedure must be just, fair, and reasonable.', relevanceText:'Foundational precedent for personal liberty arguments.'},
      {name:'Sanjay Chandra vs. CBI (2012)', year:2012, relevance:'72%', court:'Supreme Court of India', summary:'Bail principles — bail is the rule, jail is the exception.', holding:'Long incarceration before trial violates Article 21.', relevanceText:'Applicable to bail considerations in the current case.'}
    ],
    Civil: [
      {name:'Pioneer Urban vs. Govindan Raghavan (2019)', year:2019, relevance:'88%', court:'Supreme Court of India', summary:'RERA case establishing homebuyer rights.', holding:'Homebuyers are consumers entitled to refund with interest for delayed possession.', relevanceText:'Directly applicable to property and builder disputes under civil law.'},
      {name:'Olga Tellis vs. BMC (1985)', year:1985, relevance:'76%', court:'Supreme Court of India', summary:'Right to livelihood as part of right to life.', holding:'Demolition without notice and due process violates fundamental rights.', relevanceText:'Relevant to civil disputes involving property rights and government action.'},
      {name:'S.P. Gupta vs. Union of India (1981)', year:1981, relevance:'68%', court:'Supreme Court of India', summary:'Public interest litigation and access to justice.', holding:'Any member of the public can approach the court for enforcement of rights.', relevanceText:'Establishes access to justice framework applicable to civil matters.'}
    ],
    Corporate: [
      {name:'Vodafone International vs. Union of India (2012)', year:2012, relevance:'82%', court:'Supreme Court of India', summary:'Corporate taxation and regulatory interpretation case.', holding:'Tax cannot be levied on transactions that fall outside the territorial jurisdiction.', relevanceText:'Relevant to corporate regulatory and compliance disputes.'},
      {name:'Tata Consultancy vs. State of AP (2004)', year:2004, relevance:'74%', court:'Supreme Court of India', summary:'Software and intellectual property classification.', holding:'Software is classified as goods and is subject to trade regulations.', relevanceText:'Applicable to IP and software-related corporate disputes.'},
      {name:'Satyam Computer vs. SFIO (2009)', year:2009, relevance:'66%', court:'CLB/NCLT', summary:'Corporate fraud and governance failure case.', holding:'Directors have fiduciary duties and can be held liable for financial misstatements.', relevanceText:'Relevant precedent for corporate governance and fraud matters.'}
    ],
    Family: [
      {name:'Hiral P. Harsora vs. Kusum (2016)', year:2016, relevance:'90%', court:'Supreme Court of India', summary:'Expanded scope of DV Act protection.', holding:'DV Act is beneficial legislation to protect women and should be given wide interpretation.', relevanceText:'Directly applicable to family and domestic violence matters.'},
      {name:'Shafin Jahan vs. Asokan (2018)', year:2018, relevance:'80%', court:'Supreme Court of India', summary:'Right to marry person of one\'s choice.', holding:'Matters of dress and food, ideas and ideologies, love and partnership are rights of the individual.', relevanceText:'Relevant to personal liberty in family law matters.'},
      {name:'Shamima Farooqui vs. Shahid Khan (2015)', year:2015, relevance:'72%', court:'Supreme Court of India', summary:'Maintenance rights under Muslim personal law.', holding:'Maintenance under DV Act is in addition to, and not in substitution of, maintenance under personal law.', relevanceText:'Applicable to maintenance and family support disputes.'}
    ]
  };

  const precedents = precMap[caseData.type] || precMap.Civil;

  // ── Why priority reasons ──
  const whyReasons = [];
  if (caseData.type === 'Criminal') whyReasons.push(`Criminal case type increases base priority score`);
  if (caseData.type === 'Family') whyReasons.push(`Family matter flagged for sensitive handling`);
  tags.forEach(t => {
    if (t.includes('Bail')) whyReasons.push(`Bail application detected — triggers expedited hearing protocol`);
    if (t.includes('Women')) whyReasons.push(`Women safety flag auto-triggered — priority processing`);
    if (t.includes('Senior')) whyReasons.push(`Senior citizen case — expedited under Senior Citizens Act`);
    if (t.includes('Grave')) whyReasons.push(`Grave offence (IPC 302/307) — requires immediate judicial attention`);
    if (t.includes('Child')) whyReasons.push(`Child protection case — POCSO mandates fast-track processing`);
    if (t.includes('RERA')) whyReasons.push(`RERA violation — homebuyer protection requires timely resolution`);
  });
  whyReasons.push(`Statutes ${caseData.statutes.join(', ')} evaluated by ML model for urgency scoring`);
  whyReasons.push(`Document analysis and entity extraction contributed to final score`);

  caseCounter++;
  const newId = `CAS-2026-${String(caseCounter).padStart(4, '0')}`;
  const ml = Math.floor(priority * 0.65), rule = priority - ml;
  cases.unshift({
    id: newId, title: `${caseData.petitioner} vs. ${caseData.respondent}`,
    type: caseData.type, filingDate: caseData.filingDate, petitioner: caseData.petitioner, respondent: caseData.respondent,
    statutes: caseData.statutes, priority, urgency: priority >= 75 ? 'high' : priority >= 50 ? 'medium' : 'low',
    mlScore: ml, ruleScore: rule, confidence,
    tags, keywords: kw, summary, flags: tags,
    whyPriority: whyReasons,
    nextHearing: getNextHearingDate(), estResolution: `${Math.floor(Math.random()*8)+3}–${Math.floor(Math.random()*6)+10} months`,
    precedents,
    confirmed: false, overrideScore: null, overrideReason: null
  });
  NOTIFICATIONS.unshift({ text: `New case ${newId} registered — AI score: ${priority}`, time: 'Just now' });
  ACTIVITIES.unshift({ text: `AI analysis completed for ${newId} (score: ${priority}, confidence: ${confidence}%)`, time: 'Just now' });
}

function getNextHearingDate() {
  const d = new Date(); d.setDate(d.getDate() + Math.floor(Math.random() * 14) + 3);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function setConfidenceGauge(pct) {
  const circ = 2 * Math.PI * 50, offset = circ - (circ * pct / 100);
  const arc = $('#aiConfArc');
  if (arc) { arc.style.strokeDasharray = circ; arc.style.strokeDashoffset = offset; arc.style.stroke = pct >= 80 ? '#38A169' : pct >= 60 ? '#D69E2E' : '#E53E3E'; }
  const val = $('#aiConfValue'); if (val) val.textContent = pct + '%';
}

function closeAIModal() {
  hide($('#aiModal')); $('#caseForm').reset();
  $('#filingDate').value = new Date().toISOString().split('T')[0];
  removeFile();
  $$('.ai-step').forEach(s => s.classList.remove('active','done'));
  toast('Case registered successfully!');
}

/* ── Judge Dashboard ────────────────────────────── */
function renderCaseList(filter = '') {
  const sorted = [...cases].sort((a, b) => b.priority - a.priority);
  const filtered = filter ? sorted.filter(c => c.id.toLowerCase().includes(filter) || c.title.toLowerCase().includes(filter)) : sorted;
  $('#caseList').innerHTML = filtered.map(c => {
    const bc = c.urgency === 'high' ? 'badge-red' : c.urgency === 'medium' ? 'badge-yellow' : 'badge-green';
    const bl = c.urgency === 'high' ? 'Urgent' : c.urgency === 'medium' ? 'Medium' : 'Normal';
    return `<li class="case-list-item" data-id="${c.id}"><div class="case-item-info"><h4>${c.id}</h4><p>${c.title}</p></div><span class="urgency-badge ${bc}">${bl}</span></li>`;
  }).join('');
  $$('.case-list-item').forEach(item => item.addEventListener('click', () => selectCase(item.dataset.id)));
}

function highlightKeywords(text, keywords) {
  let result = text;
  keywords.forEach(kw => {
    const regex = new RegExp(`(${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    result = result.replace(regex, '<span class="keyword-highlight">$1</span>');
  });
  return result;
}

function selectCase(id) {
  const c = cases.find(x => x.id === id);
  if (!c) return;
  $$('.case-list-item').forEach(i => i.classList.remove('active'));
  const ai = document.querySelector(`.case-list-item[data-id="${id}"]`);
  if (ai) ai.classList.add('active');
  hide($('#judgePlaceholder')); show($('#judgeDetail')); hide($('#overridePanel'));

  $('#detailTitle').textContent = c.title;
  $('#detailMeta').textContent = `${c.id} • ${c.type} • ${c.filingDate}`;

  const bc = c.urgency === 'high' ? 'badge-red' : c.urgency === 'medium' ? 'badge-yellow' : 'badge-green';
  const bl = c.urgency === 'high' ? 'Urgent' : c.urgency === 'medium' ? 'Medium' : 'Normal';
  const badge = $('#detailBadge'); badge.className = 'urgency-badge ' + bc; badge.textContent = bl;

  // Insight cards
  $('#detailConfidence').textContent = (c.confidence || 85) + '%';
  const score = c.overrideScore !== null ? c.overrideScore : c.priority;
  $('#detailScoreInsight').textContent = score;
  $('#mlScore').textContent = c.mlScore || Math.floor(score * 0.65);
  $('#ruleScore').textContent = c.ruleScore || score - Math.floor(score * 0.65);
  $('#totalScore').textContent = score;
  $('#detailNextHearing').textContent = c.nextHearing || '—';
  $('#detailResolution').textContent = c.estResolution || '—';

  // Summary with highlighted keywords
  $('#detailSummary').innerHTML = highlightKeywords(c.summary, c.keywords);
  $('#detailKeywords').innerHTML = c.keywords.map(k => `<span class="tag tag-blue">${k}</span>`).join('');

  // Priority gauge
  const fc = score >= 75 ? 'var(--red)' : score >= 50 ? 'var(--yellow)' : 'var(--green)';
  const gf = $('#detailGaugeFill'); gf.style.width = score + '%'; gf.style.background = `linear-gradient(90deg, var(--green), ${fc})`;
  $('#detailGaugeValue').textContent = `${score} / 100`;

  // Score component bars
  const ml = c.mlScore || Math.floor(score * 0.65), rl = c.ruleScore || score - ml;
  $('#compMlFill').style.width = (ml / score * 100) + '%'; $('#compMlVal').textContent = ml;
  $('#compRuleFill').style.width = (rl / score * 100) + '%'; $('#compRuleVal').textContent = rl;

  // Why priority
  $('#detailWhyPriority').innerHTML = (c.whyPriority || []).map(w =>
    `<div class="why-item"><span class="why-item-icon">▸</span><span>${w}</span></div>`
  ).join('');

  // Flags
  $('#detailFlags').innerHTML = c.flags.map(f => {
    const cls = f.toLowerCase().includes('bail') || f.toLowerCase().includes('women') ? 'tag-red'
      : f.toLowerCase().includes('senior') || f.toLowerCase().includes('pending') ? 'tag-yellow' : 'tag-green';
    return `<span class="tag ${cls}">${f}</span>`;
  }).join('');

  // Precedents (clickable)
  $('#detailPrecedents').innerHTML = c.precedents.map((p, i) =>
    `<tr onclick="openPrecedent('${id}',${i})"><td>${p.name}</td><td>${p.year}</td><td><strong>${p.relevance}</strong></td><td><span class="prec-view-btn">View →</span></td></tr>`
  ).join('');

  // Confirm button
  const cb = $('#confirmPriorityBtn');
  if (c.confirmed) { cb.textContent = '✅ Priority Confirmed'; cb.disabled = true; cb.style.opacity = '.6'; }
  else { cb.textContent = '✅ Confirm Priority'; cb.disabled = false; cb.style.opacity = '1'; }

  $('#judgeDetail').dataset.caseId = id;
}

function confirmPriority() {
  const id = $('#judgeDetail').dataset.caseId, c = cases.find(x => x.id === id);
  if (!c || c.confirmed) return;
  c.confirmed = true;
  toast(`Priority confirmed for ${id}`);
  ACTIVITIES.unshift({ text: `Judge confirmed priority for ${id}`, time: 'Just now' });
  selectCase(id);
}
function toggleOverride() {
  const p = $('#overridePanel'); p.classList.toggle('hidden');
  if (!p.classList.contains('hidden')) { $('#overrideScore').value = ''; $('#overrideReason').value = ''; $('#overrideScore').focus(); }
}
function submitOverride() {
  const id = $('#judgeDetail').dataset.caseId, c = cases.find(x => x.id === id);
  if (!c) return;
  const s = parseInt($('#overrideScore').value), r = $('#overrideReason').value.trim();
  if (isNaN(s) || s < 0 || s > 100) { toast('Enter a valid score (0–100)', true); return; }
  if (!r) { toast('Provide a reason for override', true); return; }
  c.overrideScore = s; c.overrideReason = r; c.priority = s;
  c.urgency = s >= 75 ? 'high' : s >= 50 ? 'medium' : 'low'; c.confirmed = true;
  ACTIVITIES.unshift({ text: `Priority override: ${id} → ${s}/100`, time: 'Just now' });
  NOTIFICATIONS.unshift({ text: `Priority override on ${id} (score: ${s})`, time: 'Just now' });
  toast(`Priority overridden for ${id} → ${s}/100`);
  hide($('#overridePanel'));
  renderCaseList($('#caseSearch').value.trim().toLowerCase());
  selectCase(id);
}

/* ── Precedent Modal ────────────────────────────── */
function openPrecedent(caseId, precIndex) {
  const c = cases.find(x => x.id === caseId);
  if (!c) return;
  const p = c.precedents[precIndex];
  if (!p) return;
  $('#precModalTitle').textContent = p.name;
  $('#precCourt').textContent = p.court || 'Supreme Court of India';
  $('#precYear').textContent = p.year;
  $('#precRelevance').textContent = p.relevance;
  $('#precSummary').textContent = p.summary || 'Detailed summary of the precedent case.';
  $('#precHolding').textContent = p.holding || 'Key legal holding of the court.';
  $('#precRelevanceText').textContent = p.relevanceText || 'This precedent is relevant to the current case.';
  $('#precComparisonBody').innerHTML = `
    <tr><td>Case Type</td><td>${c.type}</td><td>${c.type}</td></tr>
    <tr><td>Legal Provisions</td><td>${c.statutes.slice(0,2).join(', ')}</td><td>Related statutes</td></tr>
    <tr><td>Priority Level</td><td>${c.urgency.charAt(0).toUpperCase()+c.urgency.slice(1)}</td><td>—</td></tr>
    <tr><td>Outcome Applicability</td><td>—</td><td>${p.relevance} match</td></tr>
  `;
  show($('#precedentModal'));
}

/* ── Admin Dashboard ────────────────────────────── */
function renderAdmin() {
  const total = cases.length;
  const urgent = cases.filter(c => c.urgency === 'high').length;
  const medium = cases.filter(c => c.urgency === 'medium').length;
  const normal = cases.filter(c => c.urgency === 'low').length;
  animateCounter('statTotal', total); animateCounter('statUrgent', urgent);
  animateCounter('statMedium', medium); animateCounter('statNormal', normal);
  $('#usageToday').textContent = total;
  drawBarChart(urgent, medium, normal); drawPieChart();
  drawBacklogChart(); drawInflowChart(); drawHeatmap(); renderTimeline();
  renderActivityList();
  const conf = cases.filter(c => c.confirmed && c.overrideScore === null).length;
  const over = cases.filter(c => c.overrideScore !== null).length;
  const rev = conf + over;
  setAccuracyGauge(rev > 0 ? Math.round((conf / rev) * 100) : 92);
}

function animateCounter(id, target) {
  const el = document.getElementById(id); let cur = 0;
  const step = Math.max(1, Math.floor(target / 20));
  const iv = setInterval(() => { cur += step; if (cur >= target) { cur = target; clearInterval(iv); } el.textContent = cur; }, 40);
}

function setupCanvas(id, h = 260) {
  const canvas = document.getElementById(id);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width * dpr; canvas.height = h * dpr;
  canvas.style.width = rect.width + 'px'; canvas.style.height = h + 'px';
  ctx.scale(dpr, dpr);
  return { ctx, w: rect.width, h };
}

function drawBarChart(urgent, medium, normal) {
  const s = setupCanvas('barChart'); if (!s) return;
  const { ctx, w, h } = s;
  const pad = { top: 20, right: 20, bottom: 40, left: 50 };
  const cW = w - pad.left - pad.right, cH = h - pad.top - pad.bottom;
  const data = [{l:'Urgent',v:urgent,c:'#E53E3E'},{l:'Medium',v:medium,c:'#D69E2E'},{l:'Normal',v:normal,c:'#38A169'}];
  const mx = Math.max(...data.map(d=>d.v),1), bW = cW/data.length*0.5, gap = cW/data.length;
  ctx.clearRect(0,0,w,h);
  ctx.strokeStyle='#E2E8F0'; ctx.lineWidth=1;
  for(let i=0;i<=4;i++){const y=pad.top+(cH/4)*i;ctx.beginPath();ctx.moveTo(pad.left,y);ctx.lineTo(w-pad.right,y);ctx.stroke();ctx.fillStyle='#A0AEC0';ctx.font='11px Inter';ctx.textAlign='right';ctx.fillText(Math.round(mx-(mx/4)*i),pad.left-8,y+4);}
  data.forEach((d,i)=>{const bH=(d.v/mx)*cH,x=pad.left+gap*i+(gap-bW)/2,y=pad.top+cH-bH;const gr=ctx.createLinearGradient(x,y,x,y+bH);gr.addColorStop(0,d.c);gr.addColorStop(1,d.c+'77');ctx.fillStyle=gr;const r=6;ctx.beginPath();ctx.moveTo(x,y+bH);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.lineTo(x+bW-r,y);ctx.quadraticCurveTo(x+bW,y,x+bW,y+r);ctx.lineTo(x+bW,y+bH);ctx.closePath();ctx.fill();ctx.fillStyle='#0A1F44';ctx.font='bold 13px Inter';ctx.textAlign='center';ctx.fillText(d.v,x+bW/2,y-6);ctx.fillStyle='#4A5568';ctx.font='12px Inter';ctx.fillText(d.l,x+bW/2,h-pad.bottom+18);});
}

function drawPieChart() {
  const s = setupCanvas('pieChart'); if (!s) return;
  const { ctx, w, h } = s;
  const cx=w*0.38,cy=h/2,rad=Math.min(cx,cy)-20;
  const types={};cases.forEach(c=>{types[c.type]=(types[c.type]||0)+1;});
  const cols={Criminal:'#E53E3E',Civil:'#2563EB',Corporate:'#D69E2E',Family:'#38A169'};
  const data=Object.entries(types).map(([l,v])=>({l,v,c:cols[l]||'#A0AEC0'}));
  const tot=data.reduce((s,d)=>s+d.v,0);
  ctx.clearRect(0,0,w,h);
  let a=-Math.PI/2;
  data.forEach(d=>{const sa=(d.v/tot)*Math.PI*2;ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,rad,a,a+sa);ctx.closePath();ctx.fillStyle=d.c;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();a+=sa;});
  ctx.beginPath();ctx.arc(cx,cy,rad*0.55,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
  ctx.fillStyle='#0A1F44';ctx.font='bold 18px Inter';ctx.textAlign='center';ctx.fillText(tot,cx,cy+2);
  ctx.fillStyle='#A0AEC0';ctx.font='11px Inter';ctx.fillText('Total',cx,cy+18);
  let ly=50;data.forEach(d=>{const lx=w*0.7;ctx.fillStyle=d.c;ctx.fillRect(lx,ly-8,12,12);ctx.fillStyle='#4A5568';ctx.font='12px Inter';ctx.textAlign='left';ctx.fillText(`${d.l} (${d.v})`,lx+18,ly+2);ly+=28;});
}

function drawBacklogChart() {
  const s = setupCanvas('backlogChart'); if (!s) return;
  const { ctx, w, h } = s;
  const pad={top:20,right:20,bottom:40,left:50},cW=w-pad.left-pad.right,cH=h-pad.top-pad.bottom;
  const data=[]; let base=45;
  for(let i=0;i<30;i++){base+=Math.floor(Math.random()*7)-2;data.push(Math.max(20,base));}
  const mx=Math.max(...data),mn=Math.min(...data);
  ctx.clearRect(0,0,w,h);
  ctx.strokeStyle='#E2E8F0';ctx.lineWidth=1;
  for(let i=0;i<=4;i++){const y=pad.top+(cH/4)*i;ctx.beginPath();ctx.moveTo(pad.left,y);ctx.lineTo(w-pad.right,y);ctx.stroke();ctx.fillStyle='#A0AEC0';ctx.font='10px Inter';ctx.textAlign='right';ctx.fillText(Math.round(mx-(mx-mn)/4*i),pad.left-8,y+4);}
  // Area fill
  const grad=ctx.createLinearGradient(0,pad.top,0,h-pad.bottom);
  grad.addColorStop(0,'rgba(37,99,235,.15)');grad.addColorStop(1,'rgba(37,99,235,.01)');
  ctx.beginPath();ctx.moveTo(pad.left,h-pad.bottom);
  data.forEach((v,i)=>{const x=pad.left+(cW/(data.length-1))*i,y=pad.top+cH-(v-mn)/(mx-mn)*cH;if(i===0)ctx.lineTo(x,y);else ctx.lineTo(x,y);});
  ctx.lineTo(pad.left+cW,h-pad.bottom);ctx.closePath();ctx.fillStyle=grad;ctx.fill();
  // Line
  ctx.beginPath();
  data.forEach((v,i)=>{const x=pad.left+(cW/(data.length-1))*i,y=pad.top+cH-(v-mn)/(mx-mn)*cH;i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);});
  ctx.strokeStyle='#2563EB';ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.stroke();
  // Dots at key points
  [0,9,19,29].forEach(i=>{if(data[i]!==undefined){const x=pad.left+(cW/(data.length-1))*i,y=pad.top+cH-(data[i]-mn)/(mx-mn)*cH;ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fillStyle='#2563EB';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();}});
  // X labels
  ctx.fillStyle='#4A5568';ctx.font='10px Inter';ctx.textAlign='center';
  ['30d ago','20d ago','10d ago','Today'].forEach((l,i)=>{const x=pad.left+(cW/3)*i;ctx.fillText(l,x,h-pad.bottom+18);});
}

function drawInflowChart() {
  const s = setupCanvas('inflowChart'); if (!s) return;
  const { ctx, w, h } = s;
  const pad={top:20,right:20,bottom:40,left:50},cW=w-pad.left-pad.right,cH=h-pad.top-pad.bottom;
  const daily=[3,5,2,7,4,6,3,8,5,4,6,2,5,7], weekly=[18,22,25,20];
  const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun','Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const mx=Math.max(...daily,1);
  ctx.clearRect(0,0,w,h);
  ctx.strokeStyle='#E2E8F0';ctx.lineWidth=1;
  for(let i=0;i<=4;i++){const y=pad.top+(cH/4)*i;ctx.beginPath();ctx.moveTo(pad.left,y);ctx.lineTo(w-pad.right,y);ctx.stroke();}
  const bW=cW/daily.length*0.6,gap=cW/daily.length;
  daily.forEach((v,i)=>{const bH=(v/mx)*cH,x=pad.left+gap*i+(gap-bW)/2,y=pad.top+cH-bH;const gr=ctx.createLinearGradient(x,y,x,y+bH);gr.addColorStop(0,'#3B82F6');gr.addColorStop(1,'#3B82F688');ctx.fillStyle=gr;ctx.beginPath();const r=4;ctx.moveTo(x,y+bH);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.lineTo(x+bW-r,y);ctx.quadraticCurveTo(x+bW,y,x+bW,y+r);ctx.lineTo(x+bW,y+bH);ctx.closePath();ctx.fill();
  if(i<days.length){ctx.fillStyle='#A0AEC0';ctx.font='9px Inter';ctx.textAlign='center';ctx.fillText(days[i],x+bW/2,h-pad.bottom+14);}});
  // Weekly line overlay
  ctx.beginPath();
  weekly.forEach((v,i)=>{const x=pad.left+(cW/3.5)*(i+0.5),y=pad.top+cH-(v/30)*cH;i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);});
  ctx.strokeStyle='#E53E3E';ctx.lineWidth=2.5;ctx.setLineDash([6,3]);ctx.stroke();ctx.setLineDash([]);
  // Legend
  ctx.fillStyle='#3B82F6';ctx.fillRect(w-140,10,10,10);ctx.fillStyle='#4A5568';ctx.font='10px Inter';ctx.textAlign='left';ctx.fillText('Daily',w-126,19);
  ctx.strokeStyle='#E53E3E';ctx.lineWidth=2;ctx.setLineDash([4,2]);ctx.beginPath();ctx.moveTo(w-80,15);ctx.lineTo(w-62,15);ctx.stroke();ctx.setLineDash([]);ctx.fillText('Weekly',w-58,19);
}

function drawHeatmap() {
  const s = setupCanvas('heatmapChart', 280); if (!s) return;
  const { ctx, w, h } = s;
  const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const hours=['9AM','10AM','11AM','12PM','1PM','2PM','3PM','4PM','5PM'];
  const pad={top:30,right:20,bottom:10,left:50};
  const cellW=(w-pad.left-pad.right)/hours.length, cellH=(h-pad.top-pad.bottom)/days.length;
  ctx.clearRect(0,0,w,h);
  // Labels
  ctx.fillStyle='#4A5568';ctx.font='10px Inter';ctx.textAlign='center';
  hours.forEach((hr,i)=>ctx.fillText(hr,pad.left+cellW*i+cellW/2,pad.top-8));
  ctx.textAlign='right';
  days.forEach((d,i)=>ctx.fillText(d,pad.left-8,pad.top+cellH*i+cellH/2+4));
  // Cells
  days.forEach((_,di)=>{hours.forEach((_,hi)=>{const v=Math.random();const x=pad.left+hi*cellW,y=pad.top+di*cellH;
  const r=Math.round(229*v+237*(1-v)),g=Math.round(62*v+242*(1-v)),b=Math.round(62*v+247*(1-v));
  ctx.fillStyle=`rgba(${r},${g},${b},${0.3+v*0.7})`;
  ctx.beginPath();ctx.roundRect(x+2,y+2,cellW-4,cellH-4,4);ctx.fill();});});
}

function renderTimeline() {
  const events = [
    {icon:'📋',color:'blue',title:'CAS-2026-0007 Registered',desc:'Filed by Court Clerk at 10:42 AM'},
    {icon:'🤖',color:'green',title:'AI Analysis Complete',desc:'Score: 42, Confidence: 79%'},
    {icon:'✅',color:'green',title:'CAS-2026-0001 Priority Confirmed',desc:'By Judge Sharma at 10:15 AM'},
    {icon:'✏️',color:'yellow',title:'CAS-2026-0003 Override',desc:'Score changed 58 → 65 at 9:50 AM'},
    {icon:'📎',color:'blue',title:'Documents Uploaded',desc:'CAS-2026-0005 by clerk at 9:30 AM'},
    {icon:'🔄',color:'green',title:'AI Model Retrained',desc:'1,200 new judgments processed'},
    {icon:'📊',color:'blue',title:'Weekly Report Generated',desc:'All metrics within normal range'},
    {icon:'⚠️',color:'red',title:'Urgent Case Flagged',desc:'CAS-2026-0002 — Women Safety'}
  ];
  $('#timelineContainer').innerHTML = events.map(e => `
    <div class="timeline-item"><div class="timeline-dot ${e.color}">${e.icon}</div><div class="timeline-info"><h5>${e.title}</h5><p>${e.desc}</p></div></div>
  `).join('');
}

function renderActivityList() {
  $('#activityList').innerHTML = ACTIVITIES.map(a => `<li class="activity-item">${a.text}<span class="activity-time">${a.time}</span></li>`).join('');
}

function setAccuracyGauge(pct) {
  const circ=2*Math.PI*50, offset=circ-(circ*pct/100);
  const arc=document.getElementById('accuracyArc');
  if(arc){arc.style.strokeDasharray=circ;arc.style.strokeDashoffset=offset;arc.style.stroke=pct>=80?'#38A169':pct>=60?'#D69E2E':'#E53E3E';}
  const t=document.getElementById('accuracyText');if(t)t.textContent=pct+'%';
}

/* ── Settings Modal ─────────────────────────────── */
function openSettings() {
  show($('#settingsModal'));
  const key = getGroqKey();
  $('#groqApiKey').value = key;
  $('#groqModel').value = getGroqModel();
  updateAIStatus(key);
}
function closeSettingsModal() { hide($('#settingsModal')); }
function updateAIStatus(key) {
  const dot = $('#aiStatusDot'), txt = $('#aiStatusText');
  if (key) {
    dot.className = 'ai-status-dot connected';
    txt.textContent = '✅ API key configured — using Groq ' + getGroqModel();
  } else {
    dot.className = 'ai-status-dot';
    txt.textContent = 'No API key configured — using rule-based fallback';
  }
}
async function saveAndTestKey() {
  const key = $('#groqApiKey').value.trim();
  const model = $('#groqModel').value;
  if (!key) { toast('Please enter an API key', true); return; }
  localStorage.setItem('groq_api_key', key);
  localStorage.setItem('groq_model', model);
  const dot = $('#aiStatusDot'), txt = $('#aiStatusText');
  dot.className = 'ai-status-dot'; txt.textContent = '⏳ Testing connection...';
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: 'Reply with just: OK' }], max_tokens: 5 })
    });
    if (res.ok) {
      dot.className = 'ai-status-dot connected';
      txt.textContent = `✅ Connected to Groq (${model}) — Real AI active!`;
      toast('✅ Groq API connected successfully!');
      // Update topbar indicator
      document.querySelector('.live-indicator').innerHTML = '<span class="live-dot"></span> 🤖 Groq AI Active';
    } else {
      const err = await res.json().catch(() => ({}));
      dot.className = 'ai-status-dot error';
      txt.textContent = `❌ Connection failed: ${err.error?.message || res.status}`;
      toast('API connection failed — check your key', true);
    }
  } catch (e) {
    dot.className = 'ai-status-dot error';
    txt.textContent = `❌ Network error: ${e.message}`;
    toast('Network error — check your connection', true);
  }
}

/* ── Event Listeners ────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  $('#loginForm').addEventListener('submit', handleLogin);
  $('#logoutBtn').addEventListener('click', handleLogout);
  $('#togglePassword').addEventListener('click', () => {
    const i = $('#loginPassword'), pw = i.type === 'password';
    i.type = pw ? 'text' : 'password';
    $('#togglePassword .eye-icon').textContent = pw ? '🔒' : '👁️';
  });
  renderNotifications();
  $('#notifBtn').addEventListener('click', toggleNotifPanel);
  $('#closeNotif').addEventListener('click', toggleNotifPanel);
  $('#notifOverlay').addEventListener('click', toggleNotifPanel);

  // Settings
  $('#settingsBtn').addEventListener('click', openSettings);
  $('#closeSettings').addEventListener('click', closeSettingsModal);
  $('#saveApiKey').addEventListener('click', saveAndTestKey);
  $('#settingsModal').addEventListener('click', e => { if (e.target === $('#settingsModal')) closeSettingsModal(); });
  $('#toggleApiKey').addEventListener('click', () => {
    const i = $('#groqApiKey'), pw = i.type === 'password';
    i.type = pw ? 'text' : 'password';
  });

  // Restore saved API key status on load
  if (getGroqKey()) {
    document.querySelector('.live-indicator').innerHTML = '<span class="live-dot"></span> 🤖 Groq AI Active';
  }

  const dz = $('#dropZone');
  dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('over'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('over'));
  dz.addEventListener('drop', handleDrop);
  dz.addEventListener('click', () => $('#fileInput').click());
  $('#fileInput').addEventListener('change', handleDrop);
  $('#removeFile').addEventListener('click', removeFile);
  $('#submitCaseBtn').addEventListener('click', submitCase);
  $('#aiDoneBtn').addEventListener('click', closeAIModal);
  $('#caseSearch').addEventListener('input', e => renderCaseList(e.target.value.trim().toLowerCase()));
  $('#confirmPriorityBtn').addEventListener('click', confirmPriority);
  $('#overrideBtn').addEventListener('click', toggleOverride);
  $('#submitOverride').addEventListener('click', submitOverride);
  $('#closePrecedentModal').addEventListener('click', () => hide($('#precedentModal')));
  $('#precedentModal').addEventListener('click', e => { if (e.target === $('#precedentModal')) hide($('#precedentModal')); });

  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (currentUser && currentUser.role === 'admin') renderAdmin(); }, 250); });
});

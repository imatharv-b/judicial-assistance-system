/* AI-Powered Legal Case Prioritization — Mock Data */

const MOCK_CASES = [
  {
    id:'CAS-2026-0001', title:'State vs. Ramesh Kumar',
    type:'Criminal', filingDate:'2026-04-01', petitioner:'State of Maharashtra', respondent:'Ramesh Kumar',
    statutes:['IPC 302','IPC 120B','CrPC 439'], priority:92, urgency:'high',
    mlScore:68, ruleScore:24, confidence:94,
    tags:['Bail Application','Flight Risk'],
    keywords:['murder','conspiracy','bail','absconding','weapon'],
    summary:'The accused Ramesh Kumar is charged under IPC Section 302 (murder) and 120B (criminal conspiracy) in connection with the death of a business partner. A bail application has been filed under CrPC 439. Prosecution argues flight risk due to multiple passport stamps and prior abscondment history. The case involves forensic evidence including DNA match and CCTV footage.',
    flags:['Bail Application — Immediate Hearing Required','Prior Abscondment Record','Flight Risk Detected'],
    whyPriority:['Bail application under CrPC 439 triggers automatic high-priority classification','Flight risk detected from passport records and prior abscondment history','Murder charge (IPC 302) classified as grave offence requiring immediate hearing','Multiple co-accused increases case complexity score'],
    nextHearing:'28 Apr 2026', estResolution:'3–5 months',
    precedents:[
      {name:'Sanjay Chandra vs. CBI (2012)',year:2012,relevance:'94%',court:'Supreme Court of India',summary:'The Supreme Court granted bail emphasizing that bail is the rule and jail the exception. The court held that the gravity of the offence alone cannot be the basis for denying bail.',holding:'Bail should not be denied merely on the nature of accusation. Personal liberty under Article 21 must be given due weight.',relevanceText:'Directly applicable as the current case also involves a bail application for a serious offence. The precedent establishes the framework for balancing severity of charges against personal liberty.'},
      {name:'Arnesh Kumar vs. State of Bihar (2014)',year:2014,relevance:'88%',court:'Supreme Court of India',summary:'The court laid down guidelines to prevent unnecessary arrests in cases punishable up to 7 years, emphasizing the magistrate\'s duty to critically examine necessity of arrest.',holding:'Police must satisfy themselves about necessity of arrest under Section 41 CrPC. Non-compliance makes arrest unlawful.',relevanceText:'Relevant to the procedural aspects of arrest in the current case. Helps establish whether proper arrest protocol was followed.'},
      {name:'Siddharam vs. State of Maharashtra (2011)',year:2011,relevance:'82%',court:'Supreme Court of India',summary:'Landmark case establishing parameters for anticipatory bail under Section 438 CrPC.',holding:'Anticipatory bail should be granted when the court is satisfied that the applicant has reason to believe they may be arrested on false or trumped-up charges.',relevanceText:'Provides guidance on bail parameters applicable to the current case, especially regarding anticipatory bail considerations.'}
    ],
    confirmed:false, overrideScore:null, overrideReason:null
  },
  {
    id:'CAS-2026-0002', title:'Smt. Kavita Devi vs. Suresh Yadav',
    type:'Family', filingDate:'2026-03-28', petitioner:'Kavita Devi', respondent:'Suresh Yadav',
    statutes:['DV Act 2005','IPC 498A','HMA 1955'], priority:85, urgency:'high',
    mlScore:55, ruleScore:30, confidence:91,
    tags:['Women Safety','Domestic Violence'],
    keywords:['domestic violence','protection order','dowry','harassment','maintenance'],
    summary:'Petitioner Kavita Devi has filed for a protection order under the Domestic Violence Act 2005 against her husband Suresh Yadav. Allegations include physical assault, dowry demand of ₹10 lakhs, and emotional harassment. Medical reports documenting injuries have been submitted. The petitioner is currently residing in a shelter home with two minor children.',
    flags:['Women Safety — Priority Processing','Minor Children Involved','Shelter Home Resident'],
    whyPriority:['Women Safety flag auto-triggered under DV Act 2005','Medical evidence of physical injuries increases severity','Minor children involved — triggers child welfare priority','Petitioner in shelter home indicates immediate risk'],
    nextHearing:'25 Apr 2026', estResolution:'2–4 months',
    precedents:[
      {name:'Hiral P. Harsora vs. Kusum (2016)',year:2016,relevance:'91%',court:'Supreme Court of India',summary:'The court struck down the words "adult male" from Section 2(q) of the DV Act, allowing complaints against women respondents as well.',holding:'The DV Act is a beneficial legislation meant to protect women and should be given a wide interpretation.',relevanceText:'Establishes broad scope of the DV Act applicable to the current case, ensuring comprehensive protection.'},
      {name:'S.R. Batra vs. Taruna Batra (2007)',year:2007,relevance:'85%',court:'Supreme Court of India',summary:'Case regarding right to residence under DV Act.',holding:'A wife can claim right to residence only in a shared household as defined under DV Act, not in the property of in-laws.',relevanceText:'Relevant to residence and protection order aspects of the current case.'},
      {name:'D. Velusamy vs. D. Patchaiammal (2010)',year:2010,relevance:'79%',court:'Supreme Court of India',summary:'The court defined "relationship in the nature of marriage" under the DV Act.',holding:'For a relationship to qualify under DV Act, it must have the semblance of marriage with shared household, social recognition, and financial arrangements.',relevanceText:'Helps establish the legal framework for domestic relationship protection.'}
    ],
    confirmed:false, overrideScore:null, overrideReason:null
  },
  {
    id:'CAS-2026-0003', title:'M/s TechCorp India vs. DataSoft Ltd.',
    type:'Corporate', filingDate:'2026-03-15', petitioner:'TechCorp India Pvt Ltd', respondent:'DataSoft Ltd',
    statutes:['Companies Act 2013','IT Act 2000','Indian Contract Act'], priority:58, urgency:'medium',
    mlScore:38, ruleScore:20, confidence:82,
    tags:['Corporate Dispute','IP Infringement'],
    keywords:['intellectual property','software','breach of contract','trade secrets','injunction'],
    summary:'TechCorp India has filed a suit alleging that DataSoft Ltd has infringed upon proprietary software patents and misappropriated trade secrets through a former employee. The plaintiff seeks a permanent injunction and damages of ₹5 crore. Interim relief application for restraining use of contested software is pending.',
    flags:['Interim Relief Application Pending','High Commercial Value (>₹1Cr)'],
    whyPriority:['Interim relief application requires expedited hearing','High commercial value case (₹5 crore claim)','IP infringement allegations require timely restraining order'],
    nextHearing:'05 May 2026', estResolution:'8–14 months',
    precedents:[
      {name:'Yahoo Inc vs. Akash Arora (1999)',year:1999,relevance:'76%',court:'Delhi High Court',summary:'Landmark case on domain name disputes and passing off in the context of internet commerce.',holding:'Domain names serve the same function as trademarks and are entitled to equal protection.',relevanceText:'Relevant to IP protection aspects of the current software dispute.'},
      {name:'Anil Gupta vs. Kunal Das (2002)',year:2002,relevance:'72%',court:'Supreme Court of India',summary:'Trade secret protection case involving former employees.',holding:'Trade secrets and confidential information are protected even in the absence of specific contractual provisions.',relevanceText:'Directly relevant as the current case involves trade secret misappropriation through a former employee.'},
      {name:'Tech Plus Media vs. Jyoti (2014)',year:2014,relevance:'68%',court:'Delhi High Court',summary:'Software copyright infringement case.',holding:'Software code is protected under copyright law as a literary work.',relevanceText:'Supports the copyright protection claims for the software in dispute.'}
    ],
    confirmed:false, overrideScore:null, overrideReason:null
  },
  {
    id:'CAS-2026-0004', title:'Shri Mohan Lal (Age 74) vs. Priya Builders',
    type:'Civil', filingDate:'2026-03-20', petitioner:'Mohan Lal', respondent:'Priya Builders Pvt Ltd',
    statutes:['RERA 2016','Senior Citizens Act 2007','CPC'], priority:78, urgency:'high',
    mlScore:48, ruleScore:30, confidence:89,
    tags:['Senior Citizen','Property Dispute'],
    keywords:['senior citizen','property fraud','builder delay','RERA','compensation'],
    summary:'The 74-year-old petitioner Mohan Lal has filed a complaint against Priya Builders for non-delivery of a residential flat booked in 2020 under RERA. The builder has delayed possession by 4 years. The petitioner, a retired government servant, has invested his retirement savings and is currently living in rented accommodation. Application under Senior Citizens Act for expedited hearing.',
    flags:['Senior Citizen — Expedited Processing','RERA Violation','Retirement Savings at Risk'],
    whyPriority:['Senior Citizen (Age 74) — auto-triggered expedited processing','RERA violation with 4-year delay exceeds threshold','Retirement savings at risk — financial vulnerability factor','Senior Citizens Act 2007 mandates priority hearing'],
    nextHearing:'30 Apr 2026', estResolution:'4–6 months',
    precedents:[
      {name:'Pioneer Urban vs. Govindan Raghavan (2019)',year:2019,relevance:'90%',court:'Supreme Court of India',summary:'Landmark RERA case establishing homebuyer rights against delayed projects.',holding:'Homebuyers are consumers entitled to refund with interest for delayed possession under RERA.',relevanceText:'Directly applicable — establishes framework for compensation in builder delay cases under RERA.'},
      {name:'Ireo Grace vs. Abhishek Khanna (2021)',year:2021,relevance:'84%',court:'Supreme Court of India',summary:'Builder delay case with focus on compensation calculation.',holding:'Builders must pay interest at prescribed rates for each month of delay beyond the committed date.',relevanceText:'Provides precedent for calculating compensation in the current builder delay case.'},
      {name:'Wg.Cdr. Arifur Rahman vs. DLF (2020)',year:2020,relevance:'78%',court:'NCDRC',summary:'Senior citizen homebuyer case against major developer.',holding:'Enhanced compensation awarded considering the advanced age and limited life expectancy of the buyer.',relevanceText:'Highly relevant as the current petitioner is also a senior citizen seeking relief for builder delay.'}
    ],
    confirmed:false, overrideScore:null, overrideReason:null
  },
  {
    id:'CAS-2026-0005', title:'State vs. Unknown (FIR 1482/2026)',
    type:'Criminal', filingDate:'2026-04-10', petitioner:'State', respondent:'Unknown',
    statutes:['IPC 379','IPC 411','CrPC 82'], priority:35, urgency:'low',
    mlScore:25, ruleScore:10, confidence:76,
    tags:['Theft','Investigation Ongoing'],
    keywords:['theft','stolen property','investigation','CCTV','recovery'],
    summary:'An FIR has been lodged regarding theft of electronic goods worth ₹2.5 lakhs from a warehouse in the industrial area. Investigation is ongoing with CCTV footage being analyzed. No arrest has been made yet. The police have filed a progress report and requested extension of investigation timeline.',
    flags:['Investigation Ongoing — No Arrest'],
    whyPriority:['No arrest made — investigation still in progress','Relatively low monetary value (₹2.5L)','No aggravating factors detected','Standard IPC sections with no urgency triggers'],
    nextHearing:'15 May 2026', estResolution:'6–10 months',
    precedents:[
      {name:'K.N. Mehra vs. State (1957)',year:1957,relevance:'65%',court:'Supreme Court of India',summary:'Classic theft case defining "dishonest intention" under IPC 378.',holding:'Mere temporary use does not constitute theft unless there is dishonest intention to permanently deprive.',relevanceText:'Foundational precedent for establishing elements of theft in the current investigation.'},
      {name:'Pyare Lal vs. State (1963)',year:1963,relevance:'60%',court:'Supreme Court of India',summary:'Case regarding distinction between theft and criminal misappropriation.',holding:'The key distinction lies in how the property came into the possession of the accused.',relevanceText:'May be relevant once the accused is identified and the mode of theft is established.'},
      {name:'Trimbak vs. State of MP (1954)',year:1954,relevance:'55%',court:'Supreme Court of India',summary:'Theft case involving stolen property recovery.',holding:'Recovery of stolen property from possession of accused raises presumption under Section 114 of Evidence Act.',relevanceText:'Relevant for evidentiary aspects once stolen goods are recovered.'}
    ],
    confirmed:false, overrideScore:null, overrideReason:null
  },
  {
    id:'CAS-2026-0006', title:'Arun Mehta vs. Municipal Corporation',
    type:'Civil', filingDate:'2026-04-05', petitioner:'Arun Mehta', respondent:'Municipal Corporation of Delhi',
    statutes:['CPC','RTI Act 2005','Delhi Municipal Act'], priority:42, urgency:'medium',
    mlScore:30, ruleScore:12, confidence:79,
    tags:['Public Interest','Municipal'],
    keywords:['encroachment','public land','demolition','RTI','municipal'],
    summary:'Petitioner Arun Mehta has filed a civil suit challenging the proposed demolition of his property by the Municipal Corporation, claiming the demolition notice was issued without proper procedure. The petitioner has also filed an RTI request seeking details of the encroachment survey. Stay application is pending.',
    flags:['Stay Application Pending'],
    whyPriority:['Stay application pending — requires timely hearing','RTI request indicates procedural irregularities','Municipal demolition cases have moderate urgency'],
    nextHearing:'08 May 2026', estResolution:'6–12 months',
    precedents:[
      {name:'Olga Tellis vs. BMC (1985)',year:1985,relevance:'74%',court:'Supreme Court of India',summary:'Landmark case on right to livelihood and demolition of pavement dwellings.',holding:'Right to livelihood is part of Right to Life under Article 21. Demolition without notice and hearing violates fundamental rights.',relevanceText:'Core precedent for challenging demolition without due process, directly applicable.'},
      {name:'MC Mehta vs. Union of India (2006)',year:2006,relevance:'68%',court:'Supreme Court of India',summary:'Environmental and public interest case involving demolition of unauthorized constructions.',holding:'Courts must balance public interest with individual rights in demolition matters.',relevanceText:'Provides framework for balancing competing interests in the current case.'},
      {name:'Almitra Patel vs. Union of India (2000)',year:2000,relevance:'62%',court:'Supreme Court of India',summary:'Municipal governance and waste management case.',holding:'Municipal corporations have both the power and duty to remove encroachments but must follow due process.',relevanceText:'Establishes procedural requirements that the Municipal Corporation must follow.'}
    ],
    confirmed:false, overrideScore:null, overrideReason:null
  },
  {
    id:'CAS-2026-0007', title:'Ravi Shankar vs. State of UP',
    type:'Criminal', filingDate:'2026-04-12', petitioner:'Ravi Shankar', respondent:'State of UP',
    statutes:['NDPS Act','IPC 420','CrPC 437'], priority:28, urgency:'low',
    mlScore:18, ruleScore:10, confidence:72,
    tags:['NDPS','Bail Pending'],
    keywords:['narcotics','possession','bail','commercial quantity','investigation'],
    summary:'The accused Ravi Shankar was apprehended with 500 grams of contraband substance. The prosecution has charged him under the NDPS Act for possession of commercial quantity. Trial court bail application rejected, currently seeking High Court bail under CrPC 437. Forensic lab report is awaited.',
    flags:['NDPS Act — Commercial Quantity','Bail Previously Rejected'],
    whyPriority:['NDPS Act restricts bail for commercial quantity — limits urgency override','Bail already rejected by trial court — currently in appeal','Forensic report pending — delays substantive hearing','No aggravating flight risk or vulnerability factors'],
    nextHearing:'12 May 2026', estResolution:'10–18 months',
    precedents:[
      {name:'Union of India vs. Ram Samujh (1999)',year:1999,relevance:'70%',court:'Supreme Court of India',summary:'NDPS case regarding bail provisions under Section 37.',holding:'Section 37 of NDPS Act imposes twin conditions for bail — reasonable grounds that accused is not guilty and not likely to commit offence.',relevanceText:'Directly applicable for bail consideration under NDPS Act in the current case.'},
      {name:'Tofan Singh vs. State of TN (2020)',year:2020,relevance:'66%',court:'Supreme Court of India',summary:'Landmark NDPS case on admissibility of confessional statements.',holding:'Statements recorded by officers under NDPS Act are not admissible as confessions under Section 25 of Evidence Act.',relevanceText:'Could impact evidentiary aspects of the prosecution case.'},
      {name:'Mohanlal vs. State of Rajasthan (2015)',year:2015,relevance:'61%',court:'Supreme Court of India',summary:'NDPS case regarding mandatory compliance with search and seizure procedures.',holding:'Non-compliance with Section 42 and 50 of NDPS Act vitiates the trial and entitles accused to acquittal.',relevanceText:'Relevant for examining whether proper search and seizure procedures were followed.'}
    ],
    confirmed:false, overrideScore:null, overrideReason:null
  }
];

const NOTIFICATIONS = [
  {text:'New case CAS-2026-0007 registered by Court Clerk', time:'2 min ago'},
  {text:'AI analysis completed for CAS-2026-0006', time:'18 min ago'},
  {text:'Judge confirmed priority for CAS-2026-0001', time:'1 hour ago'},
  {text:'System update: AI model v2.4.1 deployed', time:'3 hours ago'},
  {text:'Priority override applied to CAS-2026-0003', time:'Yesterday'},
  {text:'AI accuracy report generated — 92% match rate', time:'Yesterday'},
  {text:'Weekly case backlog report available', time:'2 days ago'}
];

const ACTIVITIES = [
  {text:'Court Clerk registered new case CAS-2026-0007', time:'10:42 AM'},
  {text:'AI analysis completed for case CAS-2026-0006 (score: 42)', time:'10:38 AM'},
  {text:'Judge Sharma confirmed priority for CAS-2026-0001', time:'10:15 AM'},
  {text:'Priority override: CAS-2026-0003 changed from 58 → 65', time:'9:50 AM'},
  {text:'Court Clerk uploaded documents for CAS-2026-0005', time:'9:30 AM'},
  {text:'System backup completed successfully', time:'9:00 AM'},
  {text:'AI model retrained with 1,200 new judgments', time:'8:00 AM'},
  {text:'Judge Patel reviewed 5 cases', time:'Yesterday'},
  {text:'Batch processing: 12 cases analyzed overnight', time:'Yesterday'},
  {text:'Database optimization completed — 15% faster queries', time:'2 days ago'}
];

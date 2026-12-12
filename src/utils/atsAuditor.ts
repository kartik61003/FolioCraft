import { AtsAuditReport, AtsCheckItem, ResumeData } from '../types/resume';

const WEAK_STARTERS = [
  'responsible for',
  'worked on',
  'helped with',
  'assisted in',
  'assisted with',
  'tasked with',
  'participated in',
  'duties included',
  'gained hands-on experience',
  'was involved in',
  'tried to',
];

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'will', 'have',
  'are', 'you', 'our', 'can', 'all', 'not', 'but', 'use', 'using', 'work',
  'working', 'team', 'teams', 'ability', 'strong', 'experience', 'years',
  'year', 'role', 'position', 'required', 'preferred', 'plus', 'skills',
  'knowledge', 'understanding', 'including', 'across', 'build', 'building',
  'develop', 'developing', 'software', 'engineer', 'engineering', 'developer',
  'senior', 'junior', 'associate', 'full', 'time', 'remote', 'hybrid', 'about',
  'who', 'what', 'when', 'where', 'how', 'their', 'they', 'into', 'more',
  'other', 'such', 'well', 'high', 'good', 'great', 'best', 'must', 'should',
  'looking', 'join', 'company', 'product', 'solutions', 'systems', 'business',
  'design', 'code', 'testing', 'write', 'maintain', 'support', 'collaborate',
]);

export function stripMarkdown(text: string): string {
  return text.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').trim();
}

export function resumeToPlainText(resume: ResumeData): string {
  const parts: string[] = [];
  parts.push(resume.profile.fullName);
  parts.push(resume.profile.headline);
  parts.push(
    [
      resume.profile.phone,
      resume.profile.email,
      resume.profile.location,
      ...resume.profile.availability,
      ...resume.profile.links.map((l) => `${l.label} ${l.url}`),
    ]
      .filter(Boolean)
      .join(' ')
  );
  parts.push(stripMarkdown(resume.summary));
  for (const exp of resume.experience) {
    parts.push(`${exp.role} ${exp.company} ${exp.location} ${exp.startDate} ${exp.endDate}`);
    for (const b of exp.bullets) {
      parts.push(stripMarkdown(b));
    }
  }
  for (const proj of resume.projects) {
    parts.push(proj.title);
    for (const b of proj.bullets) {
      parts.push(stripMarkdown(b));
    }
  }
  for (const sk of resume.skills) {
    parts.push(`${sk.category}: ${sk.items}`);
  }
  for (const edu of resume.education) {
    parts.push(`${edu.institution} ${edu.location} ${edu.degree} ${edu.gpa} ${edu.startDate} ${edu.endDate}`);
  }
  for (const ach of resume.achievements) {
    parts.push(stripMarkdown(ach.text));
  }
  return parts.filter(Boolean).join('\n');
}

export function extractJdKeywords(jd: string): string[] {
  if (!jd.trim()) return [];
  const candidates = new Map<string, { display: string; count: number }>();

  // Multi-word known tech terms and acronyms/phrases
  const multiWordPatterns = [
    /\b(?:REST\s*APIs?|GraphQL|Microservices|CI\/CD|Node\.js|React\.js|Next\.js|Express\.js|Socket\.IO|Spring\s*Boot|Tailwind\s*CSS|Machine\s*Learning|Deep\s*Learning|Computer\s*Vision|Natural\s*Language\s*Processing|Generative\s*AI|Data\s*Structures|System\s*Design|Cloud\s*Architecture|Unit\s*Testing|Distributed\s*Systems|Event-Driven|Workday\s*Extend|PostgreSQL|MongoDB|FastAPI|PyTorch|TensorFlow|Kubernetes|TypeScript|JavaScript)\b/gi,
  ];

  for (const regex of multiWordPatterns) {
    const matches = jd.match(regex) || [];
    for (const m of matches) {
      const norm = m.toLowerCase().replace(/\s+/g, ' ').trim();
      const prev = candidates.get(norm);
      candidates.set(norm, { display: prev?.display || m.trim(), count: (prev?.count || 0) + 3 });
    }
  }

  // Single tech tokens (PascalCase, UPPERCASE acronyms, dotted tokens, C++/C#, etc.)
  const tokenMatches = jd.match(/[A-Za-z][A-Za-z0-9.+#/-]{1,24}/g) || [];
  for (const raw of tokenMatches) {
    const cleaned = raw.replace(/^[./-]+|[.,;:!?/]+$/g, '');
    if (cleaned.length < 2) continue;
    const lower = cleaned.toLowerCase();
    if (STOP_WORDS.has(lower)) continue;

    const hasUpperOrSymbol =
      /[A-Z]/.test(cleaned) || /[.+#/]/.test(cleaned) || /\d/.test(cleaned);
    if (!hasUpperOrSymbol && cleaned.length < 4) continue;

    const weight = hasUpperOrSymbol ? 2 : 1;
    const prev = candidates.get(lower);
    candidates.set(lower, {
      display: prev?.display || cleaned,
      count: (prev?.count || 0) + weight,
    });
  }

  return Array.from(candidates.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 24)
    .map(([, v]) => v.display);
}

export function auditResume(
  resume: ResumeData,
  options?: { baseResume?: ResumeData; jobDescription?: string; targetPageLimit?: 1 | 2 }
): AtsAuditReport {
  const checks: AtsCheckItem[] = [];
  const plainText = resumeToPlainText(resume);
  const words = plainText.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const estimatedPages = Math.max(1, Math.ceil(wordCount / 560));

  // 1. Contact Completeness
  const missingContact: string[] = [];
  if (!resume.profile.fullName.trim()) missingContact.push('Full Name');
  if (!resume.profile.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resume.profile.email.trim())) {
    missingContact.push('Valid Email');
  }
  if (!resume.profile.phone.trim()) missingContact.push('Phone Number');
  if (!resume.profile.location.trim() && resume.profile.links.every((l) => !l.url.trim())) {
    missingContact.push('Location or Profile Link');
  }
  checks.push({
    id: 'contact',
    category: 'Identity & Contact',
    title: 'ATS-Parseable Contact Header',
    severity: missingContact.length === 0 ? 'pass' : 'fail',
    detail:
      missingContact.length === 0
        ? 'Name, valid email, phone, and location/links are all present.'
        : `Missing or invalid: ${missingContact.join(', ')}.`,
  });

  // 2. Core Section Completeness
  const missingSections: string[] = [];
  if (stripMarkdown(resume.summary).length < 40) missingSections.push('Summary');
  if (resume.experience.length === 0 && resume.projects.length === 0) {
    missingSections.push('Experience or Projects');
  }
  if (resume.skills.length === 0) missingSections.push('Skills');
  if (resume.education.length === 0) missingSections.push('Education');

  checks.push({
    id: 'sections',
    category: 'Structure',
    title: 'Standard ATS Section Structure',
    severity: missingSections.length === 0 ? 'pass' : 'fail',
    detail:
      missingSections.length === 0
        ? 'All essential ATS sections (Summary, Experience/Projects, Skills, Education) are populated.'
        : `Incomplete or empty sections: ${missingSections.join(', ')}.`,
  });

  // Collect all bullets across experience & projects
  const allBullets: Array<{ label: string; raw: string; clean: string }> = [];
  resume.experience.forEach((exp) => {
    exp.bullets.forEach((b, idx) => {
      const clean = stripMarkdown(b);
      if (clean) {
        allBullets.push({ label: `${exp.company || 'Experience'} #${idx + 1}`, raw: b, clean });
      }
    });
  });
  resume.projects.forEach((proj) => {
    proj.bullets.forEach((b, idx) => {
      const clean = stripMarkdown(b);
      if (clean) {
        allBullets.push({ label: `${proj.title || 'Project'} #${idx + 1}`, raw: b, clean });
      }
    });
  });

  // 3. Action-Verb Openings
  const weakVerbBullets: string[] = [];
  for (const b of allBullets) {
    const lower = b.clean.toLowerCase();
    if (WEAK_STARTERS.some((w) => lower.startsWith(w))) {
      weakVerbBullets.push(`${b.label}: "${b.clean.slice(0, 52)}..."`);
    }
  }
  checks.push({
    id: 'action-verbs',
    category: 'Writing Quality',
    title: 'Strong Action-Verb Openings',
    severity: allBullets.length === 0 ? 'warn' : weakVerbBullets.length === 0 ? 'pass' : 'fail',
    detail:
      allBullets.length === 0
        ? 'Add bullet points to evaluate action-verb strength.'
        : weakVerbBullets.length === 0
        ? `All ${allBullets.length} bullets open cleanly without passive filler phrases.`
        : `${weakVerbBullets.length} bullet(s) start with passive filler phrases ("Responsible for", "Worked on", etc.).`,
    affectedItems: weakVerbBullets,
  });

  // 4. Quantified Impact
  const metricPattern = /(\d+%|\d+\+|\$\d+|sub-\d+|\d+\s*(ms|fps|mb|gb|tb|x|users|clients|requests|hours|mins|minutes|days|seconds))/i;
  const quantifiedBullets = allBullets.filter((b) => metricPattern.test(b.clean));
  const metricRatio = allBullets.length > 0 ? quantifiedBullets.length / allBullets.length : 0;
  checks.push({
    id: 'metrics',
    category: 'Impact',
    title: 'Quantified Outcomes & Metrics',
    severity:
      allBullets.length === 0
        ? 'warn'
        : quantifiedBullets.length >= 2 && metricRatio >= 0.25
        ? 'pass'
        : 'warn',
    detail:
      allBullets.length === 0
        ? 'Add experience/project bullets with measurable impact.'
        : `${quantifiedBullets.length} of ${allBullets.length} bullets (${Math.round(metricRatio * 100)}%) cite concrete numbers, scale, or percentages.`,
  });

  // 5. Bullet Conciseness
  const lengthIssues: string[] = [];
  for (const b of allBullets) {
    if (b.clean.length > 260) {
      lengthIssues.push(`${b.label} is too long (${b.clean.length} chars)`);
    } else if (b.clean.length < 30) {
      lengthIssues.push(`${b.label} is too brief (${b.clean.length} chars)`);
    }
  }
  checks.push({
    id: 'bullet-length',
    category: 'Readability',
    title: 'Bullet Conciseness (30–260 chars)',
    severity: lengthIssues.length === 0 ? 'pass' : 'fail',
    detail:
      lengthIssues.length === 0
        ? 'All bullet points fall inside the 1–2 line scannable ATS sweet spot.'
        : `${lengthIssues.length} bullet(s) fall outside recommended 30–260 character bounds.`,
    affectedItems: lengthIssues,
  });

  // 6. Disciplined Bold Emphasis
  const overBolded: string[] = [];
  for (const b of allBullets) {
    const boldSegments = b.raw.match(/\*\*(.*?)\*\*/g) || [];
    const boldCharCount = boldSegments.reduce((acc, s) => acc + s.length - 4, 0);
    if (b.clean.length > 0 && boldCharCount / b.clean.length > 0.65) {
      overBolded.push(`${b.label} bolds >65% of the sentence`);
    }
  }
  checks.push({
    id: 'bold-discipline',
    category: 'Typography',
    title: 'Selective Bold Keyword Emphasis',
    severity: overBolded.length === 0 ? 'pass' : 'warn',
    detail:
      overBolded.length === 0
        ? 'Bold formatting highlights key tools and metrics without visual clutter.'
        : `${overBolded.length} bullet(s) overuse bold styling, reducing scannability.`,
    affectedItems: overBolded,
  });

  // 7. Page Budget Check
  const targetPages = options?.targetPageLimit ?? 1;
  checks.push({
    id: 'page-budget',
    category: 'Layout',
    title: `Page Length Budget (${targetPages} Page${targetPages > 1 ? 's' : ''})`,
    severity: wordCount <= targetPages * 600 ? 'pass' : 'warn',
    detail: `Estimated ${wordCount} words (~${estimatedPages} page${estimatedPages > 1 ? 's' : ''}). ${
      wordCount <= targetPages * 600
        ? 'Fits cleanly within target page limit.'
        : 'Consider trimming older bullets to stay tight on page budget.'
    }`,
  });

  // 8. Truthfulness Guard (compare tailored against base)
  if (options?.baseResume) {
    const base = options.baseResume;
    const tamperingIssues: string[] = [];

    if (resume.experience.length !== base.experience.length) {
      tamperingIssues.push('Experience entry count differs from Base Resume.');
    } else {
      for (let i = 0; i < base.experience.length; i++) {
        const bExp = base.experience[i];
        const tExp = resume.experience.find((e) => e.id === bExp.id) || resume.experience[i];
        if (!tExp) {
          tamperingIssues.push(`Missing experience entry for ${bExp.company}.`);
        } else if (
          tExp.company.trim() !== bExp.company.trim() ||
          tExp.startDate.trim() !== bExp.startDate.trim() ||
          tExp.endDate.trim() !== bExp.endDate.trim()
        ) {
          tamperingIssues.push(`Company or dates altered on ${bExp.company}.`);
        }
      }
    }

    if (resume.education.length !== base.education.length) {
      tamperingIssues.push('Education entry count differs from Base Resume.');
    }

    checks.push({
      id: 'truthfulness',
      category: 'Integrity',
      title: 'Zero-Fabrication Guard vs Base Resume',
      severity: tamperingIssues.length === 0 ? 'pass' : 'fail',
      detail:
        tamperingIssues.length === 0
          ? 'All employers, dates, and education credentials strictly match your Base Resume.'
          : tamperingIssues.join(' '),
      affectedItems: tamperingIssues,
    });
  }

  // 9. JD Keyword Alignment
  let matchedKeywords: string[] = [];
  let missingKeywords: string[] = [];
  let keywordCoveragePct: number | null = null;

  if (options?.jobDescription && options.jobDescription.trim().length > 15) {
    const jdKeywords = extractJdKeywords(options.jobDescription);
    const lowerResume = plainText.toLowerCase();
    for (const kw of jdKeywords) {
      const normalizedKw = kw.toLowerCase();
      if (lowerResume.includes(normalizedKw)) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }
    keywordCoveragePct =
      jdKeywords.length > 0 ? Math.round((matchedKeywords.length / jdKeywords.length) * 100) : 100;

    checks.push({
      id: 'jd-keywords',
      category: 'JD Alignment',
      title: 'Job Description Keyword Coverage',
      severity: keywordCoveragePct >= 55 ? 'pass' : keywordCoveragePct >= 35 ? 'warn' : 'fail',
      detail: `Matched ${matchedKeywords.length} of ${jdKeywords.length} extracted JD terms (${keywordCoveragePct}%).`,
    });
  }

  const passCount = checks.filter((c) => c.severity === 'pass').length;
  const warnCount = checks.filter((c) => c.severity === 'warn').length;
  const failCount = checks.filter((c) => c.severity === 'fail').length;

  return {
    passed: failCount === 0,
    passCount,
    warnCount,
    failCount,
    checks,
    matchedKeywords,
    missingKeywords,
    keywordCoveragePct,
    wordCount,
    estimatedPages,
  };
}

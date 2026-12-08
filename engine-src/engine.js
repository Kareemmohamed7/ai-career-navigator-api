/* AI Career Navigator — shared engine (used by the API and the web app) */

export const SKILL_DICT = [
  { id: 'html', name: 'HTML / CSS', aliases: ['html', 'html5', 'css', 'css3', 'sass', 'scss', 'responsive', 'متجاوب'], base: 62 },
  { id: 'js', name: 'JavaScript', aliases: ['javascript', 'js', 'es6', 'ecmascript', 'جافاسكريبت'], base: 62 },
  { id: 'ts', name: 'TypeScript', aliases: ['typescript', 'ts', 'تايب سكريبت'], base: 60 },
  { id: 'react', name: 'React', aliases: ['react', 'react.js', 'reactjs', 'hooks', 'redux', 'zustand', 'رياكت'], base: 62 },
  { id: 'next', name: 'Next.js', aliases: ['next.js', 'nextjs', 'next js', 'ssr'], base: 60 },
  { id: 'tailwind', name: 'Tailwind CSS', aliases: ['tailwind', 'tailwindcss', 'bootstrap'], base: 60 },
  { id: 'git', name: 'Git', aliases: ['git', 'github', 'gitlab', 'version control', 'جيت'], base: 58 },
  { id: 'rest', name: 'REST APIs', aliases: ['rest', 'restful', 'api', 'apis', 'axios', 'fetch', 'swagger'], base: 60 },
  { id: 'test', name: 'الاختبارات (Jest)', aliases: ['jest', 'testing', 'unit test', 'react testing library', 'cypress', 'playwright', 'اختبار'], base: 60 },
  { id: 'sql', name: 'SQL', aliases: ['sql', 'mysql', 'postgres', 'postgresql', 'sql server', 'database', 'قواعد بيانات'], base: 58 },
  { id: 'node', name: 'Node.js', aliases: ['node', 'node.js', 'nodejs', 'express', 'nestjs'], base: 60 },
  { id: 'figma', name: 'Figma', aliases: ['figma', 'ui/ux', 'adobe xd', 'تصميم واجهات'], base: 58 },
  { id: 'a11y', name: 'Accessibility', aliases: ['accessibility', 'a11y', 'wcag', 'إتاحة'], base: 60 },
  { id: 'graphql', name: 'GraphQL', aliases: ['graphql', 'apollo'], base: 60 },
  { id: 'perf', name: 'أداء الواجهات', aliases: ['performance', 'core web vitals', 'lighthouse', 'optimization', 'أداء'], base: 60 },
];

export const COURSES = {
  ts: { title: 'TypeScript للمطورين', provider: 'منصة إتقان', hours: 8, level: 'متوسط' },
  test: { title: 'اختبار تطبيقات React', provider: 'أكاديمية كود', hours: 6, level: 'متوسط' },
  next: { title: 'Next.js من الصفر للاحتراف', provider: 'منصة إتقان', hours: 11, level: 'متقدم' },
  graphql: { title: 'GraphQL عملي', provider: 'أكاديمية كود', hours: 5, level: 'متقدم' },
  a11y: { title: 'إتاحة الواجهات (a11y)', provider: 'منصة إتقان', hours: 4, level: 'متوسط' },
  perf: { title: 'سرعة الواجهات وCore Web Vitals', provider: 'أكاديمية كود', hours: 6, level: 'متقدم' },
  sql: { title: 'SQL من الصفر', provider: 'منصة إتقان', hours: 7, level: 'مبتدئ' },
  node: { title: 'Node.js وبناء الـAPI', provider: 'أكاديمية كود', hours: 10, level: 'متوسط' },
  react: { title: 'React المتقدم', provider: 'منصة إتقان', hours: 9, level: 'متقدم' },
  js: { title: 'JavaScript الحديثة', provider: 'منصة إتقان', hours: 8, level: 'متوسط' },
  git: { title: 'Git وسير عمل الفريق', provider: 'أكاديمية كود', hours: 4, level: 'مبتدئ' },
  figma: { title: 'Figma للمطورين', provider: 'منصة إتقان', hours: 5, level: 'مبتدئ' },
  rest: { title: 'تصميم واستهلاك الـAPIs', provider: 'أكاديمية كود', hours: 5, level: 'متوسط' },
  tailwind: { title: 'Tailwind CSS عملي', provider: 'منصة إتقان', hours: 4, level: 'مبتدئ' },
  html: { title: 'أساسيات الويب المتينة', provider: 'منصة إتقان', hours: 6, level: 'مبتدئ' },
};

export const CITIES = ['القاهرة', 'الجيزة', 'الإسكندرية', 'عن بُعد'];

const norm = (s) => (s || '').toString().toLowerCase().replace(/[\u0640\u064B-\u0652]/g, '').replace(/\s+/g, ' ');

export function detectSkills(text) {
  const t = norm(text);
  const out = [];
  for (const s of SKILL_DICT) {
    let hits = 0;
    for (const a of s.aliases) {
      const re = new RegExp('(^|[^\\p{L}])' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^\\p{L}]|$)', 'gu');
      const m = t.match(re);
      if (m) hits += m.length;
    }
    if (hits > 0) out.push({ id: s.id, name: s.name, hits, level: Math.min(85, s.base + hits * 3) });
  }
  return out.sort((a, b) => b.hits - a.hits);
}

export function parseCV(text) {
  const raw = (text || '').toString();
  const t = norm(raw);
  const email = (raw.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [''])[0];
  const phone = (raw.match(/(\+?\d[\d\s\-()]{7,}\d)/) || [''])[0].trim();
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const name = (lines.find((l) => /^[\u0600-\u06FF\s]{6,40}$/.test(l) || /^[A-Z][a-z]+(\s+[A-Z][a-z]+){1,3}$/.test(l)) || '').trim();
  const city = CITIES.find((c) => t.includes(norm(c))) || '';
  const links = {
    github: (raw.match(/github\.com\/[\w.-]+/i) || [''])[0],
    linkedin: (raw.match(/linkedin\.com\/[\w\/.-]+/i) || [''])[0],
    portfolio: (raw.match(/https?:\/\/[^\s]+/i) || [''])[0],
  };
  const skills = detectSkills(raw);
  const yearHits = [...t.matchAll(/(20\d{2})\s*[-–—]\s*(20\d{2}|حتى الآن|present|now)/g)];
  const years = yearHits.reduce((acc, m) => {
    const end = /20\d{2}/.test(m[2]) ? +m[2] : new Date().getFullYear();
    return acc + Math.max(0, end - +m[1]);
  }, 0);
  const experience = [];
  const edu = [];
  const eduLine = lines.find((l) => /(جامعة|بكالوريوس|كلية|university|bachelor)/i.test(l));
  if (eduLine) edu.push({ title: eduLine.slice(0, 90) });
  lines.forEach((l, i) => {
    if (/(مطور|مهندس|developer|engineer|intern|تدريب)/i.test(l) && l.length < 110) {
      const next = lines[i + 1] && /(20\d{2}|شركة|company)/i.test(lines[i + 1]) ? lines[i + 1] : '';
      experience.push({ title: l.slice(0, 90), meta: next.slice(0, 90) });
    }
  });
  const keywordCoverage = Math.min(100, Math.round((skills.length / 9) * 100));
  const hasNumbers = /(\d+\s?%|\d+\+)/.test(raw);
  const quality = {
    clarity: Math.min(100, 55 + (lines.length > 12 ? 20 : 8) + (email ? 8 : 0) + (phone ? 8 : 0)),
    keywords: keywordCoverage,
    format: Math.min(100, 50 + (lines.length > 10 ? 25 : 10) + (links.github ? 15 : 0) + (links.linkedin ? 10 : 0)),
    experience: Math.min(100, 45 + (experience.length ? 25 : 0) + (years ? 20 : 0) + (hasNumbers ? 10 : 0)),
  };
  const score = Math.round((quality.clarity + quality.keywords + quality.format + quality.experience) / 4);
  const suggestions = [];
  if (!links.github) suggestions.push('أضف رابط GitHub — أكتر حاجة بتدور عليها الشركات في الـCV.');
  if (!hasNumbers) suggestions.push('اذكر أرقام في الخبرة، مثال: «قللت وقت التحميل 40%».');
  if (keywordCoverage < 70) suggestions.push('أضف كلمات مفتاحية للمهارات المطلوبة (اختبارات، Next.js، TypeScript).');
  if (!links.linkedin) suggestions.push('أضف رابط LinkedIn.');
  if (!experience.length) suggestions.push('اكتب الخبرة أو التدريب في سطور منفصلة واضحة.');
  return { name, email, phone, city, links, skills, experience, education: edu, years, quality, score, suggestions, chars: raw.length };
}

export function matchJob(profile, job) {
  const have = new Map((profile.skills || []).map((s) => [s.id, s.level]));
  let sum = 0;
  const matched = [], missing = [];
  for (const req of job.requirements) {
    const lvl = have.get(req.id) || 0;
    const ratio = Math.max(0, Math.min(1, lvl / req.level));
    sum += ratio;
    if (lvl >= req.level) matched.push(req); else missing.push({ ...req, current: lvl });
  }
  const skills = Math.round((sum / job.requirements.length) * 100);
  const exp = Math.min(100, Math.round(((profile.years || 0) / Math.max(1, job.minYears)) * 100));
  const remoteOk = job.mode === 'عن بُعد' || job.city === 'عن بُعد';
  const loc = remoteOk || (profile.city && profile.city === job.city) ? 100 : 55;
  const total = Math.round(skills * 0.6 + exp * 0.25 + loc * 0.15);
  return { total, skills, experience: exp, location: loc, matched, missing };
}

export function buildPlan(profile, job) {
  const m = matchJob(profile, job);
  const gaps = m.missing
    .map((x) => ({ ...x, gap: x.level - x.current }))
    .sort((a, b) => b.gap - a.gap);
  const totalWeeks = 8;
  const weight = gaps.reduce((a, g) => a + g.gap, 0) || 1;
  let week = 1;
  const weeks = gaps.map((g) => {
    const span = Math.max(1, Math.round((g.gap / weight) * totalWeeks));
    const from = week, to = Math.min(totalWeeks, week + span - 1);
    week = to + 1;
    const c = COURSES[g.id] || null;
    return {
      from, to, skill: g.name, course: c ? c.title : 'تدريب عملي', provider: c ? c.provider : 'مشروع شخصي',
      hours: c ? c.hours : 6, gap: g.gap, current: g.current, target: g.level,
    };
  });
  return { target: job.title, company: job.co, match: m.total, weeks, missing: gaps };
}

export function scoreTest(questions, answers) {
  let correct = 0;
  questions.forEach((q, i) => { if (answers[i] === q.answer) correct += 1; });
  return Math.round((correct / questions.length) * 100);
}

export function readiness(skills) {
  if (!skills || !skills.length) return 0;
  const top = [...skills].sort((a, b) => b.level - a.level).slice(0, 6);
  return Math.round(top.reduce((a, s) => a + s.level, 0) / top.length);
}

import { db } from './db.js';

const jobs = [
  ['nabta','مطوّر واجهات أمامية (React)','نواة التقنية','القاهرة','عن بُعد','دوام كامل','متوسط الخبرة','18,000 – 25,000 ج.م',2,'2026-12-05',
    [['react','React',80],['ts','TypeScript',70],['tailwind','Tailwind CSS',60],['rest','REST APIs',60],['test','الاختبارات (Jest)',50],['next','Next.js',50]],
    ['React','TypeScript','Tailwind'],'ن','#1F5AE0','job'],
  ['smarthub','React Developer','سمارت هب','الجيزة','هجين','دوام كامل','متوسط الخبرة','16,000 – 22,000 ج.م',2,'2026-12-03',
    [['react','React',80],['js','JavaScript',75],['rest','REST APIs',65],['git','Git',60]],['React','REST APIs','Git'],'س','#6B4BF5','job'],
  ['bank','Front-End Developer (React / TS)','بنك مصر الرقمي','القاهرة','من المكتب','دوام كامل','مبتدئ','14,000 – 19,000 ج.م',1,'2026-12-02',
    [['react','React',70],['ts','TypeScript',65],['a11y','Accessibility',55],['test','الاختبارات (Jest)',45]],['TypeScript','React','Accessibility'],'ب','#0E9F94','job'],
  ['pixel','UI Developer','استوديو بكسل','الإسكندرية','عن بُعد','دوام جزئي','مبتدئ','9,000 – 12,000 ج.م',1,'2026-11-30',
    [['html','HTML / CSS',85],['figma','Figma',60],['js','JavaScript',60]],['HTML/CSS','Figma','JavaScript'],'ب','#C77D0A','job'],
  ['etqan','تدريب مطوّري واجهات (3 شهور)','أكاديمية إتقان','عن بُعد','عن بُعد','تدريب','طلاب وخريجون','مكافأة 4,000 ج.م',0,'2026-12-04',
    [['react','React',50],['js','JavaScript',55],['git','Git',40]],['React','مشروع عملي','إرشاد'],'إ','#0F9960','training'],
  ['fintech','مطوّر واجهات أمامية أول','فينتك مصر','القاهرة','هجين','دوام كامل','خبير','30,000 – 40,000 ج.م',4,'2026-12-01',
    [['react','React',90],['ts','TypeScript',85],['next','Next.js',70],['perf','أداء الواجهات',70],['test','الاختبارات (Jest)',70]],['React','TypeScript','Next.js'],'ف','#8B5CF6','job'],
  ['shoply','Front-End Developer','شوبلي','عن بُعد','عن بُعد','دوام كامل','متوسط الخبرة','20,000 – 28,000 ج.م',2,'2026-12-06',
    [['react','React',75],['rest','REST APIs',70],['tailwind','Tailwind CSS',65],['git','Git',60]],['React','REST APIs','Tailwind'],'ش','#0EA5A0','job'],
  ['datawave','تدريب تحليل بيانات','داتا ويف','القاهرة','من المكتب','تدريب','طلاب وخريجون','مكافأة 3,500 ج.م',0,'2026-11-28',
    [['sql','SQL',60],['node','Node.js',40]],['SQL','Excel','Python'],'د','#D97706','training'],
];

const ins = db.prepare(`INSERT OR REPLACE INTO jobs
 (id,title,company,city,mode,type,level,salary,min_years,posted,requirements,tags,logo,color,kind)
 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
const tx = db.transaction(() => {
  for (const j of jobs) {
    ins.run(j[0], j[1], j[2], j[3], j[4], j[5], j[6], j[7], j[8], j[9], JSON.stringify(j[10]), JSON.stringify(j[11]), j[12], j[13], j[14]);
  }
});
tx();
console.log('seeded', jobs.length, 'jobs');

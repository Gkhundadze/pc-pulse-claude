// Extracts Frontend Academy's full curriculum (69 lessons, 1,111 sections,
// 58 Georgian audio-mentor scripts, 3D videos, and 7 practice projects)
// into a compact, zero-duplication index at src/data/academy-index.json.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const defaultAcademy = path.join(process.env.USERPROFILE ?? 'C:\\Users\\gkhun', 'Documents', 'GitHub', 'frontend-academy');
const academyDir = process.env.ACADEMY_DIR || defaultAcademy;

const searchIndexFile = path.join(academyDir, 'docs', 'assets', 'search-index.js');
if (!fs.existsSync(searchIndexFile)) {
  throw new Error(`Frontend Academy not found at: ${academyDir}\nSet ACADEMY_DIR to your frontend-academy folder.`);
}

const raw = fs.readFileSync(searchIndexFile, 'utf8');
const eq = raw.indexOf('=');
if (eq < 0) throw new Error('Unexpected search-index.js format');
const jsonText = raw.slice(eq + 1).trim().replace(/;\s*$/, '');
const parsed = JSON.parse(jsonText);

// Scan Georgian audio-mentor scripts (scripts/audio-scripts/*.json)
const audioDir = path.join(academyDir, 'scripts', 'audio-scripts');
const tutorsByLesson = {};
let tutorTotal = 0;
if (fs.existsSync(audioDir)) {
  for (const file of fs.readdirSync(audioDir).filter(f => f.endsWith('.json')).sort()) {
    try {
      const item = JSON.parse(fs.readFileSync(path.join(audioDir, file), 'utf8'));
      const lessonFile = path.basename(item.lesson ?? '');
      if (!lessonFile) continue;
      const list = (tutorsByLesson[lessonFile] ??= []);
      const mp3 = item.clips?.main?.file ?? null;
      const hasMp3 = mp3 ? fs.existsSync(path.join(academyDir, 'docs', 'assets', 'audio', mp3)) : false;
      list.push({
        id: item.id,
        section: item.section ?? '',
        title_ka: item.title_ka ?? '',
        question_ka: item.quiz?.question_ka ?? '',
        hasMp3,
      });
      tutorTotal++;
    } catch (err) {
      console.warn('skipping audio script', file, err.message);
    }
  }
}

// Scan 3D explainer videos referenced inside docs/*.html
const videosByLesson = {};
let videoTotal = 0;
const docsDir = path.join(academyDir, 'docs');
for (const l of parsed.lessons) {
  const htmlFile = path.join(docsDir, l.h);
  if (!fs.existsSync(htmlFile)) continue;
  const html = fs.readFileSync(htmlFile, 'utf8');
  const vids = [...html.matchAll(/data-video-src="([^"]+)"[^>]*data-video-title="([^"]*)"/g)].map(m => ({
    src: m[1],
    title: m[2],
  }));
  if (vids.length) {
    videosByLesson[l.h] = vids;
    videoTotal += vids.length;
  }
}

// Group section counts per lesson for quick badge display
const sectionCount = new Array(parsed.lessons.length).fill(0);
for (const s of parsed.sections) {
  if (s.li >= 0 && s.li < sectionCount.length) sectionCount[s.li]++;
}

const out = {
  version: 1,
  generatedAt: new Date().toISOString(),
  sourceDir: academyDir,
  stats: {
    lessons: parsed.lessons.length,
    sections: parsed.sections.length,
    projects: parsed.projects.length,
    tutors: tutorTotal,
    videos: videoTotal,
    widgets: parsed.lessons.reduce((sum, l) => sum + (l.w ?? 0), 0),
  },
  parts: parsed.parts,
  lessons: parsed.lessons.map((l, i) => ({
    i,
    h: l.h,
    t: l.t,
    ht: l.ht ?? l.t,
    p: l.p,
    ic: l.ic,
    d: l.d ?? '',
    w: l.w ?? 0,
    sc: sectionCount[i],
    tc: (tutorsByLesson[l.h] ?? []).length,
    vc: (videosByLesson[l.h] ?? []).length,
    k: l.k ?? '',
  })),
  sections: parsed.sections,
  projects: parsed.projects,
  tutors: tutorsByLesson,
  videos: videosByLesson,
};

const outDir = path.join(root, 'src', 'data');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'academy-index.json');
fs.writeFileSync(outFile, JSON.stringify(out));
console.log('academy sync ok:', out.stats, '->', path.relative(root, outFile));

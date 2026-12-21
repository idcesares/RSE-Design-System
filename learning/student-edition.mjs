// The student edition of a teaching page: teacher notes and answers removed from the HTML, not hidden.
// Mark them in the teacher file: data-rse-teacher-only on an element, data-rse-answer on an attribute.
//
//   import { studentEdition } from '@idcesares/rse-design-system/learning/student-edition';
//   writeFileSync('aluno.html', studentEdition(readFileSync('professor.html', 'utf8')));
//
// It throws when anything teacher-only is left, scripts included, so a leak stops the build.

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);
const TAG = /<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|<!--[\s\S]*?-->/g;
const FOREIGN = new Set(['svg', 'math']);
// HTML attribute names ignore letter case, so these do too.
const MARK = /\sdata-rse-teacher-only(?=[\s=/>]|$)/i;
const ANSWER = /\sdata-rse-answer(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?(?=[\s/>]|$)/gi;

const LEAKS = [
  [/data-rse-teacher-only/gi, 'data-rse-teacher-only'],
  [/data-rse-answer/gi, 'data-rse-answer'],
  [/rse-learning-note/gi, 'a teacher note (rse-learning-note)'],
  [/data-rse-audience\s*=\s*["']?teacher/gi, 'data-rse-audience="teacher"'],
];

/** What teacher-only material remains, one line per finding. Empty when the HTML is clean. */
export function teacherLeaks(html) {
  return LEAKS.flatMap(([re, what]) => [...html.matchAll(re)].map((m) => `${what} at character ${m.index}`));
}

/** The HTML without teacher-only elements and answer attributes. Everything else is left as it was. */
export function studentEdition(html) {
  let out = '', at = 0, skip = null, depth = 0, raw = null, foreign = 0;
  TAG.lastIndex = 0;
  for (let m; (m = TAG.exec(html));) {
    const [all, close, rawName, attrs = ''] = m, name = (rawName || '').toLowerCase();
    if (raw) { if (!(close && name === raw)) continue; raw = null; }
    else if (name && !close && RAW.has(name)) raw = name;
    if (!rawName) continue; // comment
    // A slash closes an element only when it is void or in svg/math; "<div/>" opens a div, as in HTML.
    const empty = VOID.has(name) || (/\/\s*$/.test(attrs) && (foreign > 0 || FOREIGN.has(name)));
    if (FOREIGN.has(name) && !empty) foreign = Math.max(0, foreign + (close ? -1 : 1));
    if (skip) {
      if (name === skip && !(empty && !close)) depth += close ? -1 : 1;
      if (depth === 0) { skip = null; at = TAG.lastIndex; }
      continue;
    }
    if (!close && MARK.test(attrs)) {
      out += html.slice(at, m.index);
      if (empty) { at = TAG.lastIndex; continue; }
      skip = name; depth = 1; raw = null;
      continue;
    }
    if (!close && /data-rse-answer/i.test(attrs)) {
      out += html.slice(at, m.index) + `<${rawName}${attrs.replace(ANSWER, '')}>`;
      at = TAG.lastIndex;
    }
  }
  if (skip) throw new Error(`student edition: <${skip} data-rse-teacher-only> is not closed`);
  out += html.slice(at);
  const left = teacherLeaks(out);
  if (left.length) throw new Error(`student edition: ${left.length} teacher node(s) remain: ${left.slice(0, 3).join('; ')}`);
  return out;
}

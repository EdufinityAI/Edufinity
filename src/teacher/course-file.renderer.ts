import type { CoursePlan } from "./course.schema.js";

export type RenderedActivity = {
  lessonId: string;
  document: string;
};

export class CourseFileRenderer {
  render(plan: CoursePlan, activities: RenderedActivity[]): string {
    const documents = new Map(activities.map((activity) => [activity.lessonId, activity.document]));
    const lessonMarkup = plan.lessons.map((lesson, index) => {
      const document = documents.get(lesson.id);
      if (!document) throw new Error(`Missing rendered activity for lesson ${lesson.id}`);
      return `
      <article class="lesson" id="${escapeHtml(lesson.id)}">
        <p class="eyebrow">Lesson ${index + 1}</p>
        <h2>${escapeHtml(lesson.title)}</h2>
        <p class="objective"><strong>Your win:</strong> ${escapeHtml(lesson.objective)}</p>
        <p>${escapeHtml(lesson.explanation)}</p>
        <ul>${lesson.key_points.map((point) => `<li>${escapeHtml(point)}</li>`).join("")}</ul>
        <div class="example"><strong>Example</strong><p>${escapeHtml(lesson.example)}</p></div>
        <h3>Practice</h3>
        <p>${escapeHtml(lesson.activity.instruction)}</p>
        <iframe data-activity-index="${index}" title="${escapeHtml(lesson.activity.learning_goal)}" sandbox="allow-scripts" srcdoc="${escapeHtml(document)}"></iframe>
        <p class="result" id="result-${index}" aria-live="polite">Complete the activity to record your result.</p>
      </article>`;
    }).join("\n");

    const roadmap = `<nav class="roadmap" aria-label="Course roadmap"><h2>Course roadmap</h2><ol>${plan.lessons.map((lesson, index) => `<li><a href="#${escapeHtml(lesson.id)}"><span>${index + 1}</span>${escapeHtml(lesson.title)}</a></li>`).join("")}</ol></nav>`;
    const resources = plan.resources.length > 0
      ? `<section class="resources"><p class="eyebrow">Go deeper</p><h2>Trusted resources</h2><div class="resource-grid">${plan.resources.map((resource) => `<a class="resource-card" href="${escapeHtml(resource.url)}" target="_blank" rel="noreferrer"><strong>${escapeHtml(resource.title)}</strong><span>${escapeHtml(resourceHost(resource.url))}</span></a>`).join("")}</div></section>`
      : "";
    const followUpCourses = plan.follow_up_courses?.length === 3
      ? plan.follow_up_courses
      : fallbackFollowUpCourses(plan);
    const followUps = `<section class="next-courses"><p class="eyebrow">Your next step</p><h2>Continue learning</h2><p>Choose a course that builds naturally on what you just learned.</p><div class="course-grid">${followUpCourses.map((course) => `<article class="course-card"><span class="level">${escapeHtml(course.level)}</span><h3>${escapeHtml(course.title)}</h3><p>${escapeHtml(course.outcome)}</p><small>Suggested request</small><code>${escapeHtml(course.learning_request)}</code></article>`).join("")}</div></section>`;

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(plan.title)}</title>
  <style>
    :root{--ink:#172033;--muted:#596579;--paper:#fff;--wash:#f1f5f9;--accent:#4f46e5;--line:#dbe3ec;font:16px/1.65 Inter,ui-sans-serif,system-ui,sans-serif}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--wash);color:var(--ink)}main{width:min(900px,calc(100% - 32px));margin:40px auto}.hero,.lesson,section,.roadmap{background:var(--paper);border:1px solid var(--line);border-radius:18px;padding:clamp(22px,5vw,48px);margin:20px 0;box-shadow:0 12px 30px #1720330d}h1,h2,h3{line-height:1.18}h1{font-size:clamp(2rem,6vw,4rem);margin:.2em 0}.eyebrow{color:var(--accent);font-weight:750;text-transform:uppercase;letter-spacing:.08em}.mission,.objective{font-size:1.08rem}.example{border-left:4px solid var(--accent);background:#eef2ff;padding:12px 18px;margin:24px 0}iframe{display:block;width:100%;min-height:680px;border:0;border-radius:14px;background:var(--wash);margin-top:16px}.result{color:var(--muted);font-weight:650}a{color:var(--accent)}.roadmap ol{display:grid;gap:10px;padding:0;list-style:none}.roadmap a{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;text-decoration:none;color:var(--ink);font-weight:700}.roadmap a span{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#eef2ff;color:var(--accent)}.resource-grid,.course-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px}.resource-card,.course-card{display:flex;flex-direction:column;gap:8px;border:1px solid var(--line);border-radius:14px;padding:18px;background:#f8fafc}.resource-card{text-decoration:none;color:var(--ink)}.resource-card:hover{border-color:var(--accent)}.resource-card span,.course-card small{color:var(--muted)}.course-card h3,.course-card p{margin:0}.course-card .level{align-self:flex-start;border-radius:999px;padding:3px 9px;background:#eef2ff;color:var(--accent);font-size:.78rem;font-weight:800;text-transform:uppercase}.course-card code{display:block;white-space:normal;background:#172033;color:#f8fafc;padding:10px;border-radius:9px;font:13px/1.45 ui-monospace,SFMono-Regular,Consolas,monospace}@media(max-width:600px){main{width:min(100% - 16px,900px);margin:8px auto}.hero,.lesson,section,.roadmap{padding:20px;border-radius:12px}iframe{min-height:760px}}
  </style>
</head>
<body>
  <main>
    <header class="hero">
      <p class="eyebrow">Edufinity interactive course</p>
      <h1>${escapeHtml(plan.title)}</h1>
      <p class="mission">${escapeHtml(plan.mission)}</p>
      <p>${escapeHtml(plan.summary)}</p>
      <p><strong>${escapeHtml(plan.audience_level)}</strong> · approximately ${plan.estimated_minutes} minutes</p>
    </header>
    <section><h2>Learning objectives</h2><ul>${plan.learning_objectives.map((objective) => `<li>${escapeHtml(objective)}</li>`).join("")}</ul></section>
    ${roadmap}
    ${lessonMarkup}
    ${resources}
    <section><h2>Need help?</h2><p>Ask your Edufinity Genie a follow-up question whenever something is unclear.</p></section>
    ${followUps}
  </main>
  <script>
    window.addEventListener('message', event => {
      const payload = event.data && event.data.payload;
      if (!payload || !payload.component || !payload.score) return;
      const frame = [...document.querySelectorAll('[data-activity-index]')].find(candidate => candidate.contentWindow === event.source);
      if (!frame) return;
      const result = document.getElementById('result-' + frame.dataset.activityIndex);
      const percent = Math.round(payload.score.fraction * 100);
      result.textContent = payload.score.passed ? 'Passed · ' + percent + '%' : 'Keep practising · ' + percent + '%';
    });
  </script>
</body>
</html>`;
  }
}

function fallbackFollowUpCourses(plan: CoursePlan): CoursePlan["follow_up_courses"] {
  return [
    { title: `Practise ${plan.title}`, level: plan.audience_level, outcome: "Strengthen the skill through more guided practice.", learning_request: `Give me more guided practice for ${plan.title}.` },
    { title: `${plan.title}: Project`, level: plan.audience_level, outcome: "Apply the skill in a small practical project.", learning_request: `Help me build a practical project using ${plan.title}.` },
    { title: `Beyond ${plan.title}`, level: nextLevel(plan.audience_level), outcome: "Progress to the next concepts and more challenging applications.", learning_request: `Teach me the next concepts after ${plan.title}.` },
  ];
}

function nextLevel(level: CoursePlan["audience_level"]): CoursePlan["audience_level"] {
  return level === "beginner" ? "intermediate" : "advanced";
}

function resourceHost(url: string): string {
  return new URL(url).hostname.replace(/^www\./, "");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

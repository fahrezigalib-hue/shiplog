// ShipLog pure logic — no DOM, testable in Node.
(function (root) {
  "use strict";
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function pct(part, whole) { return whole > 0 ? Math.round((part / whole) * 100) : 0; }
  // sessions: [{tester, task, success:bool, seconds, rating:1..5, note}]
  function summarize(sessions) {
    const s = Array.isArray(sessions) ? sessions : [];
    const done = s.filter(x => x && typeof x.seconds === "number");
    const successes = s.filter(x => x && x.success).length;
    const avgSeconds = done.length ? Math.round(done.reduce((a, x) => a + x.seconds, 0) / done.length) : 0;
    const ratings = s.filter(x => x && x.rating >= 1 && x.rating <= 5);
    const avgRating = ratings.length ? Math.round((ratings.reduce((a, x) => a + x.rating, 0) / ratings.length) * 10) / 10 : 0;
    const testers = new Set(s.map(x => (x.tester || "").trim().toLowerCase()).filter(Boolean)).size;
    return { total: s.length, successes, successRate: pct(successes, s.length), avgSeconds, avgRating, testers };
  }
  // Evidence score 0..100: rewards volume, diversity, success, rating. Honest, documented.
  function evidenceScore(sessions) {
    const m = summarize(sessions);
    if (!m.total) return 0;
    const volume = clamp(m.total / 10, 0, 1) * 30;
    const diversity = clamp(m.testers / 5, 0, 1) * 20;
    const success = (m.successRate / 100) * 30;
    const rating = (m.avgRating / 5) * 20;
    return Math.round(volume + diversity + success + rating);
  }
  function verdict(sessions) {
    const m = summarize(sessions), score = evidenceScore(sessions);
    if (m.total < 3) return { label: "Not enough evidence", action: "Run at least 3 test sessions before deciding.", score };
    if (m.successRate >= 80 && m.avgRating >= 4) return { label: "Ship it", action: "Core flow works for most testers. Polish and submit.", score };
    if (m.successRate >= 50) return { label: "Iterate once more", action: "Fix the top failure note, retest the same task, compare.", score };
    return { label: "Rethink the core flow", action: "Most testers fail. Simplify the first step before adding features.", score };
  }
  function topFailures(sessions, limit) {
    const counts = {};
    (sessions || []).filter(x => x && !x.success && x.note).forEach(x => {
      const k = x.note.trim().toLowerCase(); if (k) counts[k] = (counts[k] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, limit || 3)
      .map(([note, count]) => ({ note, count }));
  }
  function compareIterations(before, after) {
    const a = summarize(before), b = summarize(after);
    return {
      successRateDelta: b.successRate - a.successRate,
      avgSecondsDelta: b.avgSeconds - a.avgSeconds,
      avgRatingDelta: Math.round((b.avgRating - a.avgRating) * 10) / 10,
      improved: b.successRate > a.successRate || (b.successRate === a.successRate && b.avgSeconds < a.avgSeconds)
    };
  }
  function toMarkdown(project, sessions, iterations) {
    const m = summarize(sessions), v = verdict(sessions);
    const lines = [
      "# " + (project.name || "Prototype") + " — ShipLog evidence report", "",
      "**User:** " + (project.user || "-"), "**Problem:** " + (project.problem || "-"),
      "**Hypothesis:** " + (project.hypothesis || "-"), "",
      "## Test evidence",
      "- Sessions: " + m.total + " (" + m.testers + " testers)",
      "- Task success: " + m.successes + "/" + m.total + " (" + m.successRate + "%)",
      "- Average time: " + m.avgSeconds + "s · Average rating: " + m.avgRating + "/5",
      "- Evidence score: " + v.score + "/100 — **" + v.label + "**", "",
      "## Top failures"
    ];
    const f = topFailures(sessions);
    lines.push(f.length ? f.map(x => "- " + x.note + " (×" + x.count + ")").join("\n") : "- None recorded");
    lines.push("", "## Iterations");
    lines.push((iterations && iterations.length)
      ? iterations.map((it, i) => (i + 1) + ". " + it.change + " → " + it.result).join("\n")
      : "- None recorded");
    lines.push("", "_Generated offline by ShipLog. Numbers are exactly what was logged; nothing is estimated._");
    return lines.join("\n");
  }
  const api = { summarize, evidenceScore, verdict, topFailures, compareIterations, toMarkdown, pct, clamp };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ShipLogLogic = api;
})(typeof window !== "undefined" ? window : globalThis);

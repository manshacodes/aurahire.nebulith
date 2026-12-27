// The offer letter wall's memory: which companies you beat or lost to (state.results),
// and whether the secret boss is unlocked (beat SECRET_UNLOCK different companies).
import * as S from "./state.js";
import { JOBS, SECRET_UNLOCK } from "./data.js";

export const resultsOf = () => S.get().results || {};
export const offersCount = (results = resultsOf()) => JOBS.filter((j) => results[j.id] === "w").length;
export const secretUnlocked = () => offersCount() >= SECRET_UNLOCK;

// Save a fight result. Once you beat a company it stays beaten (a later loss doesn't undo the offer).
// Also keeps the overall W–L record. Sets secretNews when this win unlocks the secret boss.
export function recordResult(jobId, won) {
  const s = S.get();
  const results = { ...(s.results || {}) };
  const before = offersCount(results);
  if (won) results[jobId] = "w";
  else if (results[jobId] !== "w") results[jobId] = "l";
  const rec = s.record || { w: 0, l: 0 };
  const justUnlocked = before < SECRET_UNLOCK && offersCount(results) >= SECRET_UNLOCK;
  S.set({
    results,
    record: won ? { ...rec, w: rec.w + 1 } : { ...rec, l: rec.l + 1 },
    ...(justUnlocked ? { secretNews: true } : {}),
  });
}

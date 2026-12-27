// The offer letter wall: every company stamped OFFER / GHOSTED / not fought yet,
// plus the secret boss tile, which unlocks after you beat SECRET_UNLOCK companies.
import * as S from "../state.js";
import { $, esc, toast, sticker } from "../fx.js";
import { JOBS, SECRET_JOB, SECRET_UNLOCK, WALL_TEXT as T, levelOf } from "../data.js";
import { resultsOf, offersCount, secretUnlocked } from "../offers.js";

export default function wall(root) {
  const results = resultsOf();
  const n = offersCount(results), total = JOBS.length;
  const rec = S.get().record || { w: 0, l: 0 };
  const left = Math.max(0, SECRET_UNLOCK - n);
  const status = (id) => (results[id] === "w" ? "won" : results[id] === "l" ? "lost" : "todo");
  const stamp = (st) => (st === "won" ? `<span class="wall-stamp ok">${esc(T.offer)}</span>`
    : st === "lost" ? `<span class="wall-stamp no">${esc(T.ghosted)}</span>` : "");
  const cta = (st) => `<i class="wall-cta">${esc(st === "lost" ? T.retry : st === "won" ? T.rematch : T.fight)}</i>`;

  const tile = (j) => {
    const st = status(j.id);
    return `
      <a class="wall-tile ${st}" href="#/job/${j.id}" aria-label="${esc(j.company)}: ${esc(T.aria[st])}">
        <span class="logo-badge" style="background:${j.color}">${esc(j.logo)}</span>
        <b>${esc(j.title)}</b><small>${esc(j.company)} · ${esc(levelOf(j).label)}</small>
        ${stamp(st)}${cta(st)}
      </a>`;
  };

  // The secret boss: a locked mystery tile, then a real one
  const sst = status(SECRET_JOB.id);
  const secret = secretUnlocked()
    ? `<a class="wall-tile secret ${sst}" href="#/job/${SECRET_JOB.id}">
         <span class="logo-badge" style="background:${SECRET_JOB.color}">${esc(SECRET_JOB.logo)}</span>
         <b>${esc(SECRET_JOB.boss)}</b><small>${esc(sst === "won" ? T.secretWon : T.secretOpen)}</small>
         ${sst === "won" ? `<span class="wall-stamp ok">${esc(T.badge)}</span>` : stamp(sst)}${cta(sst)}
       </a>`
    : `<button class="wall-tile secret locked" id="locked">
         <span class="logo-badge" aria-hidden="true">🔒</span>
         <b>${esc(T.secretName)}</b><small>${esc(T.secretLocked(left))}</small>
       </button>`;

  root.innerHTML = `
    <section class="wall">
      <a href="#/jobs" class="back">${esc(T.back)}</a>
      <div>
        <p class="label">${esc(T.label)}</p>
        <h1 class="h1" data-scramble>${esc(T.title)}</h1>
      </div>
      <div class="card wall-progress">
        <div class="flex-row"><b class="wall-count num">${esc(T.progress(n, total))}</b>${sticker(T.record(rec.w, rec.l), "black", { rot: 3, size: "sm" })}</div>
        <div class="bar"><span style="width:${(n / total) * 100}%"></span></div>
        <p class="fine">${esc(n === total ? T.allDone : T.sub)}</p>
      </div>
      <div class="wall-grid">${secret}${JOBS.map(tile).join("")}</div>
    </section>`;

  $("#locked", root)?.addEventListener("click", () => toast(T.lockedToast(left)));
}

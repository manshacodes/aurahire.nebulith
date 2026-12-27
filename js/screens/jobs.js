import { go } from "../router.js";
import * as S from "../state.js";
import { $, esc, pick, shuffle, toast, sticker, buzz } from "../fx.js";
import { JOBS, GHOST_TOASTS, WALL_TEXT, levelOf } from "../data.js";
import { sfx } from "../sound.js";
import { earn } from "../aura.js";

const THRESHOLD = 110; // px you need to drag to count as a swipe
const FLICK = 0.6;     // ...or a quick flick: this fast (px per ms) and at least FLICK_MIN px
const FLICK_MIN = 40;

export default function jobs(root) {
  let index = 0;
  const order = shuffle(JOBS);   // new order every visit, so the feed never feels the same
  let busy = false;

  root.innerHTML = `
    <section>
      <div>
        <p class="label">jobs for your aura level</p>
        <h1 class="h1" data-scramble>swipe right to apply.</h1>
        <p class="sub" style="margin-top:6px">swipe left to ghost them before they ghost you, twin.</p>
      </div>
      <div class="stack" id="stack"></div>
      <div class="row">
        <button class="btn btn-ghost" id="ghost">ghost</button>
        <button class="btn btn-cta" id="apply">apply →</button>
      </div>
      <nav class="mini-links" aria-label="More">
        <a href="#/rate">rate companies with stickers</a>
        <a href="#/wall">${esc(WALL_TEXT.jobsLink)}</a>
      </nav>
    </section>`;

  const stack = $("#stack", root);

  const cardHTML = (j, depth) => `
    <article class="card job-card" style="--depth:${depth}" data-id="${j.id}" aria-label="${esc(j.title)} at ${esc(j.company)}">
      <div class="job-top">
        <span class="logo-badge" style="background:${j.color}">${j.logo}</span>
        <div><b>${esc(j.company)}</b><small>${j.posted} · ${j.applicants} applicants</small></div>
      </div>
      <span class="job-level">${sticker(levelOf(j).label, levelOf(j).c, { rot: 6, size: "sm" })}</span>
      <h2>${esc(j.title)}</h2>
      <div class="chips">${j.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
      <p class="stipend">stipend: ${esc(j.stipend)}</p>
      <div class="vibe"><small>vibe match ${j.vibe}%</small><div class="bar"><span style="width:${j.vibe}%"></span></div></div>
      <span class="stamp yes">APPLY</span>
      <span class="stamp no">GHOST</span>
    </article>`;

  function render() {
    const visible = [0, 1, 2].map((k) => order[(index + k) % order.length]);
    // Last child = top card, so render back-to-front
    stack.innerHTML = visible.map((j, depth) => cardHTML(j, depth)).reverse().join("");
    bindDrag(stack.lastElementChild);
  }

  function swipe(card, direction) {
    if (busy) return;
    busy = true;
    sfx.whoosh(direction);
    const x = direction === "right" ? 600 : -600;
    card.style.transition = "transform 0.35s ease-in";
    card.style.transform = `translate(${x}px, 40px) rotate(${x / 20}deg)`;
    setTimeout(() => {
      busy = false;
      if (direction === "right") {
        S.set({ currentJob: card.dataset.id });
        go(`/job/${card.dataset.id}`);
      } else {
        earn("ghost");
        toast(pick(GHOST_TOASTS));
        index++;
        render();
      }
    }, 320);
  }

  function bindDrag(card) {
    let startX = 0, dx = 0, dragging = false, past = false;
    let lastX = 0, lastT = 0, speed = 0;   // for flicks
    const yes = card.querySelector(".stamp.yes");
    const no = card.querySelector(".stamp.no");

    card.addEventListener("pointerdown", (e) => {
      dragging = true;
      startX = lastX = e.clientX;
      lastT = performance.now();
      speed = 0;
      past = false;
      card.setPointerCapture(e.pointerId);
      card.classList.add("dragging");
    });
    card.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      dx = e.clientX - startX;
      const now = performance.now();
      if (now > lastT) speed = (e.clientX - lastX) / (now - lastT);   // px per ms, signed
      lastX = e.clientX; lastT = now;
      // a little buzz the moment you've dragged far enough to swipe
      if (!past && Math.abs(dx) > THRESHOLD) { past = true; buzz(12); }
      else if (past && Math.abs(dx) < THRESHOLD) past = false;
      card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
      yes.style.opacity = Math.max(0, dx / THRESHOLD);
      no.style.opacity = Math.max(0, -dx / THRESHOLD);
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      card.classList.remove("dragging");
      const flick = Math.abs(speed) > FLICK && Math.abs(dx) > FLICK_MIN && Math.sign(speed) === Math.sign(dx);
      if (dx > THRESHOLD || (flick && dx > 0)) swipe(card, "right");
      else if (dx < -THRESHOLD || (flick && dx < 0)) swipe(card, "left");
      else {
        card.classList.add("snap");   // springy snap back to the middle
        card.style.transform = "";
        yes.style.opacity = no.style.opacity = 0;
        setTimeout(() => card.classList.remove("snap"), 500);
      }
      dx = 0;
    };
    card.addEventListener("pointerup", end);
    card.addEventListener("pointercancel", end);
  }

  $("#ghost", root).addEventListener("click", () => swipe(stack.lastElementChild, "left"));
  $("#apply", root).addEventListener("click", () => swipe(stack.lastElementChild, "right"));
  render();
}

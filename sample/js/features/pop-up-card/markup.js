
import { SHAPES, PAPERS, LOOKS } from "./compose.js";
import { ALWAYS, thumbOf } from "./pictures.js";
export const TABS = ["words", "picture", "look", "paper", "shape"];
export const LIMIT = { title: 90, studio: 70, line: 90 };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const field = (key, label, more) => `<label class="popup__field popup__field--${key}"><span class="popup__label"><span>${label}</span><span class="popup__end" data-end="${key}" role="status"></span></span><input type="text" data-word="${key}" maxlength="${LIMIT[key] + 30}" ${more}>${key === "title" ? '<i class="popup__pen" aria-hidden="true"></i>' : ""}</label>`;
const panel = (key, body) => `<div class="popup__panel popup__panel--${key}" id="card-panel-${key}" data-panel="${key}" role="tabpanel" aria-labelledby="card-tab-${key}">${body}</div>`;
export const tile = (id, label) => `<button type="button" class="popup__tile" data-v="${id}" aria-pressed="false" aria-label="${label}"><img src="${thumbOf(id)}" alt="" width="72" height="72" decoding="async"></button>`;
export function markup(labelOf, mouse, featured) {
  const looks = Object.entries(LOOKS).map(([k, name]) => `<button type="button" class="popup__look" data-v="${k}" aria-pressed="false"><canvas width="2" height="2" aria-hidden="true"></canvas><span>${name}</span></button>`).join("");
  const papers = Object.entries(PAPERS).map(([k, p]) => `<button type="button" class="popup__slip" data-v="${k}" aria-pressed="false" style="--c:${p.bg};--i:${p.ink};--s:${p.sun}">${p.name}</button>`).join("");
  const shapes = Object.entries(SHAPES).map(([k, s]) => { const q = 1 / Math.max(s.w, s.h); return `<button type="button" class="popup__shape" data-v="${k}" aria-pressed="false"><i style="--w:${(s.w * q).toFixed(3)};--h:${(s.h * q).toFixed(3)}" aria-hidden="true"></i><span class="popup__shape-name">${s.name}</span><span class="popup__shape-use">${s.use}${s.also ? `<span>${s.also}</span>` : ""}</span></button>`; }).join("");
  return `
  <button type="button" class="popup__quiet popup__all" data-do="all"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 10h-13M8.5 5l-5 5 5 5"/></svg><span>Pictures</span></button>
  <div class="popup__back">
    <button type="button" class="popup__quiet" data-do="undo" disabled><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4 3 8l4 4M3.5 8H12a4.5 4.5 0 0 1 0 9H8"/></svg><span>Undo</span></button>
  </div>
  <div class="popup__table">
    <div class="popup__card" data-keys data-swipe tabindex="0" role="img" aria-label="Your card"><canvas class="popup__flat" width="2" height="2" aria-hidden="true"></canvas></div>
    <p class="popup__hint" aria-hidden="true">${mouse ? "Click" : "Tap"} the name and type yours.</p>
    <p class="popup__status" role="status"></p>
  </div>
  <div class="popup__desk">
    <div class="popup__tabs" role="tablist" aria-label="Change your card">${TABS.map((t, i) => `<button type="button" role="tab" id="card-tab-${t}" data-tab="${t}" aria-controls="card-panel-${t}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ""}>${cap(t)}</button>`).join("")}<span class="popup__dot" aria-hidden="true"></span></div>
    <div class="popup__panels" data-no-turn>
      ${panel("words", `<form class="popup__form" autocomplete="off">${field("title", "Project or product", 'enterkeyhint="next" autocapitalize="sentences" spellcheck="false"')}${field("studio", "Studio or brand", 'enterkeyhint="next" autocapitalize="words" spellcheck="false"')}${field("line", "One short line", 'placeholder="If you like" enterkeyhint="done" autocapitalize="sentences"')}<button type="submit" hidden>Done</button></form>`)}
      ${panel("picture", `<div class="popup__tiles" data-list="pic" role="group" aria-label="Choose a picture"><button type="button" class="popup__tile popup__tile--own" data-v="own" aria-pressed="false" aria-label="Choose your own picture"><svg viewBox="0 0 22 22" aria-hidden="true"><path d="M11 4v14M4 11h14"/></svg><span>Your own</span></button>${ALWAYS.map((id) => tile(id, labelOf(id))).join("")}</div>
        <div class="popup__zoom"><label for="card-zoom">Zoom</label><input id="card-zoom" type="range" min="60" max="220" value="100"><button type="button" class="popup__quiet" data-do="centre">Reset</button></div>
        <p class="popup__note">Your picture stays on this device. <a href="${featured}" data-featured hidden>Get featured</a></p><input type="file" accept="image/*" hidden>`)}
      ${panel("look", `<div class="popup__looks" data-list="look" role="group" aria-label="Choose a look">${looks}</div>`)}
      ${panel("paper", `<div class="popup__papers" data-list="paper" role="group" aria-label="Choose a paper">${papers}</div>`)}
      ${panel("shape", `<div class="popup__shapes" data-list="shape" role="group" aria-label="Choose a shape">${shapes}</div>`)}
    </div>
    <div class="popup__acts">
      <button type="button" class="popup__btn popup__btn--solid" data-save><span>Save card</span></button>
      <button type="button" class="popup__btn" data-share hidden>Share card</button>
      <button type="button" class="popup__btn popup__btn--film" data-film hidden><i class="popup__run" aria-hidden="true"></i><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg><span class="popup__film-name"><span data-film-text>Save film</span><small><b>Story<span> film</span>, </b>4 seconds</small></span></button>
    </div>
    <div class="popup__foot"><button type="button" class="popup__link" data-copy><span>Copy picture link</span></button><button type="button" class="popup__link" data-do="again" disabled>Start again</button></div>
  </div>
  <button type="button" class="popup__done" data-do="done">Done</button>`;
}

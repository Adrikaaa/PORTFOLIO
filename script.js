// Dark by default, with a light option that is remembered.
const root = document.documentElement;
const mode = document.getElementById("mode");
function labelMode() {
  mode.setAttribute("aria-label", root.classList.contains("light") ? "Switch to dark mode" : "Switch to light mode");
}
mode.addEventListener("click", () => {
  const light = root.classList.toggle("light");
  labelMode();
  try { localStorage.setItem("mode", light ? "light" : "dark"); } catch {}
});
labelMode();

// The clock on the cover shows the real time in Kolkata.
const clock = document.getElementById("clock");
const kolkata = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const tick = () => { clock.textContent = kolkata.format(new Date()); };
tick();
setInterval(tick, 1000);

// Marks the section being read in the side index.
const links = [...document.querySelectorAll(".index a")];
const parts = links.map((a) => document.querySelector(a.hash));
let queued = false;
function mark() {
  queued = false;
  const atEnd = innerHeight + scrollY >= document.body.scrollHeight - 4;
  let now = 0;
  parts.forEach((part, i) => { if (part.getBoundingClientRect().top < innerHeight * 0.4) now = i; });
  if (atEnd) now = parts.length - 1;
  links.forEach((a, i) => a.classList.toggle("on", i === now));
}
addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
mark();

// Keeps the open pull request's label right once it is merged or closed.
if (document.getElementById("pr272")) fetch("https://api.github.com/repos/ankurdotio/open-agent/pulls/272")
  .then((res) => (res.ok ? res.json() : null))
  .then((pr) => {
    if (pr && pr.state !== "open") document.getElementById("pr272").textContent = pr.merged ? "Merged" : "Closed";
  })
  .catch(() => {}); // offline or rate-limited: keep the label in the HTML

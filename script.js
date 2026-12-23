// Lamp in the hero: switches the room between lit and dark.
const lamp = document.getElementById("lamp");
lamp.addEventListener("click", () => {
  const dark = document.getElementById("top").classList.toggle("night");
  lamp.textContent = dark ? "Turn on the lamp" : "Turn off the lamp";
  lamp.setAttribute("aria-pressed", String(!dark));
});

// Keeps the open pull request's label right once it is merged or closed.
fetch("https://api.github.com/repos/ankurdotio/open-agent/pulls/272")
  .then((res) => (res.ok ? res.json() : null))
  .then((pr) => {
    if (!pr || pr.state === "open") return;
    const label = document.getElementById("pr272");
    label.textContent = pr.merged ? "Merged" : "Closed";
    label.classList.toggle("merged", pr.merged);
  })
  .catch(() => {}); // offline or rate-limited: keep the label in the HTML

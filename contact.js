// Opens the visitor's own email with the message filled in. Nothing is stored or sent from this page.
const TO = "adrikabanerje019@gmail.com";
document.getElementById("contact-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  const name = form.get("name").trim();
  const subject = encodeURIComponent(`Portfolio message from ${name}`);
  const body = encodeURIComponent(`${form.get("message").trim()}\n\n${name}\n${form.get("email").trim()}`);
  if (event.submitter?.value === "app") {
    location.href = `mailto:${TO}?subject=${subject}&body=${body}`;
  } else {
    window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${TO}&su=${subject}&body=${body}`, "_blank", "noopener");
  }
});

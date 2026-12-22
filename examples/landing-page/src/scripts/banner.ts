const banner = document.getElementById("cookie-banner")!;

if (!localStorage.getItem("cookie-ok")) banner.hidden = false;

document.getElementById("cookie-ok")!.addEventListener("click", () => {
  localStorage.setItem("cookie-ok", "1");
  banner.hidden = true;
});

document.getElementById("subscribe")!.addEventListener("click", async () => {
  const response = await fetch("/api/assinar", { method: "POST", headers: { "Content-Type": "application/json" } });
  const { url } = await response.json();
  if (url) window.location.assign(url);
});

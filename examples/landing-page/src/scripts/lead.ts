const form = document.getElementById("lead-form") as HTMLFormElement;
const status = document.getElementById("lead-status")!;

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const response = await fetch("/api/lead", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: data.get("name"),
      email: data.get("email"),
      cpf: data.get("cpf"),
      birthDate: data.get("birthDate"),
      newsletter: data.get("newsletter") === "on",
    }),
  });
  status.textContent = response.ok ? "Pronto! Confira o seu e-mail." : "Não deu certo. Tente de novo.";
});

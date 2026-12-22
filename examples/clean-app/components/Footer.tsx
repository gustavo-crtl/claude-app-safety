import Link from "next/link";

export function Footer() {
  return (
    <footer>
      <p>Learn With Us Cursos Online LTDA, CNPJ 11.222.333/0001-81</p>
      <p>Rua das Acácias, 120, São Paulo, SP, Brazil</p>
      <p>
        <a href="mailto:support@learnwithus.example">support@learnwithus.example</a>
      </p>
      <Link href="/privacy">Privacy and cookies</Link>
    </footer>
  );
}

import type { APIRoute } from "astro";
import { z } from "zod";
import { db, limiter } from "../../lib/server";

const leadSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(200),
  cpf: z.string().regex(/^\d{11}$/),
  birthDate: z.string().date(),
  newsletter: z.boolean(),
});

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const { success } = await limiter.limit(`lead:${clientAddress}`);
  if (!success) return Response.json({ error: "Muitas tentativas" }, { status: 429 });

  const parsed = leadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Dados inválidos" }, { status: 400 });

  const { error } = await db.from("leads").insert({
    name: parsed.data.name,
    email: parsed.data.email,
    cpf: parsed.data.cpf,
    birth_date: parsed.data.birthDate,
    newsletter: parsed.data.newsletter,
  });
  if (error) return Response.json({ error: "Não foi possível salvar" }, { status: 500 });
  return Response.json({ ok: true });
};

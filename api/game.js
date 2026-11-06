import { createHash, randomInt } from "node:crypto";
import { newRoom, join, act, view } from "../public/engine.mjs";
import { createStore } from "../server/store.mjs";

const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const validCode = (code) => /^[A-HJ-NP-Z2-9]{6}$/.test(code || "");
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () =>
  Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join(
    "",
  );
function playerId(req) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!/^[a-f0-9]{64}$/.test(token || ""))
    throw new Error("Sua sessão é inválida. Volte ao início.");
  return createHash("sha256").update(token).digest("hex");
}
function nameOf(value) {
  const name =
    typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (name.length < 2 || name.length > 20 || /[<>\x00-\x1f]/.test(name))
    throw new Error("Use um nome de 2 a 20 caracteres.");
  return name;
}
export async function handle(request) {
  try {
    if (!["GET", "POST"].includes(request.method))
      return json({ error: "Método não permitido." }, 405);
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin)
      return json({ error: "Origem não permitida." }, 403);
    const store = createStore();
    const url = new URL(request.url);
    if (request.method === "GET" && url.searchParams.get("health") === "1")
      return json({ mode: store.mode });
    const id = playerId(request);
    if (request.method === "GET") {
      const code = url.searchParams.get("code");
      if (!validCode(code))
        return json({ error: "Código de sala inválido." }, 400);
      const row = await store.get(code);
      if (!row || Date.parse(row.expires_at) < Date.now())
        return json({ error: "Sala não encontrada ou expirada." }, 404);
      return json({
        ...view(row.state, id),
        version: row.version,
        me: id,
        mode: store.mode,
      });
    }
    const text = await request.text();
    if (text.length > 2048) return json({ error: "Pedido muito grande." }, 413);
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      return json({ error: "Pedido inválido." }, 400);
    }
    if (!body || typeof body !== "object")
      return json({ error: "Pedido inválido." }, 400);
    if (body.type === "create") {
      const name = nameOf(body.name);
      for (let i = 0; i < 5; i++) {
        const code = newCode();
        const row = {
          code,
          state: newRoom(code, id, name),
          version: 1,
          expires_at: new Date(Date.now() + 86400000).toISOString(),
        };
        if (await store.create(row))
          return json(
            {
              ...view(row.state, id),
              version: row.version,
              me: id,
              mode: store.mode,
            },
            201,
          );
      }
      return json(
        { error: "Não foi possível criar a sala. Tente novamente." },
        503,
      );
    }
    if (!validCode(body.code))
      return json({ error: "Use o código de 6 caracteres da sala." }, 400);
    const row = await store.get(body.code);
    if (!row || Date.parse(row.expires_at) < Date.now())
      return json({ error: "Sala não encontrada ou expirada." }, 404);
    const before = row.version;
    if (body.type === "join") join(row.state, id, nameOf(body.name));
    else {
      if (!Number.isInteger(body.version) || body.version !== before)
        return json({ error: "A mesa mudou. Atualizando sua partida…" }, 409);
      act(row.state, id, body);
    }
    row.version++;
    row.expires_at = new Date(
      Date.now() + (row.state.players.length ? 86400000 : -1),
    ).toISOString();
    if (!(await store.save(row, before)))
      return json(
        { error: "Outra jogada chegou primeiro. Tente novamente." },
        409,
      );
    if (body.type === "leave") return json({ left: true });
    return json({
      ...view(row.state, id),
      version: row.version,
      me: id,
      mode: store.mode,
    });
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "TypeError")
      return json(
        { error: "Conexão indisponível. Tente novamente em instantes." },
        503,
      );
    return json(
      { error: error.message || "Não foi possível realizar a jogada." },
      400,
    );
  }
}
export default { fetch: handle };

import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../api/game.js";
const tokenA = "a".repeat(64),
  tokenB = "b".repeat(64),
  tokenC = "c".repeat(64);
async function call(token, body, query = "") {
  const res = await handle(
    new Request(`http://localhost:3000/api/game${query}`, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }),
  );
  return { status: res.status, data: await res.json() };
}
test("fluxo completo de sala, privacidade, reconexão e concorrência", async () => {
  const { status, data: room } = await call(tokenA, {
    type: "create",
    name: "Ana",
  });
  assert.equal(status, 201);
  assert.equal(room.phase, "lobby");
  const code = room.code;
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal((await call(tokenC, null, `?code=${code}`)).status, 400);
  const b = await call(tokenB, { type: "join", name: "Bia", code });
  assert.equal(b.data.players.length, 2);
  const a = await call(tokenA, null, `?code=${code}`);
  assert.equal(a.data.players.length, 2);
  const started = await call(tokenA, {
    type: "start",
    code,
    version: a.data.version,
  });
  assert.equal(started.data.hand.length, 7);
  const other = await call(tokenB, null, `?code=${code}`);
  assert.equal(other.data.hand.length, 7);
  assert.notDeepEqual(started.data.hand, other.data.hand);
  assert.ok(other.data.players.every((p) => !("hand" in p)));
  assert.ok(!("state" in other.data));
  const version = started.data.version;
  const [one, two] = await Promise.all([
    call(tokenA, { type: "draw", code, version }),
    call(tokenA, { type: "draw", code, version }),
  ]);
  assert.deepEqual([one.status, two.status].sort(), [200, 409]);
  const reconnected = await call(tokenA, null, `?code=${code}`);
  assert.equal(reconnected.status, 200);
  assert.equal(reconnected.data.me, room.me);
  assert.equal(reconnected.data.version, version + 1);
});
test("valida sessão, código, nome e JSON", async () => {
  assert.equal(
    (await call("bad", { type: "create", name: "Ana" })).status,
    400,
  );
  assert.equal(
    (await call(tokenA, { type: "create", name: "<script>" })).status,
    400,
  );
  assert.equal(
    (await call(tokenA, { type: "join", name: "Ana", code: "*" })).status,
    400,
  );
  const res = await handle(
    new Request("http://localhost:3000/api/game", {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenA}` },
      body: "{",
    }),
  );
  assert.equal(res.status, 400);
});
test("recusa requisição de outra origem", async () => {
  const res = await handle(
    new Request("http://localhost:3000/api/game", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenA}`,
        Origin: "https://example.com",
      },
      body: "{}",
    }),
  );
  assert.equal(res.status, 403);
});
test("saída do anfitrião transfere controle e remove acesso", async () => {
  const a = await call(tokenA, { type: "create", name: "Ana" });
  const code = a.data.code;
  const b = await call(tokenB, { type: "join", code, name: "Bia" });
  assert.equal(
    (await call(tokenA, { type: "leave", code, version: b.data.version }))
      .status,
    200,
  );
  const after = await call(tokenB, null, `?code=${code}`);
  assert.equal(after.data.owner, after.data.me);
  assert.equal(after.data.players.length, 1);
  assert.equal((await call(tokenA, null, `?code=${code}`)).status, 400);
});

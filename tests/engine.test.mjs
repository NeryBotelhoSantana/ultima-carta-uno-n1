import test from "node:test";
import assert from "node:assert/strict";
import {
  makeDeck,
  newRoom,
  join,
  start,
  act,
  canPlay,
  view,
} from "../public/engine.mjs";
const c = (id, color, value) => ({ id, color, value });
function game(n = 3) {
  const g = newRoom("ABC234", "a", "Ana");
  join(g, "b", "Bia");
  if (n === 3) join(g, "c", "Caio");
  start(g, "a");
  return g;
}
function fixed(n = 3) {
  const g = game(n);
  g.turn = 0;
  g.color = "red";
  g.discard = [c("top", "red", "5")];
  g.players[0].hand = [c("play", "red", "7"), c("spare", "blue", "1")];
  g.players[1].hand = [c("other", "blue", "2")];
  g.deck = [
    c("d1", "green", "3"),
    c("d2", "green", "4"),
    c("d3", "green", "5"),
    c("d4", "blue", "5"),
  ];
  return g;
}
test("baralho de 108 cartas únicas e distribuição de 7 cartas", () => {
  const deck = makeDeck();
  assert.equal(deck.length, 108);
  assert.equal(new Set(deck.map((c) => c.id)).size, 108);
  for (const color of ["red", "yellow", "green", "blue"])
    assert.equal(deck.filter((c) => c.color === color).length, 25);
  const g = game();
  assert.equal(
    g.players.every((p) => p.hand.length === 7),
    true,
  );
  assert.equal(g.deck.length, 86);
  assert.match(g.discard[0].value, /^\d$/);
});
test("somente anfitrião inicia e exige dois jogadores", () => {
  const g = newRoom("ABC234", "a", "Ana");
  assert.throws(() => start(g, "a"), /mais uma/);
  join(g, "b", "Bia");
  assert.throws(() => start(g, "b"), /Só quem/);
});
test("bloqueia jogadas fora de turno, carta alheia e cor incompatível", () => {
  const g = fixed();
  assert.throws(() => act(g, "b", { type: "draw" }), /sua vez/);
  assert.throws(
    () => act(g, "a", { type: "play", cardId: "other" }),
    /sua mão/,
  );
  assert.throws(
    () => act(g, "a", { type: "play", cardId: "spare" }),
    /Combine/,
  );
});
test("joga por cor, número e símbolo e protege mão adversária", () => {
  const g = fixed();
  act(g, "a", { type: "play", cardId: "play", sayUno: true });
  assert.equal(g.turn, 1);
  assert.equal(g.color, "red");
  const v = view(g, "a");
  assert.equal(v.hand.length, 1);
  assert.ok(v.players.every((p) => !("hand" in p)));
  assert.ok(!("deck" in v));
  assert.equal(canPlay(g, g.players[1], c("x", "green", "7")), true);
});
test("bloqueio e inversão com 2 e 3 pessoas", () => {
  for (const n of [2, 3]) {
    const g = fixed(n);
    g.players[0].hand[0].value = "skip";
    act(g, "a", { type: "play", cardId: "play" });
    assert.equal(g.turn, n === 2 ? 0 : 2);
    const r = fixed(n);
    r.players[0].hand[0].value = "reverse";
    act(r, "a", { type: "play", cardId: "play" });
    assert.equal(r.direction, -1);
    assert.equal(r.turn, n === 2 ? 0 : 2);
  }
});
test("+2 aplica compra e pula, sem acumular", () => {
  const g = fixed();
  g.players[0].hand[0].value = "draw2";
  act(g, "a", { type: "play", cardId: "play" });
  assert.equal(g.players[1].hand.length, 3);
  assert.equal(g.turn, 2);
});
test("+4 é rejeitado se houver cor atual e exige cor válida", () => {
  const g = fixed();
  g.players[0].hand.push(c("wild", "wild", "draw4"));
  assert.throws(
    () => act(g, "a", { type: "play", cardId: "wild", color: "blue" }),
    /Combine/,
  );
  g.players[0].hand.shift();
  assert.throws(
    () => act(g, "a", { type: "play", cardId: "wild", color: "pink" }),
    /Escolha/,
  );
  act(g, "a", { type: "play", cardId: "wild", color: "blue" });
  assert.equal(g.color, "blue");
  assert.equal(g.players[1].hand.length, 5);
  assert.equal(g.turn, 2);
});
test("compra uma carta jogável e só permite jogar essa carta ou passar", () => {
  const g = fixed();
  act(g, "a", { type: "draw" });
  assert.equal(g.drawn, "d4");
  assert.throws(() => act(g, "a", { type: "draw" }), /já comprou/);
  assert.throws(
    () => act(g, "a", { type: "play", cardId: "play" }),
    /carta comprada/,
  );
  act(g, "a", { type: "pass" });
  assert.equal(g.turn, 1);
  assert.equal(g.drawn, null);
});
test("compra incompatível passa automaticamente e não permite passar sem comprar", () => {
  const g = fixed();
  g.deck = [c("incompatible", "green", "8")];
  assert.throws(() => act(g, "a", { type: "pass" }), /antes de passar/);
  act(g, "a", { type: "draw" });
  assert.equal(g.turn, 1);
});
test("reutiliza descartes preservando a carta de cima", () => {
  const g = fixed();
  g.deck = [];
  g.discard.unshift(c("recycle", "green", "8"));
  act(g, "a", { type: "draw" });
  assert.equal(g.discard.length, 1);
  assert.equal(g.discard[0].id, "top");
  assert.ok(g.players[0].hand.some((x) => x.id === "recycle"));
});
test("aviso UNO, captura e fim da janela na próxima jogada", () => {
  const g = fixed();
  act(g, "a", { type: "play", cardId: "play" });
  assert.equal(g.uno.id, "a");
  act(g, "b", { type: "catch" });
  assert.equal(g.players[0].hand.length, 3);
  assert.equal(g.uno, null);
  const h = fixed();
  act(h, "a", { type: "play", cardId: "play" });
  act(h, "a", { type: "uno" });
  assert.equal(h.uno, null);
  const j = fixed();
  act(j, "a", { type: "play", cardId: "play" });
  act(j, "b", { type: "draw" });
  assert.equal(j.uno, null);
});
test("encerra rodada, aplica penalidade final, soma pontos uma vez e permite revanche", () => {
  const g = fixed(2);
  g.players[0].hand = [c("play", "red", "draw2")];
  act(g, "a", { type: "play", cardId: "play" });
  assert.equal(g.phase, "finished");
  assert.equal(g.winner, "a");
  assert.equal(g.players[1].hand.length, 3);
  assert.equal(g.players[0].wins, 1);
  assert.equal(g.players[0].points, 12);
  assert.throws(() => act(g, "a", { type: "draw" }), /início/);
  start(g, "a");
  assert.equal(g.players[0].wins, 1);
  assert.equal(g.players[0].points, 12);
  assert.equal(g.round, 2);
});
test("capacidade, nomes duplicados, entrada tardia e saída durante rodada", () => {
  const g = newRoom("ABC234", "a", "Ana");
  assert.throws(() => join(g, "b", "ana"), /nome/);
  for (let i = 1; i < 6; i++) join(g, `p${i}`, `Pessoa ${i}`);
  assert.throws(() => join(g, "full", "Outro"), /6 jogadores/);
  start(g, "a");
  assert.throws(() => join(g, "late", "Atrasado"), /já começou/);
  assert.throws(() => act(g, "a", { type: "leave" }), /andamento/);
});
test("100 rodadas simuladas conservam as 108 cartas e terminam sem jogada inválida", () => {
  for (let round = 0; round < 100; round++) {
    const g = game(round % 2 === 0 ? 2 : 3);
    let moves = 0;
    while (g.phase === "playing" && moves++ < 5000) {
      const p = g.players[g.turn];
      const options = p.hand.filter(
        (c) => (g.drawn === null || g.drawn === c.id) && canPlay(g, p, c),
      );
      if (options.length)
        act(g, p.id, {
          type: "play",
          cardId: options[0].id,
          color: "blue",
          sayUno: true,
        });
      else act(g, p.id, { type: g.drawn === null ? "draw" : "pass" });
      const all = [
        ...g.deck,
        ...g.discard,
        ...g.players.flatMap((p) => p.hand),
      ];
      assert.equal(all.length, 108);
      assert.equal(new Set(all.map((c) => c.id)).size, 108);
    }
    assert.equal(g.phase, "finished");
    assert.equal(g.players.filter((p) => p.hand.length === 0).length, 1);
  }
});

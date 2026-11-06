export const COLORS = ["red", "yellow", "green", "blue"];
export const COLOR_NAMES = {
  red: "Vermelho",
  yellow: "Amarelo",
  green: "Verde",
  blue: "Azul",
  wild: "Coringa",
};
export const SYMBOLS = {
  skip: "⊘",
  reverse: "⇄",
  draw2: "+2",
  wild: "✦",
  draw4: "+4",
};
export const label = (c) =>
  `${COLOR_NAMES[c.color]} ${SYMBOLS[c.value] || c.value}`;
const assert = (ok, message) => {
  if (!ok) throw new Error(message);
};
export function shuffle(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    // Rejection sampling avoids modulo bias when choosing a card.
    const limit = Math.floor(4294967296 / (i + 1)) * (i + 1);
    let n;
    do {
      n = crypto.getRandomValues(new Uint32Array(1))[0];
    } while (n >= limit);
    const j = n % (i + 1);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
export function makeDeck() {
  const cards = [];
  const add = (color, value) =>
    cards.push({ id: String(cards.length), color, value });
  for (const color of COLORS) {
    add(color, "0");
    for (let copy = 0; copy < 2; copy++)
      for (const value of [
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
        "7",
        "8",
        "9",
        "skip",
        "reverse",
        "draw2",
      ])
        add(color, value);
  }
  for (let i = 0; i < 4; i++) {
    add("wild", "wild");
    add("wild", "draw4");
  }
  return shuffle(cards);
}
export function log(g, text) {
  g.history.unshift(text);
  g.history = g.history.slice(0, 30);
}
export function newRoom(code, id, name) {
  return {
    code,
    phase: "lobby",
    owner: id,
    players: [{ id, name, hand: [], wins: 0, points: 0 }],
    history: ["Sala criada. Convide seus amigos."],
    round: 0,
    turn: 0,
    direction: 1,
    deck: [],
    discard: [],
    color: "red",
    drawn: null,
    uno: null,
    winner: null,
  };
}
export function join(g, id, name) {
  if (g.players.some((p) => p.id === id)) return;
  assert(g.phase === "lobby", "A partida já começou. Aguarde a próxima sala.");
  assert(g.players.length < 6, "Esta sala já tem 6 jogadores.");
  assert(
    !g.players.some(
      (p) =>
        p.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR"),
    ),
    "Este nome já está na sala. Escolha outro.",
  );
  g.players.push({ id, name, hand: [], wins: 0, points: 0 });
  log(g, `${name} entrou na sala.`);
}
function next(g, steps = 1) {
  return (
    (g.turn + g.direction * steps + g.players.length * 4) % g.players.length
  );
}
function advance(g, steps = 1) {
  g.turn = next(g, steps);
  g.drawn = null;
}
function take(g, index, amount) {
  const got = [];
  for (let i = 0; i < amount; i++) {
    if (!g.deck.length && g.discard.length > 1) {
      const top = g.discard.pop();
      g.deck = shuffle(g.discard);
      g.discard = [top];
    }
    if (!g.deck.length) break;
    const c = g.deck.pop();
    g.players[index].hand.push(c);
    got.push(c);
  }
  return got;
}
export function canPlay(g, player, card) {
  const top = g.discard.at(-1);
  if (!top) return false;
  if (card.value === "draw4")
    return !player.hand.some((c) => c.color === g.color);
  return (
    card.color === "wild" || card.color === g.color || card.value === top.value
  );
}
export function start(g, id) {
  assert(id === g.owner, "Só quem criou a sala pode iniciar.");
  assert(
    g.phase === "lobby" || g.phase === "finished",
    "A partida já está em andamento.",
  );
  assert(g.players.length >= 2, "Aguarde pelo menos mais uma pessoa.");
  g.deck = makeDeck();
  g.discard = [];
  g.direction = 1;
  g.drawn = null;
  g.uno = null;
  g.winner = null;
  for (const p of g.players) p.hand = [];
  for (let i = 0; i < 7; i++)
    for (let p = 0; p < g.players.length; p++) take(g, p, 1);
  // Regra da mesa: a carta de abertura é sempre um número.
  const initial = g.deck.findIndex((c) => /^\d$/.test(c.value));
  g.discard.push(g.deck.splice(initial, 1)[0]);
  g.color = g.discard[0].color;
  g.turn = g.round % g.players.length;
  g.round++;
  g.phase = "playing";
  log(g, `Rodada ${g.round}: ${g.players[g.turn].name} começa.`);
}
export function act(g, id, action) {
  const index = g.players.findIndex((p) => p.id === id);
  assert(index >= 0, "Você não está nesta sala.");
  if (action.type === "start") {
    start(g, id);
    return;
  }
  if (action.type === "leave") {
    assert(
      g.phase !== "playing",
      "A rodada está em andamento. Você pode voltar pelo mesmo navegador.",
    );
    const [p] = g.players.splice(index, 1);
    if (g.owner === id) g.owner = g.players[0]?.id || null;
    log(g, `${p.name} saiu.`);
    return;
  }
  assert(g.phase === "playing", "Aguarde o início da rodada.");
  const p = g.players[index];
  if (action.type === "uno") {
    assert(
      p.hand.length === 1 && g.uno?.id === id,
      "O aviso de UNO fica disponível quando resta uma carta.",
    );
    g.uno = null;
    log(g, `${p.name} falou UNO!`);
    return;
  }
  if (action.type === "catch") {
    assert(g.uno && g.uno.id !== id, "Ninguém esqueceu de avisar UNO.");
    const target = g.players.findIndex((x) => x.id === g.uno.id);
    take(g, target, 2);
    log(g, `${p.name} pegou ${g.players[target].name} sem UNO: +2 cartas.`);
    g.uno = null;
    return;
  }
  assert(g.turn === index, "Ainda não é a sua vez.");
  if (action.type === "draw") {
    assert(!g.drawn, "Você já comprou. Jogue a carta comprada ou passe.");
    if (g.uno?.id !== id) g.uno = null;
    const [card] = take(g, index, 1);
    log(g, `${p.name} comprou uma carta.`);
    if (card && canPlay(g, p, card)) g.drawn = card.id;
    else advance(g);
    return;
  }
  if (action.type === "pass") {
    assert(g.drawn !== null, "Compre uma carta antes de passar.");
    advance(g);
    log(g, `${p.name} passou.`);
    return;
  }
  assert(action.type === "play", "Jogada desconhecida.");
  const pos = p.hand.findIndex((c) => c.id === action.cardId);
  assert(pos >= 0, "Esta carta não está na sua mão.");
  const card = p.hand[pos];
  assert(
    g.drawn === null || g.drawn === card.id,
    "Após comprar, você só pode jogar a carta comprada.",
  );
  assert(
    canPlay(g, p, card),
    "Combine a cor, o número ou o símbolo. O +4 exige não ter a cor atual.",
  );
  if (card.color === "wild")
    assert(COLORS.includes(action.color), "Escolha uma cor para o coringa.");
  if (g.uno?.id !== id) g.uno = null;
  p.hand.splice(pos, 1);
  g.discard.push(card);
  g.color = card.color === "wild" ? action.color : card.color;
  log(
    g,
    `${p.name} jogou ${label(card)}${card.color === "wild" ? ` e escolheu ${COLOR_NAMES[g.color].toLowerCase()}` : ""}.`,
  );
  g.uno = p.hand.length === 1 && !action.sayUno ? { id } : null;
  if (p.hand.length === 1 && action.sayUno) log(g, `${p.name} falou UNO!`);
  let steps = 1;
  if (card.value === "reverse") {
    g.direction *= -1;
    if (g.players.length === 2) steps = 2;
  }
  if (card.value === "skip") steps = 2;
  if (card.value === "draw2" || card.value === "draw4") {
    const count = card.value === "draw2" ? 2 : 4;
    const target = next(g);
    take(g, target, count);
    log(g, `${g.players[target].name} comprou ${count} e perdeu a vez.`);
    steps = 2;
  }
  if (!p.hand.length) {
    g.phase = "finished";
    g.winner = id;
    p.wins++;
    const points = g.players
      .flatMap((x) => x.hand)
      .reduce(
        (sum, c) =>
          sum +
          (/^\d$/.test(c.value)
            ? Number(c.value)
            : c.color === "wild"
              ? 50
              : 20),
        0,
      );
    p.points += points;
    g.uno = null;
    g.drawn = null;
    log(g, `${p.name} venceu e marcou ${points} pontos!`);
  } else advance(g, steps);
}
export function view(g, id) {
  const me = g.players.find((p) => p.id === id);
  assert(me, "Você não está nesta sala.");
  return {
    code: g.code,
    phase: g.phase,
    owner: g.owner,
    round: g.round,
    direction: g.direction,
    turn: g.players[g.turn]?.id,
    color: g.color,
    top: g.discard.at(-1),
    deckCount: g.deck.length,
    hand: me.hand,
    drawn: g.drawn,
    uno: g.uno,
    winner: g.winner,
    history: g.history,
    players: g.players.map(({ hand, ...p }) => ({ ...p, count: hand.length })),
    playable:
      g.phase === "playing" && g.players[g.turn]?.id === id
        ? me.hand
            .filter(
              (c) =>
                (g.drawn === null || g.drawn === c.id) && canPlay(g, me, c),
            )
            .map((c) => c.id)
        : [],
  };
}

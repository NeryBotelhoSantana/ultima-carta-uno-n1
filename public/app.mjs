import {
  newRoom,
  join,
  start,
  act,
  view,
  canPlay,
  COLORS,
  COLOR_NAMES,
  SYMBOLS,
  label,
} from "./engine.mjs";
const $ = (id) => document.getElementById(id);
const getSaved = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const save = (key, value) => {
  try {
    value === null
      ? localStorage.removeItem(key)
      : localStorage.setItem(key, value);
  } catch {
    notify(
      "O navegador não permitiu salvar a sessão. Evite recarregar durante a partida.",
    );
  }
};
let token = getSaved("uc-token");
if (!/^[a-f0-9]{64}$/.test(token || "")) {
  token = [...crypto.getRandomValues(new Uint8Array(32))]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
  save("uc-token", token);
}
let state = null,
  demo = null,
  busy = false,
  selected = null,
  pollTimer,
  botTimer,
  epoch = 0,
  online = true,
  audio = null,
  sound = false;
$("name").value = getSaved("uc-name") || "";
const invite = new URL(location.href).searchParams.get("sala");
if (invite) $("code").value = invite.slice(0, 6).toUpperCase();
function notify(message) {
  $("notice").textContent = message;
}
function name() {
  const input = $("name");
  input.value = input.value.trim();
  if (!input.reportValidity()) return null;
  save("uc-name", input.value);
  return input.value;
}
async function api(body, code) {
  const response = await fetch(
    `/api/game${body ? "" : `?code=${encodeURIComponent(code)}`}`,
    {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    },
  );
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("O servidor não respondeu. Tente novamente.");
  }
  if (!response.ok) {
    const error = new Error(data.error || "Não foi possível acessar a sala.");
    error.status = response.status;
    throw error;
  }
  return data;
}
function accept(data) {
  if (state?.code === data.code && state.version > data.version) return;
  const changed = !state || data.version !== state.version;
  const wasTurn = state?.turn === state?.me;
  state = data;
  if (changed) {
    render();
    if (state.turn === state.me && !wasTurn && state.phase === "playing")
      beep();
  }
}
async function enter(type) {
  if (busy) return;
  const playerName = name();
  if (!playerName) return;
  busy = true;
  $("create").disabled = true;
  $("join-form").querySelector("button").disabled = true;
  notify("Conectando à mesa…");
  try {
    const data = await api({
      type,
      name: playerName,
      code: $("code").value.trim().toUpperCase(),
    });
    demo = null;
    state = null;
    accept(data);
    save("uc-room", data.code);
    notify("");
    polling();
  } catch (e) {
    notify(message(e));
  } finally {
    busy = false;
    $("create").disabled = false;
    $("join-form").querySelector("button").disabled = false;
  }
}
function message(e) {
  return e.name === "TimeoutError" || e.name === "TypeError"
    ? "Sem conexão com a mesa. Confira sua internet e tente novamente."
    : e.message;
}
async function action(type, extra = {}) {
  if (busy || !state) return;
  busy = true;
  const ticket = epoch;
  try {
    if (demo) {
      act(demo, "me", { type, ...extra });
      updateDemo();
    } else {
      const data = await api({
        type,
        code: state.code,
        version: state.version,
        ...extra,
      });
      if (ticket !== epoch) return;
      if (data.left) {
        home();
        return;
      }
      accept(data);
    }
    notify("");
    beep();
  } catch (e) {
    notify(message(e));
    if (e.status === 409) await refresh();
  } finally {
    busy = false;
  }
}
async function refresh() {
  if (!state || demo) return;
  const ticket = epoch,
    code = state.code;
  try {
    const data = await api(null, code);
    if (ticket !== epoch) return;
    if (!online) {
      online = true;
      notify("Conexão restabelecida.");
    }
    accept(data);
  } catch (e) {
    if (ticket !== epoch) return;
    if (e.status === 404) {
      home();
      notify(message(e));
      return;
    }
    online = false;
    notify("Conexão interrompida. Tentando voltar à mesa…");
  }
}
function polling() {
  clearTimeout(pollTimer);
  const tick = async () => {
    await refresh();
    if (state && !demo)
      pollTimer = setTimeout(tick, document.hidden ? 6000 : 1500);
  };
  pollTimer = setTimeout(tick, 1500);
}
function home() {
  epoch++;
  clearTimeout(pollTimer);
  clearTimeout(botTimer);
  demo = null;
  state = null;
  save("uc-room", null);
  $("room").hidden = true;
  $("home").hidden = false;
  notify("");
  history.replaceState(null, "", "/");
}
function textElement(tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}
function cardElement(c, playable = false, isButton = false) {
  const el = document.createElement(isButton ? "button" : "div");
  el.className = `card ${c.color}${playable ? " playable" : ""}`;
  const symbol = SYMBOLS[c.value] || c.value;
  el.append(
    textElement("span", symbol),
    textElement("b", symbol),
    textElement("small", symbol),
  );
  if (isButton) {
    el.disabled = !playable;
    el.setAttribute("aria-label", `Jogar ${label(c)}`);
    el.addEventListener("click", () => {
      if (busy) return;
      if (c.color === "wild") {
        selected = c.id;
        $("colors").showModal();
      } else action("play", { cardId: c.id, sayUno: $("say-uno").checked });
    });
  } else {
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", label(c));
  }
  return el;
}
function render() {
  const s = state;
  if (!s) return;
  $("home").hidden = true;
  $("room").hidden = false;
  const isLobby = s.phase === "lobby",
    isPlaying = s.phase === "playing",
    mine = s.turn === s.me,
    owner = s.owner === s.me;
  $("room-title").textContent = demo ? "Mesa de treino" : `Sala ${s.code}`;
  $("room-subtitle").textContent = demo
    ? "Você e dois adversários virtuais · só neste dispositivo"
    : `${s.players.length} de 6 pessoas${s.round ? ` · Rodada ${s.round}` : ""}${s.mode === "local" ? " · Servidor local" : ""}`;
  $("share").hidden = Boolean(demo);
  $("leave").textContent = isPlaying && !demo ? "Voltar ao início" : "Sair";
  $("lobby").hidden = !isLobby;
  $("playing").hidden = isLobby;
  $("result").hidden = s.phase !== "finished";
  $("hand-section").hidden = !isPlaying;
  $("lobby-code").textContent = s.code;
  $("start").hidden = !owner;
  $("start").disabled = s.players.length < 2;
  $("lobby-hint").textContent = owner
    ? s.players.length < 2
      ? "Mais uma pessoa e a mesa está pronta."
      : "Todos chegaram? Você já pode começar."
    : "A pessoa que criou a sala vai iniciar a partida.";
  $("restart").hidden = !owner;
  if (s.winner)
    $("winner").textContent =
      s.winner === s.me
        ? "Você ficou sem cartas!"
        : `${s.players.find((p) => p.id === s.winner)?.name} venceu!`;
  $("opponents").replaceChildren(
    ...s.players
      .filter((p) => p.id !== s.me)
      .map((p) => {
        const el = textElement(
          "div",
          "",
          `opponent${p.id === s.turn && isPlaying ? " active" : ""}`,
        );
        el.append(
          textElement("div", p.name.slice(0, 1).toUpperCase(), "avatar"),
          textElement("div", p.name, "name"),
          textElement(
            "div",
            isLobby ? "Na sala" : `${p.count} carta${p.count === 1 ? "" : "s"}`,
            "count",
          ),
        );
        return el;
      }),
  );
  $("turn-label").textContent =
    s.phase === "finished"
      ? "Rodada encerrada"
      : mine
        ? "Sua vez. Qual vai ser?"
        : `Vez de ${s.players.find((p) => p.id === s.turn)?.name || ""}`;
  $("direction").textContent =
    s.direction === 1 ? "Sentido horário ↻" : "Sentido anti-horário ↺";
  $("discard").replaceChildren(...(s.top ? [cardElement(s.top)] : []));
  $("current-color").textContent = `Cor: ${COLOR_NAMES[s.color]}`;
  $("deck-count").textContent = `${s.deckCount} no monte`;
  $("draw-pile").disabled = !isPlaying || !mine || s.drawn !== null;
  $("table-hint").textContent = !isPlaying
    ? ""
    : mine
      ? s.drawn !== null
        ? "Jogue a carta que comprou ou passe a vez."
        : s.playable.length
          ? "Jogue uma carta destacada ou compre uma."
          : "Sem combinação? Compre uma carta no monte."
      : "A mesa se atualiza automaticamente.";
  $("hand-title").textContent = `Suas cartas (${s.hand.length})`;
  $("hand").replaceChildren(
    ...s.hand.map((c) => cardElement(c, s.playable.includes(c.id), true)),
  );
  $("pass").hidden = !isPlaying || !mine || s.drawn === null;
  $("uno").disabled = !isPlaying || s.uno?.id !== s.me;
  $("say-uno").disabled = s.hand.length !== 2 || !mine;
  if (s.hand.length !== 2) $("say-uno").checked = false;
  $("catch").hidden = !isPlaying || !s.uno || s.uno.id === s.me;
  $("players").replaceChildren(
    ...s.players.map((p) => {
      const row = document.createElement("li");
      const info = textElement(
        "span",
        `${p.name}${p.id === s.me ? " (você)" : ""}`,
      );
      info.append(
        textElement(
          "small",
          `${p.wins} vitória${p.wins === 1 ? "" : "s"} · ${p.points} pontos${p.id === s.owner ? " · Anfitrião" : ""}`,
        ),
      );
      row.append(info, textElement("span", isLobby ? "—" : String(p.count)));
      return row;
    }),
  );
  $("history").replaceChildren(
    ...s.history.slice(0, 8).map((line) => textElement("li", line)),
  );
}
function updateDemo() {
  clearTimeout(botTimer);
  const before = state?.version || 0;
  accept({ ...view(demo, "me"), me: "me", version: before + 1, mode: "demo" });
  if (demo.phase === "playing" && demo.players[demo.turn].id !== "me")
    botTimer = setTimeout(botMove, 1100);
}
function botMove() {
  if (!demo || demo.phase !== "playing") return;
  const p = demo.players[demo.turn];
  if (p.id === "me") return;
  if (demo.uno?.id === p.id) act(demo, p.id, { type: "uno" });
  const options = p.hand.filter(
    (c) => (demo.drawn === null || demo.drawn === c.id) && canPlay(demo, p, c),
  );
  if (options.length) {
    const c = options[0];
    const color = [...COLORS].sort(
      (a, b) =>
        p.hand.filter((x) => x.color === b).length -
        p.hand.filter((x) => x.color === a).length,
    )[0];
    act(demo, p.id, { type: "play", cardId: c.id, color, sayUno: true });
  } else act(demo, p.id, { type: demo.drawn !== null ? "pass" : "draw" });
  updateDemo();
}
function beep() {
  if (!sound || !audio || audio.state !== "running") return;
  const osc = audio.createOscillator(),
    volume = audio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(620, audio.currentTime);
  osc.frequency.exponentialRampToValueAtTime(360, audio.currentTime + 0.1);
  volume.gain.setValueAtTime(0.035, audio.currentTime);
  volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.13);
  osc.connect(volume);
  volume.connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.14);
}
$("create").onclick = () => enter("create");
$("join-form").onsubmit = (event) => {
  event.preventDefault();
  enter("join");
};
$("demo").onclick = () => {
  const playerName = name();
  if (!playerName) return;
  epoch++;
  clearTimeout(pollTimer);
  state = null;
  demo = newRoom("TREINO", "me", playerName);
  join(demo, "bot-1", playerName.toLowerCase() === "lia" ? "Lia (bot)" : "Lia");
  join(
    demo,
    "bot-2",
    playerName.toLowerCase() === "caio" ? "Caio (bot)" : "Caio",
  );
  start(demo, "me");
  notify("Modo de treino: os adversários são virtuais.");
  updateDemo();
};
$("start").onclick = () => action("start");
$("restart").onclick = () => action("start");
$("draw-pile").onclick = () => action("draw");
$("pass").onclick = () => action("pass");
$("uno").onclick = () => action("uno");
$("catch").onclick = () => action("catch");
$("leave").onclick = () => {
  if (demo) {
    home();
    return;
  }
  if (state.phase === "playing") {
    // Preserve membership and token so a rejoin on the same browser restores the hand.
    epoch++;
    clearTimeout(pollTimer);
    state = null;
    $("room").hidden = true;
    $("home").hidden = false;
    notify("Sua mão continua salva. Use o código da sala para voltar.");
  } else action("leave");
};
$("share").onclick = async () => {
  const link = `${location.origin}/?sala=${state.code}`;
  try {
    await navigator.clipboard.writeText(link);
    notify("Convite copiado. Envie para seus amigos.");
  } catch {
    notify(`Envie este convite: ${link}`);
  }
};
for (const button of document.querySelectorAll("[data-color]"))
  button.onclick = () => {
    $("colors").close();
    const cardId = selected;
    selected = null;
    action("play", {
      cardId,
      color: button.dataset.color,
      sayUno: $("say-uno").checked,
    });
  };
$("cancel-color").onclick = () => {
  $("colors").close();
  selected = null;
};
$("colors").addEventListener("cancel", () => {
  selected = null;
});
$("rules-open").onclick = () => $("rules").showModal();
$("rules-close").onclick = () => $("rules").close();
$("sound").onclick = async () => {
  if (!sound) {
    try {
      audio ||= new AudioContext();
      await audio.resume();
      sound = audio.state === "running";
    } catch {
      notify("Este navegador não conseguiu ativar o áudio.");
      return;
    }
  } else sound = false;
  $("sound").textContent = sound ? "Som ligado" : "Som desligado";
  $("sound").setAttribute("aria-pressed", String(sound));
  beep();
};
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && state && !demo && !busy) refresh();
});
window.addEventListener("online", () => {
  if (state && !demo && !busy) refresh();
});
async function boot() {
  try {
    const response = await fetch("/api/game?health=1", {
      signal: AbortSignal.timeout(10000),
    });
    const health = await response.json();
    $("mode").textContent =
      health.mode === "local"
        ? "Modo local: as salas funcionam enquanto este servidor estiver aberto."
        : health.mode === "online"
          ? "Salas online prontas. Sem cadastro."
          : "Salas online em configuração. O treino já está disponível.";
  } catch {
    $("mode").textContent =
      "Salas indisponíveis no momento. Você pode jogar no treino.";
  }
  const saved = getSaved("uc-room");
  if (saved && (!invite || invite === saved)) {
    try {
      accept(await api(null, saved));
      notify("Você voltou à sua mesa.");
      polling();
    } catch (e) {
      if (e.status === 404) save("uc-room", null);
      notify(
        "Não foi possível voltar automaticamente. Use o código para tentar de novo.",
      );
    }
  }
}
boot();

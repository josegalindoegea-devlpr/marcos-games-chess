/* KRONOS CHESS — Main Application Controller */
(function () {
  const E = window.KronosEngine;
  const A = window.KronosAssets;
  const B = window.KronosBots;
  const O = window.KronosOpenings;
  const AN = window.KronosAnalysis;
  const SND = window.KronosAudio;

  // === PERSISTENT PROFILE & SETTINGS ===
  const STORAGE_KEY = "kronos_chess_v2_profile";
  let profile = loadProfile();

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          elo: typeof parsed.elo === "number" ? parsed.elo : 1000,
          games: Array.isArray(parsed.games) ? parsed.games : [],
          settings: {
            theme: parsed.settings?.theme || "wood",
            showCoords: parsed.settings?.showCoords !== false,
            showLegal: parsed.settings?.showLegal !== false,
            sound: parsed.settings?.sound !== false
          }
        };
      }
    } catch (_) {}
    return {
      elo: 1000,
      games: [],
      settings: { theme: "wood", showCoords: true, showLegal: true, sound: true }
    };
  }

  function saveProfile() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch (_) {}
  }

  // === GAME SESSION STATE ===
  let session = null;
  let selectedBotId = "crazy_baby";
  let selectedBotColor = "w";
  let selectedBotTime = "0";
  let selectedLocalTime = "0";

  let selectedSquare = null;
  let legalTargets = [];
  let flipped = false;
  let heatmapActive = false;
  let hintMove = null;
  let pendingPromo = null;

  // View / Review index: null means live position, otherwise index into session.history (0 = initial, k = after k-th move)
  let viewPly = null;
  let analysisResult = null;
  let analysisRunning = false;
  let retryState = null; // For "Rebobinar y Redimir"

  // Clock timer
  let clockInterval = null;
  let aiTimeout = null;

  // === DOM HELPERS ===
  const $ = id => document.getElementById(id);
  const qs = sel => document.querySelector(sel);
  const qsa = sel => Array.from(document.querySelectorAll(sel));

  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.add("hidden"), 2600);
  }

  // === ROUTER ===
  function switchView(viewName) {
    qsa(".view").forEach(v => v.classList.remove("active"));
    qsa(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.view === viewName));
    const el = $("view-" + viewName);
    if (el) el.classList.add("active");

    if (viewName === "home") renderHome();
    if (viewName === "bots") renderBotArena();
    if (viewName === "play" && !session) {
      // Auto-start a default bot game if user clicks Tablero directly
      startBotGame();
    }
  }

  // === APPLY SETTINGS ===
  function applySettings() {
    document.body.setAttribute("data-theme", profile.settings.theme);
    SND.setEnabled(profile.settings.sound);
    $("icon-sound-on").classList.toggle("hidden", !profile.settings.sound);
    $("icon-sound-off").classList.toggle("hidden", profile.settings.sound);
    $("set-show-coords").checked = profile.settings.showCoords;
    $("set-show-legal").checked = profile.settings.showLegal;
    $("set-sound-enabled").checked = profile.settings.sound;
    qsa(".theme-option").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.theme === profile.settings.theme);
    });
    if (session) renderBoard();
  }

  // === HOME VIEW ===
  function renderHome() {
    $("header-player-elo").textContent = profile.elo;
    $("home-stat-elo").textContent = profile.elo;
    $("home-stat-games").textContent = profile.games.length;
    $("home-stat-openings").textContent = O.totalLines + "+";
    const wins = profile.games.filter(g => g.result === "Victoria").length;
    const rate = profile.games.length ? Math.round((wins / profile.games.length) * 100) : 0;
    $("home-stat-winrate").textContent = rate + "%";

    $("btn-resume-game").classList.toggle("hidden", !session);

    const list = $("home-history-list");
    if (profile.games.length === 0) {
      list.innerHTML = `<p class="muted">Aún no has completado ninguna partida. Elige un rival en la Arena de Bots para comenzar.</p>`;
      return;
    }
    list.innerHTML = profile.games.slice(0, 10).map(g => {
      const cls = g.result === "Victoria" ? "res-win" : (g.result === "Derrota" ? "res-loss" : "res-draw");
      return `
        <div class="history-row">
          <strong>${escapeHtml(g.opponent)}</strong>
          <span class="muted">${escapeHtml(g.reason)} (${g.moves} jug.)</span>
          <span class="res-tag ${cls}">${g.result}</span>
          <span class="muted" style="text-align:right">${g.date}</span>
        </div>
      `;
    }).join("");
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  // === BOT ARENA ===
  function renderBotArena() {
    const grid = $("bot-grid");
    grid.innerHTML = B.LIST.map(bot => {
      const sel = bot.id === selectedBotId ? "selected" : "";
      const anom = bot.isAnomaly ? "anomaly" : "";
      return `
        <button class="bot-card ${sel}" data-bot="${bot.id}">
          <div class="bot-avatar-lg">${bot.avatar}</div>
          <div class="bot-card-info">
            <div class="bot-card-top">
              <span class="bot-card-name">${bot.name}</span>
              <span class="bot-elo-badge ${anom}">${bot.displayElo}</span>
            </div>
            <div class="bot-style-tag">${bot.style}</div>
            <p class="bot-card-bio">${bot.bio}</p>
          </div>
        </button>
      `;
    }).join("");

    qsa(".bot-card").forEach(card => {
      card.addEventListener("click", () => {
        selectedBotId = card.dataset.bot;
        renderBotArena();
      });
    });

    const bot = B.getById(selectedBotId);
    $("selected-bot-preview").innerHTML = `
      <div class="preview-head">
        <div class="bot-avatar-lg">${bot.avatar}</div>
        <div>
          <div class="bot-card-name">${bot.name} <span class="bot-elo-badge ${bot.isAnomaly ? "anomaly" : ""}">${bot.displayElo}</span></div>
          <div class="bot-style-tag">${bot.style}</div>
        </div>
      </div>
      <p class="preview-quote">"${bot.quote}"</p>
    `;
  }

  // === START GAMES ===
  function parseTimeSpec(spec) {
    if (!spec || spec === "0") return { enabled: false, base: 0, inc: 0 };
    const [b, i] = spec.split("-").map(Number);
    return { enabled: true, base: b, inc: i || 0 };
  }

  function startBotGame() {
    const bot = B.getById(selectedBotId);
    let humanColor = selectedBotColor;
    if (humanColor === "random") humanColor = Math.random() < 0.5 ? "w" : "b";
    const timeCfg = parseTimeSpec(selectedBotTime);

    initSession({
      mode: "bot",
      bot,
      humanColor,
      whiteName: humanColor === "w" ? "Tú" : bot.name,
      blackName: humanColor === "b" ? "Tú" : bot.name,
      whiteElo: humanColor === "w" ? `${profile.elo} ELO` : bot.displayElo,
      blackElo: humanColor === "b" ? `${profile.elo} ELO` : bot.displayElo,
      whiteAvatar: humanColor === "w" ? A.makeAvatarSVG("#263245", "#141b26", "TU", "#c9a259") : bot.avatar,
      blackAvatar: humanColor === "b" ? A.makeAvatarSVG("#263245", "#141b26", "TU", "#c9a259") : bot.avatar,
      timeCfg,
      autoFlip: false
    });
    flipped = humanColor === "b";
    showBotMessage(bot.name, bot.chat.start);
    switchView("play");
    renderAll();
    maybeTriggerAI();
  }

  function startLocalGame() {
    const wName = ($("local-white-name").value || "Blancas").trim();
    const bName = ($("local-black-name").value || "Negras").trim();
    const timeCfg = parseTimeSpec(selectedLocalTime);
    const autoFlip = $("local-auto-flip").checked;

    initSession({
      mode: "local",
      bot: null,
      humanColor: "both",
      whiteName: wName,
      blackName: bName,
      whiteElo: "Local",
      blackElo: "Local",
      whiteAvatar: A.makeAvatarSVG("#333b48", "#1c222b", wName.slice(0, 2).toUpperCase(), "#e8edf5"),
      blackAvatar: A.makeAvatarSVG("#1c2026", "#0e1014", bName.slice(0, 2).toUpperCase(), "#c9a259"),
      timeCfg,
      autoFlip
    });
    flipped = false;
    $("bot-chat-box").classList.add("hidden");
    switchView("play");
    renderAll();
  }

  function initSession(cfg) {
    clearTimeout(aiTimeout);
    clearInterval(clockInterval);
    const initial = E.createInitialState();
    initial.positionCounts[Object.keys(initial.positionCounts)[0] || "init"] = 1;

    session = {
      ...cfg,
      state: initial,
      states: [initial], // states[0] = initial, states[k] = after move k
      records: [],       // { move, san, uci, stateBefore, stateAfter }
      uciHistory: [],
      outcome: { over: false },
      clocks: { w: cfg.timeCfg.base, b: cfg.timeCfg.base },
      aiThinking: false
    };
    selectedSquare = null;
    legalTargets = [];
    hintMove = null;
    viewPly = null;
    analysisResult = null;
    analysisRunning = false;
    retryState = null;
    heatmapActive = false;

    $("btn-heatmap").classList.remove("active-toggle");
    $("analysis-card").classList.add("hidden");
    $("eval-bar-wrap").classList.add("hidden");

    if (cfg.timeCfg.enabled) startClockLoop();
  }

  function startClockLoop() {
    clearInterval(clockInterval);
    clockInterval = setInterval(() => {
      if (!session || session.outcome.over || viewPly !== null) return;
      const side = session.state.turn;
      session.clocks[side] = Math.max(0, session.clocks[side] - 1);
      renderClocks();
      if (session.clocks[side] <= 0) {
        finishGame({
          over: true,
          winner: E.opp(side),
          reason: "Tiempo agotado"
        });
      }
    }, 1000);
  }

  function formatClock(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function showBotMessage(speaker, text) {
    if (!text) return;
    $("bot-chat-speaker").textContent = speaker;
    $("bot-chat-text").textContent = text;
    $("bot-chat-box").classList.remove("hidden");
  }

  // === TURN & INTERACTION LOGIC ===
  function getDisplayedState() {
    if (retryState) return retryState.state;
    if (viewPly !== null) return session.states[viewPly];
    return session.state;
  }

  function isHumanAllowedToMove() {
    if (!session) return false;
    if (retryState) return !retryState.done;
    if (viewPly !== null) return false;
    if (session.outcome.over || session.aiThinking) return false;
    if (session.mode === "local") return true;
    return session.state.turn === session.humanColor;
  }

  function onSquareClick(sq) {
    if (!isHumanAllowedToMove()) return;
    const st = getDisplayedState();
    const p = st.board[sq];

    // If clicking a legal target of selected piece
    if (selectedSquare !== null) {
      const matches = legalTargets.filter(m => m.to === sq);
      if (matches.length > 0) {
        if (matches.length > 1 && matches[0].promo) {
          openPromotionModal(matches, st.turn);
        } else {
          commitHumanMove(matches[0]);
        }
        return;
      }
    }

    // Select own piece
    if (p && p.c === st.turn) {
      selectedSquare = sq;
      legalTargets = E.generateLegalMoves(st).filter(m => m.from === sq);
      renderBoard();
    } else {
      selectedSquare = null;
      legalTargets = [];
      renderBoard();
    }
  }

  function openPromotionModal(promoMoves, color) {
    pendingPromo = promoMoves;
    const grid = $("promo-grid");
    grid.innerHTML = ["Q", "R", "B", "N"].map(t => `
      <button class="promo-choice" data-promo="${t}" title="${t}">
        ${A.getPieceSVG(color, t)}
      </button>
    `).join("");
    qsa(".promo-choice").forEach(btn => {
      btn.addEventListener("click", () => {
        const chosen = pendingPromo.find(m => m.promo === btn.dataset.promo);
        $("modal-promotion").classList.add("hidden");
        pendingPromo = null;
        if (chosen) commitHumanMove(chosen);
      });
    });
    $("modal-promotion").classList.remove("hidden");
  }

  function commitHumanMove(move) {
    selectedSquare = null;
    legalTargets = [];
    hintMove = null;

    // Special path: Rebobinar y Redimir retry mode
    if (retryState) {
      handleRetryMove(move);
      return;
    }

    executeMove(move);
    if (!session.outcome.over) {
      if (session.mode === "local" && session.autoFlip) {
        flipped = session.state.turn === "b";
        renderAll();
      }
      maybeTriggerAI();
    }
  }

  function executeMove(move) {
    const before = session.state;
    const legal = E.generateLegalMoves(before);
    const san = E.moveToSAN(before, move, legal);
    const uci = E.moveToUci(move);
    const after = E.applyMove(before, move);

    if (session.timeCfg.enabled && session.timeCfg.inc > 0) {
      session.clocks[before.turn] += session.timeCfg.inc;
    }

    session.records.push({ move, san, uci, stateBefore: before, stateAfter: after });
    session.states.push(after);
    session.uciHistory.push(uci);
    session.state = after;

    // Sound effects
    const inChk = E.inCheck(after.board, after.turn);
    if (move.promo) SND.playPromote();
    else if (inChk) SND.playCheck();
    else if (move.castle) SND.playCastle();
    else if (move.captured) SND.playCapture();
    else SND.playMove();

    const outcome = E.getGameOutcome(after);
    if (outcome.over) {
      finishGame(outcome);
    } else {
      renderAll();
    }
  }

  function maybeTriggerAI() {
    if (!session || session.mode !== "bot" || session.outcome.over) return;
    if (session.state.turn === session.humanColor) return;

    session.aiThinking = true;
    renderStatus();

    const delay = session.bot.id === "gemini" ? 180 : 320;
    aiTimeout = setTimeout(() => {
      if (!session || session.outcome.over) return;
      const res = E.chooseBotMove(session.state, session.uciHistory, session.bot.config);
      session.aiThinking = false;
      if (!res || !res.move) return;

      const m = res.move;
      executeMove(m);

      // Bot personality chatter
      if (!session.outcome.over) {
        const bot = session.bot;
        if (E.inCheck(session.state.board, session.state.turn) && bot.chat.check) {
          showBotMessage(bot.name, bot.chat.check);
        } else if (m.captured && bot.chat.capture && Math.random() < 0.55) {
          showBotMessage(bot.name, bot.chat.capture);
        } else if (bot.id === "marcos" && Math.random() < 0.45) {
          showBotMessage(bot.name, bot.chat.blunder);
        }
      }
    }, delay);
  }

  function finishGame(outcome) {
    session.outcome = outcome;
    session.aiThinking = false;
    clearInterval(clockInterval);
    clearTimeout(aiTimeout);
    SND.playGameEnd();

    // Update Player ELO & Match History if bot mode
    let resultLabel = "Tablas";
    if (session.mode === "bot") {
      const bot = session.bot;
      let actual = 0.5;
      if (outcome.winner === session.humanColor) {
        actual = 1;
        resultLabel = "Victoria";
        if (bot.chat.lose) showBotMessage(bot.name, bot.chat.lose);
      } else if (outcome.winner !== "draw") {
        actual = 0;
        resultLabel = "Derrota";
        if (bot.chat.win) showBotMessage(bot.name, bot.chat.win);
      }

      // ELO calculation (use true bot elo, cap change)
      const expected = 1 / (1 + Math.pow(10, (bot.elo - profile.elo) / 400));
      const delta = Math.round(28 * (actual - expected));
      profile.elo = Math.max(100, profile.elo + delta);

      profile.games.unshift({
        opponent: `${bot.name} (${bot.displayElo})`,
        result: resultLabel,
        reason: outcome.reason,
        moves: Math.ceil(session.records.length / 2),
        date: new Date().toLocaleDateString("es-ES")
      });
      if (profile.games.length > 40) profile.games.pop();
      saveProfile();
      $("header-player-elo").textContent = profile.elo;
      showToast(`${resultLabel} (${outcome.reason}) · ELO ${delta >= 0 ? "+" : ""}${delta}`);
    } else {
      const wLabel = outcome.winner === "draw" ? "Tablas" : (outcome.winner === "w" ? `Gana ${session.whiteName}` : `Gana ${session.blackName}`);
      showToast(`${wLabel} — ${outcome.reason}`);
    }

    renderAll();
  }

  // === RENDERING ===
  function renderAll() {
    if (!session) return;
    renderPlayerBars();
    renderClocks();
    renderStatus();
    renderBoard();
    renderMovesList();
  }

  function renderPlayerBars() {
    const topIsWhite = flipped;
    $("top-name").textContent = topIsWhite ? session.whiteName : session.blackName;
    $("top-elo").textContent = topIsWhite ? session.whiteElo : session.blackElo;
    $("top-avatar").innerHTML = topIsWhite ? session.whiteAvatar : session.blackAvatar;

    $("bottom-name").textContent = topIsWhite ? session.blackName : session.whiteName;
    $("bottom-elo").textContent = topIsWhite ? session.blackElo : session.whiteElo;
    $("bottom-avatar").innerHTML = topIsWhite ? session.blackAvatar : session.whiteAvatar;

    const st = getDisplayedState();
    $("top-player-bar").classList.toggle("active-turn", !session.outcome.over && ((topIsWhite && st.turn === "w") || (!topIsWhite && st.turn === "b")));
    $("bottom-player-bar").classList.toggle("active-turn", !session.outcome.over && ((!topIsWhite && st.turn === "w") || (topIsWhite && st.turn === "b")));

    // Captured pieces & material difference
    const valSum = arr => arr.reduce((a, t) => a + (E.PIECE_VALUES[t] || 0), 0);
    const wScore = valSum(st.capturedByW);
    const bScore = valSum(st.capturedByB);
    const diff = Math.round((wScore - bScore) / 100);

    const renderCap = (pieces, victimColor, advantage) => {
      const order = { Q: 1, R: 2, B: 3, N: 4, P: 5 };
      const sorted = pieces.slice().sort((a, b) => order[a] - order[b]);
      let html = sorted.map(t => `<span class="captured-piece">${A.getPieceSVG(victimColor, t)}</span>`).join("");
      if (advantage > 0) html += `<span class="mat-diff">+${advantage}</span>`;
      return html;
    };

    const wCapHtml = renderCap(st.capturedByW, "b", diff);
    const bCapHtml = renderCap(st.capturedByB, "w", -diff);
    $("top-captured").innerHTML = topIsWhite ? wCapHtml : bCapHtml;
    $("bottom-captured").innerHTML = topIsWhite ? bCapHtml : wCapHtml;
  }

  function renderClocks() {
    const show = session.timeCfg.enabled;
    $("top-clock").classList.toggle("hidden", !show);
    $("bottom-clock").classList.toggle("hidden", !show);
    if (!show) return;

    const topColor = flipped ? "w" : "b";
    const botColor = flipped ? "b" : "w";
    const topSec = session.clocks[topColor];
    const botSec = session.clocks[botColor];

    $("top-clock").textContent = formatClock(topSec);
    $("bottom-clock").textContent = formatClock(botSec);

    $("top-clock").classList.toggle("clock-active", !session.outcome.over && session.state.turn === topColor);
    $("bottom-clock").classList.toggle("clock-active", !session.outcome.over && session.state.turn === botColor);
    $("top-clock").classList.toggle("clock-low", topSec <= 20);
    $("bottom-clock").classList.toggle("clock-low", botSec <= 20);
  }

  function renderStatus() {
    const st = getDisplayedState();
    const dot = $("turn-dot");
    dot.classList.toggle("black", st.turn === "b");

    if (retryState) {
      $("status-text").textContent = "Modo Rebobinar y Redimir";
    } else if (session.outcome.over && viewPly === null) {
      const winText = session.outcome.winner === "draw"
        ? `Tablas · ${session.outcome.reason}`
        : `Ganan ${session.outcome.winner === "w" ? "Blancas" : "Negras"} · ${session.outcome.reason}`;
      $("status-text").textContent = winText;
    } else if (session.aiThinking) {
      $("status-text").textContent = `${session.bot.name} está pensando...`;
    } else {
      const chk = E.inCheck(st.board, st.turn) ? " (Jaque)" : "";
      $("status-text").textContent = `Turno de ${st.turn === "w" ? "Blancas" : "Negras"}${chk}`;
    }

    // Opening detection
    const ply = viewPly !== null ? viewPly : session.uciHistory.length;
    const det = O.detect(session.uciHistory.slice(0, ply));
    if (det) {
      $("opening-eco").textContent = det.eco;
      $("opening-eco").classList.remove("hidden");
      $("opening-name").textContent = det.name;
    } else {
      $("opening-eco").classList.add("hidden");
      $("opening-name").textContent = ply === 0 ? "Posición inicial" : "Posición fuera de libro";
    }
  }

  function renderBoard() {
    const boardEl = $("chess-board");
    const st = getDisplayedState();
    const checkColor = E.inCheck(st.board, st.turn) ? st.turn : null;
    const checkKingSq = checkColor ? E.findKing(st.board, checkColor) : -1;
    const heat = heatmapActive ? AN.computeTacticalHeatmap(st) : null;

    // Determine active analysis badge for current viewed ply
    let activeAnalysisItem = null;
    if (analysisResult && !retryState) {
      const idx = (viewPly !== null ? viewPly : session.records.length) - 1;
      if (idx >= 0 && analysisResult.items[idx]) activeAnalysisItem = analysisResult.items[idx];
    }

    const files = "abcdefgh";
    const legalMap = new Map();
    if (profile.settings.showLegal) {
      for (const m of legalTargets) legalMap.set(m.to, m);
    }

    boardEl.innerHTML = "";
    for (let visual = 0; visual < 64; visual++) {
      const vr = visual >> 3;
      const vc = visual & 7;
      const r = flipped ? 7 - vr : vr;
      const c = flipped ? 7 - vc : vc;
      const sq = r * 8 + c;

      const sqEl = document.createElement("div");
      const isLight = ((r + c) & 1) === 0;
      sqEl.className = "square " + (isLight ? "light" : "dark");
      sqEl.dataset.sq = sq;

      if (st.lastMove && (st.lastMove.from === sq || st.lastMove.to === sq)) {
        sqEl.classList.add("last-move");
      }
      if (selectedSquare === sq) sqEl.classList.add("selected");
      if (sq === checkKingSq) sqEl.classList.add("in-check");

      if (heat) {
        if (heat[sq].zone) sqEl.classList.add(heat[sq].zone);
        if (heat[sq].hanging) sqEl.classList.add("heat-hanging");
      }

      if (legalMap.has(sq)) {
        const m = legalMap.get(sq);
        sqEl.classList.add(m.captured || m.enPassant ? "legal-capture" : "legal-dot");
      }

      if (profile.settings.showCoords) {
        if (vc === 0) {
          const rk = document.createElement("span");
          rk.className = "coord-rank";
          rk.textContent = 8 - r;
          sqEl.appendChild(rk);
        }
        if (vr === 7) {
          const fl = document.createElement("span");
          fl.className = "coord-file";
          fl.textContent = files[c];
          sqEl.appendChild(fl);
        }
      }

      const p = st.board[sq];
      if (p) {
        const pieceEl = document.createElement("div");
        pieceEl.className = "piece";
        pieceEl.innerHTML = A.getPieceSVG(p.c, p.t);
        if (isHumanAllowedToMove() && p.c === st.turn) {
          pieceEl.draggable = true;
          pieceEl.addEventListener("dragstart", ev => {
            selectedSquare = sq;
            legalTargets = E.generateLegalMoves(st).filter(m => m.from === sq);
            ev.dataTransfer.setData("text/plain", String(sq));
            setTimeout(() => {
              qsa(".square").forEach(s => {
                const targetSq = Number(s.dataset.sq);
                if (legalTargets.some(m => m.to === targetSq)) {
                  const m = legalTargets.find(x => x.to === targetSq);
                  s.classList.add(m.captured || m.enPassant ? "legal-capture" : "legal-dot");
                }
              });
            }, 0);
          });
        }
        sqEl.appendChild(pieceEl);
      }

      // Analysis badge on destination square
      if (activeAnalysisItem && st.lastMove && st.lastMove.to === sq) {
        const bWrap = document.createElement("div");
        bWrap.className = "square-badge";
        bWrap.innerHTML = A.getBadge(activeAnalysisItem.badge).svg;
        sqEl.appendChild(bWrap);
      }

      sqEl.addEventListener("click", () => onSquareClick(sq));
      sqEl.addEventListener("dragover", ev => ev.preventDefault());
      sqEl.addEventListener("drop", ev => {
        ev.preventDefault();
        const fromSq = Number(ev.dataTransfer.getData("text/plain"));
        if (!Number.isNaN(fromSq)) {
          selectedSquare = fromSq;
          legalTargets = E.generateLegalMoves(st).filter(m => m.from === fromSq);
          onSquareClick(sq);
        }
      });

      boardEl.appendChild(sqEl);
    }

    renderOverlayArrows(activeAnalysisItem);
  }

  function renderOverlayArrows(activeAnalysisItem) {
    const svg = $("board-overlay");
    svg.innerHTML = "";
    const arrows = [];
    if (hintMove) {
      arrows.push({ from: hintMove.from, to: hintMove.to, color: "#c9a259" });
    }
    if (activeAnalysisItem && activeAnalysisItem.bestMove && ["inaccuracy", "mistake", "miss", "blunder"].includes(activeAnalysisItem.badge)) {
      arrows.push({ from: activeAnalysisItem.bestMove.from, to: activeAnalysisItem.bestMove.to, color: "#4ea86d" });
    }
    if (arrows.length === 0) return;

    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    arrows.forEach((ar, idx) => {
      const mk = document.createElementNS("http://www.w3.org/2000/svg", "marker");
      mk.setAttribute("id", "ah_" + idx);
      mk.setAttribute("markerWidth", "5");
      mk.setAttribute("markerHeight", "5");
      mk.setAttribute("refX", "2.6");
      mk.setAttribute("refY", "2.5");
      mk.setAttribute("orient", "auto");
      const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
      poly.setAttribute("points", "0 0, 5 2.5, 0 5");
      poly.setAttribute("fill", ar.color);
      mk.appendChild(poly);
      defs.appendChild(mk);
    });
    svg.appendChild(defs);

    arrows.forEach((ar, idx) => {
      const p1 = sqCenter(ar.from);
      const p2 = sqCenter(ar.to);
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", p1.x);
      line.setAttribute("y1", p1.y);
      line.setAttribute("x2", p2.x);
      line.setAttribute("y2", p2.y);
      line.setAttribute("stroke", ar.color);
      line.setAttribute("stroke-width", "14");
      line.setAttribute("stroke-linecap", "round");
      line.setAttribute("opacity", "0.82");
      line.setAttribute("marker-end", `url(#ah_${idx})`);
      svg.appendChild(line);
    });
  }

  function sqCenter(sq) {
    const r = sq >> 3, c = sq & 7;
    const vr = flipped ? 7 - r : r;
    const vc = flipped ? 7 - c : c;
    return { x: vc * 100 + 50, y: vr * 100 + 50 };
  }

  function renderMovesList() {
    const list = $("moves-list");
    const activePly = viewPly !== null ? viewPly : session.records.length;
    let html = "";
    for (let i = 0; i < session.records.length; i += 2) {
      const num = (i >> 1) + 1;
      const wRec = session.records[i];
      const bRec = session.records[i + 1];
      const wBadge = analysisResult?.items[i] ? `<span class="mini-badge">${A.getBadge(analysisResult.items[i].badge).svg}</span>` : "";
      const bBadge = (bRec && analysisResult?.items[i + 1]) ? `<span class="mini-badge">${A.getBadge(analysisResult.items[i + 1].badge).svg}</span>` : "";

      html += `
        <div class="move-pair">
          <span class="move-num">${num}.</span>
          <div class="move-cell ${activePly === i + 1 ? "active" : ""}" data-ply="${i + 1}">${wBadge}<span>${wRec.san}</span></div>
          ${bRec ? `<div class="move-cell ${activePly === i + 2 ? "active" : ""}" data-ply="${i + 2}">${bBadge}<span>${bRec.san}</span></div>` : `<div></div>`}
        </div>
      `;
    }
    list.innerHTML = html || `<p class="muted" style="padding:0.4rem">Sin movimientos todavía.</p>`;
    qsa(".move-cell").forEach(cell => {
      cell.addEventListener("click", () => jumpToPly(Number(cell.dataset.ply)));
    });
    list.scrollTop = list.scrollHeight;
  }

  // === NAVIGATION ===
  function jumpToPly(ply) {
    if (!session) return;
    retryState = null;
    selectedSquare = null;
    legalTargets = [];
    hintMove = null;
    const max = session.records.length;
    const clamped = Math.max(0, Math.min(max, ply));
    viewPly = clamped === max ? null : clamped;
    renderAll();
    updateAnalysisMoveInspector();
  }

  // === ANALYSIS & SUMMARY ===
  async function runGameAnalysis() {
    if (!session || session.records.length === 0) {
      showToast("Juega al menos un movimiento para analizar la partida.");
      return;
    }
    if (analysisRunning) return;
    analysisRunning = true;
    retryState = null;

    $("analysis-card").classList.remove("hidden");
    $("analysis-progress-wrap").classList.remove("hidden");
    $("analysis-body").classList.add("hidden");
    $("eval-bar-wrap").classList.remove("hidden");

    const res = await AN.analyzeGame(session.records, (done, total) => {
      const pct = Math.round((done / total) * 100);
      $("analysis-progress-fill").style.width = pct + "%";
      $("analysis-progress-label").textContent = `Evaluando jugada ${done} de ${total} (${pct}%)...`;
    });

    analysisResult = res;
    analysisRunning = false;

    $("analysis-progress-wrap").classList.add("hidden");
    $("analysis-body").classList.remove("hidden");
    $("acc-white").textContent = res.accuracy.w.toFixed(1) + "%";
    $("acc-black").textContent = res.accuracy.b.toFixed(1) + "%";

    renderEvalGraph();
    renderMovesList();
    jumpToPly(session.records.length);
    openSummaryModal();
  }

  function renderEvalGraph() {
    if (!analysisResult) return;
    const svg = $("eval-graph");
    const items = analysisResult.items;
    const W = 320, H = 76;
    const pts = items.map((it, idx) => {
      const x = items.length === 1 ? W / 2 : (idx / (items.length - 1)) * W;
      const epW = AN.cpToEP(it.evalAfterWhite);
      const y = H - epW * H;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    const areaPath = `M 0,${H} L ${pts.join(" L ")} L ${W},${H} Z`;
    const linePath = `M ${pts.join(" L ")}`;

    svg.innerHTML = `
      <rect width="${W}" height="${H}" fill="#1b2029"/>
      <line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="#394354" stroke-dasharray="3,3" stroke-width="1"/>
      <path d="${areaPath}" fill="rgba(232, 237, 245, 0.22)"/>
      <path d="${linePath}" fill="none" stroke="#c9a259" stroke-width="2"/>
    `;

    svg.onclick = ev => {
      const rect = svg.getBoundingClientRect();
      const ratio = (ev.clientX - rect.left) / rect.width;
      const ply = Math.max(1, Math.min(items.length, Math.round(ratio * (items.length - 1)) + 1));
      jumpToPly(ply);
    };
  }

  function updateAnalysisMoveInspector() {
    if (!analysisResult) return;
    const ply = viewPly !== null ? viewPly : session.records.length;
    const item = analysisResult.items[ply - 1];

    if (!item) {
      $("eval-bar-white").style.height = "50%";
      $("eval-bar-label").textContent = "0.0";
      $("review-badge").innerHTML = "";
      $("review-move-title").textContent = "Posición inicial";
      $("review-ep-meta").textContent = "Puntos esperados: 0.50";
      $("review-comment").textContent = "Usa las flechas o haz clic en el historial para auditar cada jugada.";
      $("retry-actions").classList.add("hidden");
      return;
    }

    const epW = AN.cpToEP(item.evalAfterWhite);
    $("eval-bar-white").style.height = Math.round(epW * 100) + "%";
    $("eval-bar-label").textContent = AN.formatEval(item.evalAfterWhite);

    const bInfo = A.getBadge(item.badge);
    $("review-badge").innerHTML = bInfo.svg;
    $("review-move-title").textContent = `${item.san} — ${bInfo.label}`;
    $("review-ep-meta").textContent = `Puntos esperados: ${item.epPlayed.toFixed(2)} (pérdida Δ ${(item.epLoss).toFixed(2)}) · Eval ${AN.formatEval(item.evalAfterWhite)}`;
    $("review-comment").textContent = item.comment;

    const isError = ["inaccuracy", "mistake", "miss", "blunder"].includes(item.badge);
    $("retry-actions").classList.toggle("hidden", !isError);
    $("btn-continue-from-retry").classList.add("hidden");
  }

  // === REBOBINAR Y REDIMIR ===
  function startRetryMove() {
    if (!analysisResult) return;
    const ply = viewPly !== null ? viewPly : session.records.length;
    const item = analysisResult.items[ply - 1];
    if (!item) return;

    const baseState = E.cloneState(session.records[ply - 1].stateBefore);
    retryState = {
      plyIndex: ply - 1,
      item,
      state: baseState,
      done: false,
      newMove: null
    };
    selectedSquare = null;
    legalTargets = [];
    $("review-comment").textContent = `Tu turno: intenta mejorar ${item.san} directamente sobre el tablero.`;
    $("btn-continue-from-retry").classList.add("hidden");
    renderAll();
  }

  function handleRetryMove(move) {
    const before = retryState.state;
    const after = E.applyMove(before, move);
    const san = E.moveToSAN(before, move);
    const sign = before.turn === "w" ? 1 : -1;
    const evalNew = E.analyzePosition(after, 2);
    const epNew = AN.cpToEP(evalNew.scoreWhite * sign);
    const epLossNew = Math.max(0, retryState.item.epBest - epNew);

    retryState.state = after;
    retryState.newMove = move;
    retryState.done = true;
    SND.playMove();

    if (epLossNew <= 0.03) {
      $("review-comment").textContent = `Excelente redención: ${san} corrige el error (Puntos esperados: ${epNew.toFixed(2)}). Puedes continuar la partida real desde aquí.`;
      $("btn-continue-from-retry").classList.remove("hidden");
    } else {
      $("review-comment").textContent = `${san} aún pierde ${(epLossNew * 100).toFixed(0)}% de probabilidad. La mejor línea era ${retryState.item.bestSan}. Puedes pulsar "Reintentar jugada" otra vez.`;
    }
    renderAll();
  }

  function continueFromRetry() {
    if (!retryState || !retryState.newMove) return;
    const cut = retryState.plyIndex;
    const chosenMove = retryState.newMove;

    // Truncate session history to cut point and apply the redeemed move
    session.records = session.records.slice(0, cut);
    session.states = session.states.slice(0, cut + 1);
    session.uciHistory = session.uciHistory.slice(0, cut);
    session.state = E.cloneState(session.states[cut]);
    session.outcome = { over: false };

    retryState = null;
    viewPly = null;
    analysisResult = null;
    $("analysis-card").classList.add("hidden");
    $("eval-bar-wrap").classList.add("hidden");

    executeMove(chosenMove);
    showToast("Partida reanudada desde tu jugada redimida.");
    if (!session.outcome.over) maybeTriggerAI();
  }

  function openSummaryModal() {
    if (!analysisResult) return;
    const r = analysisResult;
    const fmtGrade = val => {
      if (val === null) return `<span class="muted">—</span>`;
      const g = r.gradeFromAcc(val);
      return `<span class="grade-pill grade-${g}">${g}</span>`;
    };

    const badgeOrder = ["brilliant", "great", "best", "excellent", "good", "book", "inaccuracy", "mistake", "miss", "blunder"];
    const badgeRows = badgeOrder.map(k => {
      const info = A.getBadge(k);
      return `
        <tr>
          <td><span class="mini-badge" style="vertical-align:middle;margin-right:6px">${info.svg}</span>${info.label}</td>
          <td><strong>${r.counts.w[k]}</strong></td>
          <td><strong>${r.counts.b[k]}</strong></td>
        </tr>
      `;
    }).join("");

    const km = r.keyMoment;
    const kmHtml = km ? `
      <div class="key-moment-box">
        <div>
          <strong>Momento Clave: Jugada ${Math.floor(km.index / 2) + 1} (${km.san})</strong>
          <p class="muted" style="margin-top:2px">${km.comment}</p>
        </div>
        <button class="btn btn-primary btn-xs" id="btn-jump-key-moment">Ver jugada</button>
      </div>
    ` : "";

    $("summary-content").innerHTML = `
      <div class="sum-top-grid">
        <div class="sum-card">
          <h4>Blancas · ${escapeHtml(session.whiteName)}</h4>
          <div class="sum-big">${r.accuracy.w.toFixed(1)}% <span class="muted" style="font-size:0.85rem">~${r.estimatedElo.w} ELO</span></div>
          <div class="sum-style">${r.style.w}</div>
        </div>
        <div class="sum-card">
          <h4>Negras · ${escapeHtml(session.blackName)}</h4>
          <div class="sum-big">${r.accuracy.b.toFixed(1)}% <span class="muted" style="font-size:0.85rem">~${r.estimatedElo.b} ELO</span></div>
          <div class="sum-style">${r.style.b}</div>
        </div>
      </div>

      <table class="phase-table">
        <thead><tr><th>Fase de la Partida</th><th>Blancas</th><th>Negras</th></tr></thead>
        <tbody>
          <tr><td>Apertura</td><td>${fmtGrade(r.phases.opening.w)}</td><td>${fmtGrade(r.phases.opening.b)}</td></tr>
          <tr><td>Medio Juego</td><td>${fmtGrade(r.phases.middlegame.w)}</td><td>${fmtGrade(r.phases.middlegame.b)}</td></tr>
          <tr><td>Final</td><td>${fmtGrade(r.phases.endgame.w)}</td><td>${fmtGrade(r.phases.endgame.b)}</td></tr>
        </tbody>
      </table>

      ${kmHtml}

      <table class="badge-table" style="margin-top:1rem">
        <thead><tr><th>Clasificación</th><th>Blancas</th><th>Negras</th></tr></thead>
        <tbody>${badgeRows}</tbody>
      </table>
    `;

    $("modal-summary").classList.remove("hidden");
    const kmBtn = $("btn-jump-key-moment");
    if (kmBtn && km) {
      kmBtn.addEventListener("click", () => {
        $("modal-summary").classList.add("hidden");
        jumpToPly(km.index + 1);
      });
    }
  }

  // === TOOLS: UNDO, HINT, HEATMAP, PGN, RESIGN ===
  function undoMove() {
    if (!session || session.records.length === 0 || session.aiThinking) return;
    retryState = null;
    viewPly = null;
    hintMove = null;
    const steps = (session.mode === "bot" && session.records.length >= 2 && session.state.turn === session.humanColor) ? 2 : 1;
    for (let i = 0; i < steps && session.records.length > 0; i++) {
      session.records.pop();
      session.states.pop();
      session.uciHistory.pop();
    }
    session.state = session.states[session.states.length - 1];
    session.outcome = { over: false };
    analysisResult = null;
    $("analysis-card").classList.add("hidden");
    $("eval-bar-wrap").classList.add("hidden");
    renderAll();
  }

  function showHint() {
    if (!session || session.outcome.over || viewPly !== null) return;
    const res = E.chooseBotMove(session.state, session.uciHistory, { depth: 3, quiescence: true, bookChance: 1.0, mode: "normal" });
    if (res && res.move) {
      hintMove = res.move;
      const san = E.moveToSAN(session.state, res.move);
      showToast(`Pista sugerida: ${san}`);
      renderBoard();
    }
  }

  function copyPGN() {
    if (!session || session.records.length === 0) {
      showToast("No hay jugadas para exportar.");
      return;
    }
    let resStr = "*";
    if (session.outcome.over) {
      resStr = session.outcome.winner === "draw" ? "1/2-1/2" : (session.outcome.winner === "w" ? "1-0" : "0-1");
    }
    const pgn = E.exportPGN(session.records, {
      event: "Kronos Chess",
      white: session.whiteName,
      black: session.blackName,
      result: resStr
    });
    navigator.clipboard.writeText(pgn).then(
      () => showToast("PGN copiado al portapapeles."),
      () => showToast("No se pudo acceder al portapapeles.")
    );
  }

  function resignGame() {
    if (!session || session.outcome.over) return;
    const loser = session.mode === "bot" ? session.humanColor : session.state.turn;
    finishGame({ over: true, winner: E.opp(loser), reason: "Rendición" });
  }

  // === EVENT WIRING ===
  function bindEvents() {
    $("btn-brand-home").addEventListener("click", () => switchView("home"));
    qsa(".nav-btn").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.view)));
    qsa("[data-goto]").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.goto)));

    $("btn-sound-toggle").addEventListener("click", () => {
      profile.settings.sound = !profile.settings.sound;
      saveProfile();
      applySettings();
    });

    // Segmented selectors
    qsa("#bot-color-selector .seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        qsa("#bot-color-selector .seg-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        selectedBotColor = btn.dataset.color;
      });
    });
    qsa("#bot-time-selector .seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        qsa("#bot-time-selector .seg-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        selectedBotTime = btn.dataset.time;
      });
    });
    qsa("#local-time-selector .seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        qsa("#local-time-selector .seg-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        selectedLocalTime = btn.dataset.time;
      });
    });

    $("btn-start-bot-game").addEventListener("click", startBotGame);
    $("btn-start-local-game").addEventListener("click", startLocalGame);

    // Play controls
    $("btn-undo").addEventListener("click", undoMove);
    $("btn-hint").addEventListener("click", showHint);
    $("btn-heatmap").addEventListener("click", () => {
      heatmapActive = !heatmapActive;
      $("btn-heatmap").classList.toggle("active-toggle", heatmapActive);
      renderBoard();
    });
    $("btn-flip").addEventListener("click", () => { flipped = !flipped; renderAll(); });
    $("btn-copy-pgn").addEventListener("click", copyPGN);
    $("btn-resign").addEventListener("click", resignGame);
    $("btn-run-analysis").addEventListener("click", runGameAnalysis);
    $("btn-new-rematch").addEventListener("click", () => {
      if (!session) return;
      if (session.mode === "bot") startBotGame();
      else startLocalGame();
    });

    // History navigation
    $("btn-nav-first").addEventListener("click", () => jumpToPly(0));
    $("btn-nav-prev").addEventListener("click", () => {
      const cur = viewPly !== null ? viewPly : session.records.length;
      jumpToPly(cur - 1);
    });
    $("btn-nav-next").addEventListener("click", () => {
      const cur = viewPly !== null ? viewPly : session.records.length;
      jumpToPly(cur + 1);
    });
    $("btn-nav-last").addEventListener("click", () => jumpToPly(session.records.length));

    document.addEventListener("keydown", ev => {
      if (!$("view-play").classList.contains("active") || !session) return;
      if (ev.key === "ArrowLeft") {
        const cur = viewPly !== null ? viewPly : session.records.length;
        jumpToPly(cur - 1);
      } else if (ev.key === "ArrowRight") {
        const cur = viewPly !== null ? viewPly : session.records.length;
        jumpToPly(cur + 1);
      }
    });

    // Analysis & Summary buttons
    $("btn-open-summary").addEventListener("click", openSummaryModal);
    $("btn-close-summary").addEventListener("click", () => $("modal-summary").classList.add("hidden"));
    $("btn-retry-move").addEventListener("click", startRetryMove);
    $("btn-continue-from-retry").addEventListener("click", continueFromRetry);

    // Settings
    qsa(".theme-option").forEach(btn => {
      btn.addEventListener("click", () => {
        profile.settings.theme = btn.dataset.theme;
        saveProfile();
        applySettings();
      });
    });
    $("set-show-coords").addEventListener("change", e => {
      profile.settings.showCoords = e.target.checked;
      saveProfile();
      applySettings();
    });
    $("set-show-legal").addEventListener("change", e => {
      profile.settings.showLegal = e.target.checked;
      saveProfile();
      applySettings();
    });
    $("set-sound-enabled").addEventListener("change", e => {
      profile.settings.sound = e.target.checked;
      saveProfile();
      applySettings();
    });
    $("btn-reset-elo").addEventListener("click", () => {
      profile.elo = 1000;
      saveProfile();
      renderHome();
      showToast("ELO restablecido a 1000.");
    });
    $("btn-clear-history").addEventListener("click", () => {
      profile.games = [];
      saveProfile();
      renderHome();
      showToast("Historial borrado.");
    });
  }

  // === INIT ===
  bindEvents();
  applySettings();
  renderHome();
  renderBotArena();
})();

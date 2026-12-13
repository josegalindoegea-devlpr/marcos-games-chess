/* KRONOS CHESS — Strict Expected-Points Game Analysis, Summary & Tactical Heatmap */
window.KronosAnalysis = (function () {
  const E = window.KronosEngine;

  // Convert centipawns (from player's perspective) to Expected Points [0.00 .. 1.00]
  function cpToEP(cp) {
    if (cp >= 25000) return 1.0;
    if (cp <= -25000) return 0.0;
    return 1 / (1 + Math.exp(-0.00368208 * cp));
  }

  function formatEval(scoreWhite) {
    if (Math.abs(scoreWhite) >= 25000) {
      const ply = 30000 - Math.abs(scoreWhite);
      const moves = Math.max(1, Math.ceil(ply / 2));
      return (scoreWhite > 0 ? "+M" : "-M") + moves;
    }
    const pawns = scoreWhite / 100;
    return (pawns > 0 ? "+" : "") + pawns.toFixed(1);
  }

  function gradeFromAcc(acc) {
    if (acc >= 93) return "S";
    if (acc >= 84) return "A";
    if (acc >= 72) return "B";
    if (acc >= 58) return "C";
    return "D";
  }

  function estimateElo(acc) {
    if (acc >= 96) return 2450;
    if (acc >= 90) return Math.round(1900 + (acc - 90) * 85);
    if (acc >= 80) return Math.round(1450 + (acc - 80) * 45);
    if (acc >= 65) return Math.round(900 + (acc - 65) * 36);
    return Math.max(250, Math.round(250 + acc * 10));
  }

  function detectStyle(counts, avgAcc) {
    if (counts.brilliant >= 1) return "Cazador de Sacrificios";
    if (avgAcc >= 90 && counts.blunder === 0) return "Estratega Implacable";
    if (counts.great >= 2) return "Táctico Afilado";
    if (counts.blunder >= 3) return "Aventurero Temerario";
    if (avgAcc >= 78) return "Jugador Sólido de Club";
    return "Estilo Dinámico en Progreso";
  }

  // Check if moving piece was left en prise (hanging)
  function isPieceHanging(stateAfter, sq, moverColor) {
    const p = stateAfter.board[sq];
    if (!p || p.c !== moverColor || p.t === "P" || p.t === "K") return false;
    const enemy = E.opp(moverColor);
    const attackers = E.countAttackers(stateAfter.board, sq, enemy);
    if (attackers === 0) return false;
    const defenders = E.countAttackers(stateAfter.board, sq, moverColor);
    return defenders === 0;
  }

  // Run asynchronous full-game analysis
  async function analyzeGame(records, onProgress) {
    const results = [];
    const uciSeq = [];
    let prevOppBlundered = false;

    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      const before = rec.stateBefore;
      const after = rec.stateAfter;
      const mover = before.turn;
      const sign = mover === "w" ? 1 : -1;
      uciSeq.push(rec.uci);

      // Evaluate position BEFORE move
      const evalBefore = E.analyzePosition(before, 2);
      // Evaluate position AFTER played move
      const evalAfter = E.analyzePosition(after, 2);

      const bestMoverCp = evalBefore.scoreWhite * sign;
      const playedMoverCp = evalAfter.scoreWhite * sign;
      const secondMoverCp = evalBefore.secondBestScoreWhite !== null ? evalBefore.secondBestScoreWhite * sign : null;

      const epBest = cpToEP(bestMoverCp);
      const epPlayed = cpToEP(playedMoverCp);
      const epLoss = Math.max(0, epBest - epPlayed);
      const cpLoss = Math.max(0, bestMoverCp - playedMoverCp);

      const bestUci = evalBefore.bestMove ? E.moveToUci(evalBefore.bestMove) : null;
      const isEngineBest = bestUci === rec.uci;
      const inBook = i < 12 && window.KronosOpenings && window.KronosOpenings.isBookPosition(uciSeq);
      const hanging = isPieceHanging(after, rec.move.to, mover);
      const missedMate = bestMoverCp >= 25000 && playedMoverCp < 25000;
      const allowedMate = bestMoverCp > -25000 && playedMoverCp <= -25000;

      let badge = "good";
      let comment = "";

      if (evalBefore.legalCount === 1) {
        badge = "forced";
        comment = "Única jugada legal disponible en esta posición.";
      } else if (inBook && epLoss <= 0.04) {
        badge = "book";
        comment = "Jugada teórica reconocida dentro del libro de aperturas.";
      } else if (allowedMate) {
        badge = "blunder";
        comment = `Error grave: esta jugada permite un jaque mate forzado del rival. La mejor defensa era ${E.moveToSAN(before, evalBefore.bestMove)}.`;
      } else if (missedMate) {
        badge = "miss";
        comment = `Oportunidad perdida: tenías mate forzado con ${E.moveToSAN(before, evalBefore.bestMove)}.`;
      } else {
        // Check Brilliant (sacrifice with near-zero EP loss and maintaining strong position)
        const isSacrifice = hanging && epLoss <= 0.015 && epPlayed >= 0.48 && !rec.move.captured;
        const isOnlyGoodMove = secondMoverCp !== null && (epBest - cpToEP(secondMoverCp)) >= 0.16 && epLoss <= 0.015;

        if (isSacrifice && isEngineBest) {
          badge = "brilliant";
          comment = "Sacrificio táctico brillante: entregas material manteniendo o mejorando tus probabilidades de victoria.";
        } else if (isOnlyGoodMove) {
          badge = "great";
          comment = "Jugada genial: era prácticamente la única forma de sostener o aprovechar la posición.";
        } else if (prevOppBlundered && epLoss >= 0.11 && epPlayed <= 0.62) {
          badge = "miss";
          comment = `Oportunidad perdida: el rival acababa de cometer un error, pero dejaste escapar la ventaja (mejor: ${E.moveToSAN(before, evalBefore.bestMove)}).`;
        } else if (epLoss >= 0.18 || (hanging && cpLoss >= 250)) {
          badge = "blunder";
          const hangNote = hanging ? " Además, la pieza queda indefensa." : "";
          comment = `Error garrafal: tu probabilidad de victoria cayó un ${(epLoss * 100).toFixed(0)}%.${hangNote} Mejor jugada: ${E.moveToSAN(before, evalBefore.bestMove)}.`;
        } else if (epLoss >= 0.09 || cpLoss >= 160) {
          badge = "mistake";
          comment = `Error claro: cedes iniciativa y pierdes ${(cpLoss / 100).toFixed(1)} peones de valoración. Conviene ${E.moveToSAN(before, evalBefore.bestMove)}.`;
        } else if (epLoss >= 0.045 || cpLoss >= 85) {
          badge = "inaccuracy";
          comment = `Imprecisión: jugada algo pasiva que reduce tus opciones. La alternativa más precisa era ${E.moveToSAN(before, evalBefore.bestMove)}.`;
        } else if (isEngineBest || epLoss === 0) {
          badge = "best";
          comment = "La mejor jugada del motor: mantienes intactas tus probabilidades de ganar.";
        } else if (epLoss <= 0.02) {
          badge = "excellent";
          comment = "Jugada excelente: casi indistinguible de la primera línea del motor.";
        } else {
          badge = "good";
          comment = `Jugada sólida y aceptable, aunque ${E.moveToSAN(before, evalBefore.bestMove)} era ligeramente superior.`;
        }
      }

      prevOppBlundered = (badge === "blunder" || badge === "mistake");

      // Move accuracy formula (Chess.com style exponential decay on EP loss)
      const moveAcc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-4.35 * epLoss) - 3.1668));

      results.push({
        index: i,
        mover,
        san: rec.san,
        badge,
        comment,
        epBest,
        epPlayed,
        epLoss,
        cpLoss,
        evalAfterWhite: evalAfter.scoreWhite,
        bestMove: evalBefore.bestMove,
        bestSan: evalBefore.bestMove ? E.moveToSAN(before, evalBefore.bestMove) : null,
        accuracy: moveAcc
      });

      if (onProgress) onProgress(i + 1, records.length);
      // Yield to browser UI thread
      await new Promise(r => setTimeout(r, 12));
    }

    return buildSummary(results);
  }

  function buildSummary(items) {
    const emptyCounts = () => ({
      brilliant: 0, great: 0, best: 0, excellent: 0, good: 0,
      book: 0, forced: 0, inaccuracy: 0, mistake: 0, miss: 0, blunder: 0
    });
    const counts = { w: emptyCounts(), b: emptyCounts() };
    const accSum = { w: 0, b: 0 };
    const accN = { w: 0, b: 0 };
    const phases = {
      opening: { w: [], b: [] },
      middlegame: { w: [], b: [] },
      endgame: { w: [], b: [] }
    };

    let keyMoment = null;
    let maxSwing = -1;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      counts[it.mover][it.badge]++;
      accSum[it.mover] += it.accuracy;
      accN[it.mover]++;

      const phase = i < 16 ? "opening" : (i < 44 ? "middlegame" : "endgame");
      phases[phase][it.mover].push(it.accuracy);

      if (it.epLoss > maxSwing) {
        maxSwing = it.epLoss;
        keyMoment = it;
      }
    }

    const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
    const accW = accN.w ? Math.round((accSum.w / accN.w) * 10) / 10 : 100;
    const accB = accN.b ? Math.round((accSum.b / accN.b) * 10) / 10 : 100;

    return {
      items,
      accuracy: { w: accW, b: accB },
      estimatedElo: { w: estimateElo(accW), b: estimateElo(accB) },
      style: { w: detectStyle(counts.w, accW), b: detectStyle(counts.b, accB) },
      counts,
      phases: {
        opening: { w: avg(phases.opening.w), b: avg(phases.opening.b) },
        middlegame: { w: avg(phases.middlegame.w), b: avg(phases.middlegame.b) },
        endgame: { w: avg(phases.endgame.w), b: avg(phases.endgame.b) }
      },
      keyMoment,
      gradeFromAcc
    };
  }

  // Tactical Control Heatmap: returns control class & hanging flag for all 64 squares
  function computeTacticalHeatmap(st) {
    const map = new Array(64);
    for (let i = 0; i < 64; i++) {
      const wAtk = E.countAttackers(st.board, i, "w");
      const bAtk = E.countAttackers(st.board, i, "b");
      let zone = "";
      if (wAtk > 0 && bAtk > 0) zone = "heat-contested";
      else if (wAtk > 0) zone = "heat-white";
      else if (bAtk > 0) zone = "heat-black";

      const p = st.board[i];
      let hanging = false;
      if (p && p.t !== "K") {
        const oppAtk = p.c === "w" ? bAtk : wAtk;
        const ownDef = p.c === "w" ? wAtk : bAtk;
        if (oppAtk > 0 && ownDef === 0) hanging = true;
      }
      map[i] = { zone, hanging };
    }
    return map;
  }

  return {
    cpToEP,
    formatEval,
    analyzeGame,
    computeTacticalHeatmap
  };
})();

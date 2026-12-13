/* KRONOS CHESS — Complete Rules Engine & Advanced Negamax AI */
window.KronosEngine = (function () {
  const FILES = "abcdefgh";
  const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };
  const SAN_ES = { P: "", N: "C", B: "A", R: "T", Q: "D", K: "R" };

  // Piece-Square Tables (from White's perspective, index 0 = a8 .. 63 = h1)
  const PST_MG = {
    P: [
       0,  0,  0,  0,  0,  0,  0,  0,
      50, 50, 50, 50, 50, 50, 50, 50,
      10, 10, 20, 32, 32, 20, 10, 10,
       5,  5, 10, 27, 27, 10,  5,  5,
       0,  0,  0, 24, 24,  0,  0,  0,
       5, -5,-10,  0,  0,-10, -5,  5,
       5, 10, 10,-22,-22, 10, 10,  5,
       0,  0,  0,  0,  0,  0,  0,  0
    ],
    N: [
     -50,-40,-30,-30,-30,-30,-40,-50,
     -40,-20,  0,  5,  5,  0,-20,-40,
     -30,  5, 14, 18, 18, 14,  5,-30,
     -30,  5, 18, 24, 24, 18,  5,-30,
     -30,  0, 16, 22, 22, 16,  0,-30,
     -30,  5, 12, 16, 16, 12,  5,-30,
     -40,-20,  0,  5,  5,  0,-20,-40,
     -50,-40,-30,-30,-30,-30,-40,-50
    ],
    B: [
     -20,-10,-10,-10,-10,-10,-10,-20,
     -10,  0,  0,  0,  0,  0,  0,-10,
     -10,  0,  8, 12, 12,  8,  0,-10,
     -10,  6,  8, 14, 14,  8,  6,-10,
     -10,  0, 12, 14, 14, 12,  0,-10,
     -10, 10, 10, 12, 12, 10, 10,-10,
     -10,  6,  0,  0,  0,  0,  6,-10,
     -20,-10,-10,-10,-10,-10,-10,-20
    ],
    R: [
       0,  0,  4,  8,  8,  4,  0,  0,
       6, 12, 12, 12, 12, 12, 12,  6,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
       0,  0,  4, 10, 10,  4,  0,  0
    ],
    Q: [
     -20,-10,-10, -5, -5,-10,-10,-20,
     -10,  0,  0,  0,  0,  0,  0,-10,
     -10,  0,  5,  5,  5,  5,  0,-10,
      -5,  0,  5,  8,  8,  5,  0, -5,
       0,  0,  5,  8,  8,  5,  0, -5,
     -10,  5,  5,  5,  5,  5,  0,-10,
     -10,  0,  5,  0,  0,  0,  0,-10,
     -20,-10,-10, -5, -5,-10,-10,-20
    ],
    K: [
     -30,-40,-40,-50,-50,-40,-40,-30,
     -30,-40,-40,-50,-50,-40,-40,-30,
     -30,-40,-40,-50,-50,-40,-40,-30,
     -30,-40,-40,-50,-50,-40,-40,-30,
     -20,-30,-30,-40,-40,-30,-30,-20,
     -10,-20,-20,-20,-20,-20,-20,-10,
      20, 20,  0,  0,  0,  0, 20, 20,
      20, 32, 12,  0,  0, 12, 32, 20
    ]
  };

  const PST_K_EG = [
    -50,-30,-20,-20,-20,-20,-30,-50,
    -30,-10,  0,  0,  0,  0,-10,-30,
    -20,  0, 18, 22, 22, 18,  0,-20,
    -20,  0, 22, 30, 30, 22,  0,-20,
    -20,  0, 22, 30, 30, 22,  0,-20,
    -20,  0, 18, 22, 22, 18,  0,-20,
    -30,-15,  0,  5,  5,  0,-15,-30,
    -50,-30,-20,-20,-20,-20,-30,-50
  ];

  function idx(r, c) { return r * 8 + c; }
  function rc(i) { return [i >> 3, i & 7]; }
  function inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
  function opp(color) { return color === "w" ? "b" : "w"; }

  function sqToAlgebraic(i) {
    const [r, c] = rc(i);
    return FILES[c] + (8 - r);
  }
  function algebraicToSq(s) {
    const c = FILES.indexOf(s[0]);
    const r = 8 - parseInt(s[1], 10);
    return idx(r, c);
  }
  function moveToUci(m) {
    return sqToAlgebraic(m.from) + sqToAlgebraic(m.to) + (m.promo ? m.promo.toLowerCase() : "");
  }

  function createInitialState() {
    const board = new Array(64).fill(null);
    const back = ["R", "N", "B", "Q", "K", "B", "N", "R"];
    for (let c = 0; c < 8; c++) {
      board[idx(0, c)] = { c: "b", t: back[c] };
      board[idx(1, c)] = { c: "b", t: "P" };
      board[idx(6, c)] = { c: "w", t: "P" };
      board[idx(7, c)] = { c: "w", t: back[c] };
    }
    return {
      board,
      turn: "w",
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      ep: -1,
      halfmove: 0,
      fullmove: 1,
      lastMove: null,
      capturedByW: [],
      capturedByB: [],
      positionCounts: {}
    };
  }

  function cloneState(st) {
    return {
      board: st.board.map(p => (p ? { c: p.c, t: p.t } : null)),
      turn: st.turn,
      castling: { ...st.castling },
      ep: st.ep,
      halfmove: st.halfmove,
      fullmove: st.fullmove,
      lastMove: st.lastMove ? { ...st.lastMove } : null,
      capturedByW: st.capturedByW.slice(),
      capturedByB: st.capturedByB.slice(),
      positionCounts: { ...st.positionCounts }
    };
  }

  function stateKey(st) {
    let s = "";
    for (let i = 0; i < 64; i++) {
      const p = st.board[i];
      s += p ? (p.c === "w" ? p.t : p.t.toLowerCase()) : ".";
    }
    const c = (st.castling.wK ? "K" : "") + (st.castling.wQ ? "Q" : "") + (st.castling.bK ? "k" : "") + (st.castling.bQ ? "q" : "");
    return s + "|" + st.turn + "|" + c + "|" + st.ep;
  }

  function findKing(board, color) {
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (p && p.c === color && p.t === "K") return i;
    }
    return -1;
  }

  function isSquareAttacked(board, sq, byColor) {
    const [r, c] = rc(sq);
    // Pawn attacks
    const pawnDir = byColor === "w" ? 1 : -1;
    const pr = r + pawnDir;
    if (pr >= 0 && pr < 8) {
      if (c > 0) { const p = board[idx(pr, c - 1)]; if (p && p.c === byColor && p.t === "P") return true; }
      if (c < 7) { const p = board[idx(pr, c + 1)]; if (p && p.c === byColor && p.t === "P") return true; }
    }
    // Knight attacks
    const kn = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for (let k = 0; k < 8; k++) {
      const nr = r + kn[k][0], nc = c + kn[k][1];
      if (inBounds(nr, nc)) {
        const p = board[idx(nr, nc)];
        if (p && p.c === byColor && p.t === "N") return true;
      }
    }
    // King attacks
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (inBounds(nr, nc)) {
          const p = board[idx(nr, nc)];
          if (p && p.c === byColor && p.t === "K") return true;
        }
      }
    }
    // Rook / Queen orthogonal
    const ortho = [[-1,0],[1,0],[0,-1],[0,1]];
    for (let d = 0; d < 4; d++) {
      let nr = r + ortho[d][0], nc = c + ortho[d][1];
      while (inBounds(nr, nc)) {
        const p = board[idx(nr, nc)];
        if (p) {
          if (p.c === byColor && (p.t === "R" || p.t === "Q")) return true;
          break;
        }
        nr += ortho[d][0]; nc += ortho[d][1];
      }
    }
    // Bishop / Queen diagonal
    const diag = [[-1,-1],[-1,1],[1,-1],[1,1]];
    for (let d = 0; d < 4; d++) {
      let nr = r + diag[d][0], nc = c + diag[d][1];
      while (inBounds(nr, nc)) {
        const p = board[idx(nr, nc)];
        if (p) {
          if (p.c === byColor && (p.t === "B" || p.t === "Q")) return true;
          break;
        }
        nr += diag[d][0]; nc += diag[d][1];
      }
    }
    return false;
  }

  function countAttackers(board, sq, byColor) {
    const [r, c] = rc(sq);
    let count = 0;
    const pawnDir = byColor === "w" ? 1 : -1;
    const pr = r + pawnDir;
    if (pr >= 0 && pr < 8) {
      if (c > 0) { const p = board[idx(pr, c - 1)]; if (p && p.c === byColor && p.t === "P") count++; }
      if (c < 7) { const p = board[idx(pr, c + 1)]; if (p && p.c === byColor && p.t === "P") count++; }
    }
    const kn = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for (let k = 0; k < 8; k++) {
      const nr = r + kn[k][0], nc = c + kn[k][1];
      if (inBounds(nr, nc)) {
        const p = board[idx(nr, nc)];
        if (p && p.c === byColor && p.t === "N") count++;
      }
    }
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (inBounds(nr, nc)) {
          const p = board[idx(nr, nc)];
          if (p && p.c === byColor && p.t === "K") count++;
        }
      }
    }
    const ortho = [[-1,0],[1,0],[0,-1],[0,1]];
    for (let d = 0; d < 4; d++) {
      let nr = r + ortho[d][0], nc = c + ortho[d][1];
      while (inBounds(nr, nc)) {
        const p = board[idx(nr, nc)];
        if (p) { if (p.c === byColor && (p.t === "R" || p.t === "Q")) count++; break; }
        nr += ortho[d][0]; nc += ortho[d][1];
      }
    }
    const diag = [[-1,-1],[-1,1],[1,-1],[1,1]];
    for (let d = 0; d < 4; d++) {
      let nr = r + diag[d][0], nc = c + diag[d][1];
      while (inBounds(nr, nc)) {
        const p = board[idx(nr, nc)];
        if (p) { if (p.c === byColor && (p.t === "B" || p.t === "Q")) count++; break; }
        nr += diag[d][0]; nc += diag[d][1];
      }
    }
    return count;
  }

  function inCheck(board, color) {
    const k = findKing(board, color);
    return k !== -1 && isSquareAttacked(board, k, opp(color));
  }

  function generatePseudoMoves(st, capturesOnly = false) {
    const moves = [];
    const board = st.board;
    const color = st.turn;
    const enemy = opp(color);

    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p || p.c !== color) continue;
      const [r, c] = rc(i);

      if (p.t === "P") {
        const dir = color === "w" ? -1 : 1;
        const startRank = color === "w" ? 6 : 1;
        const promoRank = color === "w" ? 0 : 7;
        const nr = r + dir;

        if (!capturesOnly && inBounds(nr, c) && !board[idx(nr, c)]) {
          if (nr === promoRank) {
            for (const pr of ["Q", "R", "B", "N"]) moves.push({ from: i, to: idx(nr, c), piece: "P", promo: pr });
          } else {
            moves.push({ from: i, to: idx(nr, c), piece: "P" });
            const nr2 = r + dir * 2;
            if (r === startRank && !board[idx(nr2, c)]) {
              moves.push({ from: i, to: idx(nr2, c), piece: "P", doublePush: true });
            }
          }
        }
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const targetIdx = idx(nr, nc);
          const target = board[targetIdx];
          if (target && target.c === enemy) {
            if (nr === promoRank) {
              for (const pr of ["Q", "R", "B", "N"]) moves.push({ from: i, to: targetIdx, piece: "P", captured: target.t, promo: pr });
            } else {
              moves.push({ from: i, to: targetIdx, piece: "P", captured: target.t });
            }
          } else if (targetIdx === st.ep) {
            moves.push({ from: i, to: targetIdx, piece: "P", captured: "P", enPassant: true });
          }
        }
      } else if (p.t === "N") {
        const kn = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
        for (let k = 0; k < 8; k++) {
          const nr = r + kn[k][0], nc = c + kn[k][1];
          if (!inBounds(nr, nc)) continue;
          const tIdx = idx(nr, nc);
          const target = board[tIdx];
          if (!target && !capturesOnly) moves.push({ from: i, to: tIdx, piece: "N" });
          else if (target && target.c === enemy) moves.push({ from: i, to: tIdx, piece: "N", captured: target.t });
        }
      } else if (p.t === "B" || p.t === "R" || p.t === "Q") {
        const dirs = [];
        if (p.t === "B" || p.t === "Q") dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
        if (p.t === "R" || p.t === "Q") dirs.push([-1,0],[1,0],[0,-1],[0,1]);
        for (const [dr, dc] of dirs) {
          let nr = r + dr, nc = c + dc;
          while (inBounds(nr, nc)) {
            const tIdx = idx(nr, nc);
            const target = board[tIdx];
            if (!target) {
              if (!capturesOnly) moves.push({ from: i, to: tIdx, piece: p.t });
            } else {
              if (target.c === enemy) moves.push({ from: i, to: tIdx, piece: p.t, captured: target.t });
              break;
            }
            nr += dr; nc += dc;
          }
        }
      } else if (p.t === "K") {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const nr = r + dr, nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const tIdx = idx(nr, nc);
            const target = board[tIdx];
            if (!target && !capturesOnly) moves.push({ from: i, to: tIdx, piece: "K" });
            else if (target && target.c === enemy) moves.push({ from: i, to: tIdx, piece: "K", captured: target.t });
          }
        }
        // Castling
        if (!capturesOnly && !isSquareAttacked(board, i, enemy)) {
          if (color === "w" && i === 60) {
            if (st.castling.wK && !board[61] && !board[62] && board[63]?.t === "R" && board[63]?.c === "w") {
              if (!isSquareAttacked(board, 61, enemy) && !isSquareAttacked(board, 62, enemy)) {
                moves.push({ from: 60, to: 62, piece: "K", castle: "K" });
              }
            }
            if (st.castling.wQ && !board[59] && !board[58] && !board[57] && board[56]?.t === "R" && board[56]?.c === "w") {
              if (!isSquareAttacked(board, 59, enemy) && !isSquareAttacked(board, 58, enemy)) {
                moves.push({ from: 60, to: 58, piece: "K", castle: "Q" });
              }
            }
          } else if (color === "b" && i === 4) {
            if (st.castling.bK && !board[5] && !board[6] && board[7]?.t === "R" && board[7]?.c === "b") {
              if (!isSquareAttacked(board, 5, enemy) && !isSquareAttacked(board, 6, enemy)) {
                moves.push({ from: 4, to: 6, piece: "K", castle: "K" });
              }
            }
            if (st.castling.bQ && !board[3] && !board[2] && !board[1] && board[0]?.t === "R" && board[0]?.c === "b") {
              if (!isSquareAttacked(board, 3, enemy) && !isSquareAttacked(board, 2, enemy)) {
                moves.push({ from: 4, to: 2, piece: "K", castle: "Q" });
              }
            }
          }
        }
      }
    }
    return moves;
  }

  function applyMoveFast(st, m) {
    const next = {
      board: st.board.slice(),
      turn: opp(st.turn),
      castling: { ...st.castling },
      ep: -1,
      halfmove: (m.piece === "P" || m.captured) ? 0 : st.halfmove + 1,
      fullmove: st.turn === "b" ? st.fullmove + 1 : st.fullmove,
      lastMove: m,
      capturedByW: st.capturedByW,
      capturedByB: st.capturedByB,
      positionCounts: st.positionCounts
    };
    const moving = next.board[m.from];
    next.board[m.from] = null;

    if (m.enPassant) {
      const capSq = st.turn === "w" ? m.to + 8 : m.to - 8;
      next.board[capSq] = null;
    }
    if (m.castle === "K") {
      if (st.turn === "w") { next.board[61] = next.board[63]; next.board[63] = null; }
      else { next.board[5] = next.board[7]; next.board[7] = null; }
    } else if (m.castle === "Q") {
      if (st.turn === "w") { next.board[59] = next.board[56]; next.board[56] = null; }
      else { next.board[3] = next.board[0]; next.board[0] = null; }
    }

    next.board[m.to] = m.promo ? { c: moving.c, t: m.promo } : moving;

    if (m.doublePush) next.ep = (m.from + m.to) >> 1;

    // Update castling rights
    if (m.from === 60 || m.to === 60) { next.castling.wK = false; next.castling.wQ = false; }
    if (m.from === 4 || m.to === 4) { next.castling.bK = false; next.castling.bQ = false; }
    if (m.from === 63 || m.to === 63) next.castling.wK = false;
    if (m.from === 56 || m.to === 56) next.castling.wQ = false;
    if (m.from === 7 || m.to === 7) next.castling.bK = false;
    if (m.from === 0 || m.to === 0) next.castling.bQ = false;

    return next;
  }

  function applyMove(st, m) {
    const next = applyMoveFast(st, m);
    next.capturedByW = st.capturedByW.slice();
    next.capturedByB = st.capturedByB.slice();
    if (m.captured) {
      if (st.turn === "w") next.capturedByW.push(m.captured);
      else next.capturedByB.push(m.captured);
    }
    next.positionCounts = { ...st.positionCounts };
    const k = stateKey(next);
    next.positionCounts[k] = (next.positionCounts[k] || 0) + 1;
    return next;
  }

  function generateLegalMoves(st, capturesOnly = false) {
    const pseudo = generatePseudoMoves(st, capturesOnly);
    const legal = [];
    for (let i = 0; i < pseudo.length; i++) {
      const m = pseudo[i];
      const next = applyMoveFast(st, m);
      if (!inCheck(next.board, st.turn)) legal.push(m);
    }
    return legal;
  }

  function isInsufficientMaterial(board) {
    const pieces = [];
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (p && p.t !== "K") pieces.push({ ...p, sq: i });
    }
    if (pieces.length === 0) return true;
    if (pieces.length === 1 && (pieces[0].t === "N" || pieces[0].t === "B")) return true;
    if (pieces.length === 2 && pieces[0].t === "B" && pieces[1].t === "B") {
      const c0 = ((pieces[0].sq >> 3) + (pieces[0].sq & 7)) & 1;
      const c1 = ((pieces[1].sq >> 3) + (pieces[1].sq & 7)) & 1;
      if (c0 === c1) return true;
    }
    return false;
  }

  function getGameOutcome(st) {
    const legal = generateLegalMoves(st);
    const check = inCheck(st.board, st.turn);
    if (legal.length === 0) {
      if (check) {
        return { over: true, winner: opp(st.turn), reason: "Jaque mate" };
      }
      return { over: true, winner: "draw", reason: "Rey ahogado" };
    }
    if (isInsufficientMaterial(st.board)) {
      return { over: true, winner: "draw", reason: "Material insuficiente" };
    }
    if (st.halfmove >= 100) {
      return { over: true, winner: "draw", reason: "Regla de los 50 movimientos" };
    }
    const k = stateKey(st);
    if ((st.positionCounts[k] || 0) >= 3) {
      return { over: true, winner: "draw", reason: "Triple repetición" };
    }
    return { over: false };
  }

  function moveToSAN(st, m, legalMoves) {
    if (m.castle === "K") return "O-O";
    if (m.castle === "Q") return "O-O-O";
    let san = "";
    if (m.piece === "P") {
      if (m.captured) san += FILES[m.from & 7] + "x";
      san += sqToAlgebraic(m.to);
      if (m.promo) san += "=" + SAN_ES[m.promo];
    } else {
      san += SAN_ES[m.piece];
      const peers = (legalMoves || generateLegalMoves(st)).filter(
        o => o.from !== m.from && o.to === m.to && o.piece === m.piece
      );
      if (peers.length > 0) {
        const sameFile = peers.some(o => (o.from & 7) === (m.from & 7));
        const sameRank = peers.some(o => (o.from >> 3) === (m.from >> 3));
        if (!sameFile) san += FILES[m.from & 7];
        else if (!sameRank) san += (8 - (m.from >> 3));
        else san += sqToAlgebraic(m.from);
      }
      if (m.captured) san += "x";
      san += sqToAlgebraic(m.to);
    }
    const next = applyMoveFast(st, m);
    if (inCheck(next.board, next.turn)) {
      const nextLegal = generateLegalMoves(next);
      san += nextLegal.length === 0 ? "#" : "+";
    }
    return san;
  }

  // === EVALUATION ===
  function evaluate(st, mode = "normal") {
    const board = st.board;
    let score = 0;
    let wBishops = 0, bBishops = 0;
    let nonPawnMat = 0;
    const wPawnFiles = new Array(8).fill(0);
    const bPawnFiles = new Array(8).fill(0);
    let wKingSq = 60, bKingSq = 4;

    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p) continue;
      if (p.t !== "P" && p.t !== "K") nonPawnMat += PIECE_VALUES[p.t];
      if (p.t === "K") {
        if (p.c === "w") wKingSq = i; else bKingSq = i;
      }
      if (p.t === "P") {
        if (p.c === "w") wPawnFiles[i & 7]++; else bPawnFiles[i & 7]++;
      }
      if (p.t === "B") {
        if (p.c === "w") wBishops++; else bBishops++;
      }
    }

    const isEndgame = nonPawnMat <= 2600;
    const [wkR, wkC] = rc(wKingSq);
    const [bkR, bkC] = rc(bKingSq);

    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p) continue;
      const sign = p.c === "w" ? 1 : -1;
      const pstIdx = p.c === "w" ? i : ((7 - (i >> 3)) * 8 + (i & 7));
      let val = PIECE_VALUES[p.t];
      if (p.t === "K") val += isEndgame ? PST_K_EG[pstIdx] : PST_MG.K[pstIdx];
      else val += PST_MG[p.t][pstIdx];

      // Rook on open/semi-open file
      if (p.t === "R") {
        const f = i & 7;
        const ownP = p.c === "w" ? wPawnFiles[f] : bPawnFiles[f];
        const oppP = p.c === "w" ? bPawnFiles[f] : wPawnFiles[f];
        if (ownP === 0 && oppP === 0) val += 22;
        else if (ownP === 0) val += 10;
      }

      // Tal / Crazy Baby aggression heuristics: reward pieces close to enemy king & forward advancement
      if (mode === "tal" && p.t !== "K" && p.t !== "P") {
        const [pr, pc] = rc(i);
        const ekR = p.c === "w" ? bkR : wkR;
        const ekC = p.c === "w" ? bkC : wkC;
        const dist = Math.abs(pr - ekR) + Math.abs(pc - ekC);
        val += Math.max(0, (8 - dist) * 9);
        if (p.t === "Q") val += Math.max(0, (7 - dist) * 7);
      }

      score += sign * val;
    }

    // Bishop pair bonus
    if (wBishops >= 2) score += 32;
    if (bBishops >= 2) score -= 32;

    // Doubled & isolated pawn penalty
    for (let f = 0; f < 8; f++) {
      if (wPawnFiles[f] > 1) score -= (wPawnFiles[f] - 1) * 14;
      if (bPawnFiles[f] > 1) score += (bPawnFiles[f] - 1) * 14;
      if (wPawnFiles[f] > 0) {
        const left = f > 0 ? wPawnFiles[f - 1] : 0;
        const right = f < 7 ? wPawnFiles[f + 1] : 0;
        if (left === 0 && right === 0) score -= 12;
      }
      if (bPawnFiles[f] > 0) {
        const left = f > 0 ? bPawnFiles[f - 1] : 0;
        const right = f < 7 ? bPawnFiles[f + 1] : 0;
        if (left === 0 && right === 0) score += 12;
      }
    }

    return st.turn === "w" ? score : -score;
  }

  function orderMoves(moves, ttBestUci) {
    return moves.sort((a, b) => {
      if (ttBestUci) {
        if (moveToUci(a) === ttBestUci) return -1;
        if (moveToUci(b) === ttBestUci) return 1;
      }
      let sa = 0, sb = 0;
      if (a.captured) sa += 10 * PIECE_VALUES[a.captured] - PIECE_VALUES[a.piece];
      if (b.captured) sb += 10 * PIECE_VALUES[b.captured] - PIECE_VALUES[b.piece];
      if (a.promo) sa += PIECE_VALUES[a.promo];
      if (b.promo) sb += PIECE_VALUES[b.promo];
      if (a.castle) sa += 40;
      if (b.castle) sb += 40;
      return sb - sa;
    });
  }

  // Transposition Table
  const TT = new Map();
  const TT_MAX = 45000;

  function quiescence(st, alpha, beta, qDepth, mode, deadline) {
    if (deadline && Date.now() > deadline) return evaluate(st, mode);
    const standPat = evaluate(st, mode);
    if (qDepth <= 0) return standPat;
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;

    const captures = orderMoves(generateLegalMoves(st, true), null);
    for (let i = 0; i < captures.length; i++) {
      const m = captures[i];
      const next = applyMoveFast(st, m);
      const score = -quiescence(next, -beta, -alpha, qDepth - 1, mode, deadline);
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function negamax(st, depth, alpha, beta, ply, opts) {
    if (opts.deadline && (opts.nodes & 511) === 0 && Date.now() > opts.deadline) {
      opts.aborted = true;
      return 0;
    }
    opts.nodes++;

    const alphaOrig = alpha;
    const key = stateKey(st);
    const ttEntry = TT.get(key);
    if (ttEntry && ttEntry.depth >= depth) {
      if (ttEntry.flag === 0) return ttEntry.score;
      if (ttEntry.flag === 1 && ttEntry.score > alpha) alpha = ttEntry.score;
      else if (ttEntry.flag === 2 && ttEntry.score < beta) beta = ttEntry.score;
      if (alpha >= beta) return ttEntry.score;
    }

    const legal = generateLegalMoves(st);
    if (legal.length === 0) {
      if (inCheck(st.board, st.turn)) return -30000 + ply;
      return 0; // Stalemate
    }
    if (depth <= 0) {
      return opts.quiescence
        ? quiescence(st, alpha, beta, opts.qDepth || 4, opts.mode, opts.deadline)
        : evaluate(st, opts.mode);
    }

    orderMoves(legal, ttEntry ? ttEntry.bestUci : null);

    let bestScore = -Infinity;
    let bestUci = null;

    for (let i = 0; i < legal.length; i++) {
      const m = legal[i];
      const next = applyMoveFast(st, m);
      const score = -negamax(next, depth - 1, -beta, -alpha, ply + 1, opts);
      if (opts.aborted) return 0;
      if (score > bestScore) {
        bestScore = score;
        bestUci = moveToUci(m);
      }
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }

    if (TT.size > TT_MAX) TT.clear();
    let flag = 0;
    if (bestScore <= alphaOrig) flag = 2;
    else if (bestScore >= beta) flag = 1;
    TT.set(key, { depth, score: bestScore, flag, bestUci });

    return bestScore;
  }

  // Find best move for a bot config (or hint/analysis)
  function chooseBotMove(st, uciHistory, config) {
    const legal = generateLegalMoves(st);
    if (legal.length === 0) return null;
    if (legal.length === 1) return { move: legal[0], score: 0, fromBook: false };

    // 1. Marcos: Worst move possible
    if (config.mode === "worst") {
      let worstMove = legal[0];
      let worstScore = Infinity;
      for (const m of legal) {
        const next = applyMoveFast(st, m);
        const oppLegal = generateLegalMoves(next);
        let sc;
        if (oppLegal.length === 0) {
          // Avoid giving checkmate if possible!
          sc = inCheck(next.board, next.turn) ? 29000 : 0;
        } else {
          // 1-ply opponent reply search so Marcos actively hangs pieces & walks into mate
          sc = -negamax(next, 1, -40000, 40000, 1, {
            quiescence: true, qDepth: 2, mode: "normal", nodes: 0, aborted: false
          });
        }
        // Small noise so he doesn't repeat identically every time
        sc += (Math.random() - 0.5) * 18;
        if (sc < worstScore) {
          worstScore = sc;
          worstMove = m;
        }
      }
      return { move: worstMove, score: worstScore, fromBook: false };
    }

    // 2. Opening book lookup
    if (config.bookChance && Math.random() < config.bookChance && window.KronosOpenings) {
      const bookUcis = window.KronosOpenings.getBookMoves(uciHistory, config.bookStyle);
      const validBook = legal.filter(m => bookUcis.includes(moveToUci(m)));
      if (validBook.length > 0) {
        const pick = validBook[Math.floor(Math.random() * validBook.length)];
        return { move: pick, score: 0, fromBook: true };
      }
    }

    // 3. Search (Iterative Deepening for Gemini / Aurelia, Fixed Depth for others)
    const maxDepth = config.depth || 2;
    const deadline = config.timeBudgetMs ? Date.now() + config.timeBudgetMs : null;
    const mode = config.mode || "normal";
    const useQ = !!config.quiescence;
    const qDepth = mode === "max" ? 5 : 3;

    let bestMove = legal[0];
    let bestScore = -Infinity;

    const startDepth = config.timeBudgetMs ? 1 : maxDepth;

    for (let d = startDepth; d <= maxDepth; d++) {
      const opts = { quiescence: useQ, qDepth, mode, nodes: 0, aborted: false, deadline };
      const ordered = orderMoves(legal.slice(), bestMove ? moveToUci(bestMove) : null);
      let iterBest = ordered[0];
      let iterScore = -Infinity;
      const scored = [];

      for (const m of ordered) {
        const next = applyMoveFast(st, m);
        let sc = -negamax(next, d - 1, -40000, 40000, 1, opts);
        if (opts.aborted) break;

        // Crazy Baby (Tal style): bonus for checks & speculative sacrifices into enemy king
        if (mode === "tal") {
          if (inCheck(next.board, next.turn)) sc += 38;
          if (m.captured && PIECE_VALUES[m.piece] > PIECE_VALUES[m.captured]) sc += 26;
        }

        scored.push({ move: m, score: sc });
        if (sc > iterScore) {
          iterScore = sc;
          iterBest = m;
        }
      }

      if (!opts.aborted) {
        if (config.randomness && config.randomness > 0 && d === maxDepth) {
          const candidates = scored.filter(x => x.score >= iterScore - config.randomness);
          const pick = candidates[Math.floor(Math.random() * candidates.length)];
          bestMove = pick.move;
          bestScore = pick.score;
        } else {
          bestMove = iterBest;
          bestScore = iterScore;
        }
      } else {
        break;
      }
      if (Math.abs(bestScore) > 28000) break;
    }

    return { move: bestMove, score: bestScore, fromBook: false };
  }

  // Evaluate position from White's perspective in centipawns (for Analysis & Eval Bar)
  function analyzePosition(st, depth = 2) {
    const legal = generateLegalMoves(st);
    if (legal.length === 0) {
      if (inCheck(st.board, st.turn)) {
        return { scoreWhite: st.turn === "w" ? -30000 : 30000, bestMove: null, secondBestScore: null, legalCount: 0 };
      }
      return { scoreWhite: 0, bestMove: null, secondBestScore: null, legalCount: 0 };
    }

    const opts = { quiescence: true, qDepth: 4, mode: "normal", nodes: 0, aborted: false, deadline: null };
    const ordered = orderMoves(legal.slice(), null);
    let bestMove = ordered[0];
    let bestScore = -Infinity;
    let secondBest = -Infinity;

    for (const m of ordered) {
      const next = applyMoveFast(st, m);
      const sc = -negamax(next, depth - 1, -40000, 40000, 1, opts);
      if (sc > bestScore) {
        secondBest = bestScore;
        bestScore = sc;
        bestMove = m;
      } else if (sc > secondBest) {
        secondBest = sc;
      }
    }

    const sign = st.turn === "w" ? 1 : -1;
    return {
      scoreWhite: bestScore * sign,
      bestMove,
      secondBestScoreWhite: secondBest === -Infinity ? null : secondBest * sign,
      legalCount: legal.length
    };
  }

  function exportPGN(historyRecords, meta) {
    const headers = [
      `[Event "${meta.event || "Kronos Chess"}"]`,
      `[Date "${new Date().toISOString().slice(0, 10).replace(/-/g, ".")}"]`,
      `[White "${meta.white || "Blancas"}"]`,
      `[Black "${meta.black || "Negras"}"]`,
      `[Result "${meta.result || "*"}"]`
    ];
    let body = "";
    for (let i = 0; i < historyRecords.length; i++) {
      if (i % 2 === 0) body += Math.floor(i / 2 + 1) + ". ";
      body += historyRecords[i].san + " ";
    }
    return headers.join("\n") + "\n\n" + body.trim() + " " + (meta.result || "*");
  }

  return {
    PIECE_VALUES,
    createInitialState,
    cloneState,
    generateLegalMoves,
    applyMove,
    applyMoveFast,
    inCheck,
    isSquareAttacked,
    countAttackers,
    findKing,
    getGameOutcome,
    moveToSAN,
    moveToUci,
    sqToAlgebraic,
    algebraicToSq,
    evaluate,
    chooseBotMove,
    analyzePosition,
    exportPGN,
    opp
  };
})();

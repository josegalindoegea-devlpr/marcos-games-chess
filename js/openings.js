/* KRONOS CHESS — Expanded ECO Opening Book (85+ Lines for White & Black) */
window.KronosOpenings = (function () {
  // Format: [ECO, Spanish Name, UCI move sequence space-separated]
  const LINES = [
    // === 1. e4 OPEN GAMES (C20 - C99) ===
    ["C20", "Apertura de Peón de Rey", "e2e4 e7e5"],
    ["C21", "Apertura del Centro", "e2e4 e7e5 d2d4 e5d4"],
    ["C21", "Gambito Danés", "e2e4 e7e5 d2d4 e5d4 c2c3 d4c3 f1c4"],
    ["C23", "Apertura del Alfil", "e2e4 e7e5 f1c4"],
    ["C24", "Apertura del Alfil: Defensa Berlinesa", "e2e4 e7e5 f1c4 g8f6"],
    ["C25", "Apertura Vienesa", "e2e4 e7e5 b1c3"],
    ["C26", "Apertura Vienesa: Defensa Falkbeer", "e2e4 e7e5 b1c3 g8f6"],
    ["C29", "Gambito Vienés", "e2e4 e7e5 b1c3 g8f6 f2f4 d7d5"],
    ["C30", "Gambito de Rey", "e2e4 e7e5 f2f4"],
    ["C33", "Gambito de Rey Aceptado", "e2e4 e7e5 f2f4 e5f4 g1f3"],
    ["C36", "Gambito de Rey: Defensa Moderna", "e2e4 e7e5 f2f4 e5f4 g1f3 d7d5"],
    ["C31", "Contragambito Falkbeer", "e2e4 e7e5 f2f4 d7d5"],
    ["C40", "Apertura de Caballo de Rey", "e2e4 e7e5 g1f3"],
    ["C41", "Defensa Philidor", "e2e4 e7e5 g1f3 d7d6 d2d4"],
    ["C42", "Defensa Petrov (Rusa)", "e2e4 e7e5 g1f3 g8f6"],
    ["C42", "Defensa Petrov: Variante Clásica", "e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5"],
    ["C44", "Apertura Escocesa", "e2e4 e7e5 g1f3 b8c6 d2d4"],
    ["C45", "Apertura Escocesa: Variante Clásica", "e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 f8c5"],
    ["C45", "Apertura Escocesa: Variante Schmidt", "e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6"],
    ["C44", "Apertura Ponziani", "e2e4 e7e5 g1f3 b8c6 c2c3"],
    ["C46", "Apertura de los Tres Caballos", "e2e4 e7e5 g1f3 b8c6 b1c3"],
    ["C47", "Apertura de los Cuatro Caballos", "e2e4 e7e5 g1f3 b8c6 b1c3 g8f6"],
    ["C48", "Cuatro Caballos: Variante Española", "e2e4 e7e5 g1f3 b8c6 b1c3 g8f6 f1b5"],
    ["C50", "Apertura Italiana", "e2e4 e7e5 g1f3 b8c6 f1c4"],
    ["C50", "Italiana: Giuoco Piano", "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5"],
    ["C53", "Italiana: Giuoco Piano Clásica", "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d4 e5d4"],
    ["C54", "Italiana: Giuoco Pianissimo", "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3"],
    ["C51", "Gambito Evans", "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 b2b4 c5b4 c2c3"],
    ["C55", "Defensa de los Dos Caballos", "e2e4 e7e5 g1f3 b8c6 f1c4 g8f6"],
    ["C57", "Dos Caballos: Ataque Fegatello", "e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 f6d5"],
    ["C60", "Apertura Española (Ruy López)", "e2e4 e7e5 g1f3 b8c6 f1b5"],
    ["C65", "Ruy López: Defensa Berlinesa", "e2e4 e7e5 g1f3 b8c6 f1b5 g8f6"],
    ["C67", "Ruy López: Berlinesa Abierta", "e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4"],
    ["C70", "Ruy López: Defensa Morphy", "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6"],
    ["C68", "Ruy López: Variante del Cambio", "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5c6 d7c6"],
    ["C78", "Ruy López: Variante Morphy Cerrada", "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7"],
    ["C80", "Ruy López: Variante Abierta", "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f6e4"],
    ["C88", "Ruy López: Cerrada Principal", "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8"],

    // === 1. e4 SEMI-OPEN GAMES (B00 - B99, C00 - C19) ===
    ["B01", "Defensa Escandinava", "e2e4 d7d5"],
    ["B01", "Escandinava: Variante Principal", "e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4"],
    ["B01", "Escandinava: Variante Moderna", "e2e4 d7d5 e4d5 g8f6"],
    ["B02", "Defensa Alekhine", "e2e4 g8f6"],
    ["B03", "Defensa Alekhine: Ataque de los Cuatro Peones", "e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 c2c4 d5b6 f2f4"],
    ["B06", "Defensa Moderna", "e2e4 g7g6 d2d4 f8g7"],
    ["B07", "Defensa Pirc", "e2e4 d7d6 d2d4 g8f6 b1c3 g7g6"],
    ["B09", "Defensa Pirc: Ataque Austriaco", "e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 f2f4 f8g7 g1f3"],
    ["B10", "Defensa Caro-Kann", "e2e4 c7c6"],
    ["B12", "Caro-Kann: Variante del Avance", "e2e4 c7c6 d2d4 d7d5 e4e5 c8f5"],
    ["B13", "Caro-Kann: Variante del Cambio", "e2e4 c7c6 d2d4 d7d5 e4d5 c6d5"],
    ["B13", "Caro-Kann: Ataque Panov", "e2e4 c7c6 d2d4 d7d5 e4d5 c6d5 c2c4 g8f6 b1c3"],
    ["B18", "Caro-Kann: Variante Clásica", "e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5"],
    ["B17", "Caro-Kann: Variante Karpov", "e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 b8d7"],
    ["C00", "Defensa Francesa", "e2e4 e7e6"],
    ["C01", "Francesa: Variante del Cambio", "e2e4 e7e6 d2d4 d7d5 e4d5 e6d5"],
    ["C02", "Francesa: Variante del Avance", "e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3"],
    ["C03", "Francesa: Variante Tarrasch", "e2e4 e7e6 d2d4 d7d5 b1d2"],
    ["C11", "Francesa: Variante Clásica", "e2e4 e7e6 d2d4 d7d5 b1c3 g8f6"],
    ["C15", "Francesa: Variante Winawer", "e2e4 e7e6 d2d4 d7d5 b1c3 f8b4"],
    ["B20", "Defensa Siciliana", "e2e4 c7c5"],
    ["B22", "Siciliana: Variante Alapin", "e2e4 c7c5 c2c3"],
    ["B23", "Siciliana Cerrada", "e2e4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7"],
    ["B30", "Siciliana: Ataque Rossolimo", "e2e4 c7c5 g1f3 b8c6 f1b5"],
    ["B32", "Siciliana Abierta", "e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4"],
    ["B33", "Siciliana: Variante Sveshnikov", "e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5"],
    ["B35", "Siciliana: Dragón Acelerado", "e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g7g6"],
    ["B40", "Siciliana: Variante Kan / Paulsen", "e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 a7a6"],
    ["B50", "Siciliana: Variante Clásica (d6)", "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 b8c6"],
    ["B70", "Siciliana: Variante del Dragón", "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6"],
    ["B76", "Siciliana Dragón: Ataque Yugoslavo", "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6 c1e3 f8g7 f2f3"],
    ["B90", "Siciliana: Variante Najdorf", "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6"],
    ["B90", "Siciliana Najdorf: Ataque Inglés", "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5"],

    // === 1. d4 CLOSED & INDIAN GAMES (D00 - D99, E00 - E99) ===
    ["D00", "Apertura de Peón de Dama", "d2d4 d7d5"],
    ["D02", "Sistema Londres", "d2d4 d7d5 g1f3 g8f6 c1f4"],
    ["D02", "Sistema Londres (Orden Directo)", "d2d4 d7d5 c1f4 g8f6 e2e3"],
    ["D05", "Sistema Colle", "d2d4 d7d5 g1f3 g8f6 e2e3 e7e6 f1d3"],
    ["A45", "Ataque Trompowsky", "d2d4 g8f6 c1g5"],
    ["D06", "Gambito de Dama", "d2d4 d7d5 c2c4"],
    ["D10", "Defensa Eslava", "d2d4 d7d5 c2c4 c7c6"],
    ["D15", "Defensa Eslava: Variante Principal", "d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3"],
    ["D43", "Defensa Semieslava", "d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 e7e6"],
    ["D20", "Gambito de Dama Aceptado", "d2d4 d7d5 c2c4 d5c4"],
    ["D26", "Gambito de Dama Aceptado: Clásica", "d2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4"],
    ["D30", "Gambito de Dama Rehusado", "d2d4 d7d5 c2c4 e7e6"],
    ["D35", "Gambito de Dama Rehusado: Cambio", "d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c4d5 e6d5"],
    ["D37", "Gambito de Dama Rehusado: Ortodoxa", "d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 g1f3 f8e7 c1f4"],
    ["D32", "Defensa Tarrasch", "d2d4 d7d5 c2c4 e7e6 b1c3 c7c5"],
    ["E00", "Apertura Catalana", "d2d4 g8f6 c2c4 e7e6 g2g3 d7d5 f1g2"],
    ["E20", "Defensa Nimzoindia", "d2d4 g8f6 c2c4 e7e6 b1c3 f8b4"],
    ["E32", "Nimzoindia: Variante Clásica", "d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 d1c2"],
    ["E12", "Defensa India de Dama", "d2d4 g8f6 c2c4 e7e6 g1f3 b7b6"],
    ["E11", "Defensa Bogoindia", "d2d4 g8f6 c2c4 e7e6 g1f3 f8b4"],
    ["E60", "Defensa India de Rey", "d2d4 g8f6 c2c4 g7g6 b1c3 f8g7"],
    ["E70", "India de Rey: Variante Clásica", "d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2"],
    ["E80", "India de Rey: Ataque Sämisch", "d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 f2f3"],
    ["D80", "Defensa Grünfeld", "d2d4 g8f6 c2c4 g7g6 b1c3 d7d5"],
    ["D85", "Grünfeld: Variante del Cambio", "d2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7"],
    ["A60", "Defensa Benoni Moderna", "d2d4 g8f6 c2c4 c7c5 d4d5 e7e6 b1c3 e6d5 c4d5 d7d6"],
    ["A57", "Gambito Benko (Volga)", "d2d4 g8f6 c2c4 c7c5 d4d5 b7b5"],
    ["A80", "Defensa Holandesa", "d2d4 f7f5"],
    ["A87", "Defensa Holandesa: Leningrado", "d2d4 f7f5 g2g3 g8f6 f1g2 g7g6 g1f3 f8g7"],
    ["A90", "Defensa Holandesa: Muro de Piedra", "d2d4 f7f5 g2g3 g8f6 f1g2 e7e6 g1f3 d7d5"],

    // === FLANK OPENINGS (A00 - A39) ===
    ["A10", "Apertura Inglesa", "c2c4"],
    ["A20", "Inglesa: Siciliana Invertida", "c2c4 e7e5 b1c3 g8f6 g1f3 b8c6"],
    ["A30", "Inglesa: Variante Simétrica", "c2c4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7"],
    ["A04", "Apertura Réti", "g1f3 d7d5 c2c4"],
    ["A06", "Apertura Réti: Ataque Indio de Rey", "g1f3 d7d5 g2g3 g8f6 f1g2"],
    ["A02", "Apertura Bird", "f2f4 d7d5 g1f3 g8f6"],
    ["A01", "Ataque Nimzo-Larsen", "b2b3 e7e5 c1b2 b8c6"]
  ];

  // Build prefix lookup map for fast opening recognition & book move selection
  const prefixToOpening = new Map();
  const nextMovesMap = new Map();

  for (const [eco, name, seqStr] of LINES) {
    const moves = seqStr.split(" ");
    const fullKey = moves.join(" ");
    prefixToOpening.set(fullKey, { eco, name });

    for (let i = 0; i < moves.length; i++) {
      const parentKey = moves.slice(0, i).join(" ");
      const nextUci = moves[i];
      if (!nextMovesMap.has(parentKey)) nextMovesMap.set(parentKey, new Set());
      nextMovesMap.get(parentKey).add(nextUci);
    }
  }

  return {
    totalLines: LINES.length,
    detect(uciHistory) {
      let best = null;
      for (let len = uciHistory.length; len >= 1; len--) {
        const key = uciHistory.slice(0, len).join(" ");
        if (prefixToOpening.has(key)) {
          best = prefixToOpening.get(key);
          break;
        }
      }
      return best;
    },
    isBookPosition(uciHistory) {
      if (uciHistory.length === 0) return true;
      const key = uciHistory.join(" ");
      if (prefixToOpening.has(key)) return true;
      if (nextMovesMap.has(key)) return true;
      return false;
    },
    getBookMoves(uciHistory, style) {
      const key = uciHistory.join(" ");
      const set = nextMovesMap.get(key);
      if (!set || set.size === 0) return [];
      const arr = Array.from(set);
      // Style filtering for Crazy Baby (prefers sharp e4, gambits, Sicilian, King's Indian)
      if (style === "tal" && uciHistory.length === 0) {
        return ["e2e4"];
      }
      if (style === "tal" && key === "e2e4") {
        return ["c7c5", "e7e5"];
      }
      if (style === "tal" && key === "e2e4 e7e5") {
        return ["f2f4", "g1f3", "d2d4"];
      }
      return arr;
    }
  };
})();

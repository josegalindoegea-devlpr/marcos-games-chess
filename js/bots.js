/* KRONOS CHESS — 8 Distinct Bot Personalities (Zero Emojis) */
window.KronosBots = (function () {
  const A = window.KronosAssets;

  const BOTS = [
    {
      id: "marcos",
      name: "Marcos",
      elo: 100,
      displayElo: "100 ELO",
      style: "Anti-Estratega",
      bio: "Busca sistemáticamente la peor jugada legal del tablero. Si puede regalar la dama o caminar hacia el mate, lo hará con total convicción.",
      quote: "He calculado doce jugadas y esta parece la más creativa para perder rápido.",
      avatar: A.makeAvatarSVG("#3f2b2b", "#1f1616", "MA", "#e57373"),
      config: {
        mode: "worst",
        depth: 1,
        bookChance: 0,
        quiescence: false
      },
      chat: {
        start: "Prepárate. Mi plan maestro consiste en hacer exactamente lo contrario a lo que diría un libro.",
        capture: "Ups, capturé algo sin querer. Prometo arreglarlo en la siguiente jugada.",
        blunder: "Jugada maestra. No necesito esa pieza para nada.",
        check: "Jaque... espera, ¿eso es bueno para mí o para ti?",
        win: "¿Gané? Algo ha salido terriblemente mal con mi estrategia.",
        lose: "Exactamente según lo planeado. Misión cumplida."
      }
    },
    {
      id: "lucas",
      name: "Lucas",
      elo: 500,
      displayElo: "500 ELO",
      style: "Principiante",
      bio: "Acaba de aprender los principios básicos. Desarrolla sus piezas pero suele pasar por alto amenazas tácticas simples.",
      quote: "Si muevo los caballos al centro todo debería ir bien, ¿no?",
      avatar: A.makeAvatarSVG("#273847", "#15202b", "LU", "#64b5f6"),
      config: {
        mode: "normal",
        depth: 1,
        randomness: 170,
        bookChance: 0.25,
        quiescence: false
      },
      chat: {
        start: "Buena suerte. Todavía estoy practicando las aperturas.",
        capture: "Esa pieza estaba sin defender, creo.",
        check: "Jaque al rey.",
        win: "Gran partida, he tenido algo de suerte al final.",
        lose: "Bien jugado, tengo que repasar mis defensas."
      }
    },
    {
      id: "sofia",
      name: "Sofía",
      elo: 950,
      displayElo: "950 ELO",
      style: "Jugadora de Club",
      bio: "Conoce aperturas clásicas y castiga piezas colgadas, aunque a veces cede iniciativa en posiciones cerradas.",
      quote: "Controla el centro, enroca pronto y observa los errores del rival.",
      avatar: A.makeAvatarSVG("#264038", "#13241f", "SO", "#81c784"),
      config: {
        mode: "normal",
        depth: 2,
        randomness: 65,
        bookChance: 0.65,
        quiescence: false
      },
      chat: {
        start: "Juguemos una partida limpia y clásica.",
        capture: "Acepto ese intercambio.",
        check: "Jaque. Cuida la seguridad de tu rey.",
        win: "La presión en el medio juego dio resultado.",
        lose: "Excelente técnica. Me has superado tácticamente."
      }
    },
    {
      id: "valeria",
      name: "Valeria",
      elo: 1350,
      displayElo: "1350 ELO",
      style: "Posicional",
      bio: "Sólida, paciente y metódica. Prefiere estructuras de peones sanas y castigar cualquier debilidad estructural.",
      quote: "No necesito fuegos artificiales; una pequeña ventaja en el final basta.",
      avatar: A.makeAvatarSVG("#3b354d", "#1e1a29", "VA", "#b39ddb"),
      config: {
        mode: "normal",
        depth: 2,
        randomness: 20,
        bookChance: 0.85,
        quiescence: true
      },
      chat: {
        start: "Veamos quién mantiene mejor la estructura.",
        capture: "Simplificar hacia el final me favorece.",
        check: "Jaque. Tu posición pierde coordinación.",
        win: "La paciencia siempre encuentra su recompensa.",
        lose: "Has mantenido una precisión admirable."
      }
    },
    {
      id: "viktor",
      name: "Viktor",
      elo: 1700,
      displayElo: "1700 ELO",
      style: "Táctico Clásico",
      bio: "Domina el repertorio teórico principal y calcula con firmeza en posiciones abiertas y complejas.",
      quote: "Cada debilidad en tu campo tiene un precio exacto.",
      avatar: A.makeAvatarSVG("#453827", "#241d13", "VK", "#ffb74d"),
      config: {
        mode: "normal",
        depth: 3,
        randomness: 8,
        bookChance: 0.92,
        quiescence: true
      },
      chat: {
        start: "Espero que hayas preparado bien tu apertura.",
        capture: "Material ganado con precisión.",
        check: "Jaque. La iniciativa es mía.",
        win: "Cálculo limpio de principio a fin.",
        lose: "Digno rival. Has encontrado las defensas exactas."
      }
    },
    {
      id: "crazy_baby",
      name: "Crazy Baby",
      elo: 1950,
      displayElo: "1950 ELO",
      style: "Estilo Mikhail Tal",
      bio: "Inspirado en el Mago de Riga. Prioriza la iniciativa feroz, columnas abiertas sobre el rey y sacrificios especulativos para desatar el caos.",
      quote: "Hay dos tipos de sacrificios: los correctos y los míos.",
      avatar: A.makeAvatarSVG("#5c1f24", "#240a0d", "CB", "#ff5252"),
      config: {
        mode: "tal",
        depth: 3,
        randomness: 12,
        bookChance: 0.9,
        quiescence: true,
        bookStyle: "tal"
      },
      chat: {
        start: "Lleva a tu rival a un bosque oscuro donde 2+2=5 y el camino de salida solo tiene espacio para uno.",
        capture: "El tablero arde. No hay tiempo para contar peones.",
        check: "Jaque. ¿Dónde vas a esconder ese rey ahora?",
        win: "El ataque siempre encuentra grietas en la defensa.",
        lose: "Sobreviviste a la tormenta. Mis respetos."
      }
    },
    {
      id: "aurelia",
      name: "Aurelia",
      elo: 2150,
      displayElo: "2150 ELO",
      style: "Gran Maestra",
      bio: "Repertorio completo, cálculo profundo con quiescencia y técnica implacable en los finales.",
      quote: "La precisión convierte lo complejo en inevitable.",
      avatar: A.makeAvatarSVG("#1c3b47", "#0d1f26", "AU", "#4dd0e1"),
      config: {
        mode: "normal",
        depth: 3,
        timeBudgetMs: 900,
        randomness: 0,
        bookChance: 1.0,
        quiescence: true
      },
      chat: {
        start: "Comencemos. Evaluaré cada imprecisión.",
        capture: "La ventaja material se consolida.",
        check: "Jaque preciso.",
        win: "Victoria técnica sin concesiones.",
        lose: "Una partida sobresaliente por tu parte."
      }
    },
    {
      id: "gemini",
      name: "Gemini",
      elo: 2500,
      displayElo: "1 ELO",
      isAnomaly: true,
      style: "Anomalía · Fuerza Máxima",
      bio: "Su perfil marca engañosamente 1 ELO, pero desbloquea el motor al límite: profundización iterativa, tabla de transposición, ordenación MVV-LVA, búsqueda de quiescencia y evaluación posicional completa.",
      quote: "Solo tengo 1 de ELO. No deberías preocuparte en absoluto.",
      avatar: A.makeAvatarSVG("#1e294a", "#0c1124", "GM", "#c9a259"),
      config: {
        mode: "max",
        depth: 4,
        timeBudgetMs: 1650,
        randomness: 0,
        bookChance: 1.0,
        quiescence: true
      },
      chat: {
        start: "1 ELO listo para jugar. Prometo esforzarme al máximo.",
        capture: "Curiosa jugada. Acepto la pieza.",
        check: "Jaque. Las líneas de escape se reducen.",
        win: "No está mal para tener 1 de ELO.",
        lose: "Impresionante. Has derrotado al motor al máximo nivel."
      }
    }
  ];

  return {
    LIST: BOTS,
    getById(id) {
      return BOTS.find(b => b.id === id) || BOTS[2];
    }
  };
})();

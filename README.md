# KRONOS CHESS (v2 — Arquitectura Modular)

Plataforma de ajedrez de navegador construida desde cero en HTML, CSS y JavaScript puro, sin librerías externas ni servidores requeridos. Compatible tanto abriendo `index.html` en local (`file://`) como desplegada en **GitHub Pages**.

## Estructura del Proyecto

```text
.
├── index.html          # Estructura multi-menú (Inicio, Arena Bots, Duelo 1v1, Tablero, Ajustes)
├── css/
│   └── styles.css      # Diseño minimalista oscuro sin emojis + 4 temas de tablero
├── js/
│   ├── svg-assets.js   # Piezas clásicas Staunton SVG, insignias vectoriales y avatares
│   ├── audio.js        # Motor de sonido sintetizado (Web Audio API)
│   ├── openings.js     # Libro de aperturas ampliado (85+ líneas ECO para Blancas y Negras)
│   ├── bots.js         # 8 bots con personalidad (Marcos, Crazy Baby, Gemini 1 ELO, etc.)
│   ├── engine.js       # Motor de reglas oficiales + Negamax, Alfa-Beta, TT y Quiescencia
│   ├── analysis.js     # Análisis estricto (Puntos Esperados), Resumen y Mapa de Control Táctico
│   └── app.js          # Controlador principal, relojes, historial, ELO y Rebobinar y Redimir
└── README.md
```

## Cómo actualizar tu repositorio en GitHub

1. Descomprime el contenido en la raíz de tu repositorio local (junto a `chess_uno.html`).
2. Abre `index.html` en tu navegador para probarlo en local.
3. Sube los cambios a GitHub:

```bash
git status
git add .
git commit -m "v2: Kronos Chess modular con 8 bots, 85+ aperturas y análisis estricto"
git push origin main
```

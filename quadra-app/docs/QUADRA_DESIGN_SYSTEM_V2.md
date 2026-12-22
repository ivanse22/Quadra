# Quadra — Guía de Diseño, UI/UX e Interacción (Concepto v2)

> **Estado:** Base validada en `D1Home`, `BottomNav` y el menú de `Acciones rápidas` (`App.jsx`).  
> **Branch de referencia:** `feat/home-apple-revolut-concept`  
> **Archivos fuente:** [home-concept.css](file:///Users/CJ/Desktop/UOC/2%20Semestre/TFM/R3/DS/quadra-app/src/styles/home-concept.css) · [D1Home.jsx](file:///Users/CJ/Desktop/UOC/2%20Semestre/TFM/R3/DS/quadra-app/src/components/screens/tab1/D1Home.jsx) · [BottomNav.jsx](file:///Users/CJ/Desktop/UOC/2%20Semestre/TFM/R3/DS/quadra-app/src/components/layout/BottomNav.jsx) · [App.jsx](file:///Users/CJ/Desktop/UOC/2%20Semestre/TFM/R3/DS/quadra-app/src/App.jsx)

---

## 1. Filosofía y Dirección Visual

Quadra es una aplicación financiera para freelancers colombianos que **no necesariamente entienden contabilidad ni declaración de renta**. La referencia estética combina lo mejor de **Wise, Revolut, Global66 y Apple Card / iOS**:

1. **Claridad en 2 segundos:** el dato más importante (cuánto dinero es realmente tuyo) domina la pantalla con contraste máximo.
2. **Contraste por capas, no por bordes:** el fondo es off-white (`#F2F4F7`), las tarjetas son blanco puro (`#FFFFFF`) sin bordes duros, y el único bloque oscuro (**Hero Obsidian**) ancla la jerarquía visual.
3. **Acento quirúrgico:** el color de marca **Volt (`#B8F200`)** se reserva exclusivamente para la acción principal (`Registrar`, FAB `+`, segmento *Disponible*, barras de progreso y pulso de estado). No se usa como fondo masivo.
4. **Calma cognitiva:** un solo aviso prioritario por vista, cero acciones duplicadas, espacio negativo limpio y lenguaje directo.
5. **Interacciones físicas y continuas:** todo lo que se abre también anima al cerrarse; todo botón responde al toque con escala *spring* y *haptic feedback* en móviles.

---

## 2. Tokens del Sistema (Light & Dark)

### 2.1 Paleta de colores

| Token | Light Mode | Dark Mode | Uso |
| --- | --- | --- | --- |
| `--c-bg` | `#F2F4F7` | `#080A0D` | Lienzo principal de pantalla (`q-phone`, `q-body`, header) |
| `--c-surface` | `#FFFFFF` | `#13161B` | Tarjetas elevadas, bolsillos, lista agrupada, sheets |
| `--c-surface-muted` | `#EBEEF3` | `#1E222A` | Contenedores internos, tracks de progreso, handle |
| `--c-ink` | `#0B0F14` | `#F5F7FA` | Títulos, cifras, CTAs oscuros, indicador activo del dock |
| `--c-ink-2` | `#525B67` | `#9AA3B2` | Etiquetas secundarias, links de sección, labels de acción |
| `--c-ink-3` | `#87909E` | `#646E7E` | Subtítulos, metadatos, chevrons, fechas |
| `--c-divider` | `rgba(11, 15, 20, 0.06)` | `rgba(255, 255, 255, 0.07)` | Separadores internos dentro de listas agrupadas |
| `--c-volt` | `#B8F200` | `#B8F200` | Acción primaria, FAB `+`, indicador activo (dark) |
| `--c-volt-ink` | `#0B0F14` | `#0B0F14` | Tinta de alto contraste sobre `#B8F200` |
| `--c-green` | `#16A34A` | `#16A34A` | Ingresos positivos, tendencia al alza |
| `--c-amber` | `#D97706` | `#D97706` | PILA / salud y pensión / alertas de reserva |
| `--c-amber-soft` | `rgba(217, 119, 6, 0.12)` | `rgba(217, 119, 6, 0.12)` | Fondo suave para íconos PILA |
| Slate (Renta) | `#334155` | `#94A3B8` | Declaración de renta (fondo `rgba(51, 65, 85, 0.10)`) |
| Danger (Badge/Down) | `#EF4444` / `#DC2626` | `#EF4444` / `#F87171` | Badge de notificaciones, tendencias negativas |

### 2.2 Sombras y elevación

```css
/* Light mode */
--c-shadow: 0 1px 2px rgba(11, 15, 20, 0.04), 0 6px 20px rgba(11, 15, 20, 0.04);

/* Dark mode */
--c-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);

/* Hero Obsidian (luz especular + sombra de profundidad) */
border: 1px solid rgba(255, 255, 255, 0.08);
box-shadow:
  inset 0 1px 0 rgba(255, 255, 255, 0.16),
  0 16px 38px rgba(11, 15, 20, 0.22),
  0 2px 6px rgba(11, 15, 20, 0.08);

/* Floating Dock */
box-shadow: 0 10px 32px rgba(11, 15, 20, 0.12), 0 1px 4px rgba(11, 15, 20, 0.06);

/* Floating Quick-Action Sheet */
box-shadow: 0 20px 56px rgba(11, 15, 20, 0.20), 0 2px 8px rgba(11, 15, 20, 0.06);

/* Primary Volt CTA Glow */
box-shadow: 0 6px 18px rgba(184, 242, 0, 0.34);
```

### 2.3 Tipografía

* **Familia:** `'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif` (cargada desde Google Fonts en [index.html](file:///Users/CJ/Desktop/UOC/2%20Semestre/TFM/R3/DS/quadra-app/index.html)).
* **Cifras:** siempre `font-variant-numeric: tabular-nums;` en montos, porcentajes y fechas.
* **Suavizado:** `-webkit-font-smoothing: antialiased;`.

| Rol | Tamaño | Peso | Tracking | Line-height |
| --- | --- | --- | --- | --- |
| Balance Hero | `clamp(2.15rem, 9.8vw, 2.85rem)` | `700` | `-0.04em` | `1.05` |
| Monto en Bottom Sheet | `32px` | `700` | `-0.04em` | `1.05` |
| KPI Valor | `20px` | `700` | `-0.03em` | `1.1` |
| Título de sección | `16px` | `700` | `-0.02em` | `1.2` |
| Título de Sheet | `16px–18px` | `700` | `-0.02em` | `1.2` |
| Monto en Bolsillo | `15px` | `700` | `-0.025em` | `1.2` |
| Nombre fila / Monto fila | `14.5px` | `600` | `-0.01em` | `1.3` |
| Link de sección | `13px` | `600` | `0` | `1.2` |
| Texto de alerta / eyebrow | `12px–12.5px` | `500` | `0` | `1.35` |
| Subtítulo fila / KPI label | `12px` | `400–500` | `0` | `1.3` |
| Meta fila / Label acción / % | `11px` | `500–600` | `0` | `1.2` |
| Dock label | `10px` | `600` | `0.005em` | `1` |

### 2.4 Radios concéntricos

| Elemento | Border Radius |
| --- | --- |
| Floating Sheet / Hero Obsidian / Dock Sheet | `26px–28px` |
| Card de Movimientos | `22px` |
| Card de Alerta / Grupo interno de sheet | `20px` |
| Bolsillos / KPI Cards / Botones squircle | `18px` |
| Ícono en bottom sheet | `14px` |
| Avatar de movimiento | `13px` |
| Ícono de alerta / fila sheet | `12px` |
| Ícono de bolsillo | `9px` |
| Dock, indicador activo, pills, FAB `+`, handles | `9999px` |

---

## 3. Reglas de Layout y Espaciado

* **Padding horizontal de pantalla:** `16px` (`padding: 6px 16px 104px;`).
* **Padding inferior obligatorio:** mínimo `104px` en cualquier pantalla con `BottomNav` para que el último bloque respire sobre el dock flotante.
* **Gap vertical entre módulos:** `16px`.
* **Gap entre tarjetas en grid:** `8px` (`grid-template-columns: repeat(3, 1fr)` en bolsillos, `repeat(2, 1fr)` en KPIs, `repeat(4, 1fr)` en acciones).
* **Regla crítica de Flexbox:** en cualquier contenedor vertical scrollable (`display: flex; flex-direction: column`), añadir siempre:
  ```css
  .pantalla > * {
    flex-shrink: 0;
  }
  ```
  Esto evita que hijos con `overflow: hidden` (como tarjetas Hero con brillo radial) se compriman verticalmente y corten contenido.
* **Separadores de lista:** nunca usar `border-bottom` de extremo a extremo. Usar `::after` alineado con el inicio del texto (`left: 64px; right: 14px; height: 1px; background: var(--c-divider);`), omitiéndolo en `:last-child`.

---

## 4. Catálogo de Patrones y Componentes Base

### 4.1 Hero Card Obsidian (`.d1c-hero-card`)
* **Propósito:** mostrar el dato principal de la pantalla con máxima jerarquía.
* **Estructura:** eyebrow + ayuda `?` + botón ojito (privacidad) → cifra con count-up → fecha + status pill vivo → barra segmentada animada con leyenda de porcentajes.
* **Glow ambiental:** pseudoelemento `::before` con gradiente radial `rgba(184, 242, 0, 0.24)` animado suavemente (`d1cGlow 9s ease-in-out infinite`). Todo hijo directo lleva `position: relative; z-index: 1;`.

### 4.2 Acciones rápidas *Squircle* (`.d1c-actions`)
* Grid exacto de 4 columnas iguales (`repeat(4, 1fr)`), cero scroll horizontal y cero etiquetas truncadas.
* Contenedor de `50×50px`, `border-radius: 18px`.
* Solo la primera acción (`Registrar`) usa fondo `--c-volt` sólido con tinta `#0B0F14`.

### 4.3 Bolsillos en grid (`.d1c-pockets-grid`)
* 3 columnas iguales (`Disponible`, `PILA`, `Renta`) que muestran el porcentaje y el monto compacto (`$19M`, `$3,1M`, `$1,8M`).
* **Interacción:** tocar un bolsillo abre un **Bottom Sheet de detalle rápido** (`.d1c-sheet`) con monto exacto, porcentaje, explicación de 1 línea y botón CTA directo (`Entender mis descuentos`, `Pagar PILA`, `Ver reserva`).

### 4.4 Card de Alerta única (`.d1c-alert`)
* Un único aviso prioritario en pantalla (si `insight.type === 'pila'`, no se duplica otra tarjeta de PILA abajo).
* Para alertas PILA, usar un **micro-anillo SVG de progreso** (`26×26px`, `stroke-width: 2.8`) en lugar de repetir el ícono de escudo.
* CTA tipo pill oscuro (`#0B0F14` con texto `#FFFFFF` en light mode).

### 4.5 Lista bancaria agrupada (`.d1c-tx-card`)
* Contenedor blanco limpio con `border-radius: 22px` sin bordes.
* Avatares de `38×38px` (`border-radius: 13px`) con paleta pastel determinista según el nombre del cliente:
  * `#E0F2FE / #0369A1` · `#FCE7F3 / #BE185D` · `#EDE9FE / #6D28D9` · `#DCFCE7 / #15803D` · `#FEF3C7 / #B45309` · `#F1F5F9 / #334155`.
* Monto alineado a la derecha con `tabular-nums`, verde para ingresos y negro para egresos.

### 4.6 Dock flotante + FAB (`.q-dock-wrap` / `BottomNav.jsx`)
* Dock *glass* flotante (`bottom: 12px`, `height: 62px`, `border-radius: 9999px`, `backdrop-filter: blur(24px) saturate(180%)`).
* Indicador deslizante (`.q-dock-indicator`) con `transform: translateX(${activeTab * 100}%)` y curva *spring*.
* FAB `+` independiente de `60×60px` a la derecha: gira `45°` y cambia de Volt `#B8F200` a negro `#0B0F14` al abrir el menú.
* **Regla:** siempre suprimir `:focus { outline: none; }` y usar un `:focus-visible` limpio para evitar aros oscuros por defecto.

### 4.7 Menú flotante de Acciones Rápidas (`.fab-sheet`)
* Anclado encima del dock (`bottom: calc(86px + env(safe-area-inset-bottom, 0px))`), `border-radius: 26px`, fondo *glass*.
* Grupo interno `#F4F5F7` (`border-radius: 20px`) con filas separadas por divisores de `1px`.
* Íconos distintos por acción (`38×38px`, `border-radius: 12px`, sin borde).

### 4.8 Pill flotante reactiva al scroll (`.d1c-mini-pill`)
* `position: absolute; top: 12px; left: 50%;` (no reserva espacio en el flujo).
* Aparece cuando `scrollTop > 160`, mostrando el saldo actual y un punto Volt. Tocarla hace `scrollTo({ top: 0, behavior: 'smooth' })`.

---

## 5. Sistema de Movimiento e Interacciones

### 5.1 Curvas estándar
* **Entrada suave (*editorial spring*):** `cubic-bezier(0.22, 1, 0.36, 1)`
* **Overshoot táctil (*snappy spring*):** `cubic-bezier(0.34, 1.56, 0.64, 1)`
* **Indicador del Dock:** `cubic-bezier(0.32, 1.12, 0.4, 1)` (`360ms`)
* **Salida / cierre:** `cubic-bezier(0.4, 0, 1, 1)` (`180–200ms`, siempre más corta que la entrada)

### 5.2 Catálogo de animaciones

| Interacción | Comportamiento exacto | Duración |
| --- | --- | --- |
| **Entrada de módulos** | `d1cRise`: `translateY(14px) scale(0.985)` → reposo, con stagger `0ms, 70ms, 120ms, 160ms, 200ms, 230ms` | `420–520ms` |
| **Count-up de saldo** | `requestAnimationFrame` con easing cúbico `1 - (1 - t)³` | `700ms` |
| **Barra de distribución** | `d1cBarFill`: `scaleX(0)` → `scaleX(1)` desde la izquierda | `700ms` |
| **Glow de Hero Obsidian** | `d1cGlow`: respiración diagonal sutil del brillo radial | `9s` infinite |
| **Pulso de estado vivo** | `d1cPulse`: expansión de halo `rgba(184,242,0,0.55)` → transparente | `2.6s` infinite |
| **Ocultar saldo (ojito)** | `filter: blur(11px)` en cifra principal y `blur(7px)` en montos secundarios | `240–280ms` |
| **Apertura Quick Menu** | `fabPopIn` con `transform-origin: bottom right` + stagger `35ms` en cada fila | `280ms` |
| **Cierre Quick Menu** | `fabPopOut` hacia el botón `×` + `fabFadeOut` del overlay | `200ms` |
| **iOS Push-back** | `.q-phone.is-menu-open .q-body` retrocede a `scale(0.972)` con `border-radius: 22px` | `320ms` |
| **Drag-to-dismiss** | Todo el encabezado (`.fab-sheet-drag-zone`) es arrastrable; resistencia *rubber-band* hacia arriba (`-Math.pow(abs(dy), 0.72) * 1.4`), fade proporcional del overlay, cierre si `dy > 64px` o `velocity > 0.45` | `340ms` rebound / `200ms` close |
| **Hover / Press de fila** | Ícono `scale(1.08)`, chevron `translateX(3px)` | `180ms` |
| **Press en botones / cards** | `scale(0.90)` (círculos/dock), `scale(0.94–0.95)` (bolsillos/KPIs), `scale(0.985)` (filas) | `120–160ms` |
| **Teclado** | `Escape` cierra sheets y el menú de acciones rápidas con animación | — |
| **Haptics (móvil)** | `navigator.vibrate?.(8)` en tabs, ojito, bolsillos y filas; `10ms` en FAB `+` | — |
| **Accesibilidad** | `@media (prefers-reduced-motion: reduce)` desactiva animaciones y transiciones | — |

---

## 6. Iconografía y Formato de Datos

### 6.1 Iconografía
* Trazos SVG inline con `strokeLinecap="round"` y `strokeLinejoin="round"`.
* **No usar los helpers antiguos de `Icons.jsx` que ignoran la prop `size`.** Pasar siempre `width`, `height` y `strokeWidth` explícitos (`1.75–2.2`).
* **Un concepto = un ícono único** (no repetir el escudo en PILA, Renta, Alertas y KPIs):
  * `Registrar / Nuevo pago`: `+`
  * `Pagar PILA`: escudo con check (`shield-check`)
  * `Renta / Declaración`: edificio / banco (`landmark`)
  * `Desglose`: gráfico circular (`pie-chart`)
  * `Disponible`: tarjeta / billetera (`wallet`)
  * `Movimientos`: lista con puntos (`list`)

### 6.2 Formato monetario
* **Exacto (Hero y Sheets):** `formatExact(n)` → ``$${Math.round(n || 0).toLocaleString('es-CO')}`` (`$18.953.668`).
* **Compacto (Bolsillos, KPIs, Meta de fila):** `formatCompact(n)` con `.replace(/\s+/g, '')` → `$19M`, `$3,1M`, `$26,5M` (**sin espacio** antes de `M`).
* **Fechas:** siempre parsear strings `YYYY-MM-DD` con `+ 'T12:00:00'` para evitar saltos de día en zona horaria UTC-5 (Colombia).

---

## 7. Checklist para Migrar Otras Pantallas

Usa esta lista al rediseñar `I1Pagos`, `I2Registro`, `D2Entender`, `D3PagarPILA`, `D4Reserva`, `A1Anual`, `C1DatosPersonales`, etc.:

1. [ ] Envolver la vista con un namespace limpio (o clases compartidas) sobre lienzo `--c-bg` (`#F2F4F7` light / `#080A0D` dark).
2. [ ] Añadir `flex-shrink: 0` en todos los hijos directos de contenedores `flex-direction: column` con scroll.
3. [ ] Dejar `padding-bottom: 104px` para librar el dock flotante.
4. [ ] Aplicar tipografía `Inter` + `tabular-nums` en todas las cifras.
5. [ ] Usar un **máximo de 1 bloque protagonista oscuro** o tarjeta focal por pantalla; el resto va en `--c-surface` (`#FFFFFF`) sin bordes.
6. [ ] Agrupar listas en una sola tarjeta con divisores `::after` alineados al texto (no cada ítem en su propia caja).
7. [ ] Añadir `d1cRise` con stagger suave al montar, press feedback (`scale`) y respeto a `prefers-reduced-motion`.
8. [ ] Si la pantalla usa modal o bottom-sheet, garantizar **animación de entrada Y de salida**, overlay con `backdrop-filter: blur`, drag-to-dismiss y cierre con `Escape`.
9. [ ] Verificar **Light Mode y Dark Mode**, y probar en `390×844` sin botones cortados ni scroll horizontal accidental.
10. [ ] Correr `npx eslint <archivo>` y `npm run build` sin errores.

---

## 8. Qué NO Hacer (errores ya aprendidos)

* **No usar `overflow: hidden` en hijos de un `flex-direction: column` sin `flex-shrink: 0`.** Comprime y recorta el contenido.
* **No dejar `outline` nativo en `.q-body` o `.q-dock-fab`.** Rompe el acabado visual.
* **No anidar cajas dentro de cajas** (ej. íconos con borde dentro de filas con borde dentro de un sheet con borde).
* **No usar separadores dobles** (ej. `·` seguido de un bullet CSS `•`).
* **No animar solo la apertura de un modal/menú** y desmontarlo en seco al cerrar.
* **No usar `Intl.NumberFormat(..., { notation: 'compact' })` sin quitar el espacio** antes de `M` / `k`.
* **No poner `font-size: 9px` fijo** en metadatos ni etiquetas importantes.
* **No repetir el mismo ícono ni el mismo aviso** en dos bloques distintos de la misma pantalla.

---

## 9. Protocolo de Auditoría y QA Multi-Agente (para próximas iteraciones)

Para evitar que inconsistencias visuales, regresiones de especificidad CSS o estados interactivos pasen desapercibidos entre agentes, toda iteración de diseño o refactoring debe ejecutar estas 4 capas antes de darse por terminada:

1. **CSS Specificity Owner (después de los agentes `.jsx`)**
   * Auditar que ningún selector legacy (`components.css`, `tokens.css`) sobrescriba las reglas de `typography-v2.css` o `ds-v2-global.css` (especialmente jerarquía `.field-label` > `.field-sub`, `.seg-btn`, `.hero-card` y modales).
   * Confirmar jerarquía estricta de formularios: `label` primario (`13px / 600 / --c-ink`) siempre mayor y más contrastado que `sub-label` o `helper` (`12px / 400 / --c-ink-3`).
2. **Browser QA con estados poblados e interactivos**
   * No validar pantallas solo en estado vacío: poblar formularios (ej. monto, método, cliente, accordions abiertos, modales de confirmación) y verificar `getComputedStyle` en runtime (fuente, tamaños calculados, `padding`, `gap`, `overflow`).
3. **Design Critic Agent (revisión visual sobre capturas reales)**
   * Evaluar capturas reales de móvil (`390×844`, Light y Dark Mode) buscando:
     * **Cifras duplicadas** en la misma tarjeta o pantalla (una sola cifra protagonista por vista).
     * **Pills o botones apretados** donde el texto toque el borde o se corte.
     * **Ritmo de filas roto** por chips flotantes o chevrons que empujen montos.
     * **Fricción artificial** (`setTimeout` innecesarios o CTAs con lenguaje técnico).
4. **Regresión visual repetible (Playwright / Vitest)**
   * Mantener un script de verificación automática que recorra rutas clave en `390×844` (Light + Dark) y valide layout, ausencia de scroll horizontal y estilos computados del DS v2.

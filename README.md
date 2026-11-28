<p align="center">
  <img src="src/assets/medusa.svg" width="110" alt="La medusita de EngliFish">
</p>

<h1 align="center">EngliFish</h1>

<p align="center">
  <em>Inglés que se escribe, en tarjetas que se repasan solas. Con la medusita.</em>
</p>

<p align="center">
  <img src="docs/inicio.jpg" width="200" alt="Pantalla de inicio">&nbsp;
  <img src="docs/escribe.jpg" width="200" alt="Escribir la palabra en inglés">&nbsp;
  <img src="docs/frase.jpg" width="200" alt="Completar una frase">&nbsp;
  <img src="docs/corrige.jpg" width="200" alt="Corregir una frase">
</p>

---

## ¿Qué es EngliFish?

EngliFish es una app pequeña y personal para **aprender inglés escribiéndolo**.

Reconocer una palabra entre cuatro opciones es fácil; lo difícil (y lo que de verdad necesitas para hablar y escribir) es **sacarla de tu cabeza**. Por eso aquí casi todo se responde tecleando: ves el español, o una frase con un hueco, y escribes el inglés.

Es la hermana de [Hanji](https://github.com/luistorres-code/hanji), la app de coreano: misma forma de estudiar, mismo diseño, pero con su propia medusa y sus colores de mar.

## Cómo se estudia

Inicio te dice qué toca hoy, en dos pasos:

**1. Repasar.** Lo que estás a punto de olvidar, todo **escrito**. Si te sale fácil, no lo verás en días o semanas; si lo fallas, regresa en unos minutos. Es la *repetición espaciada*.

**2. Aprender.** Lo nuevo llega en **lotes de 8 de un mismo tema**. Cada tarjeta pasa por tres momentos:

- **La conoces:** la ves, la escuchas 🔊 y lees qué significa (o, en frases, ves el ejemplo resuelto con su explicación).
- **La reconoces:** eliges el inglés entre cuatro opciones (en frases: la escribes con pista).
- **La escribes:** ves «supermercado» y escribes *supermarket*.

Si fallas, baja un escalón y vuelve en un momento. Cuando la dominas, entra a tus repasos.

## Lo que hay dentro

| | |
|---|---|
| **Vocabulario** *Vocabulary* | 889 palabras en 35 temas. Primero lo básico de todos los días (familia, cuerpo, ropa, colores, días y meses, frutas y verduras, comida, cocina —tenedor, sartén…—, muebles —mesa, cama…—, baño, animales, acciones, escuela, transporte, profesiones, herramientas) y luego temas ligados a tus lecturas: rutina, compras, clima, viajes, salud, emociones, trabajo, estudios, redes sociales y phrasal verbs. |
| **Verbos** *Irregular verbs* | 94 verbos irregulares agrupados por patrón (cut-cut-cut, bring-brought-brought, go-went-gone). Escribes pasado y participio. |
| **Frases** *Sentences* | 567 ejercicios de 35 sets: **completar** huecos, **responder**, **corregir** la frase con error, **ordenar** palabras y **traducir**. |
| **Gramática** *Grammar* | 14 temas con explicación, ejemplos con audio y tips. Desde cada tema practicas sus frases. |
| **Lecturas** *Reading* | 12 textos con preguntas. Es el único lugar con opción múltiple. |
| **Slang** *Street talk* | 48 expresiones de la calle y de redes (*what's up*, *gonna*, *no cap*, *ghost*…) con su equivalente en México, ejemplo y audio. Es aparte: **no entra en tus repasos** y practicarlo no guarda nada. |
| **Simulacro** | 20 preguntas revueltas y sin pistas de lo que ya viste, con reporte por área. |
| **Práctica libre** | Cuando quieras, sin límite: eliges qué y cuántas. |
| **Buscador** | *¿Cómo se dice “cita”?* En español o en inglés. |
| **Racha** | Cada día que terminas una sesión se marca con un sello. |

## Pequeños detalles

- **Entiende las contracciones.** *I'm* = *I am*, *don't* = *do not*, *she's* = *she is* / *she has*.
- **No le importan las mayúsculas ni el punto final.**
- **Acepta sinónimos.** Si dos palabras comparten traducción (*flaw* y *defect* = defecto), cualquiera cuenta.
- **Sabe cuándo casi le atinas.** En vocabulario, una letra de diferencia cuenta como buena y te muestra la ortografía. En gramática no: *go* y *goes* no son lo mismo.
- **Conoce los errores típicos.** Si escribes *goed*, te avisa que es un error muy común.
- **Te deja tener razón.** Si tu respuesta también era correcta, *Yo tenía razón* la cuenta como acierto.
- **Dictado.** En el repaso, a veces escuchas la palabra y la escribes (si tu dispositivo tiene voz en inglés).
- **Se lleva con tu vista.** Modo claro y oscuro, siguiendo el de tu teléfono.

<p align="center">
  <img src="docs/inicio.jpg" width="220" alt="Modo claro">&nbsp;&nbsp;
  <img src="docs/inicio-oscuro.jpg" width="220" alt="Modo oscuro">
</p>

## En tu teléfono o iPad

Pensada primero para el teléfono, se ve igual de bien en iPad y en computadora. Para tenerla como app: ábrela en **Safari** → **Compartir** → **Agregar a pantalla de inicio**. Funciona **sin internet**.

## Agregar contenido

Todo vive en `src/data/` y no hay que tocar código.

**Una palabra** (`vocabulario.json`):

```json
{ "en": "appointment", "es": ["cita"], "categoria": "Vida diaria", "ejemplo": "I have a doctor's appointment at five." }
```

**Un verbo** (`verbos.json`):

```json
{ "en": "go", "pasado": "went", "participio": "gone", "es": ["ir"], "categoria": "Tres formas distintas" }
```

**Frases**: cada archivo de `frases/` es un set. Los corchetes marcan el hueco y `|` separa otras respuestas válidas:

```json
{ "id": "12", "formato": "completar", "frase": "She [has lived|has been living] here since 2010.", "errores": ["lived"], "explicacion": "Since + punto en el tiempo → present perfect." }
{ "id": "13", "formato": "corregir", "incorrecta": "She is the most tall girl.", "respuesta": ["She is the tallest girl."] }
{ "id": "14", "formato": "traducir", "es": "¿Puedo abrir la ventana?", "respuesta": ["May I open the window?", "Can I open the window?"] }
```

Si el set tiene `"punto": "<id de un tema de gramática>"`, sus frases se practican desde ese tema. Los `id` nunca se reutilizan: son la llave de tu progreso.

Si algo está mal escrito, la consola del navegador te lo dice, y `npm test` revisa que cada respuesta correcta se califique como correcta.

## Tu progreso

Se guarda **en tu propio dispositivo**: no hay cuentas ni servidores. Para estudiar en dos dispositivos, en **Ajustes → Enviar progreso** lo mandas (AirDrop, iCloud…) y en el otro **Recibir progreso** lo combina sin perder nada.

## Para desarrollar

```bash
npm install
npm run dev        # servidor local (agrega -- --host para abrirlo desde el teléfono)
npm test           # pruebas de la lógica y del contenido
npm run build      # versión estática en dist/
```

Vite + React 19 + Tailwind v4 + motion + ts-fsrs. El build usa `base: './'`, así que funciona en cualquier hosting estático (Vercel, GitHub Pages…).

## El nombre

**EngliFish** = *English* + *jellyfish*. La medusita nada en el océano del inglés; los colores de la app son los suyos: azul mar para el vocabulario, coral para los verbos y verde medusa para las frases y la gramática.

# Imágenes para generar con Codex — PasanakuYa

> Objetivo: que PasanakuYa tenga el mismo acabado visual que **CrucePass**: logo 3D con escena, cabecera
> de login con escena a la derecha y zona libre a la izquierda, pie de login con ola oscura, cabecera de
> inicio con curva, ilustraciones propias del pasanaku y estados vacíos uniformes.
>
> Modelo seguido: `AlquiLibre/docs/IMAGENES-CODEX.md` y `FlashPay/docs/IMAGENES-CODEX.md`.

## Cómo usar este archivo

1. Copia cada prompt (bloque de código) tal cual en Codex.
2. Genera con el **tamaño de generación** indicado y recorta o redimensiona al **tamaño final**.
3. Guarda con el nombre exacto en `assets/images/<tipo>/<nombre>.png` (una subcarpeta por tipo:
   `marca/`, `cabeceras/`, `decor/`, `ilustraciones/`, `vacios/`, `categorias/`). Nunca fuera del proyecto.
4. Optimiza para que pese menos de 500 KB.
5. Revisa la lista de control del final antes del commit (un commit por imagen: «Imagen: <nombre>»).

## La fórmula CrucePass, adaptada

| Pieza en CrucePass | Medida | Equivalente en PasanakuYa |
|---|---|---|
| `logo.png` (bus 3D en cuadrado redondeado, arco verde) | 512×512 | `marca/icon.png`: tinaja de monedas 3D con flechas circulares, arco dorado |
| `cabecera_login.png` (escena a la derecha, marca a la izquierda, base blanca con curva) | 841×535 | `cabeceras/cabecera-login.png`: feria boliviana con montañas al fondo |
| `pie_login.png` (ola oscura con skyline tenue) | 841×255 | `cabeceras/pie-login.png`: ola violeta profunda con cerros y casitas tenues |
| `cabecera_estudiante.png` (escena a la derecha, izquierda libre, curva inferior) | 841×375 | `cabeceras/cabecera-inicio.png`: mercado al atardecer con el nevado al fondo |
| Curva verde de las tarjetas | — | `decor/card-curve.png`: ola violeta y dorada |
| Ilustraciones de vacío (planas, una figura, sombra elíptica) | — | `vacios/vacio-*.png` |
| — | — | Ilustraciones propias: pozo, sorteo, calendario, comprobante, reglas, respaldo, bienvenida |
| — | — | Catálogo de categorías del grupo: feria, familia, trabajo, amigos, colegio, barrio |

**Diferencia con CrucePass:** CrucePass tiene el nombre y el eslogan dibujados dentro de la imagen. Aquí
**las imágenes no llevan texto**: `NOMBRE` y `ESLOGAN` de `src/theme.ts` los pone el código.

## Paleta (de `src/theme.ts`)

| Token | Hex | Uso en las imágenes |
|---|---|---|
| `primario` | `#8B5CF6` | Violeta de marca: cintas, brillos, inicio de los degradados |
| `secundario` | `#6D28D9` | Violeta profundo: sombras, olas, fin de los degradados |
| `profundo` | `#4C1D95` | Violeta casi noche: olas oscuras del pie (equivale al petróleo de CrucePass) |
| `claro` | `#DDD6FE` | Lavanda: cielo y brillos suaves |
| `crema` | `#F5F3FF` | Fondo lila muy claro al que se funden las curvas |
| `dorado` | `#F59E0B` | Monedas, sol, luces cálidas (acento, poco) |
| `oscuro` | `#1E1B4B` | Siluetas y líneas finas |

**Concepto visual:** el pasanaku boliviano: un grupo de vecinos o comerciantes junta una cuota cada
semana o cada mes y, por turnos, uno se lleva el pozo. Ambiente de feria y mercado boliviano (puestos con
toldos, tejidos de colores tipo aguayo genérico, cerros y un nevado al fondo como en La Paz / El Alto),
una tinaja o alcancía de barro llena de monedas como «pozo», flechas circulares que representan el turno
rotativo, papelitos doblados para el sorteo, calendario y recibo. Luz de mañana clara o atardecer dorado.

**Evita en todas las imágenes:** texto, letras o números; billetes reales reconocibles (las monedas y
billetes son genéricos, sin escudos ni cifras); logos o marcas reales; rostros realistas identificables
(personas de espaldas, de lejos o solo manos); letreros; marcas de agua; el verde #1E9B47 de CrucePass
como color dominante.

---

## Inventario

| Archivo | Dónde se usa |
|---|---|
| `marca/icon.png` | `app.json` (ícono), logo del login y del inicio |
| `marca/adaptive-icon.png` | `app.json` → `android.adaptiveIcon` (fondo `#6D28D9`) |
| `marca/splash.png` | `app.json` → plugin `expo-splash-screen` |
| `marca/favicon.png` | `app.json` → `web.favicon` (derivado del ícono, 48×48) |
| `cabeceras/cabecera-login.png` | `app/login.tsx`, `app/registro.tsx` |
| `cabeceras/pie-login.png` | `app/login.tsx` (pie) |
| `cabeceras/cabecera-inicio.png` | `EncabezadoApp` (todas las pantallas) |
| `decor/card-curve.png` | `Hoja curva` (resumen del inicio, pozo del detalle) |
| `ilustraciones/pozo.png` | Detalle del pasanaku y ronda (entrega del pozo) |
| `ilustraciones/sorteo.png` | Calendario (generar por sorteo) |
| `ilustraciones/calendario.png` | Calendario sin generar |
| `ilustraciones/comprobante.png` | Comprobante del aporte |
| `ilustraciones/reglas.png` | Reglas del grupo |
| `ilustraciones/respaldo.png` | Respaldo |
| `ilustraciones/bienvenida.png` | Inicio de una cuenta sin pasanakus |
| `vacios/vacio-pasanakus.png` | Lista de pasanakus vacía |
| `vacios/vacio-participantes.png` | Grupo sin participantes, Personas vacía |
| `vacios/vacio-aportes.png` | Ronda sin aportes, ficha sin historial |
| `vacios/vacio-cobros.png` | Cobrar: todo al día |
| `vacios/vacio-busqueda.png` | Búsqueda sin resultados |
| `vacios/vacio-comprobantes.png` | Mis pagos vacío |
| `vacios/vacio-enlace.png` | Consulta con enlace inválido |
| `ilustraciones/onboarding-1.png`, `onboarding-2.png`, `onboarding-3.png` | Bienvenida guiada de 3 pasos (`app/bienvenida.tsx`) |
| `vacios/vacio-notificaciones.png` | Avisos sin novedades |
| `vacios/vacio-favoritos.png` | Sin pasanakus favoritos |
| `vacios/vacio-ayuda.png` | Ayuda: sin consultas enviadas |
| `categorias/feria.png`, `familia.png`, `trabajo.png`, `amigos.png`, `colegio.png`, `barrio.png` | Catálogo de categorías del pasanaku (formulario, tarjetas, detalle) |

---

## 1. Logo e ícono de la app

- **Archivo:** `assets/images/marca/icon.png`
- **Generación:** 1024×1024 · **Final:** 1024×1024 · **Fondo:** opaco

```
Ícono de aplicación móvil para "PasanakuYa", una app boliviana para organizar pasanakus (ahorro rotativo entre vecinos: todos ponen una cuota y por turnos uno se lleva el pozo). Estilo ilustración 3D semirrealista, brillante y limpio, como un ícono premium de iOS/Android.

Composición: cuadrado con esquinas muy redondeadas (radio ~22%) que ocupa todo el lienzo. En primer plano y centrada, una tinaja o alcancía de barro redondeada, pintada de violeta #8B5CF6 con una franja tejida de colores tipo aguayo genérico, llena hasta arriba de monedas doradas #F59E0B brillantes (genéricas, sin escudos ni números). Alrededor de la tinaja, dos flechas curvas gruesas en blanco que forman un círculo, como un turno que gira.

Fondo del cuadrado: degradado diagonal de violeta profundo #6D28D9 (abajo a la izquierda) a violeta #8B5CF6 (arriba a la derecha), con un brillo suave lavanda #DDD6FE arriba y la silueta tenue de cerros y un nevado al fondo. Un arco grueso dorado #F59E0B con filo brillante recorre el borde inferior izquierdo y sube por la derecha, como el arco del logo de CrucePass.

Iluminación de estudio suave desde arriba a la izquierda. Se tiene que entender bien a 48 px: la tinaja con monedas y las flechas son lo principal.

Sin texto, sin letras, sin números, sin marcas, sin personas. Alta definición.
```

## 2. Cabecera del login

- **Archivo:** `assets/images/cabeceras/cabecera-login.png`
- **Generación:** 1536×1024 · **Final:** recortar a 1536×977 · **Fondo:** opaco
- **Uso:** parte superior del login; el logo, «PasanakuYa» y el eslogan van encima, a la izquierda, desde el código.

```
Ilustración de cabecera horizontal para la pantalla de inicio de sesión de una app móvil boliviana de pasanakus (ahorro rotativo entre vecinos y comerciantes), estilo render semirrealista muy pulido, como una ilustración publicitaria.

Mitad derecha: una feria de barrio boliviana por la mañana: tres puestos con toldos de lona en violeta #8B5CF6, lavanda y dorado, con frutas, tejidos de colores tipo aguayo genérico y canastas; una mesa de madera delante con una tinaja de barro violeta llena de monedas doradas genéricas y un cuaderno cerrado. De lejos y pequeñas, dos o tres personas de espaldas con aguayos y sombreros, sin rostros visibles. Al fondo, cerros y un nevado blanco con cielo despejado.

Mitad izquierda: casi vacía. Cielo claro en degradado de lavanda #DDD6FE a blanco, con la silueta muy tenue de casitas de ladrillo en la ladera. Esta zona se reserva para el logo, el nombre y el eslogan: no debe haber objetos ahí.

Parte inferior (25% de la altura): una curva diagonal amplia de blanco #FFFFFF que sube de izquierda a derecha y tapa la base de la escena. Sobre el borde de esa curva, una franja fina violeta #8B5CF6 y otra dorada #F59E0B, con brillo, como la cinta de color de CrucePass.

Paleta dominante: violeta, lavanda, blanco y toques dorados, con siluetas en #1E1B4B. Nítida, cálida y confiable.

Sin texto, sin letras, sin números, sin letreros, sin logos ni marcas reales, sin rostros, sin marca de agua.
```

## 3. Pie del login

- **Archivo:** `assets/images/cabeceras/pie-login.png`
- **Generación:** 1536×1024 · **Final:** recortar a 1536×466 usando la franja inferior · **Fondo:** opaco

```
Banda decorativa horizontal para el pie de una pantalla móvil, estilo gráfico vectorial pulido con volumen suave.

Arriba de la banda: blanco puro #FFFFFF que se funde con lila muy claro #F1F4F7. Desde la izquierda nace una ola amplia y elegante que baja y llena la parte inferior con un degradado de violeta noche #4C1D95 (abajo a la izquierda) a violeta profundo #6D28D9 (derecha). Sobre el borde superior de la ola corren dos líneas curvas finas y brillantes: una violeta #8B5CF6 y otra dorada #F59E0B.

Dentro de la ola, en la parte derecha, una silueta muy tenue y semitransparente de cerros andinos con un nevado y casitas en la ladera, en lavanda con un 20% de opacidad, como un paisaje lejano.

En el centro de la zona oscura dejar un espacio liso y despejado.

Sin texto, sin letras, sin logos, sin personas, sin marca de agua. Proporción final muy panorámica (aprox. 3,3:1): todo lo importante en la franja central horizontal.
```

## 4. Cabecera de Inicio y de las secciones

- **Archivo:** `assets/images/cabeceras/cabecera-inicio.png`
- **Generación:** 1536×1024 · **Final:** recortar a 1536×685 · **Fondo:** opaco
- **Uso:** `EncabezadoApp` en todas las pantallas, detrás del saludo y de los botones redondos; encima va un velo violeta y se monta la hoja blanca con 30 px de solape.

```
Banner horizontal para la cabecera de la pantalla principal de una app móvil boliviana de pasanakus, estilo render semirrealista muy pulido.

Lado derecho (40% del ancho): un mercado boliviano al atardecer visto de lado: puestos con toldos violeta #8B5CF6 y lavanda, guirnaldas de tejidos de colores tipo aguayo genérico, una tinaja de barro violeta con monedas doradas brillantes sobre un mostrador. Al fondo, la ladera con casitas de ladrillo y un nevado iluminado por el sol dorado. Personas pequeñas y lejanas, de espaldas, sin rostros.

Lado izquierdo y centro (60%): cielo amplio y limpio en degradado de violeta profundo #6D28D9 (arriba a la izquierda) a lavanda #DDD6FE hacia la derecha, sin objetos, para que quepan el saludo, el nombre y dos botones redondos encima. Debe tener contraste suficiente con texto blanco.

Borde inferior: una curva suave y amplia en color #F1F4F7 que sube levemente hacia la derecha, para que una hoja blanca se monte encima. Sobre la curva, una línea fina dorada #F59E0B.

Sin texto, sin letras, sin números, sin letreros, sin logos, sin rostros, sin marca de agua.
```

## 5. Primer plano del ícono adaptable (Android)

- **Archivo:** `assets/images/marca/adaptive-icon.png`
- **Generación:** 1024×1024 · **Final:** 1024×1024 · **Fondo:** **transparente** (PNG con alfa)

```
El mismo símbolo del ícono de PasanakuYa: una tinaja de barro violeta #8B5CF6 con una franja tejida tipo aguayo, llena de monedas doradas #F59E0B, rodeada por dos flechas curvas blancas con borde violeta profundo que forman un círculo, estilo 3D semirrealista brillante.

Fondo completamente transparente (PNG con canal alfa): sin cuadrado, sin degradado, sin sombra de fondo. El símbolo centrado ocupa como máximo el 60% central del lienzo (zona segura de Android), con margen amplio y parejo.

Sin texto, sin letras, sin números, sin marcas.
```

## 6. Pantalla de carga (splash)

- **Archivo:** `assets/images/marca/splash.png`
- **Generación:** 1024×1536 · **Final:** 1284×2778 (agrandar el fondo; el logo queda centrado) · **Fondo:** opaco
- **Uso:** plugin `expo-splash-screen` (fondo `#6D28D9`). Generar después del ícono para que sea igual.

```
Pantalla de carga vertical para la app móvil "PasanakuYa". Fondo en degradado vertical de violeta profundo #6D28D9 (abajo) a violeta #8B5CF6 (arriba), con ondas curvas muy sutiles y un brillo lavanda en el centro.

En el centro exacto, el ícono de la app: un cuadrado redondeado con una tinaja de barro violeta llena de monedas doradas y dos flechas circulares blancas, estilo 3D brillante, con un halo de luz lavanda #DDD6FE detrás. Debajo del ícono dejar espacio libre.

En el tercio inferior, una silueta muy tenue de cerros andinos con un nevado y casitas, en un violeta más oscuro que el fondo, y una línea curva fina dorada #F59E0B que cruza de lado a lado.

Minimalista y elegante. Sin texto, sin letras, sin números, sin logos reales.
```

## 7. Favicon (web)

- **Archivo:** `assets/images/marca/favicon.png` · se deriva del ícono (48×48), no se genera.

## 8. Curva decorativa de las tarjetas

- **Archivo:** `assets/images/decor/card-curve.png`
- **Generación:** 1536×1024 · **Final:** 1000×400 · **Fondo:** **transparente**
- **Uso:** esquina inferior derecha de las hojas destacadas (como la ola verde de las tarjetas de CrucePass).

```
Elemento decorativo para la esquina inferior derecha de una tarjeta blanca de app móvil. Fondo totalmente transparente (PNG con alfa).

Desde el borde inferior izquierdo nace una ola amplia y suave que sube hacia la esquina inferior derecha y ocupa el tercio inferior del lienzo: relleno en degradado de lavanda muy claro #F5F3FF a lavanda #DDD6FE, y sobre su borde superior dos líneas curvas finas: una violeta #8B5CF6 y otra dorada #F59E0B al 70% de opacidad. La parte superior del lienzo queda completamente transparente.

Estilo vectorial limpio, sin texturas. Sin texto, sin letras, sin figuras.
```

## 9. Ilustraciones del pasanaku (familia)

- **Archivos:** `assets/images/ilustraciones/<nombre>.png`
- **Generación:** 1536×1024 · **Final:** 800×500 · **Fondo:** **transparente**
- **Estilo común (va al principio de cada prompt):**

```
Ilustración plana con volumen suave, estilo vectorial moderno de app fintech amable, sobre fondo totalmente transparente (PNG con alfa). Paleta: violeta #8B5CF6, violeta profundo #6D28D9, lavanda #DDD6FE, lila #F5F3FF, dorado #F59E0B para monedas y detalles, siluetas en #1E1B4B. Una sombra elíptica lavanda suave debajo del conjunto. Composición centrada con margen amplio. Sin texto, sin letras, sin números, sin logos, sin rostros (si hay personas, solo manos o figuras de espaldas).
```

| Nombre | Sujeto (se agrega al estilo común) |
|---|---|
| `pozo` | Una tinaja de barro violeta con franja tejida tipo aguayo, desbordando de monedas doradas genéricas y algunos billetes genéricos lavanda sin cifras; dos manos que la entregan a otra mano abierta. |
| `sorteo` | Un tazón o sombrero boliviano boca arriba con papelitos doblados de colores violeta y dorado; una mano saca un papelito; destellos alrededor. |
| `calendario` | Un calendario de escritorio violeta con hojas y círculos marcados (sin números), con una flecha circular dorada que rodea el calendario y una moneda brillante. |
| `comprobante` | Un recibo de papel con borde dentado, con líneas grises sin texto, un sello circular violeta con un check blanco y una moneda dorada al lado; un teléfono detrás con un globo de mensaje. |
| `reglas` | Un cuaderno abierto con líneas sin texto y un check grande violeta, una pluma, y dos manos que se dan un apretón por encima, en señal de acuerdo. |
| `respaldo` | Un teléfono violeta con una flecha que sube a una nube lavanda y vuelve, un candado dorado pequeño y una carpeta. |
| `bienvenida` | Un círculo de seis manos de distintos tonos de piel que juntan monedas doradas en el centro sobre una tinaja violeta, con una flecha circular alrededor, en señal de comunidad. |

## 10. Estados vacíos (familia)

- **Archivos:** `assets/images/vacios/<nombre>.png`
- **Generación:** 1024×1024 · **Final:** 600×600 · **Fondo:** **transparente**
- **Estilo común:** el mismo de la sección 9, con **un solo objeto principal** grande y centrado, más simple.

| Nombre | Sujeto |
|---|---|
| `vacio-pasanakus` | Una tinaja de barro violeta vacía con una pequeña chispa dorada encima y una flecha circular punteada a su alrededor. |
| `vacio-participantes` | Seis sillas plegables violetas en círculo, vacías, vistas desde arriba en perspectiva suave. |
| `vacio-aportes` | Una alcancía de barro violeta con la ranura arriba y una sola moneda dorada a punto de entrar. |
| `vacio-cobros` | Un sello circular violeta con un check grande blanco sobre una pila ordenada de monedas doradas, con confeti suave (todo al día). |
| `vacio-busqueda` | Una lupa violeta grande sobre un papelito doblado en blanco. |
| `vacio-comprobantes` | Una carpeta violeta abierta vacía con un recibo dentado en blanco asomando. |
| `vacio-enlace` | Un eslabón de cadena violeta partido en dos, con una chispa dorada entre las partes. |

## 11. Catálogo de categorías del pasanaku

- **Archivos:** `assets/images/categorias/<nombre>.png`
- **Generación:** 1024×1024 · **Final:** 400×400 · **Fondo:** **transparente**
- **Estilo común:** el de la sección 9, ícono-ilustración compacto que se lea a 44 px, encerrado en un círculo lavanda #F5F3FF suave.

| Nombre | Sujeto |
|---|---|
| `feria` | Un puesto de feria con toldo violeta y una canasta de frutas (comerciantes). |
| `familia` | Una casita de ladrillo con techo violeta y un corazón dorado encima. |
| `trabajo` | Un maletín violeta con una moneda dorada y un casco pequeño (compañeros de trabajo). |
| `amigos` | Dos tazas de api humeantes chocando, violeta y dorada, con destellos. |
| `colegio` | Una mochila escolar violeta con un lápiz dorado (padres de familia del curso). |
| `barrio` | Una calle con tres casitas en la ladera y un nevado pequeño detrás (vecinos del barrio). |


## 12. Bienvenida guiada y estados vacíos nuevos

Para el recorrido de 3 pasos de la primera vez y los vacíos de Avisos, Favoritos y Ayuda.

- **Onboarding:** `assets/images/ilustraciones/onboarding-<n>.png` · Generación 1536×1024 · Final 800×500 · Fondo transparente · Estilo común de la sección 9.
- **Vacíos:** `assets/images/vacios/<nombre>.png` · Generación 1024×1024 · Final 600×600 · Fondo transparente · Estilo común de la sección 10.

| Nombre | Sujeto |
|---|---|
| `onboarding-1` | Un grupo de cinco figuras pequeñas de espaldas, en ronda alrededor de una tinaja violeta con monedas doradas, con una flecha circular dorada que los rodea (juntar el pozo entre todos). |
| `onboarding-2` | Un teléfono violeta con una lista de filas lavanda con checks verdes suaves y una moneda dorada que entra en la pantalla; un recibo dentado al lado (registrar cada aporte). |
| `onboarding-3` | Una campana violeta con una chispa dorada, un calendario pequeño con un círculo marcado y un regalo dorado con lazo violeta (avisos y tu turno de cobrar). |
| `vacio-notificaciones` | Una campana violeta en reposo con una pequeña luna dorada al lado (sin avisos). |
| `vacio-favoritos` | Una estrella violeta grande con contorno punteado dorado, vacía por dentro. |
| `vacio-ayuda` | Un salvavidas violeta y blanco con un globo de diálogo lavanda vacío encima. |

---

## Lista de control antes del commit

- [ ] Tamaño final exacto y peso menor a 500 KB.
- [ ] Sin texto, letras, números ni marcas (revisar billetes, monedas, toldos y letreros).
- [ ] Sin rostros identificables.
- [ ] Transparencia real donde se pidió (sin cuadros de ajedrez pintados ni fondo blanco).
- [ ] Sin esquinas negras redondeadas en las imágenes opacas (si aparecen, rellenarlas con el color del borde).
- [ ] La paleta es violeta con acentos dorados; el verde no domina.

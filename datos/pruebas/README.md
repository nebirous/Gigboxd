# Datos de prueba

Muestra recogida el 2026-12-29 para probar Gigboxd. Solo datos factuales. No es un catálogo completo.

## Qué hay

| Archivo | Contenido |
|---|---|
| `salas.json` | 40 salas y recintos de las ocho provincias: 34 con `verificado: true` y 6 sin verificar |
| `festivales.json` | 18 festivales andaluces |
| `horarios/sonicblast-2026.json` | 39 actuaciones (38 artistas; Bongzilla toca dos veces), todas con hora de inicio |
| `horarios/canela-party-2026.json` | 32 actuaciones con inicio y fin |
| `horarios/juergas-rock-2026.json` | 35 actuaciones, 8 con hora de inicio |

`verificado: true` significa que el nombre y los datos principales se comprobaron en `fuente_url`. No significa que se haya confirmado por teléfono que la sala siga abierta. Para eso está `estado`: una sala puede estar verificada (existe en la fuente) y a la vez dudosa.

## Fiabilidad de los horarios

- **Sonic Blast:** horario oficial publicado como imágenes. No da horas de fin (`null`). Transcripción pendiente de revisar.
- **Canela Party:** **no es fuente oficial.** Son los horarios que reprodujo Rock and Roll Army el 29-07-2026. La web oficial ya muestra la edición 2027.
- **Juergas Rock:** el cartel por días es oficial. Las horas del miércoles 5 salen del gráfico oficial reproducido por D-Cerca, y la de Momo (viernes, 14:00) de La Voz de Almería. No se encontró el horario del jueves, viernes ni sábado.

## Qué falta

- Horas de Juergas Rock del 6 al 8 de agosto (probablemente en sus redes o en su app).
- Horario oficial de Canela Party.
- Web oficial de varias salas y de algunos festivales (`web: null`). En las salas municipales se usa la ficha de la Agenda Cultural de la Junta.
- Recinto de Monkey Week, Guitarra de Córdoba, Etnosur, Imagina Funk, Dreambeach y Ojeando (`null`).
- Pocas salas pequeñas en Huelva, Jaén, Almería y Cádiz.

## Qué es dudoso

- **Salas sin verificar:** El Tren, M100, Surfasaurus, Theatre Social Club, Mandala Mirador y Kharma.
- **Verificadas con reservas:** Sala Paúl y Momart (fichas de la Junta sin fecha). En otras como Even, Trinchera, Falla o Café Teatro Central no se comprobó programación futura; ver `estado`.
- **Excluida:** Madchester (Almería), que según la prensa cerró.
- **Ediciones mezcladas:** `festivales.json` combina ediciones 2026 ya celebradas y 2027 anunciadas; usar el campo `edicion`.
- **Juergas Rock:** el cartel dice «Adra Playa», la Junta «Playa de San Nicolás» y la prensa «El Censo».
- **Fuentes de prensa:** Jazz en la Costa, Sierra Celta y Ojeando.
- **Icónica:** es un ciclo de conciertos sueltos, no un festival de días seguidos.
- **Dominios secuestrados:** `guitarracordoba.org` y `bluescazorla.com` redirigen a sitios ajenos. No enlazarlos.

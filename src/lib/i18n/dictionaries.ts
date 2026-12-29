import type { Locale } from "./config";

const es = {
  meta: {
    title: "Gigboxd — Tu diario de conciertos",
    description: "Guarda, puntúa y comenta los conciertos y festivales a los que vas.",
  },
  nav: {
    discover: "DESCUBRIR",
    diary: "DIARIO",
    profile: "PERFIL",
    log: "AÑADIR",
    logAria: "Añadir un concierto",
    search: "Buscar",
    language: "Idioma",
  },
  discover: {
    title: "Descubrir",
    subtitle: "Busca por artista, gira, festival, sala o ciudad.",
    placeholder: "¿A quién viste?",
    past: "Ya pasados",
    upcoming: "Próximos",
    city: "Ciudad",
    year: "Año",
    concerts: "Conciertos",
    artists: "Artistas",
    artist: "Artista",
    noResults: "No hay resultados para «{query}»",
    noResultsHint: "Prueba con otro nombre o quita la ciudad y el año.",
    error: "No hemos podido buscar. Comprueba la conexión e inténtalo de nuevo.",
    startTitle: "¿Cuál fue tu último concierto?",
    startHint: "Escribe el artista para encontrarlo.",
  },
  autocomplete: {
    searching: "Buscando…",
  },
};

export type Dictionary = typeof es;

const en: Dictionary = {
  meta: {
    title: "Gigboxd — Your Live Music Diary",
    description: "Log, rate, and review every concert and festival you attend.",
  },
  nav: {
    discover: "DISCOVER",
    diary: "DIARY",
    profile: "PROFILE",
    log: "LOG",
    logAria: "Log a concert",
    search: "Search",
    language: "Language",
  },
  discover: {
    title: "Discover",
    subtitle: "Search by artist, tour, festival, venue or city.",
    placeholder: "Who did you see?",
    past: "Past",
    upcoming: "Upcoming",
    city: "City",
    year: "Year",
    concerts: "Concerts",
    artists: "Artists",
    artist: "Artist",
    noResults: "No results for “{query}”",
    noResultsHint: "Try another name, or clear the city and year.",
    error: "We couldn’t complete that search. Check your connection and try again.",
    startTitle: "What was your last gig?",
    startHint: "Type the artist to find it.",
  },
  autocomplete: {
    searching: "Searching…",
  },
};

export const dictionaries: Record<Locale, Dictionary> = { es, en };

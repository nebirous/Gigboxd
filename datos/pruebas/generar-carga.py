"""Writes carga.sql from the collected JSON. Safe to run the SQL more than once."""
import json
from pathlib import Path

root = Path(__file__).parent
read = lambda name: json.loads((root / name).read_text(encoding="utf-8"))
q = lambda v: "NULL" if v is None else "'" + str(v).replace("'", "''") + "'"

def venue(name, city, country="España", province=None, web=None, source=None, verified=False):
    # A venue already there under another spelling of the country must not be repeated.
    return (
        "INSERT INTO public.venues (name, city, country, province, website, source_url, verified)\n"
        f"SELECT {q(name)}, {q(city)}, {q(country)}, {q(province)}, {q(web)}, {q(source)}, {str(verified).lower()}\n"
        f"WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower({q(name)}) AND lower(btrim(city)) = lower({q(city)}));"
    )

def event(title, start, end, venue_name, city, image=None):
    return (
        "INSERT INTO public.events (title, date, end_date, venue_id, is_festival)\n"
        f"SELECT {q(title)}, {q(start)}, {q(end)}, (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower({q(venue_name)}) "
        f"AND lower(btrim(city)) = lower({q(city)}) LIMIT 1), true\n"
        f"WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower({q(title)}) AND date = {q(start)});"
    )

def lineup(title, start, names):
    values = ",\n  ".join(f"({q(n)})" for n in names)
    return (
        f"INSERT INTO public.artists (name)\nSELECT v.name FROM (VALUES\n  {values}\n) AS v(name)\n"
        "WHERE NOT EXISTS (SELECT 1 FROM public.artists a WHERE lower(a.name) = lower(v.name));\n"
        "INSERT INTO public.event_artists (event_id, artist_id)\n"
        f"SELECT e.id, (SELECT a.id FROM public.artists a WHERE lower(a.name) = lower(v.name) LIMIT 1)\nFROM (VALUES\n  {values}\n) AS v(name)\n"
        f"JOIN public.events e ON lower(btrim(e.title)) = lower({q(title)}) AND e.date = {q(start)}\n"
        "ON CONFLICT DO NOTHING;"
    )

sql = ["BEGIN;"]
for s in read("salas.json"):
    sql.append(venue(s["nombre"], s["ciudad"], province=s["provincia"], web=s["web"], source=s["fuente_url"], verified=s["verificado"]))

schedules = {
    "Canela Party": "horarios/canela-party-2026.json",
    "The Juergas Rock Festival": "horarios/juergas-rock-2026.json",
}
for f in read("festivales.json"):
    if f["nombre"].startswith("Icónica"):  # a run of separate concerts, not a festival
        continue
    place = f["recinto"] or "Recinto por confirmar"
    sql.append(venue(place, f["ciudad"], province=f["provincia"], source=f["fuente_url"], verified=bool(f["recinto"]) and f["verificado"]))
    title = f"{f['nombre']} {f['edicion'][:4]}"
    sql.append(event(title, f["fecha_inicio"], f["fecha_fin"], place, f["ciudad"]))
    if f["nombre"] in schedules and f["edicion"].startswith("2026"):
        acts = read(schedules[f["nombre"]])["actuaciones"]
        sql.append(lineup(title, f["fecha_inicio"], list(dict.fromkeys(a["artista"] for a in acts))))

blast = read("horarios/sonicblast-2026.json")
days = sorted({a["dia"] for a in blast["actuaciones"]})
sql.append(venue(blast["recinto"], blast["ciudad"], country="Portugal", source=blast["fuente_url"], verified=True))
sql.append(event("SonicBlast Fest 2026", days[0], days[-1], blast["recinto"], blast["ciudad"]))
sql.append(lineup("SonicBlast Fest 2026", days[0], list(dict.fromkeys(a["artista"] for a in blast["actuaciones"]))))
sql.append("COMMIT;")

(root / "carga.sql").write_text("\n\n".join(sql) + "\n", encoding="utf-8")

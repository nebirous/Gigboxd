BEGIN;

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala Malandar', 'Sevilla', 'España', 'Sevilla', 'https://salamalandar.com/', 'https://salamalandar.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala Malandar') AND lower(btrim(city)) = lower('Sevilla'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala Custom', 'Sevilla', 'España', 'Sevilla', 'https://salacustom.com/', 'https://salacustom.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala Custom') AND lower(btrim(city)) = lower('Sevilla'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala X', 'Sevilla', 'España', 'Sevilla', 'https://lasalax.com/', 'https://lasalax.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala X') AND lower(btrim(city)) = lower('Sevilla'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala Even', 'Sevilla', 'España', 'Sevilla', 'https://salaeven.com/', 'https://salaeven.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala Even') AND lower(btrim(city)) = lower('Sevilla'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'FUN CLUB', 'Sevilla', 'España', 'Sevilla', 'https://funclubsevilla.com/', 'https://funclubsevilla.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('FUN CLUB') AND lower(btrim(city)) = lower('Sevilla'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Cartuja Center CITE', 'Sevilla', 'España', 'Sevilla', 'https://cartujacenter.com/', 'https://cartujacenter.com/contacto/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Cartuja Center CITE') AND lower(btrim(city)) = lower('Sevilla'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'FIBES (Palacio de Congresos y Exposiciones)', 'Sevilla', 'España', 'Sevilla', 'https://fibes.es/', 'https://fibes.es/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('FIBES (Palacio de Congresos y Exposiciones)') AND lower(btrim(city)) = lower('Sevilla'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Teatro de la Maestranza', 'Sevilla', 'España', 'Sevilla', 'https://www.teatrodelamaestranza.es/es/', 'https://www.teatrodelamaestranza.es/es/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Teatro de la Maestranza') AND lower(btrim(city)) = lower('Sevilla'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala París 15', 'Málaga', 'España', 'Málaga', 'https://paris15.es/', 'https://paris15.es/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala París 15') AND lower(btrim(city)) = lower('Málaga'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala Trinchera', 'Málaga', 'España', 'Málaga', 'https://salatrinchera.com/', 'https://salatrinchera.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala Trinchera') AND lower(btrim(city)) = lower('Málaga'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'La Cochera Cabaret', 'Málaga', 'España', 'Málaga', 'https://lacocheraentradas.com/', 'https://lacocheraentradas.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('La Cochera Cabaret') AND lower(btrim(city)) = lower('Málaga'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Marenostrum Fuengirola', 'Fuengirola', 'España', 'Málaga', 'https://marenostrumfuengirola.com/', 'https://marenostrumfuengirola.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Marenostrum Fuengirola') AND lower(btrim(city)) = lower('Fuengirola'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Starlite (Cantera de Nagüeles)', 'Marbella', 'España', 'Málaga', 'https://starlitefestival.com/es', 'https://starlitefestival.com/es', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Starlite (Cantera de Nagüeles)') AND lower(btrim(city)) = lower('Marbella'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala Planta Baja', 'Granada', 'España', 'Granada', 'https://plantabaja.club/', 'https://plantabaja.club/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala Planta Baja') AND lower(btrim(city)) = lower('Granada'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Industrial Copera', 'La Zubia', 'España', 'Granada', 'https://industrialcopera.net/', 'https://industrialcopera.net/localizacion/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Industrial Copera') AND lower(btrim(city)) = lower('La Zubia'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Auditorio Manuel de Falla', 'Granada', 'España', 'Granada', 'https://manueldefalla.org/', 'https://manueldefalla.org/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Auditorio Manuel de Falla') AND lower(btrim(city)) = lower('Granada'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala El Tren', 'Granada', 'España', 'Granada', NULL, 'https://www.taquilla.com/armilla/sala-el-tren-armilla-granada', false
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala El Tren') AND lower(btrim(city)) = lower('Granada'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala Hangar', 'Córdoba', 'España', 'Córdoba', 'https://salahangar.com/', 'https://salahangar.com/contacto/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala Hangar') AND lower(btrim(city)) = lower('Córdoba'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala Impala', 'Córdoba', 'España', 'Córdoba', 'https://salaimpala.es/', 'https://salaimpala.es/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala Impala') AND lower(btrim(city)) = lower('Córdoba'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Ambigú Axerquía', 'Córdoba', 'España', 'Córdoba', 'https://ambiguaxerquia.es/', 'https://ambiguaxerquia.es/la-sala', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Ambigú Axerquía') AND lower(btrim(city)) = lower('Córdoba'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Gran Teatro de Córdoba', 'Córdoba', 'España', 'Córdoba', 'https://teatrocordoba.es/', 'https://teatrocordoba.es/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Gran Teatro de Córdoba') AND lower(btrim(city)) = lower('Córdoba'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala M100', 'Córdoba', 'España', 'Córdoba', 'https://salam100.com/', 'https://salam100.com/', false
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala M100') AND lower(btrim(city)) = lower('Córdoba'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'La Guarida del Ángel', 'Jerez de la Frontera', 'España', 'Cádiz', 'https://laguaridadelangel.com/', 'https://laguaridadelangel.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('La Guarida del Ángel') AND lower(btrim(city)) = lower('Jerez de la Frontera'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala Paúl', 'Jerez de la Frontera', 'España', 'Cádiz', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/espacios/sala-paul', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala Paúl') AND lower(btrim(city)) = lower('Jerez de la Frontera'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Momart Theatre', 'Cádiz', 'España', 'Cádiz', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/espacios/momart-theatre', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Momart Theatre') AND lower(btrim(city)) = lower('Cádiz'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Gran Teatro Falla', 'Cádiz', 'España', 'Cádiz', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/espacios/gran-teatro-falla', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Gran Teatro Falla') AND lower(btrim(city)) = lower('Cádiz'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Casa Colón', 'Huelva', 'España', 'Huelva', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/espacios/casa-colon', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Casa Colón') AND lower(btrim(city)) = lower('Huelva'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Gran Teatro de Huelva', 'Huelva', 'España', 'Huelva', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/evento/gran-teatro-y-casa-colon-de-huelva', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Gran Teatro de Huelva') AND lower(btrim(city)) = lower('Huelva'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Teatro del Mar', 'Punta Umbría', 'España', 'Huelva', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/espacios/teatro-del-mar', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Teatro del Mar') AND lower(btrim(city)) = lower('Punta Umbría'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Recinto Musical Surfasaurus', 'Matalascañas (Almonte)', 'España', 'Huelva', 'https://www.surfasaurus.com/', 'https://www.surfasaurus.com/', false
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Recinto Musical Surfasaurus') AND lower(btrim(city)) = lower('Matalascañas (Almonte)'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Theatre Social Club', 'Huelva', 'España', 'Huelva', 'https://theatresocialclub.es/', 'https://theatresocialclub.es/', false
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Theatre Social Club') AND lower(btrim(city)) = lower('Huelva'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Mandala Mirador', 'Huelva', 'España', 'Huelva', NULL, 'https://qconciertos.es/salas/mandala-mirador-huelva/', false
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Mandala Mirador') AND lower(btrim(city)) = lower('Huelva'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Clasijazz', 'Almería', 'España', 'Almería', 'https://clasijazz.com/', 'https://clasijazz.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Clasijazz') AND lower(btrim(city)) = lower('Almería'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'La Guajira', 'Almería', 'España', 'Almería', 'https://laguajiradealmeria.com/', 'https://laguajiradealmeria.com/local/la-guajira/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('La Guajira') AND lower(btrim(city)) = lower('Almería'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Auditorio Municipal Maestro Padilla', 'Almería', 'España', 'Almería', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/espacios/auditorio-municipal-maestro-padilla', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Auditorio Municipal Maestro Padilla') AND lower(btrim(city)) = lower('Almería'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Teatro Infanta Leonor', 'Jaén', 'España', 'Jaén', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/planes-de-ocio/conciertos-en-jaen-agenda-de-conciertos-festivales-y-espectaculos-mas-informacion-y', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Teatro Infanta Leonor') AND lower(btrim(city)) = lower('Jaén'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Auditorio de la Alameda', 'Jaén', 'España', 'Jaén', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/planes-de-ocio/conciertos-en-jaen-agenda-de-conciertos-festivales-y-espectaculos-mas-informacion-y', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Auditorio de la Alameda') AND lower(btrim(city)) = lower('Jaén'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Plaza de Toros de Úbeda', 'Úbeda', 'España', 'Jaén', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/planes-de-ocio/conciertos-en-jaen-agenda-de-conciertos-festivales-y-espectaculos-mas-informacion-y', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Plaza de Toros de Úbeda') AND lower(btrim(city)) = lower('Úbeda'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Café Teatro Central', 'Baeza', 'España', 'Jaén', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/espacios/cafe-teatro-central', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Café Teatro Central') AND lower(btrim(city)) = lower('Baeza'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Sala Kharma', 'Jaén', 'España', 'Jaén', 'https://salakharma.com/', 'https://salakharma.com/', false
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Sala Kharma') AND lower(btrim(city)) = lower('Jaén'));

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Recinto Ferial de Torremolinos', 'Torremolinos', 'España', 'Málaga', NULL, 'https://torremolinoscultura.es/es/eventos/detail/canela-party-2026-gdnu', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Recinto Ferial de Torremolinos') AND lower(btrim(city)) = lower('Torremolinos'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Canela Party 2026', '2026-08-27', '2026-08-29', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Recinto Ferial de Torremolinos') AND lower(btrim(city)) = lower('Torremolinos') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Canela Party 2026') AND date = '2026-08-27');

INSERT INTO public.artists (name)
SELECT v.name FROM (VALUES
  ('Me and the Bees'),
  ('Man/Woman/Chainsaw'),
  ('Geordie Greep'),
  ('Melody’s Echo Chamber'),
  ('Basement'),
  ('Unknown Mortal Orchestra'),
  ('Maruja'),
  ('Prostitute'),
  ('Speed'),
  ('Baiuca'),
  ('Gazella'),
  ('Fuet!'),
  ('Ángeles Toledano'),
  ('Weird Nightmare'),
  ('Mannequin Pussy'),
  ('High Vis'),
  ('La Paloma'),
  ('Rufus T. Firefly'),
  ('Mala Gestión'),
  ('Maquina'),
  ('Amor Líquido'),
  ('Joseluis'),
  ('Sandré'),
  ('Karen Dió'),
  ('Wavves'),
  ('Nation of Language'),
  ('Carolina Durante'),
  ('Deafheaven'),
  ('Upchuck'),
  ('Las Petunias'),
  ('Chalk'),
  ('Cervatana')
) AS v(name)
WHERE NOT EXISTS (SELECT 1 FROM public.artists a WHERE lower(a.name) = lower(v.name));
INSERT INTO public.event_artists (event_id, artist_id)
SELECT e.id, (SELECT a.id FROM public.artists a WHERE lower(a.name) = lower(v.name) LIMIT 1)
FROM (VALUES
  ('Me and the Bees'),
  ('Man/Woman/Chainsaw'),
  ('Geordie Greep'),
  ('Melody’s Echo Chamber'),
  ('Basement'),
  ('Unknown Mortal Orchestra'),
  ('Maruja'),
  ('Prostitute'),
  ('Speed'),
  ('Baiuca'),
  ('Gazella'),
  ('Fuet!'),
  ('Ángeles Toledano'),
  ('Weird Nightmare'),
  ('Mannequin Pussy'),
  ('High Vis'),
  ('La Paloma'),
  ('Rufus T. Firefly'),
  ('Mala Gestión'),
  ('Maquina'),
  ('Amor Líquido'),
  ('Joseluis'),
  ('Sandré'),
  ('Karen Dió'),
  ('Wavves'),
  ('Nation of Language'),
  ('Carolina Durante'),
  ('Deafheaven'),
  ('Upchuck'),
  ('Las Petunias'),
  ('Chalk'),
  ('Cervatana')
) AS v(name)
JOIN public.events e ON lower(btrim(e.title)) = lower('Canela Party 2026') AND e.date = '2026-08-27'
ON CONFLICT DO NOTHING;

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Adra Playa', 'Adra', 'España', 'Almería', NULL, 'https://thejuergasrockfestival.com/wp-content/uploads/2026/05/Sin-titulo-3-01.jpg', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Adra Playa') AND lower(btrim(city)) = lower('Adra'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'The Juergas Rock Festival 2026', '2026-08-05', '2026-08-08', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Adra Playa') AND lower(btrim(city)) = lower('Adra') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('The Juergas Rock Festival 2026') AND date = '2026-08-05');

INSERT INTO public.artists (name)
SELECT v.name FROM (VALUES
  ('Awakate'),
  ('The Locos'),
  ('Canteca de Macao'),
  ('Celtas Cortos'),
  ('Sanguijuelas del Guadiana'),
  ('Eskorzo'),
  ('DJ Karpin'),
  ('Pendulum Live'),
  ('Boikot'),
  ('Josetxu Piperrak & The Riber Rock Band'),
  ('The Baboon Show'),
  ('Loncha Velasco'),
  ('Moscow Death Brigade'),
  ('Gomad! & Monster'),
  ('Sistema de Entretenimiento'),
  ('Bihotza'),
  ('Momo'),
  ('Periferia'),
  ('Non Servium'),
  ('Dubioza Kolektiv'),
  ('Sons of Aguirre & Scila'),
  ('Kaotiko'),
  ('Benito Kamelas'),
  ('Benny Page'),
  ('Linaje'),
  ('Evaristo'),
  ('La Gossa Sorda'),
  ('Soziedad Alkoholika'),
  ('Narco'),
  ('Juantxo Skalari & La Rude Band'),
  ('Los Estanques y El Canijo de Jerez'),
  ('Vandal'),
  ('Segismundo Toxicómano'),
  ('La Gore'),
  ('De Acero')
) AS v(name)
WHERE NOT EXISTS (SELECT 1 FROM public.artists a WHERE lower(a.name) = lower(v.name));
INSERT INTO public.event_artists (event_id, artist_id)
SELECT e.id, (SELECT a.id FROM public.artists a WHERE lower(a.name) = lower(v.name) LIMIT 1)
FROM (VALUES
  ('Awakate'),
  ('The Locos'),
  ('Canteca de Macao'),
  ('Celtas Cortos'),
  ('Sanguijuelas del Guadiana'),
  ('Eskorzo'),
  ('DJ Karpin'),
  ('Pendulum Live'),
  ('Boikot'),
  ('Josetxu Piperrak & The Riber Rock Band'),
  ('The Baboon Show'),
  ('Loncha Velasco'),
  ('Moscow Death Brigade'),
  ('Gomad! & Monster'),
  ('Sistema de Entretenimiento'),
  ('Bihotza'),
  ('Momo'),
  ('Periferia'),
  ('Non Servium'),
  ('Dubioza Kolektiv'),
  ('Sons of Aguirre & Scila'),
  ('Kaotiko'),
  ('Benito Kamelas'),
  ('Benny Page'),
  ('Linaje'),
  ('Evaristo'),
  ('La Gossa Sorda'),
  ('Soziedad Alkoholika'),
  ('Narco'),
  ('Juantxo Skalari & La Rude Band'),
  ('Los Estanques y El Canijo de Jerez'),
  ('Vandal'),
  ('Segismundo Toxicómano'),
  ('La Gore'),
  ('De Acero')
) AS v(name)
JOIN public.events e ON lower(btrim(e.title)) = lower('The Juergas Rock Festival 2026') AND e.date = '2026-08-05'
ON CONFLICT DO NOTHING;

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Recinto Ferial de Almería', 'Almería', 'España', 'Almería', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/evento/cooltural-fest', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Recinto Ferial de Almería') AND lower(btrim(city)) = lower('Almería'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Cooltural Fest 2026', '2026-08-20', '2026-08-23', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Recinto Ferial de Almería') AND lower(btrim(city)) = lower('Almería') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Cooltural Fest 2026') AND date = '2026-08-20');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Recinto por confirmar', 'El Puerto de Santa María', 'España', 'Cádiz', NULL, 'https://www.turismoelpuerto.com/eventos/monkey-week-2026', false
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Recinto por confirmar') AND lower(btrim(city)) = lower('El Puerto de Santa María'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Monkey Week 2026', '2026-11-19', '2026-11-21', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Recinto por confirmar') AND lower(btrim(city)) = lower('El Puerto de Santa María') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Monkey Week 2026') AND date = '2026-11-19');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Recinto por confirmar', 'Córdoba', 'España', 'Córdoba', NULL, 'https://www.juntadeandalucia.es/cultura/agendaculturaldeandalucia/evento/festival-de-la-guitarra-de-cordoba', false
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Recinto por confirmar') AND lower(btrim(city)) = lower('Córdoba'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Festival de la Guitarra de Córdoba 2026', '2026-07-01', '2026-07-11', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Recinto por confirmar') AND lower(btrim(city)) = lower('Córdoba') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Festival de la Guitarra de Córdoba 2026') AND date = '2026-07-01');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Cortijo del Conde', 'Granada', 'España', 'Granada', NULL, 'https://granadasound.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Cortijo del Conde') AND lower(btrim(city)) = lower('Granada'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Granada Sound 2027', '2027-09-24', '2027-09-25', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Cortijo del Conde') AND lower(btrim(city)) = lower('Granada') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Granada Sound 2027') AND date = '2027-09-24');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Entre el estadio Nuevo Los Cármenes y el Palacio de Deportes', 'Granada', 'España', 'Granada', NULL, 'https://2031granada.org/granada-presenta-unas-fiestas-del-zaidin-2026-marcadas-por-la-convivencia-la-participacion-vecinal-y-la-tradicion-cultural-del-zaidin-rock-el-festival-gratuito-de-rock-mas-antiguo-de-espana/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Entre el estadio Nuevo Los Cármenes y el Palacio de Deportes') AND lower(btrim(city)) = lower('Granada'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Zaidín Rock 2026', '2026-09-03', '2026-09-05', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Entre el estadio Nuevo Los Cármenes y el Palacio de Deportes') AND lower(btrim(city)) = lower('Granada') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Zaidín Rock 2026') AND date = '2026-09-03');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Parque El Majuelo', 'Almuñécar', 'España', 'Granada', NULL, 'https://www.elfaromotril.es/2026/04/30/el-39o-festival-jazz-en-la-costa-reunira-en-almunecar-grandes-figuras-internacionales-como-paquito-drivera-y-roberto-fonseca/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Parque El Majuelo') AND lower(btrim(city)) = lower('Almuñécar'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Jazz en la Costa 2026', '2026-07-21', '2026-07-26', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Parque El Majuelo') AND lower(btrim(city)) = lower('Almuñécar') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Jazz en la Costa 2026') AND date = '2026-07-21');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Castillo de Cortegana', 'Cortegana', 'España', 'Huelva', NULL, 'https://huelvared.com/2026/03/17/el-festival-internacional-sierra-celta-se-celebra-el-7-y-8-de-agosto-en-el-castillo-de-cortegana/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Castillo de Cortegana') AND lower(btrim(city)) = lower('Cortegana'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Festival Internacional Sierra Celta 2026', '2026-08-07', '2026-08-08', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Castillo de Cortegana') AND lower(btrim(city)) = lower('Cortegana') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Festival Internacional Sierra Celta 2026') AND date = '2026-08-07');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Recinto por confirmar', 'Alcalá la Real', 'España', 'Jaén', NULL, 'https://etnosur.com/wp-content/uploads/2026/04/XXIX-EDICION-DEL-FESTIVAL-ETNOSUR-2026-%E2%80%93-16-AL-19-DE-JULIO-OK.pdf', false
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Recinto por confirmar') AND lower(btrim(city)) = lower('Alcalá la Real'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Etnosur 2026', '2026-07-16', '2026-07-19', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Recinto por confirmar') AND lower(btrim(city)) = lower('Alcalá la Real') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Etnosur 2026') AND date = '2026-07-16');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Plaza de Toros, Plaza de Santa María y Auditorio del Parque', 'Cazorla', 'España', 'Jaén', NULL, 'https://cazorla.es/el-blues-vuelve-a-hacer-historia-en-cazorla/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Plaza de Toros, Plaza de Santa María y Auditorio del Parque') AND lower(btrim(city)) = lower('Cazorla'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'BluesCazorla 2026', '2026-07-02', '2026-07-04', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Plaza de Toros, Plaza de Santa María y Auditorio del Parque') AND lower(btrim(city)) = lower('Cazorla') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('BluesCazorla 2026') AND date = '2026-07-02');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Recinto por confirmar', 'Pozo Alcón', 'España', 'Jaén', NULL, 'https://imaginafunk.com/', false
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Recinto por confirmar') AND lower(btrim(city)) = lower('Pozo Alcón'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Imagina Funk 2027', '2027-07-30', '2027-07-31', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Recinto por confirmar') AND lower(btrim(city)) = lower('Pozo Alcón') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Imagina Funk 2027') AND date = '2027-07-30');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Playa de Torre del Mar', 'Torre del Mar (Vélez-Málaga)', 'España', 'Málaga', NULL, 'https://www.weekendbeach.es/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Playa de Torre del Mar') AND lower(btrim(city)) = lower('Torre del Mar (Vélez-Málaga)'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Weekend Beach Festival 2027', '2027-07-08', '2027-07-10', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Playa de Torre del Mar') AND lower(btrim(city)) = lower('Torre del Mar (Vélez-Málaga)') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Weekend Beach Festival 2027') AND date = '2027-07-08');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Recinto por confirmar', 'Vélez-Málaga', 'España', 'Málaga', NULL, 'https://www.dreambeach.es/dreambeach-confirma-a-pet-shop-boys-como-uno-de-los-cabezas-de-cartel-de-su-edicion-2027-en-exclusiva-para-andalucia/', false
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Recinto por confirmar') AND lower(btrim(city)) = lower('Vélez-Málaga'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Dreambeach 2027', '2027-08-06', '2027-08-07', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Recinto por confirmar') AND lower(btrim(city)) = lower('Vélez-Málaga') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Dreambeach 2027') AND date = '2027-08-06');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Puerto de Málaga', 'Málaga', 'España', 'Málaga', NULL, 'https://www.brisafestival.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Puerto de Málaga') AND lower(btrim(city)) = lower('Málaga'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Brisa Festival 2027', '2027-07-22', '2027-07-24', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Puerto de Málaga') AND lower(btrim(city)) = lower('Málaga') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Brisa Festival 2027') AND date = '2027-07-22');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Recinto por confirmar', 'Ojén', 'España', 'Málaga', NULL, 'https://alsoldelacosta.com/el-ojeando-2026-ya-tiene-fechas-26-y-27-de-junio/', false
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Recinto por confirmar') AND lower(btrim(city)) = lower('Ojén'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Ojeando Festival 2026', '2026-06-26', '2026-06-27', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Recinto por confirmar') AND lower(btrim(city)) = lower('Ojén') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Ojeando Festival 2026') AND date = '2026-06-26');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'CAAC (Centro Andaluz de Arte Contemporáneo)', 'Sevilla', 'España', 'Sevilla', NULL, 'https://interestelarsevilla.com/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('CAAC (Centro Andaluz de Arte Contemporáneo)') AND lower(btrim(city)) = lower('Sevilla'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'Interestelar Sevilla 2027', '2027-05-14', '2027-05-15', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('CAAC (Centro Andaluz de Arte Contemporáneo)') AND lower(btrim(city)) = lower('Sevilla') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('Interestelar Sevilla 2027') AND date = '2027-05-14');

INSERT INTO public.venues (name, city, country, province, website, source_url, verified)
SELECT 'Praia da Duna dos Caldeirões', 'Âncora', 'Portugal', NULL, NULL, 'https://sonicblastfestival.com/2026/07/24/timetable-2026/', true
WHERE NOT EXISTS (SELECT 1 FROM public.venues WHERE lower(btrim(name)) = lower('Praia da Duna dos Caldeirões') AND lower(btrim(city)) = lower('Âncora'));

INSERT INTO public.events (title, date, end_date, venue_id, is_festival)
SELECT 'SonicBlast Fest 2026', '2026-08-05', '2026-08-08', (SELECT id FROM public.venues WHERE lower(btrim(name)) = lower('Praia da Duna dos Caldeirões') AND lower(btrim(city)) = lower('Âncora') LIMIT 1), true
WHERE NOT EXISTS (SELECT 1 FROM public.events WHERE lower(btrim(title)) = lower('SonicBlast Fest 2026') AND date = '2026-08-05');

INSERT INTO public.artists (name)
SELECT v.name FROM (VALUES
  ('Wizard Master'),
  ('Spin The Skull'),
  ('Capela Mortuária'),
  ('Bongzilla'),
  ('Volksradiomoos (DJ)'),
  ('Free Ride'),
  ('Clamm'),
  ('Elephant Tree'),
  ('Trash Talk'),
  ('Midnight'),
  ('Frankie and the Witch Fingers'),
  ('Deafheaven'),
  ('Chat Pile'),
  ('Snapped Ankles'),
  ('Mephistofeles'),
  ('Madmess'),
  ('Jesus The Snake'),
  ('Hög'),
  ('Dead Meadow'),
  ('Voivod'),
  ('Conan'),
  ('The Casualties'),
  ('Kylesa'),
  ('Turbonegro'),
  ('Deathchant'),
  ('Goya'),
  ('N8NOFACE'),
  ('Levitation Room'),
  ('Primitive Ring'),
  ('Margarita Witch Cult'),
  ('Necrot'),
  ('1000mods'),
  ('Teen Mortgage'),
  ('Elder'),
  ('High on Fire'),
  ('Adult'),
  ('Early Moods'),
  ('Ungraven')
) AS v(name)
WHERE NOT EXISTS (SELECT 1 FROM public.artists a WHERE lower(a.name) = lower(v.name));
INSERT INTO public.event_artists (event_id, artist_id)
SELECT e.id, (SELECT a.id FROM public.artists a WHERE lower(a.name) = lower(v.name) LIMIT 1)
FROM (VALUES
  ('Wizard Master'),
  ('Spin The Skull'),
  ('Capela Mortuária'),
  ('Bongzilla'),
  ('Volksradiomoos (DJ)'),
  ('Free Ride'),
  ('Clamm'),
  ('Elephant Tree'),
  ('Trash Talk'),
  ('Midnight'),
  ('Frankie and the Witch Fingers'),
  ('Deafheaven'),
  ('Chat Pile'),
  ('Snapped Ankles'),
  ('Mephistofeles'),
  ('Madmess'),
  ('Jesus The Snake'),
  ('Hög'),
  ('Dead Meadow'),
  ('Voivod'),
  ('Conan'),
  ('The Casualties'),
  ('Kylesa'),
  ('Turbonegro'),
  ('Deathchant'),
  ('Goya'),
  ('N8NOFACE'),
  ('Levitation Room'),
  ('Primitive Ring'),
  ('Margarita Witch Cult'),
  ('Necrot'),
  ('1000mods'),
  ('Teen Mortgage'),
  ('Elder'),
  ('High on Fire'),
  ('Adult'),
  ('Early Moods'),
  ('Ungraven')
) AS v(name)
JOIN public.events e ON lower(btrim(e.title)) = lower('SonicBlast Fest 2026') AND e.date = '2026-08-05'
ON CONFLICT DO NOTHING;

COMMIT;

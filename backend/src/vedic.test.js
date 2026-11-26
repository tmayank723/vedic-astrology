import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import app from './app.js';
import { createKundli, createPanchang, createVimshottari } from './vedic.js';

const birthDetails = {
  name: 'Aarav',
  birthDate: '1995-08-12',
  birthTime: '08:30',
  utcOffsetMinutes: 330,
  birthPlace: 'Pune, India',
  latitude: 18.5204,
  longitude: 73.8567
};

test('creates a sidereal Kundli with whole-sign houses and nine grahas', () => {
  const kundli = createKundli(birthDetails);

  assert.equal(kundli.name, birthDetails.name);
  assert.ok(kundli.ascendant.sign);
  assert.ok(kundli.moon.nakshatra);
  assert.equal(kundli.planets.length, 9);
  assert.equal(kundli.houses.length, 12);
  assert.ok(kundli.planets.every((planet) => planet.house >= 1 && planet.house <= 12));
  assert.ok(kundli.planets.every((planet) => (
    planet.sripatiHouse >= 1
    && planet.sripatiHouse <= 12
    && planet.nakshatra
    && planet.nakshatraLord
    && planet.pada >= 1
    && planet.pada <= 4
    && ['Direct', 'Retrograde'].includes(planet.status)
  )));
  assert.ok(kundli.planets.some((planet) => planet.name === 'Rahu'));
  assert.ok(kundli.planets.some((planet) => planet.name === 'Ketu'));
  assert.equal(kundli.navamsa.planets.length, 9);
  assert.equal(kundli.navamsa.houses.length, 12);
  assert.ok(kundli.navamsa.planets.every((planet) => (
    planet.house >= 1
    && planet.house <= 12
    && planet.sripatiHouse >= 1
    && planet.sripatiHouse <= 12
    && planet.degreeInSign >= 0
    && planet.degreeInSign < 30
  )));
});

test('calculates Panchang limbs and solar times for the selected local day', () => {
  const panchang = createPanchang({
    date: '2026-11-26',
    utcOffsetMinutes: 330,
    location: 'Pune, India',
    latitude: 18.5204,
    longitude: 73.8567
  });

  assert.match(panchang.sunrise, /^\d{2}:\d{2}$/);
  assert.match(panchang.sunset, /^\d{2}:\d{2}$/);
  assert.ok(panchang.vara);
  assert.ok(panchang.tithi.name);
  assert.ok(panchang.nakshatra.name);
  assert.ok(panchang.yoga);
  assert.ok(panchang.karana);
});

test('calculates the birth Vimshottari balance and Antardasha timeline', () => {
  const birthMoment = new Date('1995-08-12T03:00:00Z');
  const dasha = createVimshottari(birthDetails, birthMoment);

  assert.ok(dasha.nakshatra);
  assert.ok(dasha.mahadashaBalanceAtBirthYears > 0);
  assert.ok(dasha.mahadashaBalanceAtBirthYears <= 20);
  assert.equal(dasha.mahadashas.length, 10);
  assert.ok(dasha.mahadashas.every((period) => period.antardashas.length > 0));
  assert.equal(dasha.currentMahadasha, dasha.mahadashas[0].lord);
  assert.ok(dasha.currentAntardasha);
});

test('calculation API accepts Google coordinates and returns each result shape', async (context) => {
  const server = app.listen(0);
  await once(server, 'listening');
  context.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/calculations`;

  const kundliResponse = await fetch(`${baseUrl}/kundli`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(birthDetails)
  });
  assert.equal(kundliResponse.status, 200);
  const kundliData = await kundliResponse.json();
  assert.equal(kundliData.kundli.birthPlace, birthDetails.birthPlace);

  const panchangResponse = await fetch(`${baseUrl}/panchang`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      date: '2026-11-26',
      utcOffsetMinutes: 330,
      location: birthDetails.birthPlace,
      latitude: birthDetails.latitude,
      longitude: birthDetails.longitude
    })
  });
  assert.equal(panchangResponse.status, 200);
  assert.ok((await panchangResponse.json()).panchang.tithi.name);

  const dashaPreflightResponse = await fetch(`${baseUrl}/vimshottari`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://vedic-astrology-6cms.vercel.app',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type'
    }
  });
  assert.equal(dashaPreflightResponse.status, 204);
  assert.equal(
    dashaPreflightResponse.headers.get('access-control-allow-origin'),
    'https://vedic-astrology-6cms.vercel.app'
  );

  const dashaResponse = await fetch(`${baseUrl}/vimshottari`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vedic-astrology-6cms.vercel.app'
    },
    body: JSON.stringify({
      birthDate: birthDetails.birthDate,
      birthTime: birthDetails.birthTime,
      utcOffsetMinutes: birthDetails.utcOffsetMinutes
    })
  });
  assert.equal(dashaResponse.status, 200);
  assert.equal(
    dashaResponse.headers.get('access-control-allow-origin'),
    'https://vedic-astrology-6cms.vercel.app'
  );
  assert.ok((await dashaResponse.json()).vimshottari.nakshatra);

  const invalidLocationResponse = await fetch(`${baseUrl}/panchang`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      date: '2026-11-26',
      utcOffsetMinutes: 330,
      location: 'Pune, India',
      latitude: 100,
      longitude: 73.8567
    })
  });
  assert.equal(invalidLocationResponse.status, 400);
});

test('serves Swagger UI and OpenAPI documentation for every API route', async (context) => {
  const server = app.listen(0);
  await once(server, 'listening');
  context.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  const docsResponse = await fetch(`${baseUrl}/docs/`);
  assert.equal(docsResponse.status, 200);
  assert.match(await docsResponse.text(), /Swagger UI/);

  const openApiResponse = await fetch(`${baseUrl}/openapi.json`);
  assert.equal(openApiResponse.status, 200);
  const openApi = await openApiResponse.json();
  assert.equal(openApi.openapi, '3.0.3');
  assert.deepEqual(Object.keys(openApi.paths), [
    '/api/health',
    '/api/calculations/kundli',
    '/api/calculations/panchang',
    '/api/calculations/vimshottari'
  ]);
  const kundliSchema = openApi.components.schemas.KundliResponse.properties.kundli;
  assert.ok(kundliSchema.required.includes('navamsa'));
  assert.equal(kundliSchema.properties.navamsa.$ref, '#/components/schemas/Navamsa');
  assert.ok(openApi.components.schemas.Navamsa.properties.planets);
});

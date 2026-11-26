import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Astronomy = require('astronomy-engine');

const SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'
];

const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni',
  'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha',
  'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana',
  'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada',
  'Revati'
];

const YOGAS = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda',
  'Sukarma', 'Dhriti', 'Shoola', 'Ganda', 'Vriddhi', 'Dhruva',
  'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyana',
  'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma',
  'Indra', 'Vaidhriti'
];

const TITHIS = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi',
  'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi',
  'Trayodashi', 'Chaturdashi', 'Purnima'
];

const MOVABLE_KARANAS = [
  'Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'
];

const VIMSHOTTARI_LORDS = [
  { name: 'Ketu', years: 7 },
  { name: 'Venus', years: 20 },
  { name: 'Sun', years: 6 },
  { name: 'Moon', years: 10 },
  { name: 'Mars', years: 7 },
  { name: 'Rahu', years: 18 },
  { name: 'Jupiter', years: 16 },
  { name: 'Saturn', years: 19 },
  { name: 'Mercury', years: 17 }
];

const PLANETS = [
  ['Sun', Astronomy.Body.Sun],
  ['Moon', Astronomy.Body.Moon],
  ['Mars', Astronomy.Body.Mars],
  ['Mercury', Astronomy.Body.Mercury],
  ['Jupiter', Astronomy.Body.Jupiter],
  ['Venus', Astronomy.Body.Venus],
  ['Saturn', Astronomy.Body.Saturn]
];

const WEEKDAYS = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

const DAYS_PER_YEAR = 365.2425;
const NAKSHATRA_WIDTH = 360 / 27;
const NAVAMSA_WIDTH = 30 / 9;
const NAVAMSA_START_OFFSETS = [0, 8, 4];
const DAY_MILLISECONDS = 86_400_000;

function normalizeDegrees(degrees) {
  return ((degrees % 360) + 360) % 360;
}

function lahiriAyanamsha(date) {
  const julianYear = date.getUTCFullYear() + (date.getUTCMonth() + 0.5) / 12;
  const centuries = (julianYear - 2000) / 100;
  return 23.853055 + 1.3969713 * centuries + 0.0003086 * centuries ** 2;
}

function localDateTimeToUtc(dateString, timeString, offsetMinutes) {
  const [year, month, day] = dateString.split('-').map(Number);
  const [hour, minute] = timeString.split(':').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, 0, 0);
  return new Date(date.getTime() - offsetMinutes * 60_000);
}

function localDateToUtc(dateString, offsetMinutes) {
  return localDateTimeToUtc(dateString, '00:00', offsetMinutes);
}

function formatLocalTime(date, offsetMinutes) {
  const localDate = new Date(date.getTime() + offsetMinutes * 60_000);
  return `${String(localDate.getUTCHours()).padStart(2, '0')}:${String(localDate.getUTCMinutes()).padStart(2, '0')}`;
}

function formatLocalDate(date, offsetMinutes) {
  const localDate = new Date(date.getTime() + offsetMinutes * 60_000);
  return `${localDate.getUTCFullYear()}-${String(localDate.getUTCMonth() + 1).padStart(2, '0')}-${String(localDate.getUTCDate()).padStart(2, '0')}`;
}

function getTropicalLongitude(body, date) {
  const vector = Astronomy.GeoVector(body, date, true);
  return normalizeDegrees(Astronomy.Ecliptic(
    Astronomy.RotateVector(Astronomy.Rotation_EQJ_ECT(date), vector)
  ).elon);
}

function getSiderealLongitude(body, date) {
  const tropicalLongitude = body === Astronomy.Body.Moon
    ? Astronomy.EclipticGeoMoon(date).lon
    : getTropicalLongitude(body, date);
  return normalizeDegrees(tropicalLongitude - lahiriAyanamsha(date));
}

function getLunarPlacement(date) {
  const longitude = getSiderealLongitude(Astronomy.Body.Moon, date);
  const nakshatra = getNakshatraDetails(longitude);
  return {
    longitude,
    sign: SIGNS[Math.floor(longitude / 30)],
    ...nakshatra
  };
}

function getNakshatraDetails(longitude) {
  const normalizedLongitude = normalizeDegrees(longitude);
  const nakshatraIndex = Math.floor(normalizedLongitude / NAKSHATRA_WIDTH);
  return {
    nakshatraIndex,
    nakshatra: NAKSHATRAS[nakshatraIndex],
    pada: Math.floor((normalizedLongitude % NAKSHATRA_WIDTH) / (NAKSHATRA_WIDTH / 4)) + 1,
    nakshatraLord: VIMSHOTTARI_LORDS[nakshatraIndex % VIMSHOTTARI_LORDS.length].name
  };
}

function getMeanNodeLongitude(date) {
  const julianDate = 2440587.5 + date.getTime() / 86_400_000;
  const centuries = (julianDate - 2451545) / 36525;
  const tropicalNode = 125.04452
    - 1934.136261 * centuries
    + 0.0020708 * centuries ** 2
    + centuries ** 3 / 450000;
  return normalizeDegrees(tropicalNode - lahiriAyanamsha(date));
}

function getAscendantLongitude(date, latitude, longitude) {
  const radians = Math.PI / 180;
  const localSiderealAngle = normalizeDegrees(Astronomy.SiderealTime(date) * 15 + longitude) * radians;
  const latitudeRadians = latitude * radians;
  const obliquity = 23.4392911 * radians;
  const x = Math.sin(latitudeRadians) * Math.sin(obliquity)
    + Math.cos(latitudeRadians) * Math.cos(obliquity) * Math.sin(localSiderealAngle);
  const y = -Math.cos(latitudeRadians) * Math.cos(localSiderealAngle);
  const tropicalLongitude = normalizeDegrees(Math.atan2(y, x) / radians + 180);
  return normalizeDegrees(tropicalLongitude - lahiriAyanamsha(date));
}

function getMidheavenLongitude(date, longitude) {
  const radians = Math.PI / 180;
  const localSiderealAngle = normalizeDegrees(Astronomy.SiderealTime(date) * 15 + longitude) * radians;
  const obliquity = 23.4392911 * radians;
  const tropicalLongitude = normalizeDegrees(
    Math.atan2(Math.cos(obliquity) * Math.sin(localSiderealAngle), Math.cos(localSiderealAngle)) / radians
  );
  return normalizeDegrees(tropicalLongitude - lahiriAyanamsha(date));
}

function getNavamsaPosition(longitude) {
  const normalizedLongitude = normalizeDegrees(longitude);
  const signIndex = Math.floor(normalizedLongitude / 30);
  const withinSign = normalizedLongitude % 30;
  const navamsaIndex = Math.min(8, Math.floor(withinSign / NAVAMSA_WIDTH));
  const navamsaSignIndex = (signIndex + NAVAMSA_START_OFFSETS[signIndex % 3] + navamsaIndex) % 12;
  const degreeInSign = (withinSign - navamsaIndex * NAVAMSA_WIDTH) * 9;
  return {
    longitude: navamsaSignIndex * 30 + degreeInSign,
    sign: SIGNS[navamsaSignIndex],
    degreeInSign
  };
}

function getSripatiHouse(planetLongitude, ascendantLongitude, midheavenLongitude) {
  const ascendant = normalizeDegrees(ascendantLongitude);
  const imumCoeli = normalizeDegrees(midheavenLongitude + 180);
  const descendant = normalizeDegrees(ascendant + 180);
  const midheaven = normalizeDegrees(midheavenLongitude);
  const quadrantEnds = [
    imumCoeli,
    descendant,
    midheaven,
    ascendant + 360
  ];
  const centers = [ascendant];
  let quadrantStart = ascendant;

  quadrantEnds.forEach((quadrantEnd, quadrantIndex) => {
    const end = quadrantEnd <= quadrantStart ? quadrantEnd + 360 : quadrantEnd;
    const finalPart = quadrantIndex === quadrantEnds.length - 1 ? 2 : 3;
    for (let part = 1; part <= finalPart; part += 1) {
      centers.push(quadrantStart + ((end - quadrantStart) * part) / 3);
    }
    quadrantStart = end;
  });

  const offset = normalizeDegrees(planetLongitude - ascendant);
  for (let index = 0; index < centers.length; index += 1) {
    const previous = index === 0 ? centers[centers.length - 1] - 360 : centers[index - 1];
    const current = centers[index];
    const next = index === centers.length - 1 ? ascendant + 360 : centers[index + 1];
    const lowerBoundary = (previous + current) / 2 - ascendant;
    const upperBoundary = (current + next) / 2 - ascendant;
    if (index === 0) {
      if (offset >= normalizeDegrees(lowerBoundary) || offset < upperBoundary) return 1;
    } else if (offset >= lowerBoundary && offset < upperBoundary) {
      return index + 1;
    }
  }
  return 12;
}

function getMotionStatus(body, date) {
  if (body === Astronomy.Body.Sun || body === Astronomy.Body.Moon) return 'Direct';
  const before = getSiderealLongitude(body, new Date(date.getTime() - DAY_MILLISECONDS));
  const after = getSiderealLongitude(body, new Date(date.getTime() + DAY_MILLISECONDS));
  const dailyMotion = normalizeDegrees(after - before + 180) - 180;
  return dailyMotion < 0 ? 'Retrograde' : 'Direct';
}

function createPlanetPlacement(name, longitude, ascendantSignIndex, sripatiHouse, status) {
  const normalizedLongitude = normalizeDegrees(longitude);
  const signIndex = Math.floor(normalizedLongitude / 30);
  return {
    name,
    longitude: normalizedLongitude,
    sign: SIGNS[signIndex],
    degreeInSign: normalizedLongitude % 30,
    house: (signIndex - ascendantSignIndex + 12) % 12 + 1,
    sripatiHouse,
    status,
    ...getNakshatraDetails(normalizedLongitude)
  };
}

function createHouses(ascendantSignIndex, planets) {
  return Array.from({ length: 12 }, (_, index) => {
    const house = index + 1;
    return {
      house,
      sign: SIGNS[(ascendantSignIndex + index) % 12],
      planets: planets.filter((planet) => planet.house === house).map((planet) => planet.name)
    };
  });
}

export function createKundli(input) {
  const birthDate = localDateTimeToUtc(input.birthDate, input.birthTime, input.utcOffsetMinutes);
  const ascendantLongitude = getAscendantLongitude(birthDate, input.latitude, input.longitude);
  const ascendantSignIndex = Math.floor(ascendantLongitude / 30);
  const midheavenLongitude = getMidheavenLongitude(birthDate, input.longitude);
  const moon = getLunarPlacement(birthDate);
  const rahuLongitude = getMeanNodeLongitude(birthDate);
  const planets = PLANETS.map(([name, body]) => (
    createPlanetPlacement(
      name,
      getSiderealLongitude(body, birthDate),
      ascendantSignIndex,
      getSripatiHouse(getSiderealLongitude(body, birthDate), ascendantLongitude, midheavenLongitude),
      getMotionStatus(body, birthDate)
    )
  ));
  planets.push(
    createPlanetPlacement(
      'Rahu',
      rahuLongitude,
      ascendantSignIndex,
      getSripatiHouse(rahuLongitude, ascendantLongitude, midheavenLongitude),
      'Retrograde'
    ),
    createPlanetPlacement(
      'Ketu',
      normalizeDegrees(rahuLongitude + 180),
      ascendantSignIndex,
      getSripatiHouse(rahuLongitude + 180, ascendantLongitude, midheavenLongitude),
      'Retrograde'
    )
  );

  const houses = createHouses(ascendantSignIndex, planets);
  const navamsaAscendant = getNavamsaPosition(ascendantLongitude);
  const navamsaMidheaven = getNavamsaPosition(midheavenLongitude);
  const navamsaAscendantSignIndex = Math.floor(navamsaAscendant.longitude / 30);
  const navamsaPlanets = planets.map((planet) => {
    const placement = getNavamsaPosition(planet.longitude);
    return {
      name: planet.name,
      ...placement,
      house: (Math.floor(placement.longitude / 30) - navamsaAscendantSignIndex + 12) % 12 + 1,
      sripatiHouse: getSripatiHouse(
        placement.longitude,
        navamsaAscendant.longitude,
        navamsaMidheaven.longitude
      ),
      status: planet.status,
      nakshatra: planet.nakshatra,
      pada: planet.pada,
      nakshatraLord: planet.nakshatraLord
    };
  });
  const navamsaHouses = createHouses(navamsaAscendantSignIndex, navamsaPlanets);

  return {
    name: input.name.trim(),
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    utcOffsetMinutes: input.utcOffsetMinutes,
    birthPlace: input.birthPlace,
    ascendant: {
      sign: SIGNS[ascendantSignIndex],
      degreeInSign: ascendantLongitude % 30
    },
    moon: {
      sign: moon.sign,
      nakshatra: moon.nakshatra,
      pada: moon.pada,
      nakshatraLord: moon.nakshatraLord
    },
    planets,
    houses,
    navamsa: {
      ascendant: navamsaAscendant,
      planets: navamsaPlanets,
      houses: navamsaHouses
    },
    chartSystem: 'North Indian D1 Rashi chart using Lahiri ayanamsha',
    limitation: 'D1 and D9 sign houses use the whole-sign system; Sripati house placements are shown separately. Rahu and Ketu use the mean lunar node. This is an informational chart, not a professional astrological consultation.'
  };
}

function getTithi(sunLongitude, moonLongitude) {
  const index = Math.floor(normalizeDegrees(moonLongitude - sunLongitude) / 12);
  const number = index % 15 + 1;
  const name = index === 29 ? 'Amavasya' : TITHIS[number - 1];
  return {
    name,
    paksha: index < 15 ? 'Shukla' : 'Krishna',
    number
  };
}

function getKarana(sunLongitude, moonLongitude) {
  const index = Math.floor(normalizeDegrees(moonLongitude - sunLongitude) / 6);
  if (index === 0) return 'Kimstughna';
  if (index >= 57) return ['Shakuni', 'Chatushpada', 'Naga'][index - 57];
  return MOVABLE_KARANAS[(index - 1) % MOVABLE_KARANAS.length];
}

export function createPanchang(input) {
  const dayStart = localDateToUtc(input.date, input.utcOffsetMinutes);
  const observer = new Astronomy.Observer(input.latitude, input.longitude, 0);
  const sunrise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, 1, dayStart, 1);
  if (!sunrise) {
    const error = new Error('A sunrise could not be calculated for that location and date.');
    error.status = 422;
    throw error;
  }
  const sunset = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, sunrise.date, 1);
  const sunLongitude = getSiderealLongitude(Astronomy.Body.Sun, sunrise.date);
  const moon = getLunarPlacement(sunrise.date);
  const yogaIndex = Math.floor(normalizeDegrees(sunLongitude + moon.longitude) / NAKSHATRA_WIDTH);

  return {
    date: input.date,
    location: input.location,
    sunrise: formatLocalTime(sunrise.date, input.utcOffsetMinutes),
    sunset: sunset ? formatLocalTime(sunset.date, input.utcOffsetMinutes) : null,
    vara: WEEKDAYS[new Date(`${input.date}T12:00:00Z`).getUTCDay()],
    tithi: getTithi(sunLongitude, moon.longitude),
    nakshatra: {
      name: moon.nakshatra,
      pada: moon.pada
    },
    yoga: YOGAS[yogaIndex],
    karana: getKarana(sunLongitude, moon.longitude),
    sunSign: SIGNS[Math.floor(sunLongitude / 30)],
    moonSign: moon.sign,
    calculationBasis: 'Panchang limbs are calculated for local sunrise using Lahiri sidereal positions.'
  };
}

function addDashaYears(date, years) {
  return new Date(date.getTime() + years * DAYS_PER_YEAR * 86_400_000);
}

function createAntardashas(mahadashaIndex, fullStart, fullEnd, birthDate, offsetMinutes) {
  const mahadashaYears = VIMSHOTTARI_LORDS[mahadashaIndex].years;
  let cursor = fullStart;

  return Array.from({ length: VIMSHOTTARI_LORDS.length }, (_, index) => {
    const lordIndex = (mahadashaIndex + index) % VIMSHOTTARI_LORDS.length;
    const lord = VIMSHOTTARI_LORDS[lordIndex];
    const end = index === VIMSHOTTARI_LORDS.length - 1
      ? fullEnd
      : addDashaYears(cursor, mahadashaYears * lord.years / 120);
    const starts = cursor < birthDate ? birthDate : cursor;
    const antardasha = {
      lord: lord.name,
      startDate: formatLocalDate(starts, offsetMinutes),
      endDate: formatLocalDate(end, offsetMinutes),
      _start: starts,
      _end: end
    };
    cursor = end;
    return antardasha;
  }).filter((period) => period._end > birthDate);
}

export function createVimshottari(input, asOf = new Date()) {
  const birthDate = localDateTimeToUtc(input.birthDate, input.birthTime, input.utcOffsetMinutes);
  const moon = getLunarPlacement(birthDate);
  const firstLordIndex = moon.nakshatraIndex % VIMSHOTTARI_LORDS.length;
  const firstLord = VIMSHOTTARI_LORDS[firstLordIndex];
  const elapsedFraction = (moon.longitude % NAKSHATRA_WIDTH) / NAKSHATRA_WIDTH;
  let cursor = new Date(birthDate.getTime() - firstLord.years * elapsedFraction * DAYS_PER_YEAR * 86_400_000);
  const mahadashas = [];

  for (let index = 0; index < VIMSHOTTARI_LORDS.length + 1; index += 1) {
    const lordIndex = (firstLordIndex + index) % VIMSHOTTARI_LORDS.length;
    const lord = VIMSHOTTARI_LORDS[lordIndex];
    const fullStart = cursor;
    const fullEnd = addDashaYears(fullStart, lord.years);
    const visibleStart = fullStart < birthDate ? birthDate : fullStart;
    const antardashas = createAntardashas(lordIndex, fullStart, fullEnd, birthDate, input.utcOffsetMinutes);

    mahadashas.push({
      lord: lord.name,
      startDate: formatLocalDate(visibleStart, input.utcOffsetMinutes),
      endDate: formatLocalDate(fullEnd, input.utcOffsetMinutes),
      yearsAtBirth: index === 0 ? lord.years * (1 - elapsedFraction) : lord.years,
      antardashas,
      _start: visibleStart,
      _end: fullEnd
    });
    cursor = fullEnd;
  }

  const activeMahadasha = mahadashas.find((period) => period._start <= asOf && asOf < period._end);
  const activeAntardasha = activeMahadasha?.antardashas.find((period) => (
    period._start <= asOf && asOf < period._end
  ));

  return {
    name: input.name?.trim() || null,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    moonSign: moon.sign,
    nakshatra: moon.nakshatra,
    nakshatraPada: moon.pada,
    mahadashaBalanceAtBirthYears: firstLord.years * (1 - elapsedFraction),
    currentMahadasha: activeMahadasha?.lord ?? null,
    currentAntardasha: activeAntardasha?.lord ?? null,
    mahadashas: mahadashas.map(({ _start, _end, antardashas, ...period }) => ({
      ...period,
      antardashas: antardashas.map(({ _start: antardashaStart, _end: antardashaEnd, ...antardasha }) => antardasha)
    })),
    calculationBasis: 'Vimshottari periods use the Moon’s Lahiri nakshatra at birth and 365.2425-day years; dates are approximate.'
  };
}

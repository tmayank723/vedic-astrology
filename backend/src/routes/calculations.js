import { Router } from 'express';
import { createKundli, createPanchang, createVimshottari } from '../vedic.js';

const router = Router();
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

function isValidDate(value) {
  if (typeof value !== 'string' || !datePattern.test(value)) return false;
  const year = Number(value.slice(0, 4));
  if (year < 1800 || year > 2100) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isValidOffset(value) {
  return Number.isInteger(value) && value >= -720 && value <= 840;
}

function isValidCoordinates(latitude, longitude) {
  return Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
    && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
}

function validateBirthDetails(body, requireName) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Submit valid birth details.';
  }
  if (requireName && (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 60)) {
    return 'Enter a name between 1 and 60 characters.';
  }
  if (body.name !== undefined && (typeof body.name !== 'string' || body.name.trim().length > 60)) {
    return 'Enter a name of no more than 60 characters.';
  }
  if (!isValidDate(body.birthDate)) return 'Enter a valid birth date between 1800 and 2100.';
  if (typeof body.birthTime !== 'string' || !timePattern.test(body.birthTime)) {
    return 'Enter a valid birth time.';
  }
  if (!isValidOffset(body.utcOffsetMinutes)) return 'Choose a valid UTC offset.';
  return null;
}

function calculationEndpoint(name, validate, calculate) {
  return (request, response, next) => {
    const validationError = validate(request.body);
    if (validationError) return response.status(400).json({ error: validationError });

    try {
      response.json({ [name]: calculate(request.body) });
    } catch (error) {
      next(error);
    }
  };
}

router.post('/kundli', calculationEndpoint(
  'kundli',
  (body) => {
    const birthError = validateBirthDetails(body, true);
    if (birthError) return birthError;
    if (typeof body.birthPlace !== 'string' || !body.birthPlace.trim() || body.birthPlace.trim().length > 255) {
      return 'Choose a birth place from Google suggestions.';
    }
    if (!isValidCoordinates(body.latitude, body.longitude)) {
      return 'Choose a valid birth place from Google suggestions.';
    }
    return null;
  },
  createKundli
));

router.post('/panchang', calculationEndpoint(
  'panchang',
  (body) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return 'Submit valid Panchang details.';
    }
    if (!isValidDate(body.date)) return 'Choose a valid date between 1800 and 2100.';
    if (!isValidOffset(body.utcOffsetMinutes)) return 'Choose a valid UTC offset.';
    if (typeof body.location !== 'string' || !body.location.trim() || body.location.trim().length > 255) {
      return 'Choose a location from Google suggestions.';
    }
    if (!isValidCoordinates(body.latitude, body.longitude)) {
      return 'Choose a valid location from Google suggestions.';
    }
    return null;
  },
  createPanchang
));

router.post('/vimshottari', calculationEndpoint(
  'vimshottari',
  (body) => validateBirthDetails(body, false),
  createVimshottari
));

export default router;

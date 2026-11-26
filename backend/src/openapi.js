const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Vedic Astrology API',
    version: '1.0.0',
    description: 'API for Kundli, daily Panchang, and Vimshottari Dasha calculations.'
  },
  servers: [{ url: '/', description: 'Current backend server' }],
  tags: [
    { name: 'Health', description: 'Backend status' },
    { name: 'Calculations', description: 'Vedic astrology calculations' }
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Check API health',
        responses: {
          200: {
            description: 'The API is running.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status'],
                  properties: { status: { type: 'string', example: 'ok' } }
                }
              }
            }
          }
        }
      }
    },
    '/api/calculations/kundli': {
      post: {
        tags: ['Calculations'],
        summary: 'Generate a Kundli',
        description: 'Requires a place chosen from Google Places and its coordinates.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/KundliRequest' },
              example: {
                name: 'Aarav',
                birthDate: '1995-08-12',
                birthTime: '08:30',
                utcOffsetMinutes: 330,
                birthPlace: 'Pune, India',
                latitude: 18.5204,
                longitude: 73.8567
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Kundli calculation result.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/KundliResponse' }
              }
            }
          },
          400: { $ref: '#/components/responses/ValidationError' },
          422: { $ref: '#/components/responses/CalculationError' },
          500: { $ref: '#/components/responses/ServerError' }
        }
      }
    },
    '/api/calculations/panchang': {
      post: {
        tags: ['Calculations'],
        summary: 'Generate a daily Panchang',
        description: 'Requires a place chosen from Google Places and its coordinates.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/PanchangRequest' },
              example: {
                date: '2026-11-26',
                utcOffsetMinutes: 330,
                location: 'Pune, India',
                latitude: 18.5204,
                longitude: 73.8567
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Panchang calculation result.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/PanchangResponse' }
              }
            }
          },
          400: { $ref: '#/components/responses/ValidationError' },
          500: { $ref: '#/components/responses/ServerError' }
        }
      }
    },
    '/api/calculations/vimshottari': {
      post: {
        tags: ['Calculations'],
        summary: 'Generate a Vimshottari Dasha timeline',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/VimshottariRequest' },
              example: {
                birthDate: '1995-08-12',
                birthTime: '08:30',
                utcOffsetMinutes: 330
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Vimshottari Dasha calculation result.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/VimshottariResponse' }
              }
            }
          },
          400: { $ref: '#/components/responses/ValidationError' },
          500: { $ref: '#/components/responses/ServerError' }
        }
      }
    }
  },
  components: {
    schemas: {
      BirthDetails: {
        type: 'object',
        required: ['birthDate', 'birthTime', 'utcOffsetMinutes'],
        properties: {
          name: { type: 'string', maxLength: 60, example: 'Aarav' },
          birthDate: { type: 'string', format: 'date', example: '1995-08-12' },
          birthTime: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '08:30' },
          utcOffsetMinutes: { $ref: '#/components/schemas/UtcOffsetMinutes' }
        }
      },
      KundliRequest: {
        allOf: [
          { $ref: '#/components/schemas/BirthDetails' },
          {
            type: 'object',
            required: ['name', 'birthPlace', 'latitude', 'longitude'],
            properties: {
              birthPlace: { type: 'string', maxLength: 255, example: 'Pune, India' },
              latitude: { type: 'number', minimum: -90, maximum: 90, example: 18.5204 },
              longitude: { type: 'number', minimum: -180, maximum: 180, example: 73.8567 }
            }
          }
        ]
      },
      PanchangRequest: {
        type: 'object',
        required: ['date', 'utcOffsetMinutes', 'location', 'latitude', 'longitude'],
        properties: {
          date: { type: 'string', format: 'date', example: '2026-11-26' },
          utcOffsetMinutes: { $ref: '#/components/schemas/UtcOffsetMinutes' },
          location: { type: 'string', maxLength: 255, example: 'Pune, India' },
          latitude: { type: 'number', minimum: -90, maximum: 90, example: 18.5204 },
          longitude: { type: 'number', minimum: -180, maximum: 180, example: 73.8567 }
        }
      },
      VimshottariRequest: { $ref: '#/components/schemas/BirthDetails' },
      UtcOffsetMinutes: {
        type: 'integer',
        minimum: -720,
        maximum: 840,
        description: 'UTC offset in minutes; for example, 330 represents UTC+05:30.',
        example: 330
      },
      Ascendant: {
        type: 'object',
        required: ['sign', 'degreeInSign'],
        properties: {
          sign: { type: 'string', example: 'Leo' },
          degreeInSign: { type: 'number', example: 12.34 }
        }
      },
      MoonPlacement: {
        type: 'object',
        required: ['sign', 'nakshatra', 'pada', 'nakshatraLord'],
        properties: {
          sign: { type: 'string', example: 'Taurus' },
          nakshatra: { type: 'string', example: 'Rohini' },
          pada: { type: 'integer', minimum: 1, maximum: 4, example: 2 },
          nakshatraLord: { type: 'string', example: 'Moon' }
        }
      },
      PlanetPlacement: {
        type: 'object',
        required: [
          'name', 'longitude', 'sign', 'degreeInSign', 'house', 'sripatiHouse',
          'status', 'nakshatra', 'pada', 'nakshatraLord'
        ],
        properties: {
          name: { type: 'string', example: 'Sun' },
          longitude: { type: 'number', example: 119.25 },
          sign: { type: 'string', example: 'Cancer' },
          degreeInSign: { type: 'number', example: 29.25 },
          house: { type: 'integer', minimum: 1, maximum: 12, example: 12 },
          sripatiHouse: { type: 'integer', minimum: 1, maximum: 12, example: 11 },
          status: { type: 'string', enum: ['Direct', 'Retrograde'], example: 'Direct' },
          nakshatraIndex: { type: 'integer', minimum: 0, maximum: 26 },
          nakshatra: { type: 'string', example: 'Ashlesha' },
          pada: { type: 'integer', minimum: 1, maximum: 4, example: 4 },
          nakshatraLord: { type: 'string', example: 'Mercury' }
        }
      },
      House: {
        type: 'object',
        required: ['house', 'sign', 'planets'],
        properties: {
          house: { type: 'integer', minimum: 1, maximum: 12, example: 1 },
          sign: { type: 'string', example: 'Leo' },
          planets: { type: 'array', items: { type: 'string' }, example: ['Moon', 'Mars'] }
        }
      },
      Navamsa: {
        type: 'object',
        required: ['ascendant', 'planets', 'houses'],
        properties: {
          ascendant: { $ref: '#/components/schemas/Ascendant' },
          planets: { type: 'array', items: { $ref: '#/components/schemas/PlanetPlacement' } },
          houses: { type: 'array', items: { $ref: '#/components/schemas/House' } }
        }
      },
      Tithi: {
        type: 'object',
        required: ['name', 'paksha', 'number'],
        properties: {
          name: { type: 'string', example: 'Shukla Panchami' },
          paksha: { type: 'string', enum: ['Shukla', 'Krishna'] },
          number: { type: 'integer', minimum: 1, maximum: 15, example: 5 }
        }
      },
      Nakshatra: {
        type: 'object',
        required: ['name', 'pada'],
        properties: {
          name: { type: 'string', example: 'Rohini' },
          pada: { type: 'integer', minimum: 1, maximum: 4, example: 2 }
        }
      },
      Antardasha: {
        type: 'object',
        required: ['lord', 'startDate', 'endDate'],
        properties: {
          lord: { type: 'string', example: 'Venus' },
          startDate: { type: 'string', format: 'date', example: '2025-02-11' },
          endDate: { type: 'string', format: 'date', example: '2026-10-12' }
        }
      },
      Mahadasha: {
        type: 'object',
        required: ['lord', 'startDate', 'endDate', 'yearsAtBirth', 'antardashas'],
        properties: {
          lord: { type: 'string', example: 'Moon' },
          startDate: { type: 'string', format: 'date', example: '1995-08-12' },
          endDate: { type: 'string', format: 'date', example: '2002-03-19' },
          yearsAtBirth: { type: 'number', example: 6.6 },
          antardashas: { type: 'array', items: { $ref: '#/components/schemas/Antardasha' } }
        }
      },
      KundliResponse: {
        type: 'object',
        required: ['kundli'],
        properties: {
          kundli: {
            type: 'object',
            required: ['name', 'birthDate', 'birthTime', 'utcOffsetMinutes', 'birthPlace', 'ascendant', 'moon', 'planets', 'houses', 'navamsa', 'chartSystem', 'limitation'],
            description: 'Birth details, D1 Rashi and D9 Navamsa charts, planetary positions, and whole-sign houses.',
            properties: {
              name: { type: 'string' },
              birthDate: { type: 'string', format: 'date' },
              birthTime: { type: 'string' },
              utcOffsetMinutes: { $ref: '#/components/schemas/UtcOffsetMinutes' },
              birthPlace: { type: 'string' },
              ascendant: { $ref: '#/components/schemas/Ascendant' },
              moon: { $ref: '#/components/schemas/MoonPlacement' },
              planets: { type: 'array', items: { $ref: '#/components/schemas/PlanetPlacement' } },
              houses: { type: 'array', items: { $ref: '#/components/schemas/House' } },
              navamsa: { $ref: '#/components/schemas/Navamsa' },
              chartSystem: { type: 'string' },
              limitation: { type: 'string' }
            }
          }
        }
      },
      PanchangResponse: {
        type: 'object',
        required: ['panchang'],
        properties: {
          panchang: {
            type: 'object',
            required: ['date', 'location', 'sunrise', 'vara', 'tithi', 'nakshatra', 'yoga', 'karana', 'sunSign', 'moonSign', 'calculationBasis'],
            description: 'Selected date and location, sunrise/sunset, and the five Panchang limbs.',
            properties: {
              date: { type: 'string', format: 'date' },
              location: { type: 'string' },
              sunrise: { type: 'string', example: '06:12' },
              sunset: { type: 'string', nullable: true, example: '17:48' },
              vara: { type: 'string', example: 'Thursday' },
              tithi: { $ref: '#/components/schemas/Tithi' },
              nakshatra: { $ref: '#/components/schemas/Nakshatra' },
              yoga: { type: 'string' },
              karana: { type: 'string' },
              sunSign: { type: 'string' },
              moonSign: { type: 'string' },
              calculationBasis: { type: 'string' }
            }
          }
        }
      },
      VimshottariResponse: {
        type: 'object',
        required: ['vimshottari'],
        properties: {
          vimshottari: {
            type: 'object',
            required: ['birthDate', 'birthTime', 'moonSign', 'nakshatra', 'nakshatraPada', 'mahadashaBalanceAtBirthYears', 'mahadashas', 'calculationBasis'],
            description: 'Moon nakshatra, birth balance, current period, and Mahadasha/Antardasha timeline.',
            properties: {
              name: { type: 'string', nullable: true },
              birthDate: { type: 'string', format: 'date' },
              birthTime: { type: 'string' },
              moonSign: { type: 'string' },
              nakshatra: { type: 'string' },
              nakshatraPada: { type: 'integer', minimum: 1, maximum: 4 },
              mahadashaBalanceAtBirthYears: { type: 'number' },
              currentMahadasha: { type: 'string', nullable: true },
              currentAntardasha: { type: 'string', nullable: true },
              mahadashas: { type: 'array', items: { $ref: '#/components/schemas/Mahadasha' } },
              calculationBasis: { type: 'string' }
            }
          }
        }
      },
      Error: {
        type: 'object',
        required: ['error'],
        properties: { error: { type: 'string', example: 'Enter a valid birth date between 1800 and 2100.' } }
      }
    },
    responses: {
      ValidationError: {
        description: 'The request did not pass input validation.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } }
      },
      CalculationError: {
        description: 'A calculation could not be produced for the requested date and location.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } }
      },
      ServerError: {
        description: 'The calculation could not be completed.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } }
      }
    }
  }
};

export default openApiDocument;

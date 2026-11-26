import { useState } from 'react';
import { ArrowRight, CalendarDays, Clock3, Compass, Sparkles } from 'lucide-react';
import { apiUrl } from './api.js';
import GooglePlaceAutocomplete from './GooglePlaceAutocomplete.jsx';
import { getLocalTimeZone, getUtcOffsetMinutes } from './timezone.js';

const sections = [
  {
    id: 'kundli',
    label: 'Vedic Astrology',
    shortLabel: 'Kundli',
    description: 'Create a birth chart from your birth time and selected location.'
  },
  {
    id: 'panchang',
    label: 'Panchang',
    shortLabel: 'Daily Panchang',
    description: 'Calculate the five Panchang limbs for a selected place and day.'
  },
  {
    id: 'vimshottari',
    label: 'Vimshottari Dasha',
    shortLabel: 'Dasha',
    description: 'View your Mahadasha and Antardasha periods from your birth Moon.'
  }
];

function todayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function formatDms(degree) {
  const totalSeconds = Math.min(Math.round(degree * 3600), 30 * 3600 - 1);
  const wholeDegrees = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${wholeDegrees}° ${String(minutes).padStart(2, '0')}′ ${String(seconds).padStart(2, '0')}″`;
}

async function readApiResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const body = await response.text();
    if (body.trimStart().startsWith('<')) {
      throw new Error('The backend returned an HTML page. Restart it from the backend folder with npm run dev, then try again.');
    }
    throw new Error('The backend returned an unexpected response. Check that the backend server is running.');
  }
  return response.json();
}

function FormField({ label, children, className = '' }) {
  return (
    <label className={`field ${className}`}>
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}

function BirthPlaceField({ onEdit, onSelect, label = 'Birth place' }) {
  return (
    <FormField label={label}>
      <GooglePlaceAutocomplete onAddressEdit={onEdit} onPlaceSelected={onSelect} />
    </FormField>
  );
}

function TimeZoneField({ value }) {
  return (
    <FormField label="Time zone">
      <input name="timeZone" value={value} readOnly placeholder="e.g. Asia/Kolkata" />
    </FormField>
  );
}

const northIndianHousePositions = [
  { house: 1, x: 200, y: 76 },
  { house: 2, x: 100, y: 38 },
  { house: 3, x: 40, y: 100 },
  { house: 4, x: 76, y: 200 },
  { house: 5, x: 40, y: 300 },
  { house: 6, x: 100, y: 362 },
  { house: 7, x: 200, y: 324 },
  { house: 8, x: 300, y: 362 },
  { house: 9, x: 360, y: 300 },
  { house: 10, x: 324, y: 200 },
  { house: 11, x: 360, y: 100 },
  { house: 12, x: 300, y: 38 }
];

const traditionalSignNames = {
  Aries: 'Mesha',
  Taurus: 'Vrishabha',
  Gemini: 'Mithuna',
  Cancer: 'Karka',
  Leo: 'Simha',
  Virgo: 'Kanya',
  Libra: 'Tula',
  Scorpio: 'Vrischika',
  Sagittarius: 'Dhanu',
  Capricorn: 'Makara',
  Aquarius: 'Kumbha',
  Pisces: 'Meena'
};

function NorthIndianChart({ chart, title }) {
  return (
    <figure className="north-chart-figure">
      <svg className="north-chart" viewBox="0 0 400 400" role="img" aria-label={`${title} North Indian chart`}>
        <rect className="north-chart-frame" x="1" y="1" width="398" height="398" />
        <path className="north-chart-lines" d="M200 1 L399 200 L200 399 L1 200 Z M1 1 L200 200 L399 1 M399 399 L200 200 L1 399" />
        {northIndianHousePositions.map(({ house, x, y }) => {
          const houseDetails = chart.houses[house - 1];
          const planets = chart.planets.filter((planet) => planet.house === house);
          const planetStartY = y + 15;
          return (
            <g className="north-chart-house" key={house} aria-label={`House ${house}, ${houseDetails.sign}`}>
              <text className="north-chart-number" x={x} y={y - 22}>{house}</text>
              <text className="north-chart-sign" x={x} y={y - 5}>{traditionalSignNames[houseDetails.sign]}</text>
              {planets.map((planet, index) => (
                <text className="north-chart-planet" x={x} y={planetStartY + index * 14} key={planet.name}>
                  {planet.name}{planet.status === 'Retrograde' ? ' R' : ''}
                </text>
              ))}
              {house === 1 && <text className="north-chart-ascendant" x={x} y={planetStartY + planets.length * 14}>AS</text>}
            </g>
          );
        })}
      </svg>
      <figcaption className="chart-legend">AS = Ascendant · R = Retrograde</figcaption>
    </figure>
  );
}

function ChartTabs({ value, onChange, label }) {
  return (
    <div className="kundli-tabs" role="tablist" aria-label={label}>
      <button type="button" role="tab" aria-selected={value === 'd1'} className={value === 'd1' ? 'active' : ''} onClick={() => onChange('d1')}>D1 Rashi</button>
      <button type="button" role="tab" aria-selected={value === 'd9'} className={value === 'd9' ? 'active' : ''} onClick={() => onChange('d9')}>D9 Navamsa</button>
    </div>
  );
}

function KundliResult({ kundli }) {
  const [chartType, setChartType] = useState('d1');
  const [planetaryType, setPlanetaryType] = useState('d1');
  const selectedChart = chartType === 'd1'
    ? { ascendant: kundli.ascendant, planets: kundli.planets, houses: kundli.houses }
    : kundli.navamsa;
  const planetaryPositions = planetaryType === 'd1' ? kundli.planets : kundli.navamsa.planets;

  return (
    <section className="kundli-results" aria-labelledby="kundli-result-title">
      <header className="kundli-result-intro">
        <p className="eyebrow">YOUR GENERATED KUNDLI</p>
        <h2 id="kundli-result-title">Your Generated Kundli</h2>
        <p>Kundli calculations completed successfully for {kundli.name}.</p>
        <small>{kundli.birthDate} · {kundli.birthTime} · {kundli.birthPlace}</small>
      </header>

      <section className="kundli-panel" aria-label="Kundli charts">
        <ChartTabs value={chartType} onChange={setChartType} label="Kundli chart type" />
        <div className="kundli-chart-heading">
          <div>
            <h3>{chartType === 'd1' ? 'D1 Rashi Chart' : 'D9 Navamsa Chart'}</h3>
            <p>North Indian Chart · Lahiri Ayanamsha</p>
          </div>
          <span className="sidereal-badge">Sidereal</span>
        </div>
        <NorthIndianChart chart={selectedChart} title={chartType === 'd1' ? 'D1 Rashi' : 'D9 Navamsa'} />
        <div className="ascendant-strip">
          <strong>Ascendant:</strong> {selectedChart.ascendant.sign} {formatDms(selectedChart.ascendant.degreeInSign)}
        </div>
      </section>

      <section className="planetary-panel" aria-labelledby="planetary-positions-title">
        <h3 id="planetary-positions-title">Planetary Positions</h3>
        <p>Detailed planetary placements, Nakshatra and Pada information</p>
        <ChartTabs value={planetaryType} onChange={setPlanetaryType} label="Planetary positions chart type" />
        <div className="table-scroll">
          <table className="data-table planetary-table">
            <thead>
              <tr>
                <th>Planet</th>
                <th>Sign</th>
                <th>Degree</th>
                <th>Nakshatra</th>
                <th>Pada</th>
                <th>Nakshatra Lord</th>
                <th>House</th>
                <th>Sripati House</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {planetaryPositions.map((planet) => (
                <tr key={planet.name}>
                  <td>{planet.name}</td>
                  <td>{planet.sign}</td>
                  <td>{formatDms(planet.degreeInSign)}</td>
                  <td>{planet.nakshatra}</td>
                  <td>{planet.pada}</td>
                  <td>{planet.nakshatraLord}</td>
                  <td>{planet.house}</td>
                  <td>{planet.sripatiHouse}</td>
                  <td><span className={`planet-status ${planet.status === 'Retrograde' ? 'retrograde' : ''}`}>{planet.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="calculation-note">{kundli.limitation}</p>
      </section>
    </section>
  );
}

function PanchangResult({ panchang }) {
  const limbs = [
    ['Vara', panchang.vara],
    ['Tithi', `${panchang.tithi.paksha} ${panchang.tithi.name}`],
    ['Nakshatra', `${panchang.nakshatra.name} · Pada ${panchang.nakshatra.pada}`],
    ['Yoga', panchang.yoga],
    ['Karana', panchang.karana]
  ];

  return (
    <section className="result-card" aria-labelledby="panchang-result-title">
      <div className="result-heading">
        <div>
          <p className="eyebrow">DAILY PANCHANG</p>
          <h2 id="panchang-result-title">{panchang.date}</h2>
          <p>{panchang.location}</p>
        </div>
        <span className="result-icon"><CalendarDays size={19} /></span>
      </div>
      <div className="sun-times">
        <div><span>Sunrise</span><strong>{panchang.sunrise}</strong></div>
        <div><span>Sunset</span><strong>{panchang.sunset || 'Unavailable'}</strong></div>
      </div>
      <div className="summary-grid panchang-grid">
        {limbs.map(([label, value]) => (
          <div className="summary-tile" key={label}><span>{label}</span><strong>{value}</strong></div>
        ))}
        <div className="summary-tile"><span>Sun sign</span><strong>{panchang.sunSign}</strong></div>
        <div className="summary-tile"><span>Moon sign</span><strong>{panchang.moonSign}</strong></div>
      </div>
      <p className="calculation-note">{panchang.calculationBasis}</p>
    </section>
  );
}

function VimshottariResult({ dasha }) {
  return (
    <section className="result-card" aria-labelledby="dasha-result-title">
      <div className="result-heading">
        <div>
          <p className="eyebrow">VIMSHOTTARI TIMELINE</p>
          <h2 id="dasha-result-title">{dasha.name ? `${dasha.name}’s Dasha` : 'Your Dasha'}</h2>
          <p>Moon in {dasha.moonSign} · {dasha.nakshatra}, Pada {dasha.nakshatraPada}</p>
        </div>
        <span className="result-icon"><Clock3 size={19} /></span>
      </div>
      <div className="dasha-current">
        <span>Current period</span>
        <strong>{dasha.currentMahadasha || 'Outside the displayed timeline'}{dasha.currentAntardasha ? ` · ${dasha.currentAntardasha} Antardasha` : ''}</strong>
        <small>Mahadasha balance at birth: {dasha.mahadashaBalanceAtBirthYears.toFixed(2)} years</small>
      </div>
      <h3 className="result-subheading">Mahadasha and Antardasha periods</h3>
      <div className="dasha-timeline">
        {dasha.mahadashas.map((period) => (
          <details className="dasha-period" key={`${period.lord}-${period.startDate}`} open={period.lord === dasha.currentMahadasha}>
            <summary>
              <strong>{period.lord}</strong>
              <span>{period.startDate} – {period.endDate}</span>
              {period.lord === dasha.currentMahadasha && <em>Current</em>}
            </summary>
            <div className="antardasha-list">
              {period.antardashas.map((subperiod) => (
                <div className="antardasha-row" key={`${subperiod.lord}-${subperiod.startDate}`}>
                  <strong>{period.lord} / {subperiod.lord}</strong>
                  <span>{subperiod.startDate} – {subperiod.endDate}</span>
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
      <p className="calculation-note">{dasha.calculationBasis}</p>
    </section>
  );
}

function CalculationResult({ section, result }) {
  if (!result) return null;
  if (section === 'kundli') return <KundliResult kundli={result} />;
  if (section === 'panchang') return <PanchangResult panchang={result} />;
  return <VimshottariResult dasha={result} />;
}

function VedicApp() {
  const [activeSection, setActiveSection] = useState('kundli');
  const [forms, setForms] = useState({
    kundli: {
      name: '',
      birthDate: '',
      birthTime: '',
      timeZone: '',
      place: null
    },
    panchang: {
      date: todayString(),
      timeZone: '',
      place: null
    },
    vimshottari: {
      name: '',
      birthDate: '',
      birthTime: '',
      timeZone: getLocalTimeZone()
    }
  });
  const [result, setResult] = useState(null);
  const [resultSection, setResultSection] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const selectedSection = sections.find((section) => section.id === activeSection);
  const form = forms[activeSection];
  const needsPlace = activeSection === 'kundli' || activeSection === 'panchang';

  function updateForm(section, event) {
    const { name, value } = event.target;
    setForms((current) => ({
      ...current,
      [section]: {
        ...current[section],
        [name]: value
      }
    }));
    setResult(null);
    setError('');
  }

  function updatePlace(section, place) {
    setForms((current) => ({
      ...current,
      [section]: {
        ...current[section],
        place,
        timeZone: place?.timeZone ?? ''
      }
    }));
    setResult(null);
    setError('');
  }

  async function submitCalculation(event) {
    event.preventDefault();
    if (needsPlace && !form.place) {
      setError('Choose a location from Google’s suggestions.');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);

    try {
      let payload;
      if (activeSection === 'kundli') {
        payload = {
          name: form.name,
          birthDate: form.birthDate,
          birthTime: form.birthTime,
          utcOffsetMinutes: getUtcOffsetMinutes(form.timeZone, form.birthDate, form.birthTime),
          birthPlace: form.place.address,
          latitude: form.place.latitude,
          longitude: form.place.longitude
        };
      } else if (activeSection === 'panchang') {
        payload = {
          date: form.date,
          utcOffsetMinutes: getUtcOffsetMinutes(form.timeZone, form.date, '12:00'),
          location: form.place.address,
          latitude: form.place.latitude,
          longitude: form.place.longitude
        };
      } else {
        payload = {
          name: form.name,
          birthDate: form.birthDate,
          birthTime: form.birthTime,
          utcOffsetMinutes: getUtcOffsetMinutes(form.timeZone, form.birthDate, form.birthTime)
        };
      }

      const response = await fetch(apiUrl(`calculations/${activeSection}`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || 'Could not complete the calculation.');
      const calculationResult = data[activeSection];
      if (activeSection === 'kundli' && !Array.isArray(calculationResult?.navamsa?.planets)) {
        throw new Error('The backend is running an older Kundli API. Restart it from the backend folder with npm run dev, then try again.');
      }
      setResult(calculationResult);
      setResultSection(activeSection);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand" href="#" aria-label="Vedic Astrology home">
          <span className="brand-mark">✦</span>
          <span>Vedic Astrology</span>
        </a>
        <span className="header-note">Traditional calculations, clearly presented</span>
      </header>

      <main className="main-content">
        <section className="intro">
          <p className="eyebrow">VEDIC ASTROLOGY TOOLS</p>
          <h1>Choose a calculation</h1>
          <p>Enter the details for the chart or daily almanac you want to explore.</p>
        </section>

        <div className="section-tabs" role="tablist" aria-label="Astrology calculations">
          {sections.map((section) => (
            <button
              type="button"
              role="tab"
              id={`tab-${section.id}`}
              aria-selected={activeSection === section.id}
              aria-controls="calculation-panel"
              className={activeSection === section.id ? 'active' : ''}
              key={section.id}
              onClick={() => {
                setActiveSection(section.id);
                setError('');
                setResult(null);
              }}
            >
              {section.label}
            </button>
          ))}
        </div>

        <div className="workspace">
          <section className="form-card" id="calculation-panel" role="tabpanel" aria-labelledby={`tab-${activeSection}`}>
            <div className="card-heading">
              <div>
                <h2>{selectedSection.shortLabel}</h2>
                <p>{selectedSection.description}</p>
              </div>
              <span className="card-icon"><Compass size={18} /></span>
            </div>

            <form onSubmit={submitCalculation}>
              <div className="form-grid">
                {(activeSection === 'kundli' || activeSection === 'vimshottari') && (
                  <FormField label="Name">
                    <input name="name" value={form.name} onChange={(event) => updateForm(activeSection, event)} maxLength="60" required={activeSection === 'kundli'} placeholder={activeSection === 'kundli' ? 'Your name' : 'Your name (optional)'} />
                  </FormField>
                )}

                {activeSection === 'panchang' ? (
                  <FormField label="Date">
                    <div className="input-icon"><CalendarDays size={16} /><input type="date" name="date" value={form.date} onChange={(event) => updateForm(activeSection, event)} required /></div>
                  </FormField>
                ) : (
                  <>
                    <FormField label="Date of birth">
                      <div className="input-icon"><CalendarDays size={16} /><input type="date" name="birthDate" value={form.birthDate} onChange={(event) => updateForm(activeSection, event)} required /></div>
                    </FormField>
                    <FormField label="Time of birth">
                      <div className="input-icon"><Clock3 size={16} /><input type="time" name="birthTime" value={form.birthTime} onChange={(event) => updateForm(activeSection, event)} required /></div>
                    </FormField>
                  </>
                )}

                {activeSection === 'kundli' && (
                  <BirthPlaceField
                    onEdit={() => updatePlace(activeSection, null)}
                    onSelect={(place) => updatePlace(activeSection, place)}
                  />
                )}

                {activeSection === 'panchang' && (
                  <BirthPlaceField
                    label="Location"
                    onEdit={() => updatePlace(activeSection, null)}
                    onSelect={(place) => updatePlace(activeSection, place)}
                  />
                )}

                <TimeZoneField value={form.timeZone} />
              </div>

              {error && <p className="error-message" role="alert">{error}</p>}
              <button className="submit-button" type="submit" disabled={loading || (needsPlace && !form.place)}>
                {loading ? 'Calculating…' : <>Generate {selectedSection.shortLabel} <ArrowRight size={16} /></>}
              </button>
            </form>
          </section>

          {resultSection === activeSection && (
            <CalculationResult section={activeSection} result={result} />
          )}
        </div>
      </main>

      <footer className="app-footer">
        <span>Vedic Astrology</span>
        <span>Calculations are approximate and for informational use.</span>
      </footer>
    </div>
  );
}

export default VedicApp;

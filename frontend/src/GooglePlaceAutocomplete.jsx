import { useEffect, useRef, useState } from 'react';
import { getTimeZoneForCoordinates } from './timezone.js';

let placesLibraryPromise;

function loadPlacesLibrary(apiKey) {
  if (window.google?.maps?.importLibrary) {
    return window.google.maps.importLibrary('places');
  }
  if (placesLibraryPromise) return placesLibraryPromise;

  placesLibraryPromise = new Promise((resolve, reject) => {
    const callbackName = `googleMapsPlacesReady${Date.now()}`;
    const script = document.createElement('script');
    let timeoutId;
    const clearCallback = () => {
      window.clearTimeout(timeoutId);
      delete window[callbackName];
    };
    const fail = (error) => {
      clearCallback();
      placesLibraryPromise = undefined;
      reject(error);
    };

    window[callbackName] = () => {
      const maps = window.google?.maps;
      if (!maps?.importLibrary) {
        fail(new Error('Google Maps JavaScript API did not initialize.'));
        return;
      }
      maps.importLibrary('places').then((library) => {
        clearCallback();
        resolve(library);
      }, fail);
    };
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&loading=async&libraries=places&v=weekly&callback=${callbackName}`;
    script.async = true;
    script.onerror = () => fail(new Error('Google Maps JavaScript API could not be loaded.'));
    timeoutId = window.setTimeout(
      () => fail(new Error('Google Maps JavaScript API initialization timed out.')),
      15000
    );
    document.head.append(script);
  });

  return placesLibraryPromise;
}

function GooglePlaceAutocomplete({ onAddressEdit, onPlaceSelected }) {
  const containerRef = useRef(null);
  const onAddressEditRef = useRef(onAddressEdit);
  const onPlaceSelectedRef = useRef(onPlaceSelected);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || '';
  const [status, setStatus] = useState(apiKey ? 'loading' : 'missing-key');
  const [error, setError] = useState('');

  useEffect(() => {
    onAddressEditRef.current = onAddressEdit;
    onPlaceSelectedRef.current = onPlaceSelected;
  }, [onAddressEdit, onPlaceSelected]);

  useEffect(() => {
    if (!apiKey) {
      setStatus('missing-key');
      return undefined;
    }

    let active = true;
    let autocomplete;
    setStatus('loading');
    setError('');

    loadPlacesLibrary(apiKey)
      .then(({ PlaceAutocompleteElement }) => {
        if (!active) return;

        autocomplete = new PlaceAutocompleteElement();
        autocomplete.placeholder = 'Search city or address';
        autocomplete.noInputIcon = true;
        autocomplete.description = 'Type a location and select a Google Places suggestion.';
        autocomplete.addEventListener('input', () => {
          onAddressEditRef.current();
        });
        autocomplete.addEventListener('gmp-select', async (event) => {
          try {
            const place = event.placePrediction.toPlace();
            await place.fetchFields({ fields: ['formattedAddress', 'location'] });
            const latitude = place.location?.lat();
            const longitude = place.location?.lng();
            if (
              !place.formattedAddress
              || !Number.isFinite(latitude)
              || !Number.isFinite(longitude)
            ) {
              throw new Error('Google did not return a complete address and location for that result.');
            }
            const timeZone = getTimeZoneForCoordinates(latitude, longitude);
            setError('');
            onPlaceSelectedRef.current({
              address: place.formattedAddress,
              latitude,
              longitude,
              timeZone
            });
          } catch (selectionError) {
            onAddressEditRef.current();
            setError(selectionError.message);
          }
        });
        containerRef.current?.replaceChildren(autocomplete);
        setStatus('ready');
      })
      .catch((loadError) => {
        if (!active) return;
        console.error(loadError);
        setStatus('error');
        setError('Google address search could not be loaded. Check the Maps API key and enabled APIs.');
      });

    return () => {
      active = false;
      autocomplete?.remove();
    };
  }, [apiKey]);

  return (
    <div className="google-place-field">
      <div className="google-place-control">
        <div className="google-place-autocomplete" ref={containerRef} />
        {status !== 'ready' && (
          <input
            type="text"
            disabled
            placeholder={status === 'missing-key' ? 'Google Places API key required' : 'Loading Google address search…'}
          />
        )}
      </div>
      {status === 'missing-key' && <small className="field-note">Set VITE_GOOGLE_MAPS_API_KEY in frontend/.env to enable address search.</small>}
      {error && <small className="google-place-error" role="alert">{error}</small>}
    </div>
  );
}

export default GooglePlaceAutocomplete;

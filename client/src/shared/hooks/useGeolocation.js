import { useState } from 'react';

/**
 * Browser Geolocation hook with high-accuracy -> network fallback so GPS detection
 * works reliably on both mobile phones and desktop/laptop browsers.
 */
export function useGeolocation() {
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const requestPosition = (options) =>
    new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });

  const detectLocation = async () => {
    if (!navigator.geolocation) {
      const msg = 'Geolocation is not supported by your browser.';
      setGeoError(msg);
      throw new Error(msg);
    }

    if (window.isSecureContext === false && window.location.hostname !== 'localhost') {
      const msg = 'GPS detection requires a secure HTTPS connection.';
      setGeoError(msg);
      throw new Error(msg);
    }

    setLocating(true);
    setGeoError('');

    try {
      let pos;
      try {
        pos = await requestPosition({
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 60000,
        });
      } catch (firstErr) {
        // Permission denied cannot be solved by fallback
        if (firstErr?.code === 1) throw firstErr;
        // Fallback to Wi-Fi / network location for desktops & indoors
        pos = await requestPosition({
          enableHighAccuracy: false,
          timeout: 15000,
          maximumAge: 300000,
        });
      }

      const result = {
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6)),
      };
      setCoords(result);
      return result;
    } catch (err) {
      let msg = 'Could not detect GPS coordinates. Please enter address manually.';
      if (err?.code === 1) {
        msg = 'Location permission denied. Allow Location in your browser address bar and try again.';
      } else if (err?.code === 2) {
        msg = 'Location unavailable right now. Turn on device Location/GPS or enter manually.';
      } else if (err?.code === 3) {
        msg = 'Location request timed out. Move to an open area or enter address manually.';
      }
      setGeoError(msg);
      throw new Error(msg);
    } finally {
      setLocating(false);
    }
  };

  return { coords, locating, geoError, detectLocation, setCoords };
}

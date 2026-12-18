import { useState } from 'react';

/**
 * Browser Geolocation hook that requests permission only when invoked by the user.
 */
export function useGeolocation() {
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const detectLocation = () =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const msg = 'Geolocation is not supported by your browser.';
        setGeoError(msg);
        reject(new Error(msg));
        return;
      }

      setLocating(true);
      setGeoError('');

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const result = {
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
          };
          setCoords(result);
          setLocating(false);
          resolve(result);
        },
        (err) => {
          const msg =
            err.code === 1
              ? 'Location permission was denied. You can still enter your address manually.'
              : 'Could not detect GPS coordinates. Please enter address manually.';
          setGeoError(msg);
          setLocating(false);
          reject(new Error(msg));
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });

  return { coords, locating, geoError, detectLocation, setCoords };
}

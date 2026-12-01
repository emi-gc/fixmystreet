import { useState } from "react";
import { apiRequest } from "../api.js";

export default function PlaceSearch({ onChoosePlace }) {
  const [places, setPlaces] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function searchPlaces(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    setPlaces([]);
    const name = new FormData(event.currentTarget).get("query").trim();
    if (name.length < 2) {
      setError("Enter at least two characters to search for a city.");
      return;
    }
    setBusy(true);
    try {
      // Search only when the form is submitted, so typing sends no requests.
      const result = await apiRequest(`/places?q=${encodeURIComponent(name)}`);
      setPlaces(result.places);
      if (result.places.length) {
        setMessage("Choose a result to move the map.");
      } else {
        setMessage("No places found. Try another city name.");
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  let searchLabel = "Search";
  if (busy) {
    searchLabel = "Searching…";
  }

  return (
    <div className="place-search mb-3 text-start">
      <form onSubmit={searchPlaces} className="place-search-form" role="search">
        <div className="place-search-field">
          <label htmlFor="place-search" className="form-label mb-1">Find a city</label>
          <input id="place-search" name="query" type="search" className="form-control"
            placeholder="e.g. Guadalajara" maxLength={80} required />
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy}>{searchLabel}</button>
      </form>
      <small className="d-block mt-2">Search by <a href="https://open-meteo.com/en/docs/geocoding-api">Open-Meteo</a>. Place data by <a href="https://www.geonames.org/">GeoNames</a>.</small>
      {message && <p className="mb-1 mt-2" role="status">{message}</p>}
      {error && <p className="mb-0 mt-2" role="alert">{error}</p>}
      {places.length > 0 && (
        <ul className="list-group place-results mt-2">
          {places.map((place) => (
            <li key={place.id} className="list-group-item p-0">
              <button type="button" className="btn btn-light w-100 text-start" onClick={() => {
                onChoosePlace(place);
                setPlaces([]);
                setMessage(`Map centered on ${place.name}.`);
              }}>
                <strong>{place.name}</strong> {[place.region, place.country].filter(Boolean).join(", ")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

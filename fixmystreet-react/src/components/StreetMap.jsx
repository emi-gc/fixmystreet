import { useEffect, useRef, useState } from "react";
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, Tooltip, useMapEvents } from "react-leaflet";
import { icon } from "leaflet";
import pinImage from "leaflet/dist/images/marker-icon.png";
import pinImageRetina from "leaflet/dist/images/marker-icon-2x.png";
import pinShadow from "leaflet/dist/images/marker-shadow.png";
import { apiRequest } from "../api.js";

const defaultCenter = [20.6742, -103.4386];
const pinIcon = icon({
  iconUrl: pinImage.src, iconRetinaUrl: pinImageRetina.src, shadowUrl: pinShadow.src,
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
  tooltipAnchor: [16, -28], shadowSize: [41, 41]
});

// React Leaflet exposes the map to components rendered inside MapContainer.
function MapActions({ view, onSelect, allowPicking, movingMap }) {
  const map = useMapEvents({
    click(event) {
      if (allowPicking) {
        // Convert coordinates from a repeated world map to regular longitude.
        const point = event.latlng.wrap();
        onSelect(point.lat, point.lng);
      }
    }
  });

  useEffect(() => {
    // Move immediately so a quick page change cannot interrupt a zoom animation.
    if (view) map.setView([view.latitude, view.longitude], view.zoom, { animate: false });
  }, [map, view]);

  useEffect(() => {
    const touchScreen = window.matchMedia("(pointer: coarse)");

    function updateGestures() {
      // On touch screens, a swipe scrolls the page until the user chooses to move the map.
      if (touchScreen.matches && !movingMap) {
        map.dragging.disable();
        map.touchZoom.disable();
      } else {
        map.dragging.enable();
        if (map.options.touchZoom) map.touchZoom.enable();
      }
    }

    updateGestures();
    touchScreen.addEventListener("change", updateGestures);
    return () => touchScreen.removeEventListener("change", updateGestures);
  }, [map, movingMap]);

  return null;
}

export default function StreetMap({ selectedPoint, userPoint, view, onSelect, allowPicking = false }) {
  const map = useRef(null);
  const [movingMap, setMovingMap] = useState(false);
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tileError, setTileError] = useState(false);

  // Both pages use this map, so the pin request and its messages live here.
  async function loadPins(signal) {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/pins", { signal });
      setPins(data.pins);
    } catch (requestError) {
      if (requestError.name !== "AbortError") setError(requestError.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const request = new AbortController();
    loadPins(request.signal);
    return () => request.abort();
  }, []);

  function placePinAtCenter() {
    if (!map.current) return;
    const center = map.current.getCenter().wrap();
    onSelect(center.lat, center.lng);
  }

  let movementLabel = "Move map";
  if (movingMap) {
    movementLabel = "Done moving";
  }

  return (
    <>
      <div className="map-frame">
        <div className="map-actions">
          <button className="map-gesture-button btn btn-light btn-sm" type="button" onClick={() => setMovingMap(!movingMap)}>
            {movementLabel}
          </button>
          {allowPicking && (
            <button className="btn btn-light btn-sm" type="button" onClick={placePinAtCenter}>Place pin at map center</button>
          )}
        </div>
        <MapContainer ref={map} className="street-map" center={defaultCenter} zoom={15} worldCopyJump scrollWheelZoom={Boolean(onSelect)}>
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19}
            attribution={'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}
            eventHandlers={{ tileerror: () => setTileError(true), load: (event) => {
              // Leaflet fires load when failed tiles finish too. Check the loaded image sizes.
              const tiles = event.target.getContainer().querySelectorAll("img");
              setTileError(Array.from(tiles).some((tile) => tile.complete && tile.naturalWidth === 0));
            } }} />
          <MapActions view={view} allowPicking={allowPicking} onSelect={onSelect} movingMap={movingMap} />
          {pins.map((pin) => {
            let reportLabel = "reports";
            if (pin.reportCount === 1) {
              reportLabel = "report";
            }
            const countLabel = `${pin.reportCount} ${reportLabel}`;
            return (
              <Marker key={pin.id} icon={pinIcon} position={[pin.location.latitude, pin.location.longitude]}
                alt={`${pin.issueType}, ${countLabel}`}>
                {pin.reportCount > 1 && <Tooltip permanent direction="right" className="pin-count">{countLabel}</Tooltip>}
                <Popup maxHeight={240}>
                  <strong>{pin.issueType}</strong>
                  <p className="mb-2">{countLabel}</p>
                  <ul className="pin-reports">
                    {pin.reports.map((report) => (
                      <li key={report.id}>{report.description}<small className="d-block text-secondary">{new Date(report.createdAt).toLocaleDateString()}</small></li>
                    ))}
                  </ul>
                </Popup>
              </Marker>
            );
          })}
          {userPoint && (
            <CircleMarker center={[userPoint.latitude, userPoint.longitude]} radius={9}
              pathOptions={{ color: "white", weight: 3, fillColor: "#287ff0", fillOpacity: 1 }}>
              <Tooltip>Your location</Tooltip>
            </CircleMarker>
          )}
          {selectedPoint && (
            <Marker icon={pinIcon} position={[selectedPoint.latitude, selectedPoint.longitude]} alt="Your draft report pin">
              <Tooltip>Your draft report pin</Tooltip>
            </Marker>
          )}
        </MapContainer>
      </div>
      {tileError && <p className="map-message" role="status">Some map tiles could not load. Saved pins and map controls are still available.</p>}
      {loading && <p className="map-message" role="status">Loading reports…</p>}
      {error && <p className="map-message" role="alert">{error} <button className="btn btn-light btn-sm" onClick={() => loadPins()}>Retry</button></p>}
    </>
  );
}

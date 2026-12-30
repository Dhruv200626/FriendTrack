import { useEffect } from "react";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Circle,
  Popup,
  useMap
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

// Update map position
function MapController({ location, collapsed }) {

  const map = useMap();

  useEffect(() => {

    if (location) {

      map.flyTo(
        [location.latitude, location.longitude],
        16,
        {
          duration: 1.5
        }
      );

    }

  }, [location, map]);

  // Resize map when sidebar changes
  useEffect(() => {

    const timer = setTimeout(() => {

      map.invalidateSize();

    }, 350);

    return () => clearTimeout(timer);

  }, [collapsed, map]);

  return null;
}

function LiveMap({ location, user, collapsed }) {

  return (

    <MapContainer
      center={[20.5937, 78.9629]}
      zoom={5}
      scrollWheelZoom={true}
      className="live-map"
    >

      {/* OpenStreetMap */}

      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapController
        location={location}
        collapsed={collapsed}
      />

      {/* Current Location */}

      {location && (

        <>

          {/* Accuracy Circle */}

          <Circle
            center={[
              location.latitude,
              location.longitude
            ]}
            radius={location.accuracy}
            pathOptions={{
              color: "#2563eb",
              fillColor: "#3b82f6",
              fillOpacity: 0.12,
              weight: 1
            }}
          />

          {/* User Marker */}

          <CircleMarker
            center={[
              location.latitude,
              location.longitude
            ]}
            radius={11}
            pathOptions={{
              color: "#ffffff",
              fillColor: "#2563eb",
              fillOpacity: 1,
              weight: 4
            }}
          >

            <Popup>

              <strong>{user.name}</strong>

              <p>You are here</p>

              <p>
                Accuracy: ±
                {Math.round(location.accuracy)} m
              </p>

            </Popup>

          </CircleMarker>

        </>

      )}

    </MapContainer>

  );
}

export default LiveMap;
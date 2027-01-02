import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function EventMap({
  events = [],
  places = [],
  userLocation = null,
  onSelectEvent,
  onSelectPlace
}) {
  const mapElementRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(null);
  const resizeTimerRef = useRef(null);

  useEffect(() => {
    if (!mapElementRef.current || mapRef.current) return;

    const map = L.map(mapElementRef.current, {
      center: [51.25, 0.65],
      zoom: 9,
      zoomControl: true,
      scrollWheelZoom: false
    });

    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    markersRef.current = L.layerGroup().addTo(map);

    resizeTimerRef.current = setTimeout(() => {
      map.invalidateSize();
    }, 300);

    return () => {
      if (resizeTimerRef.current) {
        clearTimeout(resizeTimerRef.current);
      }

      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const markerLayer = markersRef.current;

    if (!map || !markerLayer) return;

    markerLayer.clearLayers();

    const bounds = [];

    const validCoordinates = (item) => {
      const lat = Number(item.latitude);
      const lng = Number(item.longitude);

      return (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180 &&
        !(lat === 0 && lng === 0)
      );
    };

    const escapeHtml = (value = '') =>
      String(value).replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
      })[character]);

    const addMarker = (item, type) => {
      if (!validCoordinates(item)) return;

      const lat = Number(item.latitude);
      const lng = Number(item.longitude);

      const isPlace = type === 'place';
      const name = escapeHtml(
        isPlace ? item.name : item.title || 'Family event'
      );

      const subtitle = escapeHtml(
        isPlace
          ? item.place_type || item.category || 'Family attraction'
          : item.venue_name || item.town || 'Kent'
      );

      const iconHtml = isPlace
        ? '<div style="background:#16845b;color:white;border:2px solid white;border-radius:50%;width:34px;height:34px;display:flex;align-items:center;justify-content:center;font-size:17px;box-shadow:0 2px 7px #0005">📍</div>'
        : '<div style="background:#2457a7;color:white;border:2px solid white;border-radius:50%;width:34px;height:34px;display:flex;align-items:center;justify-content:center;font-size:17px;box-shadow:0 2px 7px #0005">🎉</div>';

      const icon = L.divIcon({
        className: 'family-days-map-marker',
        html: iconHtml,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        popupAnchor: [0, -17]
      });

      const marker = L.marker([lat, lng], { icon }).addTo(markerLayer);

      const buttonId = `map-${type}-${String(item.id || name).replace(/[^a-zA-Z0-9_-]/g, '')}`;

      marker.bindPopup(`
        <div style="min-width:180px;font-family:Arial,sans-serif">
          <strong style="font-size:15px">${name}</strong>
          <div style="font-size:12px;color:#666;margin-top:5px">${subtitle}</div>
          <div style="font-size:12px;margin-top:7px">
            ${isPlace ? 'Family place or attraction' : 'Family event'}
          </div>
          <button
            id="${buttonId}"
            style="margin-top:10px;padding:8px 12px;background:#2457a7;color:white;border:0;border-radius:6px;cursor:pointer;width:100%"
          >
            View ${isPlace ? 'place' : 'event'}
          </button>
        </div>
      `);

      marker.on('popupopen', () => {
        const button = document.getElementById(buttonId);

        if (button) {
          button.onclick = () => {
            if (isPlace && onSelectPlace) {
              onSelectPlace(item);
            } else if (!isPlace && onSelectEvent) {
              onSelectEvent(item);
            }

            marker.closePopup();
          };
        }
      });

      bounds.push([lat, lng]);
    };

    events.forEach((event) => addMarker(event, 'event'));
    places.forEach((place) => addMarker(place, 'place'));

    if (
      userLocation &&
      Number.isFinite(Number(userLocation.latitude)) &&
      Number.isFinite(Number(userLocation.longitude))
    ) {
      const userLat = Number(userLocation.latitude);
      const userLng = Number(userLocation.longitude);

      const userMarker = L.circleMarker([userLat, userLng], {
        radius: 9,
        color: '#ffffff',
        weight: 3,
        fillColor: '#2563eb',
        fillOpacity: 1
      }).addTo(markerLayer);

      userMarker.bindPopup('Your location');

      bounds.push([userLat, userLng]);
    }

    if (bounds.length > 1) {
      map.fitBounds(bounds, {
        padding: [35, 35],
        maxZoom: 13
      });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 13);
    } else {
      map.setView([51.25, 0.65], 9);
    }

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => clearTimeout(timer);
  }, [events, places, userLocation, onSelectEvent, onSelectPlace]);

  return (
    <div style={{ width: '100%', marginTop: 16 }}>
      <div
        style={{
          display: 'flex',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 10,
          fontSize: 13,
          color: '#444'
        }}
      >
        <span>🎉 Events</span>
        <span>📍 Parks and attractions</span>
        <span>🔵 Your location</span>
      </div>

      <div
        ref={mapElementRef}
        style={{
          width: '100%',
          height: 420,
          minHeight: 420,
          borderRadius: 14,
          overflow: 'hidden',
          background: '#e8edf0',
          zIndex: 1
        }}
      />
    </div>
  );
}



import React, { useEffect, useRef } from 'react';

import L from 'leaflet';

import 'leaflet/dist/leaflet.css';

export default function EventMap({

  events = [],

  userLocation = null,

  onSelectEvent

}) {

  const mapElementRef = useRef(null);

  const mapRef = useRef(null);

  const markersRef = useRef(null);

  useEffect(() => {

    if (!mapElementRef.current || mapRef.current) return;

    const map = L.map(mapElementRef.current, {

      zoomControl: true,

      scrollWheelZoom: false

    }).setView([54.5, -3], 5);

    L.tileLayer(

      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',

      {

        attribution:

          '&copy; OpenStreetMap contributors',

        maxZoom: 19

      }

    ).addTo(map);

    mapRef.current = map;

    markersRef.current = L.layerGroup().addTo(map);

    const timer = setTimeout(() => {

      map.invalidateSize();

    }, 300);

    return () => {

      clearTimeout(timer);

      map.remove();

      mapRef.current = null;

      markersRef.current = null;

    };

  }, []);

  useEffect(() => {

    const map = mapRef.current;

    const markers = markersRef.current;

    if (!map || !markers) return;

    markers.clearLayers();

    const validEvents = events.filter(event => {

      const lat = Number(event.latitude);

      const lng = Number(event.longitude);

      return (

        event.latitude != null &&

        event.longitude != null &&

        Number.isFinite(lat) &&

        Number.isFinite(lng) &&

        lat >= -90 && lat <= 90 &&

        lng >= -180 && lng <= 180

      );

    });

    validEvents.forEach(event => {

      const marker = L.marker([

        Number(event.latitude),

        Number(event.longitude)

      ]);

      const popup = document.createElement('div');

      const title = document.createElement('strong');

      title.textContent = event.title || 'Family event';

      popup.appendChild(title);

      const button = document.createElement('button');

      button.textContent = 'View event';

      button.type = 'button';

      button.style.display = 'block';

      button.style.marginTop = '8px';

      button.style.padding = '8px 12px';

      button.style.background = '#315e46';

      button.style.color = '#fff';

      button.style.border = '0';

      button.style.borderRadius = '6px';

      button.addEventListener('click', () => {

        onSelectEvent?.(event);

      });

      popup.appendChild(button);

      marker.bindPopup(popup);

      marker.addTo(markers);

    });

    const hasUserLocation =

      userLocation &&

      Number.isFinite(Number(userLocation.latitude)) &&

      Number.isFinite(Number(userLocation.longitude));

    if (hasUserLocation) {

      L.circleMarker(

        [

          Number(userLocation.latitude),

          Number(userLocation.longitude)

        ],

        {

          radius: 9,

          color: '#fff',

          weight: 3,

          fillColor: '#2878d0',

          fillOpacity: 1

        }

      ).bindPopup('Your location').addTo(markers);

      map.setView([

        Number(userLocation.latitude),

        Number(userLocation.longitude)

      ], 11);

    } else if (validEvents.length > 1) {

      map.fitBounds(

        L.latLngBounds(

          validEvents.map(event => [

            Number(event.latitude),

            Number(event.longitude)

          ])

        ),

        { padding: [35, 35], maxZoom: 12 }

      );

    } else if (validEvents.length === 1) {

      map.setView([

        Number(validEvents[0].latitude),

        Number(validEvents[0].longitude)

      ], 11);

    } else {

      map.setView([54.5, -3], 5);

    }

    const timer = setTimeout(() => {

      map.invalidateSize();

    }, 300);

    return () => clearTimeout(timer);

  }, [events, userLocation, onSelectEvent]);

  return (

    <div

      ref={mapElementRef}

      style={{

        display: 'block',

        width: '100%',

        height: '420px',

        minHeight: '420px',

        background: '#e8eee9',

        borderRadius: '14px',

        overflow: 'hidden',

        border: '1px solid #dce5dc',

        position: 'relative',

        zIndex: 1

      }}

    />

  );

}

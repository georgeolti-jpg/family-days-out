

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

    const map = L.map(mapElementRef.current).setView(

      [54.5, -3],

      5

    );

    L.tileLayer(

      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',

      {

        attribution:

          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',

        maxZoom: 19

      }

    ).addTo(map);

    mapRef.current = map;

    markersRef.current = L.layerGroup().addTo(map);

    setTimeout(() => map.invalidateSize(), 100);

    return () => {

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

        event.latitude !== null &&

        event.latitude !== undefined &&

        event.longitude !== null &&

        event.longitude !== undefined &&

        Number.isFinite(lat) &&

        Number.isFinite(lng) &&

        lat >= -90 &&

        lat <= 90 &&

        lng >= -180 &&

        lng <= 180

      );

    });

    validEvents.forEach(event => {

      const marker = L.marker([

        Number(event.latitude),

        Number(event.longitude)

      ]);

      const popup = document.createElement('div');

      popup.style.minWidth = '150px';

      const title = document.createElement('strong');

      title.textContent = event.title || 'Family event';

      popup.appendChild(title);

      if (event.venue_name || event.address) {

        const venue = document.createElement('p');

        venue.textContent = event.venue_name || event.address;

        popup.appendChild(venue);

      }

      const button = document.createElement('button');

      button.type = 'button';

      button.textContent = 'View event';

      button.style.padding = '7px 12px';

      button.style.border = '0';

      button.style.borderRadius = '6px';

      button.style.background = '#315e46';

      button.style.color = 'white';

      button.style.cursor = 'pointer';

      button.addEventListener('click', () => {

        if (onSelectEvent) onSelectEvent(event);

      });

      popup.appendChild(button);

      marker.bindPopup(popup);

      marker.addTo(markers);

    });

    const hasUserLocation =

      Number.isFinite(Number(userLocation?.latitude)) &&

      Number.isFinite(Number(userLocation?.longitude));

    if (hasUserLocation) {

      const userMarker = L.circleMarker(

        [userLocation.latitude, userLocation.longitude],

        {

          radius: 9,

          color: '#ffffff',

          weight: 3,

          fillColor: '#2878d0',

          fillOpacity: 1

        }

      );

      userMarker.bindPopup('Your location');

      userMarker.addTo(markers);

      map.setView(

        [userLocation.latitude, userLocation.longitude],

        11

      );

    } else if (validEvents.length === 1) {

      map.setView(

        [

          Number(validEvents[0].latitude),

          Number(validEvents[0].longitude)

        ],

        11

      );

    } else if (validEvents.length > 1) {

      const bounds = L.latLngBounds(

        validEvents.map(event => [

          Number(event.latitude),

          Number(event.longitude)

        ])

      );

      map.fitBounds(bounds, { padding: [35, 35], maxZoom: 12 });

    } else {

      map.setView([54.5, -3], 5);

    }

    setTimeout(() => map.invalidateSize(), 100);

  }, [events, userLocation, onSelectEvent]);

  return (

    <div

      ref={mapElementRef}

      style={{

        width: '100%',

        height: '420px',

        borderRadius: '14px',

        overflow: 'hidden',

        border: '1px solid #dce5dc',

        zIndex: 1

      }}

    />

  );

}

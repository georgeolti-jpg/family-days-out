

import React, { useEffect, useRef } from 'react';

import L from 'leaflet';

import 'leaflet/dist/leaflet.css';

export default function EventMap({

  events = [],

  places = [],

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

    }).setView([51.3, 0.5], 9);

    L.tileLayer(

      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',

      {

        attribution: '&copy; OpenStreetMap contributors',

        maxZoom: 19

      }

    ).addTo(map);

    mapRef.current = map;

    markersRef.current = L.layerGroup().addTo(map);

    const timer = setTimeout(() => map.invalidateSize(), 300);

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

    const items = [

      ...events.map(item => ({ ...item, listingType: 'event' })),

      ...places.map(item => ({ ...item, listingType: 'place' }))

    ];

    const validItems = items.filter(item => {

      const lat = Number(item.latitude);

      const lng = Number(item.longitude);

      return (

        item.latitude != null &&

        item.longitude != null &&

        Number.isFinite(lat) &&

        Number.isFinite(lng) &&

        lat >= -90 && lat <= 90 &&

        lng >= -180 && lng <= 180

      );

    });

    validItems.forEach(item => {

      const isPlace = item.listingType === 'place';

      const marker = L.marker([

        Number(item.latitude),

        Number(item.longitude)

      ]);

      const popup = document.createElement('div');

      const title = document.createElement('strong');

      title.textContent = item.title || item.name || 'Family day out';

      popup.appendChild(title);

      const type = document.createElement('p');

      type.textContent = isPlace

        ? `📍 Permanent place · ${item.category || 'Attraction'}`

        : '🎉 Event';

      type.style.margin = '5px 0';

      popup.appendChild(type);

      const location = document.createElement('p');

      location.textContent = [item.town, item.county]

        .filter(Boolean)

        .join(', ');

      location.style.margin = '5px 0';

      popup.appendChild(location);

      const button = document.createElement('button');

      button.textContent = isPlace ? 'View place' : 'View event';

      button.type = 'button';

      button.style.display = 'block';

      button.style.marginTop = '8px';

      button.style.padding = '8px 12px';

      button.style.background = '#315e46';

      button.style.color = '#fff';

      button.style.border = '0';

      button.style.borderRadius = '6px';

      button.style.cursor = 'pointer';

      button.addEventListener('click', () => {

        onSelectEvent?.(item);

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

    }

    if (hasUserLocation && validItems.length > 0) {

      const points = [

        ...validItems.map(item => [

          Number(item.latitude),

          Number(item.longitude)

        ]),

        [

          Number(userLocation.latitude),

          Number(userLocation.longitude)

        ]

      ];

      map.fitBounds(L.latLngBounds(points), {

        padding: [35, 35],

        maxZoom: 12

      });

    } else if (hasUserLocation) {

      map.setView([

        Number(userLocation.latitude),

        Number(userLocation.longitude)

      ], 11);

    } else if (validItems.length > 1) {

      map.fitBounds(

        L.latLngBounds(

          validItems.map(item => [

            Number(item.latitude),

            Number(item.longitude)

          ])

        ),

        { padding: [35, 35], maxZoom: 12 }

      );

    } else if (validItems.length === 1) {

      map.setView([

        Number(validItems[0].latitude),

        Number(validItems[0].longitude)

      ], 11);

    } else {

      map.setView([51.3, 0.5], 9);

    }

    const timer = setTimeout(() => map.invalidateSize(), 300);

    return () => clearTimeout(timer);

  }, [events, places, userLocation, onSelectEvent]);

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

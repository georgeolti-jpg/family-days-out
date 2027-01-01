

import React, { useEffect, useMemo, useState } from 'react';

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const supabase =

  supabaseUrl && supabaseKey

    ? createClient(supabaseUrl, supabaseKey)

    : null;

export default function App() {

  const [events, setEvents] = useState([]);
  const [eventImages, setEventImages] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState('');

  const [category, setCategory] = useState('All');

  const [favourites, setFavourites] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  useEffect(() => {

    async function loadEvents() {

      if (!supabase) {

        setError('Supabase connection details are not configured yet.');

        setLoading(false);

        return;

      }

      
const [eventResult, categoryResult, imageResult] = await Promise.all([
  supabase
    .from('events')
    .select('*')
    .eq('status', 'approved')
    .order('start_date', { ascending: true }),

  supabase
    .from('categories')
    .select('*')
    .order('name'),

  supabase
    .from('event_images')
    .select('*')
    .order('display_order')
]);
      if (eventResult.error) {

        setError(eventResult.error.message);

      } else {

        setEvents(eventResult.data || []);

      }

      if (categoryResult.error) {
  setError(categoryResult.error.message);
} else {
  setCategories(categoryResult.data || []);
}

if (imageResult.error) {
  console.error('Error loading event images:', imageResult.error.message);
} else {
  setEventImages(imageResult.data || []);
}

setLoading(false);

    }

    loadEvents();

  }, []);

  const visibleEvents = useMemo(() => {

    return events.filter((event) => {

      const matchesSearch =

        `${event.title} ${event.town} ${event.county} ${event.description}`

          .toLowerCase()

          .includes(search.toLowerCase());

      const matchesCategory =
        
  category === 'All' || String(event.category_id) === String(category);

      return matchesSearch && matchesCategory;

    });

  }, [events, search, category]);

  function toggleFavourite(id) {

    setFavourites((current) =>

      current.includes(id)

        ? current.filter((item) => item !== id)

        : [...current, id]

    );

  }

  function formatDate(value) {

    if (!value) return 'Date to be confirmed';

    return new Date(value).toLocaleDateString('en-GB', {

      day: 'numeric',

      month: 'short',

      year: 'numeric'

    });

  }

  function formatPrice(value) {

    return Number(value) === 0

      ? 'Free'

      : `£${Number(value).toFixed(2)}`;

  }
  
  

  if (selectedEvent) {

    const eventCategory = categories.find(

      (item) => item.id === selectedEvent.category_id

    );

    const selectedImage = eventImages.find(

      (image) => image.event_id === selectedEvent.id

    );

    return (

      <main className="app">

        <section className="discover">

          <button

            className="category"

            onClick={() => setSelectedEvent(null)}

          >

            ← Back to all events

          </button>

          <div className="event-picture">

            {selectedImage ? (

              <img

                src={selectedImage.image_url}

                alt={selectedEvent.title}

                style={{

                  width: '100%',

                  height: '220px',

                  objectFit: 'cover',

                  borderRadius: '12px'

                }}

              />

            ) : (

              <span className="event-picture-icon">

                {eventCategory?.icon || '🎉'}

              </span>

            )}

          </div>

          <div className="event-details">

            <span className="event-category">

              {eventCategory?.name || 'Family activity'}

            </span>

            <h1>{selectedEvent.title}</h1>

            <p>{selectedEvent.description}</p>

            <p>📍 {selectedEvent.town}, {selectedEvent.county}</p>

            <p>📅 {formatDate(selectedEvent.start_date)}</p>

            <h2>{formatPrice(selectedEvent.ticket_price)}</h2>

            <p>

              Ages {selectedEvent.minimum_age ?? 'All'}–

              {selectedEvent.maximum_age ?? 'All'}

            </p>

          </div>

        </section>

      </main>

    );

  }
    <main className="app">
      <section className="discover">
        <button
          className="category"
          onClick={() => setSelectedEvent(null)}
        >
          ← Back to all events
        </button>

        <div className="event-picture">

  {eventImages.find((image) => image.event_id === selectedEvent.id) ? (

    <img

      src={eventImages.find((image) => image.event_id === selectedEvent.id).image_url}

      alt={selectedEvent.title}

      style={{

        width: '100%',

        height: '220px',

        objectFit: 'cover',

        borderRadius: '12px'

      }}

    />

  ) : (

    <span className="event-picture-icon">

      {eventCategory?.icon || '🎉'}

    </span>

  )}

</div>
  {eventImages.find((image) => image.event_id === selectedEvent.id) ? (
    <img
      src={eventImages.find((image) => image.event_id === selectedEvent.id).image_url}
      alt={selectedEvent.title}
      style={{
        width: '100%',
        height: '220px',
        objectFit: 'cover',
        borderRadius: '12px'
      }}
    />
  ) : (
    <div className="event-picture">

  {eventImages.find((image) => image.event_id === event.id) ? (
    <img
      src={eventImages.find((image) => image.event_id === event.id).image_url}
      alt={event.title}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        borderRadius: '12px'
      }}
    />
  ) : (
    <span className="event-picture-icon">
      {eventCategory?.icon || '🎉'}
    </span>
  )}

  {eventImages.find((image) => image.event_id === event.id) ? (
    <img
      src={eventImages.find((image) => image.event_id === event.id).image_url}
      alt={event.title}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        borderRadius: '12px'
      }}
    />
  ) : (
    <span className="event-picture-icon">
      {eventCategory?.icon || '🎉'}
    </span>
  )}

          <h1>{selectedEvent.title}</h1>

          <p>{selectedEvent.description}</p>

          <p>📍 {selectedEvent.town}, {selectedEvent.county}</p>

          <p>📅 {formatDate(selectedEvent.start_date)}</p>

          <h2>{formatPrice(selectedEvent.ticket_price)}</h2>

          <p>
            Ages {selectedEvent.minimum_age ?? 'All'}–
            {selectedEvent.maximum_age ?? 'All'}
          </p>
        </div>
      </section>
    </main>
  );
}

  return (

    <main className="app">

      <header className="topbar">

        <a className="brand" href="#">

          <span className="brand-icon">💙</span>

          Family Days Out

        </a>

        <span className="location">📍 Discover the UK</span>

      </header>

      <section className="hero">

        <div className="hero-content">

          <span className="eyebrow">MAKE MEMORIES TOGETHER</span>

          <h1>Little adventures.<br />Big memories.</h1>

          <p>

            Discover amazing family days out, activities and events

            near you.

          </p>

          <a href="#discover" className="hero-button">

            Explore events →

          </a>

        </div>

        <div className="hero-emoji">🌳 🎡 🐑</div>

      </section>

      <section className="discover" id="discover">

        <div className="section-heading">

          <div>

            <span className="eyebrow">FIND YOUR NEXT ADVENTURE</span>

            <h2>Discover days out</h2>

          </div>

          <span className="event-count">{events.length} events</span>

        </div>

        <input

          className="search"

          type="search"

          placeholder="Search events, towns or places..."

          value={search}

          onChange={(e) => setSearch(e.target.value)}

        />

        <div className="categories">

          <button

            className={category === 'All' ? 'category active' : 'category'}

            onClick={() => setCategory('All')}

          >

            ✨ All

          </button>

          {categories.map((item) => (

            <button

              key={item.id}

              className={

                category === item.id ? 'category active' : 'category'

              }

              onClick={() => setCategory(item.id)}

            >

              {item.icon} {item.name}

            </button>

          ))}

        </div>

        {loading && <p className="message">Loading family adventures...</p>}

        {error && <p className="message error">{error}</p>}

        {!loading && !error && visibleEvents.length === 0 && (

          <div className="empty">

            <span>🔎</span>

            <h3>No events found</h3>

            <p>Try another search or choose a different category.</p>

          </div>

        )}

        <div className="event-grid">

          {visibleEvents.map((event) => {

            const eventCategory = categories.find(

              (item) => item.id === event.category_id

            );

            return (

              <article
  className="event-card"
  key={event.id}
  onClick={() => setSelectedEvent(event)}
  style={{ cursor: 'pointer' }}
>

                <div className="event-picture">

                  <span className="event-picture-icon">

                    {eventCategory?.icon || '🎉'}

                  </span>

                  <button

                    className="favourite"

                    onClick={(e) => {
  e.stopPropagation();
  toggleFavourite(event.id);
}}

                    aria-label="Save favourite"

                  >

                    {favourites.includes(event.id) ? '❤️' : '🤍'}

                  </button>

                </div>

                <div className="event-details">

                  <span className="event-category">

                    {eventCategory?.name || 'Family activity'}

                  </span>

                  <h3>{event.title}</h3>

                  <p className="event-description">

                    {event.description || 'A great day out for the family.'}

                  </p>

                  <p className="event-location">

                    📍 {event.town}{event.county ? `, ${event.county}` : ''}

                  </p>

                  <p className="event-date">

                    📅 {formatDate(event.start_date)}

                  </p>

                  <div className="event-footer">

                    <strong>{formatPrice(event.ticket_price)}</strong>

                    <span>

                      Ages {event.minimum_age ?? 'All'}–{event.maximum_age ?? 'All'}

                    </span>

                  </div>

                </div>

              </article>

            );

          })}

        </div>

      </section>

      <section className="advertise">

        <span className="eyebrow">ARE YOU AN EVENT ORGANISER?</span>

        <h2>Get your event noticed.</h2>

        <p>

          Reach families looking for their next great day out.

          Advertising packages are coming soon.

        </p>

      </section>

      <footer>

        <strong>💙 Family Days Out</strong>

        <p>Making family memories across the UK.</p>

        <small>© 2026 Family Days Out</small>

      </footer>

    </main>

  );

}

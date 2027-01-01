

import React, { useEffect, useMemo, useState } from 'react';

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const supabase = supabaseUrl && supabaseKey

  ? createClient(supabaseUrl, supabaseKey)

  : null;

const emptyEventForm = {

  title: '', description: '', category_id: '', venue_name: '',

  address: '', town: '', county: '', postcode: '',

  start_date: '', end_date: '', ticket_price: '0',

  minimum_age: '', maximum_age: '', website_url: ''

};

const MAX_PHOTOS = 8;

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

  const [user, setUser] = useState(null);

  const [organiser, setOrganiser] = useState(null);

  const [myEvents, setMyEvents] = useState([]);

  const [dashboardLoading, setDashboardLoading] = useState(false);

  const [editingEventId, setEditingEventId] = useState(null);

  const [showOrganiser, setShowOrganiser] = useState(false);

  const [authMode, setAuthMode] = useState('signup');

  const [authLoading, setAuthLoading] = useState(false);

  const [authMessage, setAuthMessage] = useState('');

  const [email, setEmail] = useState('');

  const [password, setPassword] = useState('');

  const [businessName, setBusinessName] = useState('');

  const [phone, setPhone] = useState('');

  const [website, setWebsite] = useState('');

  const [eventForm, setEventForm] = useState(emptyEventForm);

  const [selectedImageFiles, setSelectedImageFiles] = useState([]);

  const [imagePreviews, setImagePreviews] = useState([]);

  const organiserRef = React.useRef(null);

  const fieldStyle = {

    display: 'block',

    width: '100%',

    padding: '12px',

    marginBottom: '12px',

    border: '1px solid #ccc',

    borderRadius: '8px',

    boxSizing: 'border-box',

    fontSize: '16px'

  };

  const panelStyle = {

    maxWidth: '650px',

    margin: '25px auto',

    padding: '22px',

    background: '#fff',

    borderRadius: '14px',

    boxShadow: '0 2px 14px rgba(0,0,0,0.08)',

    scrollMarginTop: '20px'

  };

  useEffect(() => {

    if (showOrganiser && organiserRef.current) {

      organiserRef.current.scrollIntoView({

        behavior: 'smooth',

        block: 'start'

      });

    }

  }, [showOrganiser]);

  useEffect(() => {

    return () => {

      imagePreviews.forEach(url => {

        if (url.startsWith('blob:')) URL.revokeObjectURL(url);

      });

    };

  }, [imagePreviews]);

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

  function toLocalDateTime(value) {

    if (!value) return '';

    const date = new Date(value);

    const localDate = new Date(

      date.getTime() - date.getTimezoneOffset() * 60000

    );

    return localDate.toISOString().slice(0, 16);

  }

  async function refreshPublicImages() {

    if (!supabase) return;

    const { data, error } = await supabase

      .from('event_images')

      .select('*')

      .order('display_order', { ascending: true });

    if (!error) setEventImages(data || []);

  }

  async function loadMyEvents() {

    if (!supabase || !organiser) return;

    setDashboardLoading(true);

    const { data, error } = await supabase

      .from('events')

      .select('*')

      .eq('organiser_id', organiser.id)

      .order('created_at', { ascending: false });

    if (error) setAuthMessage(error.message);

    else setMyEvents(data || []);

    setDashboardLoading(false);

  }

  async function loadOrganiser(userId) {

    if (!supabase) return;

    const { data, error } = await supabase

      .from('organisers')

      .select('*')

      .eq('user_id', userId)

      .maybeSingle();

    if (error) {

      setAuthMessage(error.message);

      return;

    }

    setOrganiser(data || null);

  }

  useEffect(() => {

    async function loadEvents() {

      if (!supabase) {

        setError('Supabase connection details are not configured.');

        setLoading(false);

        return;

      }

      const [eventResult, categoryResult, imageResult] =

        await Promise.all([

          supabase.from('events')

            .select('*')

            .eq('status', 'approved')

            .order('start_date', { ascending: true }),

          supabase.from('categories')

            .select('*')

            .order('name'),

          supabase.from('event_images')

            .select('*')

            .order('display_order', { ascending: true })

        ]);

      if (eventResult.error) setError(eventResult.error.message);

      else setEvents(eventResult.data || []);

      if (categoryResult.error) setError(categoryResult.error.message);

      else setCategories(categoryResult.data || []);

      if (imageResult.error) {

        console.error(imageResult.error.message);

      } else {

        setEventImages(imageResult.data || []);

      }

      setLoading(false);

    }

    loadEvents();

  }, []);

  useEffect(() => {

    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {

      const currentUser = data.session?.user || null;

      setUser(currentUser);

      if (currentUser) loadOrganiser(currentUser.id);

    });

    const { data: listener } = supabase.auth.onAuthStateChange(

      (_event, session) => {

        const currentUser = session?.user || null;

        setUser(currentUser);

        if (currentUser) {

          loadOrganiser(currentUser.id);

        } else {

          setOrganiser(null);

          setMyEvents([]);

          setEditingEventId(null);

        }

      }

    );

    return () => listener.subscription.unsubscribe();

  }, []);

  useEffect(() => {

    if (organiser) loadMyEvents();

    else setMyEvents([]);

  }, [organiser]);

  const visibleEvents = useMemo(() => {

    return events.filter(event => {

      const text =

        `${event.title} ${event.town} ${event.county} ${event.description || ''}`;

      const matchesSearch = text.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =

        category === 'All' ||

        String(event.category_id) === String(category);

      return matchesSearch && matchesCategory;

    });

  }, [events, search, category]);

  function toggleFavourite(id) {

    setFavourites(current =>

      current.includes(id)

        ? current.filter(item => item !== id)

        : [...current, id]

    );

  }

  function getEventPhotos(eventId) {

    return eventImages

      .filter(img => img.event_id === eventId)

      .sort((a, b) => {

        if (a.is_cover && !b.is_cover) return -1;

        if (!a.is_cover && b.is_cover) return 1;

        return (a.display_order || 0) - (b.display_order || 0);

      });

  }

  function getCoverPhoto(eventId) {

    const photos = getEventPhotos(eventId);

    return photos.find(photo => photo.is_cover) || photos[0] || null;

  }

  function clearNewPhotos() {

    imagePreviews.forEach(url => {

      if (url.startsWith('blob:')) URL.revokeObjectURL(url);

    });

    setSelectedImageFiles([]);

    setImagePreviews([]);

  }

  function handleImageChange(event) {

    const files = Array.from(event.target.files || []);

    if (!files.length) return;

    const existingCount = editingEventId

      ? getEventPhotos(editingEventId).length

      : 0;

    if (existingCount + selectedImageFiles.length + files.length > MAX_PHOTOS) {

      setAuthMessage(`You can have a maximum of ${MAX_PHOTOS} photos per event.`);

      event.target.value = '';

      return;

    }

    for (const file of files) {

      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {

        setAuthMessage('Please use JPG, PNG or WebP images.');

        event.target.value = '';

        return;

      }

      if (file.size > 5 * 1024 * 1024) {

        setAuthMessage('Each image must be smaller than 5MB.');

        event.target.value = '';

        return;

      }

    }

    setSelectedImageFiles(current => [...current, ...files]);

    setImagePreviews(current => [

      ...current,

      ...files.map(file => URL.createObjectURL(file))

    ]);

    setAuthMessage('');

    event.target.value = '';

  }

  function removeNewPhoto(index) {

    const url = imagePreviews[index];

    if (url?.startsWith('blob:')) URL.revokeObjectURL(url);

    setSelectedImageFiles(current =>

      current.filter((_, i) => i !== index)

    );

    setImagePreviews(current =>

      current.filter((_, i) => i !== index)

    );

  }

  async function uploadEventImages(eventId) {

    if (!selectedImageFiles.length) return;

    if (!supabase || !organiser) {

      throw new Error('Organiser account not available.');

    }

    const existingPhotos = getEventPhotos(eventId);

    const uploadedRows = [];

    for (let i = 0; i < selectedImageFiles.length; i++) {

      const file = selectedImageFiles[i];

      const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '-');

      const filePath =

        `${organiser.id}/${eventId}/${Date.now()}-${i}-${safeName}`;

      const { error: uploadError } = await supabase.storage

        .from('event-images')

        .upload(filePath, file, {

          cacheControl: '3600',

          upsert: false

        });

      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage

        .from('event-images')

        .getPublicUrl(filePath);

      uploadedRows.push({

        event_id: eventId,

        image_url: publicData.publicUrl,

        display_order: existingPhotos.length + i,

        is_cover: existingPhotos.length === 0 && i === 0

      });

    }

    const { error } = await supabase

      .from('event_images')

      .insert(uploadedRows);

    if (error) throw error;

    await refreshPublicImages();

  }

  function getStoragePath(imageUrl) {

    const marker = '/storage/v1/object/public/event-images/';

    if (!imageUrl || !imageUrl.includes(marker)) {

      return null;

    }

    return decodeURIComponent(imageUrl.split(marker)[1]);

  }

  async function deleteEventImage(photo) {

    if (!supabase || !organiser) return;

    if (!window.confirm('Delete this photo?')) return;

    setDashboardLoading(true);

    setAuthMessage('');

    try {

      const storagePath = getStoragePath(photo.image_url);

      if (storagePath) {

        const { error: storageError } = await supabase.storage

          .from('event-images')

          .remove([storagePath]);

        if (storageError) throw storageError;

      }

      const { error } = await supabase

        .from('event_images')

        .delete()

        .eq('id', photo.id)

        .eq('event_id', photo.event_id);

      if (error) throw error;

      await refreshPublicImages();

      setAuthMessage('Photo deleted successfully.');

    } catch (err) {

      setAuthMessage('Could not delete photo: ' + err.message);

    }

    setDashboardLoading(false);

  }

  async function setCoverPhoto(photo) {

    if (!supabase) return;

    setDashboardLoading(true);

    setAuthMessage('');

    const { error: clearError } = await supabase

      .from('event_images')

      .update({ is_cover: false })

      .eq('event_id', photo.event_id);

    if (clearError) {

      setAuthMessage(clearError.message);

      setDashboardLoading(false);

      return;

    }

    const { error: coverError } = await supabase

      .from('event_images')

      .update({ is_cover: true })

      .eq('id', photo.id)

      .eq('event_id', photo.event_id);

    if (coverError) {

      setAuthMessage(coverError.message);

    } else {

      setAuthMessage('Cover photo updated!');

      await refreshPublicImages();

    }

    setDashboardLoading(false);

  }

  function startEditEvent(event) {

    setEditingEventId(event.id);

    setEventForm({

      title: event.title || '',

      description: event.description || '',

      category_id: event.category_id || '',

      venue_name: event.venue_name || '',

      address: event.address || '',

      town: event.town || '',

      county: event.county || '',

      postcode: event.postcode || '',

      start_date: toLocalDateTime(event.start_date),

      end_date: toLocalDateTime(event.end_date),

      ticket_price: String(event.ticket_price ?? 0),

      minimum_age: String(event.minimum_age ?? ''),

      maximum_age: String(event.maximum_age ?? ''),

      website_url: event.website_url || ''

    });

    clearNewPhotos();

    setAuthMessage('Editing: ' + event.title);

    document.getElementById('event-form')?.scrollIntoView({

      behavior: 'smooth',

      block: 'start'

    });

  }

  function cancelEditEvent() {

    setEditingEventId(null);

    setEventForm(emptyEventForm);

    clearNewPhotos();

    setAuthMessage('Editing cancelled.');

  }

  async function deleteEvent(eventId) {

    if (!supabase) return;

    if (!window.confirm('Are you sure you want to delete this event?')) return;

    setDashboardLoading(true);

    setAuthMessage('');

    const { error } = await supabase

      .from('events')

      .delete()

      .eq('id', eventId)

      .eq('organiser_id', organiser.id);

    if (error) {

      setAuthMessage(error.message);

    } else {

      setAuthMessage('Event deleted successfully.');

      await loadMyEvents();

      await refreshPublicImages();

    }

    setDashboardLoading(false);

  }

  async function handleAuth(event) {

    event.preventDefault();

    if (!supabase) return;

    setAuthLoading(true);

    setAuthMessage('');

    try {

      if (authMode === 'signup') {

        const { data, error } = await supabase.auth.signUp({

          email,

          password

        });

        if (error) throw error;

        if (!data.session || !data.user) {

          setAuthMessage(

            'Your account has been created. Please check your email to confirm your account, then log in.'

          );

          return;

        }

        const { data: profile, error: profileError } = await supabase

          .from('organisers')

          .insert({

            user_id: data.user.id,

            business_name: businessName,

            contact_email: email,

            phone: phone || null,

            website: website || null

          })

          .select()

          .single();

        if (profileError) throw profileError;

        setUser(data.user);

        setOrganiser(profile);

        setAuthMessage('Your organiser account has been created!');

      } else {

        const { data, error } = await supabase.auth.signInWithPassword({

          email,

          password

        });

        if (error) throw error;

        setUser(data.user);

        const { data: profile, error: profileError } = await supabase

          .from('organisers')

          .select('*')

          .eq('user_id', data.user.id)

          .maybeSingle();

        if (profileError) throw profileError;

        setOrganiser(profile);

        setAuthMessage(

          profile

            ? 'Welcome back!'

            : 'Your account is ready. Please complete your business profile.'

        );

      }

    } catch (err) {

      setAuthMessage(err.message || 'Something went wrong.');

    } finally {

      setAuthLoading(false);

    }

  }

  async function saveBusinessProfile(event) {

    event.preventDefault();

    if (!supabase || !user) return;

    setAuthLoading(true);

    setAuthMessage('');

    const { data, error } = await supabase

      .from('organisers')

      .insert({

        user_id: user.id,

        business_name: businessName,

        contact_email: user.email,

        phone: phone || null,

        website: website || null

      })

      .select()

      .single();

    if (error) {

      setAuthMessage(error.message);

    } else {

      setOrganiser(data);

      setAuthMessage('Business profile saved!');

    }

    setAuthLoading(false);

  }

  async function handleLogout() {

    if (!supabase) return;

    await supabase.auth.signOut();

    setUser(null);

    setOrganiser(null);

    setMyEvents([]);

    setEditingEventId(null);

    setAuthMessage('You have been logged out.');

  }

  async function submitEvent(event) {

    event.preventDefault();

    if (!supabase || !organiser) return;

    setAuthLoading(true);

    setAuthMessage('');

    if (!eventForm.start_date) {

      setAuthMessage('Please enter an event start date and time.');

      setAuthLoading(false);

      return;

    }

    if (

      editingEventId &&

      getEventPhotos(editingEventId).length + selectedImageFiles.length > MAX_PHOTOS

    ) {

      setAuthMessage(`You can have a maximum of ${MAX_PHOTOS} photos per event.`);

      setAuthLoading(false);

      return;

    }

    const newEvent = {

      organiser_id: organiser.id,

      category_id: eventForm.category_id,

      title: eventForm.title,

      description: eventForm.description,

      venue_name: eventForm.venue_name || null,

      address: eventForm.address || null,

      town: eventForm.town,

      county: eventForm.county || null,

      postcode: eventForm.postcode || null,

      start_date: new Date(eventForm.start_date).toISOString(),

      end_date: eventForm.end_date

        ? new Date(eventForm.end_date).toISOString()

        : null,

      ticket_price: Number(eventForm.ticket_price || 0),

      minimum_age: eventForm.minimum_age

        ? Number(eventForm.minimum_age)

        : null,

      maximum_age: eventForm.maximum_age

        ? Number(eventForm.maximum_age)

        : null,

      website_url: eventForm.website_url || null

    };

    try {

      let savedEvent;

      if (editingEventId) {

        const { data, error } = await supabase

          .from('events')

          .update(newEvent)

          .eq('id', editingEventId)

          .eq('organiser_id', organiser.id)

          .select()

          .single();

        if (error) throw error;

        savedEvent = data;

      } else {

        const { data, error } = await supabase

          .from('events')

          .insert(newEvent)

          .select()

          .single();

        if (error) throw error;

        savedEvent = data;

      }

      if (selectedImageFiles.length) {

        await uploadEventImages(savedEvent.id);

      }

      setAuthMessage(

        editingEventId

          ? 'Your event has been updated successfully!'

          : 'Your event has been submitted for approval. It will appear publicly once approved.'

      );

      setEditingEventId(null);

      setEventForm(emptyEventForm);

      clearNewPhotos();

      await loadMyEvents();

      await refreshPublicImages();

    } catch (err) {

      setAuthMessage(

        'There was a problem saving your event or photos: ' +

        (err.message || 'Unknown error')

      );

      await loadMyEvents();

    }

    setAuthLoading(false);

  }

  if (selectedEvent) {

    const eventCategory = categories.find(

      item => item.id === selectedEvent.category_id

    );

    const photos = getEventPhotos(selectedEvent.id);

    const cover = getCoverPhoto(selectedEvent.id);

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

            {cover ? (

              <img

                src={cover.image_url}

                alt={selectedEvent.title}

                style={{

                  width: '100%',

                  maxHeight: '400px',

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

          {photos.length > 1 && (

            <div style={{

              display: 'grid',

              gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',

              gap: '10px',

              marginTop: '12px'

            }}>

              {photos.map(photo => (

                <img

                  key={photo.id}

                  src={photo.image_url}

                  alt={selectedEvent.title}

                  style={{

                    width: '100%',

                    height: '100px',

                    objectFit: 'cover',

                    borderRadius: '9px'

                  }}

                />

              ))}

            </div>

          )}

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

            {selectedEvent.website_url && (

              <p>

                <a

                  href={selectedEvent.website_url}

                  target="_blank"

                  rel="noreferrer"

                >

                  Visit event website / booking

                </a>

              </p>

            )}

          </div>

        </section>

      </main>

    );

  }

  return (

    <main className="app">

      <header className="topbar">

        <a className="brand" href="#">

          <span className="brand-icon">💙</span> Family Days Out

        </a>

        <button

          className="category"

          onClick={() => {

            setShowOrganiser(!showOrganiser);

            setAuthMessage('');

          }}

        >

          {user ? 'Organiser area' : 'Organiser login'}

        </button>

      </header>

      {showOrganiser && (

        <section ref={organiserRef} style={panelStyle}>

          {!user ? (

            <>

              <h2>

                {authMode === 'signup'

                  ? 'Create an organiser account'

                  : 'Welcome back'}

              </h2>

              <p>

                {authMode === 'signup'

                  ? 'Register your business to advertise family events and activities.'

                  : 'Log in to manage your events.'}

              </p>

              <form onSubmit={handleAuth}>

                {authMode === 'signup' && (

                  <>

                    <input

                      style={fieldStyle}

                      placeholder="Business name"

                      value={businessName}

                      onChange={e => setBusinessName(e.target.value)}

                      required

                    />

                    <input

                      style={fieldStyle}

                      type="tel"

                      placeholder="Contact phone"

                      value={phone}

                      onChange={e => setPhone(e.target.value)}

                    />

                    <input

                      style={fieldStyle}

                      type="url"

                      placeholder="Business website (optional)"

                      value={website}

                      onChange={e => setWebsite(e.target.value)}

                    />

                  </>

                )}

                <input

                  style={fieldStyle}

                  type="email"

                  placeholder="Email address"

                  value={email}

                  onChange={e => setEmail(e.target.value)}

                  required

                />

                <input

                  style={fieldStyle}

                  type="password"

                  placeholder="Password (at least 6 characters)"

                  value={password}

                  onChange={e => setPassword(e.target.value)}

                  minLength={6}

                  required

                />

                <button

                  className="hero-button"

                  type="submit"

                  disabled={authLoading}

                >

                  {authLoading

                    ? 'Please wait...'

                    : authMode === 'signup'

                      ? 'Create account'

                      : 'Log in'}

                </button>

              </form>

              <p>

                {authMode === 'signup'

                  ? 'Already registered?'

                  : 'Need an account?'}{' '}

                <button

                  className="category"

                  onClick={() => {

                    setAuthMode(

                      authMode === 'signup' ? 'login' : 'signup'

                    );

                    setAuthMessage('');

                  }}

                >

                  {authMode === 'signup' ? 'Log in' : 'Sign up'}

                </button>

              </p>

            </>

          ) : (

            <>

              <h2>Organiser dashboard</h2>

              <p>Signed in as {user.email}</p>

              {!organiser ? (

                <>

                  <h3>Complete your business profile</h3>

                  <form onSubmit={saveBusinessProfile}>

                    <input

                      style={fieldStyle}

                      placeholder="Business name"

                      value={businessName}

                      onChange={e => setBusinessName(e.target.value)}

                      required

                    />

                    <input

                      style={fieldStyle}

                      type="tel"

                      placeholder="Contact phone"

                      value={phone}

                      onChange={e => setPhone(e.target.value)}

                    />

                    <input

                      style={fieldStyle}

                      type="url"

                      placeholder="Business website (optional)"

                      value={website}

                      onChange={e => setWebsite(e.target.value)}

                    />

                    <button

                      className="hero-button"

                      type="submit"

                      disabled={authLoading}

                    >

                      Save business profile

                    </button>

                  </form>

                </>

              ) : (

                <>

                  <h3>{organiser.business_name}</h3>

                  <p>{organiser.contact_email}</p>

                  <h3>Your events</h3>

                  <button

                    className="category"

                    onClick={loadMyEvents}

                    disabled={dashboardLoading}

                  >

                    {dashboardLoading ? 'Loading...' : 'Refresh events'}

                  </button>

                  {dashboardLoading && (

                    <p className="message">Loading your events...</p>

                  )}

                  {!dashboardLoading && myEvents.length === 0 && (

                    <p>You haven't submitted any events yet.</p>

                  )}

                  {myEvents.map(event => (

                    <div

                      key={event.id}

                      style={{

                        border: '1px solid #ddd',

                        borderRadius: '10px',

                        padding: '14px',

                        marginTop: '12px',

                        marginBottom: '12px'

                      }}

                    >

                      <h4>{event.title}</h4>

                      <p>📍 {event.town}</p>

                      <p>📅 {formatDate(event.start_date)}</p>

                      <p>Status: <strong>{event.status}</strong></p>

                      {event.status === 'approved' && (

                        <span style={{ color: 'green' }}>

                          Your event is live on the website.

                        </span>

                      )}

                      <div style={{

                        display: 'grid',

                        gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))',

                        gap: '8px',

                        marginTop: '12px'

                      }}>

                        {getEventPhotos(event.id).map(photo => (

                          <div key={photo.id}>

                            <img

                              src={photo.image_url}

                              alt="Event"

                              style={{

                                width: '100%',

                                height: '85px',

                                objectFit: 'cover',

                                borderRadius: '8px',

                                border: photo.is_cover

                                  ? '3px solid #2563eb'

                                  : '1px solid #ddd'

                              }}

                            />

                            {photo.is_cover && (

                              <small>⭐ Cover photo</small>

                            )}

                            <button

                              type="button"

                              className="category"

                              onClick={() => setCoverPhoto(photo)}

                              disabled={dashboardLoading}

                              style={{

                                fontSize: '12px',

                                padding: '5px',

                                marginTop: '4px'

                              }}

                            >

                              Make cover

                            </button>

                            <button

                              type="button"

                              className="category"

                              onClick={() => deleteEventImage(photo)}

                              disabled={dashboardLoading}

                              style={{

                                fontSize: '12px',

                                padding: '5px',

                                marginTop: '4px'

                              }}

                            >

                              Delete photo

                            </button>

                          </div>

                        ))}

                      </div>

                      {(event.status === 'pending' || event.status === 'draft') && (

                        <>

                          <button

                            className="category"

                            onClick={() => startEditEvent(event)}

                            disabled={dashboardLoading || authLoading}

                            style={{ marginTop: '10px', marginRight: '8px' }}

                          >

                            Edit event

                          </button>

                          <button

                            className="category"

                            onClick={() => deleteEvent(event.id)}

                            disabled={dashboardLoading || authLoading}

                            style={{ marginTop: '10px' }}

                          >

                            Delete event

                          </button>

                        </>

                      )}

                    </div>

                  ))}

                  <div id="event-form" style={{ scrollMarginTop: '20px' }}>

                    <h3>

                      {editingEventId

                        ? 'Edit your event'

                        : 'Submit a new event'}

                    </h3>

                    <form onSubmit={submitEvent}>

                      <input

                        style={fieldStyle}

                        placeholder="Event title"

                        value={eventForm.title}

                        onChange={e => setEventForm({

                          ...eventForm,

                          title: e.target.value

                        })}

                        required

                      />

                      <textarea

                        style={fieldStyle}

                        placeholder="Describe your event"

                        value={eventForm.description}

                        onChange={e => setEventForm({

                          ...eventForm,

                          description: e.target.value

                        })}

                        required

                      />

                      <select

                        style={fieldStyle}

                        value={eventForm.category_id}

                        onChange={e => setEventForm({

                          ...eventForm,

                          category_id: e.target.value

                        })}

                        required

                      >

                        <option value="">Choose a category</option>

                        {categories.map(item => (

                          <option key={item.id} value={item.id}>

                            {item.name}

                          </option>

                        ))}

                      </select>

                      <input

                        style={fieldStyle}

                        placeholder="Venue name"

                        value={eventForm.venue_name}

                        onChange={e => setEventForm({

                          ...eventForm,

                          venue_name: e.target.value

                        })}

                      />

                      <input

                        style={fieldStyle}

                        placeholder="Street address"

                        value={eventForm.address}

                        onChange={e => setEventForm({

                          ...eventForm,

                          address: e.target.value

                        })}

                      />

                      <input

                        style={fieldStyle}

                        placeholder="Town"

                        value={eventForm.town}

                        onChange={e => setEventForm({

                          ...eventForm,

                          town: e.target.value

                        })}

                        required

                      />

                      <input

                        style={fieldStyle}

                        placeholder="County"

                        value={eventForm.county}

                        onChange={e => setEventForm({

                          ...eventForm,

                          county: e.target.value

                        })}

                      />

                      <input

                        style={fieldStyle}

                        placeholder="Postcode"

                        value={eventForm.postcode}

                        onChange={e => setEventForm({

                          ...eventForm,

                          postcode: e.target.value

                        })}

                      />

                      <label>Event start date and time</label>

                      <input

                        style={fieldStyle}

                        type="datetime-local"

                        value={eventForm.start_date}

                        onChange={e => setEventForm({

                          ...eventForm,

                          start_date: e.target.value

                        })}

                        required

                      />

                      <label>Event end date and time (optional)</label>

                      <input

                        style={fieldStyle}

                        type="datetime-local"

                        value={eventForm.end_date}

                        onChange={e => setEventForm({

                          ...eventForm,

                          end_date: e.target.value

                        })}

                      />

                      <input

                        style={fieldStyle}

                        type="number"

                        min="0"

                        step="0.01"

                        placeholder="Ticket price (£)"

                        value={eventForm.ticket_price}

                        onChange={e => setEventForm({

                          ...eventForm,

                          ticket_price: e.target.value

                        })}

                      />

                      <input

                        style={fieldStyle}

                        type="number"

                        min="0"

                        placeholder="Minimum age (optional)"

                        value={eventForm.minimum_age}

                        onChange={e => setEventForm({

                          ...eventForm,

                          minimum_age: e.target.value

                        })}

                      />

                      <input

                        style={fieldStyle}

                        type="number"

                        min="0"

                        placeholder="Maximum age (optional)"

                        value={eventForm.maximum_age}

                        onChange={e => setEventForm({

                          ...eventForm,

                          maximum_age: e.target.value

                        })}

                      />

                      <input

                        style={fieldStyle}

                        type="url"

                        placeholder="Event website or booking link (optional)"

                        value={eventForm.website_url}

                        onChange={e => setEventForm({

                          ...eventForm,

                          website_url: e.target.value

                        })}

                      />

                      <div style={{

                        border: '1px solid #cbd5e1',

                        borderRadius: '12px',

                        padding: '15px',

                        marginBottom: '16px'

                      }}>

                        <h3 style={{ marginTop: 0 }}>

                          📸 Event photo gallery

                        </h3>

                        <p>

                          Upload up to {MAX_PHOTOS} photos per event.

                          JPG, PNG or WebP. Maximum 5MB each.

                        </p>

                        {editingEventId && (

                          <p>

                            Existing photos: {getEventPhotos(editingEventId).length} / {MAX_PHOTOS}

                          </p>

                        )}

                        <input

                          style={fieldStyle}

                          type="file"

                          accept="image/jpeg,image/png,image/webp"

                          multiple

                          onChange={handleImageChange}

                        />

                        {imagePreviews.length > 0 && (

                          <>

                            <h4>New photo previews</h4>

                            <div style={{

                              display: 'grid',

                              gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',

                              gap: '10px'

                            }}>

                              {imagePreviews.map((preview, index) => (

                                <div key={preview}>

                                  <img

                                    src={preview}

                                    alt={`New event photo ${index + 1}`}

                                    style={{

                                      width: '100%',

                                      height: '100px',

                                      objectFit: 'cover',

                                      borderRadius: '8px'

                                    }}

                                  />

                                  <button

                                    type="button"

                                    className="category"

                                    onClick={() => removeNewPhoto(index)}

                                  >

                                    Remove

                                  </button>

                                </div>

                              ))}

                            </div>

                          </>

                        )}

                        {editingEventId && getEventPhotos(editingEventId).length > 0 && (

                          <p>

                            Existing photos can be managed from your events list above.

                          </p>

                        )}

                      </div>

                      <button

                        className="hero-button"

                        type="submit"

                        disabled={authLoading}

                      >

                        {authLoading

                          ? 'Saving...'

                          : editingEventId

                            ? 'Save changes'

                            : 'Submit event for approval'}

                      </button>

                      {editingEventId && (

                        <button

                          className="category"

                          type="button"

                          onClick={cancelEditEvent}

                          disabled={authLoading}

                          style={{ marginTop: '10px', marginLeft: '8px' }}

                        >

                          Cancel editing

                        </button>

                      )}

                    </form>

                  </div>

                </>

              )}

              <button

                className="category"

                onClick={handleLogout}

                style={{ marginTop: '20px' }}

              >

                Log out

              </button>

            </>

          )}

          {authMessage && <p className="message">{authMessage}</p>}

          <button

            className="category"

            onClick={() => setShowOrganiser(false)}

          >

            Close

          </button>

        </section>

      )}

      <section className="hero">

        <div className="hero-content">

          <span className="eyebrow">MAKE MEMORIES TOGETHER</span>

          <h1>Little adventures.<br />Big memories.</h1>

          <p>

            Discover amazing family days out, activities and events near you.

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

          onChange={e => setSearch(e.target.value)}

        />

        <div className="categories">

          <button

            className={category === 'All' ? 'category active' : 'category'}

            onClick={() => setCategory('All')}

          >

            ✨ All

          </button>

          {categories.map(item => (

            <button

              key={item.id}

              className={category === String(item.id) ? 'category active' : 'category'}

              onClick={() => setCategory(String(item.id))}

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

          {visibleEvents.map(event => {

            const eventCategory = categories.find(

              item => item.id === event.category_id

            );

            const eventImage = getCoverPhoto(event.id);

            return (

              <article

                className="event-card"

                key={event.id}

                onClick={() => setSelectedEvent(event)}

                style={{ cursor: 'pointer' }}

              >

                <div className="event-picture">

                  {eventImage ? (

                    <img

                      src={eventImage.image_url}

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

                  <button

                    className="favourite"

                    onClick={e => {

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

                    📍 {event.town}

                    {event.county ? `, ${event.county}` : ''}

                  </p>

                  <p className="event-date">

                    📅 {formatDate(event.start_date)}

                  </p>

                  <div className="event-footer">

                    <strong>{formatPrice(event.ticket_price)}</strong>

                    <span>

                      Ages {event.minimum_age ?? 'All'}–

                      {event.maximum_age ?? 'All'}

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

          Create an organiser account and submit your event for approval.

        </p>

        <button

          className="hero-button"

          onClick={() => {

            setAuthMode('signup');

            setAuthMessage('');

            setShowOrganiser(true);

          }}

        >

          Register your business →

        </button>

      </section>

      <footer>

        <strong>💙 Family Days Out</strong>

        <p>Making family memories across the UK.</p>

        <small>© 2027 Family Days Out</small>

      </footer>

    </main>

  );

}

import React, { useEffect, useMemo, useState, useRef } from 'react';

import EventMap from './EventMap.jsx';

import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;

const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const supabase = url && key ? createClient(url, key) : null;

const MAX_PHOTOS = 8;

const emptyForm = {

  title: '', description: '', category_id: '', venue_name: '',

  address: '', town: '', county: 'Kent', postcode: '',

  start_date: '', end_date: '', ticket_price: '0',

  minimum_age: '', maximum_age: '', website_url: ''

};

const money = value =>

  Number(value) === 0 ? 'Free' : `£${Number(value).toFixed(2)}`;

const dateText = value =>

  value

    ? new Date(value).toLocaleDateString('en-GB', {

        day: 'numeric', month: 'short', year: 'numeric'

      })

    : 'Date to be confirmed';

const localDate = value => {

  if (!value) return '';

  const d = new Date(value);

  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)

    .toISOString().slice(0, 16);

};

function distanceMiles(a, b) {

  const rad = n => n * Math.PI / 180;

  const dLat = rad(b.latitude - a.latitude);

  const dLon = rad(b.longitude - a.longitude);

  const lat1 = rad(a.latitude);

  const lat2 = rad(b.latitude);

  const x =

    Math.sin(dLat / 2) ** 2 +

    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

  return 3958.8 * 2 * Math.asin(Math.sqrt(x));

}

async function coordinatesForPostcode(postcode) {

  if (!postcode?.trim()) return null;

  try {

    const response = await fetch(

      `https://api.postcodes.io/postcodes/${encodeURIComponent(postcode.trim())}`

    );

    const data = await response.json();

    if (response.ok && data.status === 200 && data.result) {

      return {

        latitude: Number(data.result.latitude),

        longitude: Number(data.result.longitude)

      };

    }

  } catch (error) {

    console.warn('Postcode lookup failed:', error);

  }

  return null;

}

function startOfDay(date) {

  const d = new Date(date);

  d.setHours(0, 0, 0, 0);

  return d;

}

function ageMatches(item, group) {

  if (group === 'All') return true;

  const min = item.minimum_age == null ? 0 : Number(item.minimum_age);

  const max = item.maximum_age == null ? 99 : Number(item.maximum_age);

  const ranges = {

    Baby: [0, 1],

    Toddler: [1, 3],

    Preschool: [3, 5],

    Children: [5, 12],

    Teens: [13, 17]

  };

  const range = ranges[group];

  return !range || (min <= range[1] && max >= range[0]);

}

function normaliseWebsite(value) {

  if (!value) return '';

  return /^https?:\/\//i.test(value) ? value : `https://${value}`;

}

export default function App() {

  const [events, setEvents] = useState([]);

  const [places, setPlaces] = useState([]);

  const [images, setImages] = useState([]);

  const [categories, setCategories] = useState([]);

  const [foundingOrganisers, setFoundingOrganisers] = useState([]);

  const [selected, setSelected] = useState(null);

  const [search, setSearch] = useState('');

  const [locationSearch, setLocationSearch] = useState('');

  const [userLocation, setUserLocation] = useState(null);

  const [locationStatus, setLocationStatus] = useState('');

  const [distanceFilter, setDistanceFilter] = useState('Any');

  const [category, setCategory] = useState('All');

  const [dateFilter, setDateFilter] = useState('All');

  const [ageFilter, setAgeFilter] = useState('All');

  const [priceFilter, setPriceFilter] = useState('All');

  const [contentType, setContentType] = useState('All');

  const [placeTypeFilter, setPlaceTypeFilter] = useState('All');

  const [favourites, setFavourites] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [user, setUser] = useState(null);

  const [organiser, setOrganiser] = useState(null);

  const [isAdmin, setIsAdmin] = useState(false);

  const [myEvents, setMyEvents] = useState([]);

  const [adminEvents, setAdminEvents] = useState([]);

  const [payments, setPayments] = useState([]);

  const [paymentDetails, setPaymentDetails] = useState({});

  const [showOrganiser, setShowOrganiser] = useState(false);

  const [showFounders, setShowFounders] = useState(false);

  const [showMap, setShowMap] = useState(false);

  const [authMode, setAuthMode] = useState('signup');

  const [authLoading, setAuthLoading] = useState(false);

  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState('');

  const [email, setEmail] = useState('');

  const [password, setPassword] = useState('');

  const [businessName, setBusinessName] = useState('');

  const [phone, setPhone] = useState('');

  const [website, setWebsite] = useState('');

  const [form, setForm] = useState(emptyForm);

  const [editingId, setEditingId] = useState(null);

  const [files, setFiles] = useState([]);

  const [previews, setPreviews] = useState([]);

  const previewRef = useRef([]);

  const organiserRef = useRef(null);

  const field = {

    display: 'block', width: '100%', padding: 12, marginBottom: 12,

    border: '1px solid #ccc', borderRadius: 8,

    boxSizing: 'border-box', fontSize: 16

  };

  const panel = {

    maxWidth: 850, margin: '25px auto', padding: 22,

    background: '#fff', borderRadius: 14,

    boxShadow: '0 2px 14px rgba(0,0,0,.08)'

  };

  const filterStyle = {

    padding: 12, border: '1px solid #dce5dc',

    borderRadius: 10, background: '#fff',

    width: '100%', fontSize: 15, color: '#405749'

  };

  const btn = {

    padding: '9px 13px', borderRadius: 8,

    border: '1px solid #cbd5e1', background: '#fff',

    cursor: 'pointer', margin: 4

  };

  useEffect(() => {

    previewRef.current = previews;

  }, [previews]);

  useEffect(() => () => {

    previewRef.current.forEach(x => {

      if (x.startsWith('blob:')) URL.revokeObjectURL(x);

    });

  }, []);

  useEffect(() => {

    if (showOrganiser) {

      organiserRef.current?.scrollIntoView({

        behavior: 'smooth', block: 'start'

      });

    }

  }, [showOrganiser]);

  function useMyLocation() {

    if (!navigator.geolocation) {

      setLocationStatus('Location is not supported. Search by town or postcode.');

      return;

    }

    setLocationStatus('Finding your location...');

    navigator.geolocation.getCurrentPosition(

      position => {

        setUserLocation({

          latitude: position.coords.latitude,

          longitude: position.coords.longitude

        });

        setLocationStatus('Location found! Nearby listings are shown first.');

      },

      err => {

        setUserLocation(null);

        setLocationStatus(

          err.code === 1

            ? 'Location permission was denied. You can still search by town or postcode.'

            : 'We could not find your location. Please try again.'

        );

      },

      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 }

    );

  }

  async function refreshImages() {

    if (!supabase) return;

    const { data, error } = await supabase

      .from('event_images')

      .select('*')

      .order('display_order');

    if (!error) setImages(data || []);

  }

  async function loadPublic() {

    if (!supabase) {

      setError('Supabase connection details are not configured.');

      setLoading(false);

      return;

    }

    setError('');

    const [e, p, c, i, f] = await Promise.all([

      supabase.from('events')

        .select('*')

        .eq('status', 'approved')

        .order('start_date'),

      supabase.from('places')

        .select('*')

        .eq('status', 'approved')

        .order('name'),

      supabase.from('categories')

        .select('*')

        .order('name'),

      supabase.from('event_images')

        .select('*')

        .order('display_order'),

      supabase.from('public_founding_organisers')

        .select('id,business_name,founding_organiser_number')

        .order('founding_organiser_number')

        .limit(100)

    ]);

    if (e.error) setError(e.error.message);

    else setEvents(e.data || []);

    if (p.error) {

      console.error('Places directory:', p.error.message);

      setPlaces([]);

    } else {

      setPlaces(p.data || []);

    }

    if (c.error) setError(c.error.message);

    else setCategories(c.data || []);

    if (!i.error) setImages(i.data || []);

    if (!f.error) setFoundingOrganisers(f.data || []);

    setLoading(false);

  }

  async function loadProfile(userId) {

    if (!supabase) return;

    const [o, a] = await Promise.all([

      supabase.from('organisers')

        .select('*')

        .eq('user_id', userId)

        .maybeSingle(),

      supabase.from('admin_users')

        .select('user_id')

        .eq('user_id', userId)

        .maybeSingle()

    ]);

    if (o.error) setMessage(o.error.message);

    else setOrganiser(o.data || null);

    setIsAdmin(!!a.data && !a.error);

  }

  async function removeFoundingNumber() {

    if (!organiser || !supabase) return;

    if (!window.confirm(

      'Remove your Founding Organiser number? Your account and events will remain.'

    )) return;

    setBusy(true);

    const { data, error } = await supabase

      .from('organisers')

      .update({ founding_organiser_number: null })

      .eq('id', organiser.id)

      .select()

      .single();

    if (error) {

      setMessage('Could not remove founding number: ' + error.message);

    } else {

      setOrganiser(data);

      setMessage('Your Founding Organiser number has been removed.');

      await loadPublic();

    }

    setBusy(false);

  }

  async function removeFoundingOrganiser(org) {

    if (!isAdmin || !supabase) return;

    if (!window.confirm(

      `Remove ${org.business_name} from Founding Organisers?`

    )) return;

    setBusy(true);

    const { error } = await supabase.from('organisers')

      .update({ founding_organiser_number: null })

      .eq('id', org.id);

    setMessage(error

      ? 'Could not remove organiser: ' + error.message

      : `${org.business_name} has been removed from Founding Organisers.`

    );

    if (!error) await loadPublic();

    setBusy(false);

  }

  async function loadDashboard(profile = organiser, admin = isAdmin) {

    if (!supabase) return;

    setBusy(true);

    if (profile) {

      const { data, error } = await supabase.from('events')

        .select('*')

        .eq('organiser_id', profile.id)

        .order('created_at', { ascending: false });

      if (error) setMessage(error.message);

      else setMyEvents(data || []);

    } else {

      setMyEvents([]);

    }

    if (admin) {

      const { data, error } = await supabase.from('events')

        .select('*')

        .eq('status', 'pending')

        .order('created_at', { ascending: false });

      if (error) setMessage(error.message);

      else setAdminEvents(data || []);

    } else {

      setAdminEvents([]);

    }

    if (admin || profile) {

      let q = supabase.from('event_payments')

        .select('*')

        .order('created_at', { ascending: false });

      if (!admin && profile) q = q.eq('organiser_id', profile.id);

      const { data, error } = await q;

      if (error) {

        setMessage(error.message);

      } else {

        const rows = data || [];

        setPayments(rows);

        const eventIds = [...new Set(rows.map(x => x.event_id))];

        const organiserIds = [...new Set(rows.map(x => x.organiser_id))];

        const [ev, org] = await Promise.all([

          eventIds.length

            ? supabase.from('events').select('id,title,status').in('id', eventIds)

            : Promise.resolve({ data: [] }),

          admin && organiserIds.length

            ? supabase.from('organisers')

                .select('id,business_name,contact_email')

                .in('id', organiserIds)

            : Promise.resolve({ data: [] })

        ]);

        const detail = {};

        (ev.data || []).forEach(x => {

          detail[x.id] = { ...(detail[x.id] || {}), ...x };

        });

        (org.data || []).forEach(x => {

          detail[x.id] = x;

        });

        setPaymentDetails(detail);

      }

    } else {

      setPayments([]);

      setPaymentDetails({});

    }

    setBusy(false);

  }

  useEffect(() => {

    loadPublic();

  }, []);

  useEffect(() => {

    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {

      const u = data.session?.user || null;

      setUser(u);

      if (u) loadProfile(u.id);

    });

    const { data: listener } = supabase.auth.onAuthStateChange(

      (_event, session) => {

        const u = session?.user || null;

        setUser(u);

        if (u) {

          loadProfile(u.id);

        } else {

          setOrganiser(null);

          setIsAdmin(false);

          setMyEvents([]);

          setAdminEvents([]);

          setPayments([]);

          setPaymentDetails({});

          setEditingId(null);

        }

      }

    );

    return () => listener.subscription.unsubscribe();

  }, []);

  useEffect(() => {

    if (organiser || isAdmin) {

      loadDashboard();

    } else {

      setMyEvents([]);

      setAdminEvents([]);

      setPayments([]);

    }

  }, [organiser, isAdmin]);

  const visible = useMemo(() => {

    const now = new Date();

    const today = startOfDay(now);

    const tomorrow = new Date(today);

    tomorrow.setDate(tomorrow.getDate() + 1);

    const nextWeek = new Date(today);

    nextWeek.setDate(nextWeek.getDate() + 7);

    const saturday = new Date(today);

    saturday.setDate(today.getDate() + ((6 - today.getDay() + 7) % 7));

    const sunday = new Date(saturday);

    sunday.setDate(sunday.getDate() + 1);

    sunday.setHours(23, 59, 59, 999);

    const filtered = events.filter(e => {

      const text = [

        e.title, e.description, e.venue_name, e.address,

        e.town, e.county, e.postcode

      ].filter(Boolean).join(' ').toLowerCase();

      const searchMatch = text.includes(search.trim().toLowerCase());

      const locationText = [

        e.venue_name, e.address, e.town, e.county, e.postcode

      ].filter(Boolean).join(' ').toLowerCase();

      const locationMatch = locationText.includes(

        locationSearch.trim().toLowerCase()

      );

      const categoryMatch =

        category === 'All' || String(e.category_id) === String(category);

      const eventDate = e.start_date ? new Date(e.start_date) : null;

      let dateMatch = true;

      if (dateFilter !== 'All') {

        if (!eventDate || Number.isNaN(eventDate.getTime())) {

          dateMatch = false;

        } else {

          const eventDay = startOfDay(eventDate);

          if (dateFilter === 'Today') {

            dateMatch = eventDay.getTime() === today.getTime();

          }

          if (dateFilter === 'Tomorrow') {

            dateMatch = eventDay.getTime() === tomorrow.getTime();

          }

          if (dateFilter === 'Weekend') {

            dateMatch = eventDate >= saturday && eventDate <= sunday;

          }

          if (dateFilter === 'Next7') {

            dateMatch = eventDate >= today && eventDate < nextWeek;

          }

        }

      }

      const ageMatch = ageMatches(e, ageFilter);

      const price = Number(e.ticket_price || 0);

      let priceMatch = true;

      if (priceFilter === 'Free') priceMatch = price === 0;

      if (priceFilter === 'Under10') priceMatch = price >= 0 && price < 10;

      if (priceFilter === 'Under20') priceMatch = price >= 0 && price < 20;

      const hasCoordinates =

        e.latitude != null && e.longitude != null &&

        Number.isFinite(Number(e.latitude)) &&

        Number.isFinite(Number(e.longitude));

      let distanceMatch = true;

      if (userLocation && distanceFilter !== 'Any') {

        distanceMatch = hasCoordinates && distanceMiles(

          userLocation,

          { latitude: Number(e.latitude), longitude: Number(e.longitude) }

        ) <= Number(distanceFilter);

      }

      return searchMatch && locationMatch && categoryMatch &&

        dateMatch && ageMatch && priceMatch && distanceMatch;

    });

    if (!userLocation) return filtered;

    return filtered.sort((a, b) => {

      const getDistance = event => {

        if (event.latitude == null || event.longitude == null) return Infinity;

        return distanceMiles(userLocation, {

          latitude: Number(event.latitude),

          longitude: Number(event.longitude)

        });

      };

      return getDistance(a) - getDistance(b);

    });

  }, [

    events, search, locationSearch, category, dateFilter,

    ageFilter, priceFilter, userLocation, distanceFilter

  ]);

  // Permanent places have their own filters. Event date filters do not apply.

  const visiblePlaces = useMemo(() => {

    const filtered = places.filter(place => {

      const text = [

        place.name, place.description, place.place_type,

        place.category, place.venue_name, place.address,

        place.town, place.county, place.postcode

      ].filter(Boolean).join(' ').toLowerCase();

      const searchMatch = text.includes(search.trim().toLowerCase());

      const locationText = [

        place.address, place.town, place.county, place.postcode

      ].filter(Boolean).join(' ').toLowerCase();

      const locationMatch = locationText.includes(

        locationSearch.trim().toLowerCase()

      );

      const typeMatch =

        placeTypeFilter === 'All' ||

        String(place.place_type || '').toLowerCase() ===

          placeTypeFilter.toLowerCase() ||

        String(place.category || '').toLowerCase() ===

          placeTypeFilter.toLowerCase();

      const ageMatch = ageMatches(place, ageFilter);

      const hasCoordinates =

        place.latitude != null && place.longitude != null &&

        Number.isFinite(Number(place.latitude)) &&

        Number.isFinite(Number(place.longitude));

      let distanceMatch = true;

      if (userLocation && distanceFilter !== 'Any') {

        distanceMatch = hasCoordinates && distanceMiles(

          userLocation,

          { latitude: Number(place.latitude), longitude: Number(place.longitude) }

        ) <= Number(distanceFilter);

      }

      return searchMatch && locationMatch && typeMatch &&

        ageMatch && distanceMatch;

    });

    if (!userLocation) return filtered;

    return filtered.sort((a, b) => {

      const getDistance = place => {

        if (place.latitude == null || place.longitude == null) return Infinity;

        return distanceMiles(userLocation, {

          latitude: Number(place.latitude),

          longitude: Number(place.longitude)

        });

      };

      return getDistance(a) - getDistance(b);

    });

  }, [places, search, locationSearch, placeTypeFilter, ageFilter, userLocation, distanceFilter]);

  const placeTypes = useMemo(() => {

    const values = new Set();

    places.forEach(place => {

      if (place.place_type) values.add(place.place_type);

      else if (place.category) values.add(place.category);

    });

    return [...values].sort((a, b) => a.localeCompare(b));

  }, [places]);

  const photosFor = id => images

    .filter(x => x.event_id === id)

    .sort((a, b) =>

      a.is_cover && !b.is_cover ? -1 :

      !a.is_cover && b.is_cover ? 1 :

      (a.display_order || 0) - (b.display_order || 0)

    );

  const coverFor = id =>

    photosFor(id).find(x => x.is_cover) || photosFor(id)[0];

  const paymentFor = id => payments.find(p => p.event_id === id);

  function resetFilters() {

    setSearch('');

    setLocationSearch('');

    setCategory('All');

    setDateFilter('All');

    setAgeFilter('All');

    setPriceFilter('All');

    setDistanceFilter('Any');

    setPlaceTypeFilter('All');

    setContentType('All');

  }

  function clearPhotos() {

    previews.forEach(x => {

      if (x.startsWith('blob:')) URL.revokeObjectURL(x);

    });

    setFiles([]);

    setPreviews([]);

  }

  function onFiles(e) {

    const chosen = Array.from(e.target.files || []);

    if (!chosen.length) return;

    const existing = editingId ? photosFor(editingId).length : 0;

    if (existing + files.length + chosen.length > MAX_PHOTOS) {

      setMessage(`Maximum ${MAX_PHOTOS} photos per event.`);

      e.target.value = '';

      return;

    }

    for (const f of chosen) {

      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {

        setMessage('Please use JPG, PNG or WebP images.');

        e.target.value = '';

        return;

      }

      if (f.size > 5 * 1024 * 1024) {

        setMessage('Each image must be smaller than 5MB.');

        e.target.value = '';

        return;

      }

    }

    setFiles(old => [...old, ...chosen]);

    setPreviews(old => [...old, ...chosen.map(URL.createObjectURL)]);

    setMessage('');

    e.target.value = '';

  }

  function removePreview(index) {

    const p = previews[index];

    if (p?.startsWith('blob:')) URL.revokeObjectURL(p);

    setFiles(old => old.filter((_, i) => i !== index));

    setPreviews(old => old.filter((_, i) => i !== index));

  }

  async function uploadPhotos(eventId) {

    if (!files.length) return;

    if (!organiser) throw new Error('Organiser account not available.');

    const old = photosFor(eventId);

    const rows = [];

    for (let i = 0; i < files.length; i++) {

      const f = files[i];

      const safe = f.name.replace(/[^a-zA-Z0-9.-]/g, '-');

      const path = `${organiser.id}/${eventId}/${Date.now()}-${i}-${safe}`;

      const { error } = await supabase.storage

        .from('event-images')

        .upload(path, f, { cacheControl: '3600', upsert: false });

      if (error) throw error;

      const { data } = supabase.storage

        .from('event-images')

        .getPublicUrl(path);

      rows.push({

        event_id: eventId,

        image_url: data.publicUrl,

        display_order: old.length + i,

        is_cover: old.length === 0 && i === 0

      });

    }

    const { error } = await supabase.from('event_images').insert(rows);

    if (error) throw error;

    await refreshImages();

  }

  async function removePhoto(photo) {

    if (!window.confirm('Delete this photo?')) return;

    setBusy(true);

    try {

      const marker = '/storage/v1/object/public/event-images/';

      if (photo.image_url.includes(marker)) {

        const path = decodeURIComponent(photo.image_url.split(marker)[1]);

        const { error } = await supabase.storage

          .from('event-images').remove([path]);

        if (error) throw error;

      }

      const { error } = await supabase.from('event_images')

        .delete()

        .eq('id', photo.id)

        .eq('event_id', photo.event_id);

      if (error) throw error;

      await refreshImages();

      setMessage('Photo deleted.');

    } catch (e) {

      setMessage('Could not delete photo: ' + e.message);

    }

    setBusy(false);

  }

  async function makeCover(photo) {

    setBusy(true);

    const a = await supabase.from('event_images')

      .update({ is_cover: false })

      .eq('event_id', photo.event_id);

    if (a.error) {

      setMessage(a.error.message);

    } else {

      const b = await supabase.from('event_images')

        .update({ is_cover: true })

        .eq('id', photo.id)

        .eq('event_id', photo.event_id);

      if (b.error) setMessage(b.error.message);

      else {

        setMessage('Cover photo updated.');

        await refreshImages();

      }

    }

    setBusy(false);

  }

  function editEvent(e) {

    setEditingId(e.id);

    setForm({

      title: e.title || '',

      description: e.description || '',

      category_id: e.category_id || '',

      venue_name: e.venue_name || '',

      address: e.address || '',

      town: e.town || '',

      county: e.county || '',

      postcode: e.postcode || '',

      start_date: localDate(e.start_date),

      end_date: localDate(e.end_date),

      ticket_price: String(e.ticket_price ?? 0),

      minimum_age: String(e.minimum_age ?? ''),

      maximum_age: String(e.maximum_age ?? ''),

      website_url: e.website_url || ''

    });

    clearPhotos();

    setMessage('Editing: ' + e.title);

    document.getElementById('event-form')

      ?.scrollIntoView({ behavior: 'smooth' });

  }

  async function deleteEvent(id) {

    if (!window.confirm('Are you sure you want to delete this event?')) return;

    setBusy(true);

    const { error } = await supabase.from('events')

      .delete()

      .eq('id', id)

      .eq('organiser_id', organiser.id);

    if (error) setMessage(error.message);

    else {

      setMessage('Event deleted.');

      await loadDashboard();

      await refreshImages();

      await loadPublic();

    }

    setBusy(false);

  }

  async function authSubmit(e) {

    e.preventDefault();

    setAuthLoading(true);

    setMessage('');

    try {

      if (authMode === 'signup') {

        const { data, error } = await supabase.auth.signUp({ email, password });

        if (error) throw error;

        if (!data.session || !data.user) {

          setMessage('Account created. Check your email to confirm, then log in.');

          return;

        }

        const { data: profile, error: pe } = await supabase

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

        if (pe) throw pe;

        setUser(data.user);

        setOrganiser(profile);

        setMessage('Organiser account created!');

      } else {

        const { data, error } = await supabase.auth.signInWithPassword({

          email, password

        });

        if (error) throw error;

        setUser(data.user);

        await loadProfile(data.user.id);

        setMessage('Welcome back!');

      }

    } catch (e) {

      setMessage(e.message || 'Something went wrong.');

    } finally {

      setAuthLoading(false);

    }

  }

  async function saveProfile(e) {

    e.preventDefault();

    setAuthLoading(true);

    const { data, error } = await supabase.from('organisers')

      .insert({

        user_id: user.id,

        business_name: businessName,

        contact_email: user.email,

        phone: phone || null,

        website: website || null

      })

      .select()

      .single();

    if (error) setMessage(error.message);

    else {

      setOrganiser(data);

      setMessage('Business profile saved!');

    }

    setAuthLoading(false);

  }

  async function logout() {

    await supabase.auth.signOut();

    setUser(null);

    setOrganiser(null);

    setIsAdmin(false);

    setMyEvents([]);

    setAdminEvents([]);

    setPayments([]);

    setPaymentDetails({});

    setEditingId(null);

    setMessage('You have been logged out.');

  }

  async function submitEvent(e) {

    e.preventDefault();

    if (!organiser) return;

    if (!form.start_date) {

      setMessage('Please enter an event start date and time.');

      return;

    }

    if (editingId && photosFor(editingId).length + files.length > MAX_PHOTOS) {

      setMessage(`Maximum ${MAX_PHOTOS} photos per event.`);

      return;

    }

    setAuthLoading(true);

    setMessage('');

    try {

      const coords = await coordinatesForPostcode(form.postcode);

      const existingEvent = editingId

        ? events.find(x => x.id === editingId) ||

          myEvents.find(x => x.id === editingId)

        : null;

      const payload = {

        organiser_id: organiser.id,

        category_id: form.category_id,

        title: form.title,

        description: form.description,

        venue_name: form.venue_name || null,

        address: form.address || null,

        town: form.town,

        county: form.county || null,

        postcode: form.postcode || null,

        latitude: coords?.latitude ?? existingEvent?.latitude ?? null,

        longitude: coords?.longitude ?? existingEvent?.longitude ?? null,

        start_date: new Date(form.start_date).toISOString(),

        end_date: form.end_date ? new Date(form.end_date).toISOString() : null,

        ticket_price: Number(form.ticket_price || 0),

        minimum_age: form.minimum_age ? Number(form.minimum_age) : null,

        maximum_age: form.maximum_age ? Number(form.maximum_age) : null,

        website_url: form.website_url || null

      };

      let saved;

      if (editingId) {

        const { data, error } = await supabase.from('events')

          .update(payload)

          .eq('id', editingId)

          .eq('organiser_id', organiser.id)

          .select()

          .single();

        if (error) throw error;

        saved = data;

      } else {

        const { data, error } = await supabase.from('events')

          .insert(payload)

          .select()

          .single();

        if (error) throw error;

        saved = data;

      }

      await uploadPhotos(saved.id);

      setMessage(

        editingId

          ? 'Your event has been updated.'

          : 'Your event has been submitted for approval. Your standard listing is FREE!'

      );

      setEditingId(null);

      setForm(emptyForm);

      clearPhotos();

      await loadDashboard();

      await refreshImages();

      await loadPublic();

    } catch (err) {

      setMessage('There was a problem saving your event: ' + (err.message || 'Unknown error'));

      await loadDashboard();

    } finally {

      setAuthLoading(false);

    }

  }

  async function approveFreeEvent(eventId) {

    if (!isAdmin) return;

    setBusy(true);

    const { error } = await supabase.from('events')

      .update({ status: 'approved' })

      .eq('id', eventId);

    setMessage(error ? error.message : 'Event approved and published.');

    if (!error) {

      await loadDashboard();

      await loadPublic();

    }

    setBusy(false);

  }

  async function rejectEvent(eventId) {

    if (!isAdmin) return;

    if (!window.confirm('Are you sure you want to reject this event?')) return;

    setBusy(true);

    const { error } = await supabase.from('events')

      .update({ status: 'rejected' })

      .eq('id', eventId);

    setMessage(error ? error.message : 'Event rejected.');

    if (!error) await loadDashboard();

    setBusy(false);

  }

  async function markPaid(payment) {

    if (!isAdmin) return;

    setBusy(true);

    const { error } = await supabase.from('event_payments')

      .update({ status: 'paid', paid_at: new Date().toISOString() })

      .eq('id', payment.id);

    setMessage(error ? error.message : 'Payment marked as received.');

    if (!error) await loadDashboard();

    setBusy(false);

  }

  async function approveEvent(payment) {

    if (!isAdmin || payment.status !== 'paid') return;

    setBusy(true);

    const { error } = await supabase.from('events')

      .update({ status: 'approved' })

      .eq('id', payment.event_id);

    setMessage(error ? error.message : 'Event approved and published.');

    if (!error) {

      await loadDashboard();

      await loadPublic();

    }

    setBusy(false);

  }

  function openPlace(place) {

    setSelected({ ...place, _kind: 'place' });

  }

  function openEvent(event) {

    setSelected({ ...event, _kind: 'event' });

  }

  const input = (name, placeholder, type = 'text', required = false) => (

    <input

      style={field}

      type={type}

      placeholder={placeholder}

      value={form[name]}

      required={required}

      onChange={e => setForm({ ...form, [name]: e.target.value })}

    />

  );

  // DETAIL PAGE

  if (selected) {

    const isPlace = selected._kind === 'place';

    const cat = categories.find(x => x.id === selected.category_id);

    const photos = isPlace ? [] : photosFor(selected.id);

    const cover = isPlace

      ? selected.image_url

        ? { image_url: selected.image_url }

        : null

      : coverFor(selected.id);

    const hasCoordinates =

      selected.latitude != null && selected.longitude != null;

    const placeWebsite = selected.website_url || selected.source_url;

    return (

      <main className="app">

        <section className="discover">

          <button className="category" onClick={() => setSelected(null)}>

            ← Back to directory

          </button>

          {cover ? (

            <img

              src={cover.image_url}

              alt={selected.name || selected.title}

              style={{

                width: '100%', maxHeight: 420,

                objectFit: 'cover', borderRadius: 12

              }}

            />

          ) : (

            <div className="event-picture">

              <span>{isPlace ? '📍' : cat?.icon || '🎉'}</span>

            </div>

          )}

          {!isPlace && photos.length > 1 && (

            <div style={{

              display: 'grid',

              gridTemplateColumns: 'repeat(auto-fit,minmax(100px,1fr))',

              gap: 10

            }}>

              {photos.map(p => (

                <img

                  key={p.id}

                  src={p.image_url}

                  alt={selected.title}

                  style={{

                    width: '100%', height: 100,

                    objectFit: 'cover', borderRadius: 9

                  }}

                />

              ))}

            </div>

          )}

          <div className="event-details">

            <span className="event-category">

              {isPlace

                ? selected.place_type || selected.category || 'Family place'

                : cat?.name || 'Family activity'}

            </span>

            <h1>{isPlace ? selected.name : selected.title}</h1>

            <p>{selected.description}</p>

            <p>

              📍 {[

                selected.address,

                selected.town,

                selected.county

              ].filter(Boolean).join(', ')}

            </p>

            {userLocation && hasCoordinates && (

              <p style={{ color: '#315e46', fontWeight: 'bold' }}>

                📍 {distanceMiles(userLocation, {

                  latitude: Number(selected.latitude),

                  longitude: Number(selected.longitude)

                }).toFixed(1)} miles away

              </p>

            )}

            {isPlace ? (

              <>

                {selected.opening_hours && (

                  <p><strong>Opening hours:</strong> {selected.opening_hours}</p>

                )}

                {selected.price_info && (

                  <p><strong>Prices:</strong> {selected.price_info}</p>

                )}

                {selected.minimum_age != null || selected.maximum_age != null ? (

                  <p>

                    <strong>Age guidance:</strong>{' '}

                    {selected.minimum_age ?? 'All'}–{selected.maximum_age ?? 'All'}

                  </p>

                ) : (

                  <p><strong>Age guidance:</strong> Check with the venue.</p>

                )}

                {selected.accessibility_info && (

                  <p>

                    <strong>Accessibility:</strong> {selected.accessibility_info}

                  </p>

                )}

                {selected.phone && (

                  <p>

                    <strong>Telephone:</strong>{' '}

                    <a href={`tel:${selected.phone}`}>{selected.phone}</a>

                  </p>

                )}

                {placeWebsite && (

                  <p>

                    <a href={normaliseWebsite(placeWebsite)} target="_blank" rel="noreferrer">

                      Visit official website

                    </a>

                  </p>

                )}

                <p style={{ color: '#66756a', fontSize: 13 }}>

                  Permanent place listing. Check the venue's own website for

                  current opening times, prices and booking information.

                </p>

              </>

            ) : (

              <>

                <p>📅 {dateText(selected.start_date)}</p>

                <h2>{money(selected.ticket_price)}</h2>

                <p>

                  Ages {selected.minimum_age ?? 'All'}–{selected.maximum_age ?? 'All'}

                </p>

                {selected.website_url && (

                  <p>

                    <a href={normaliseWebsite(selected.website_url)} target="_blank" rel="noreferrer">

                      Visit event website / booking

                    </a>

                  </p>

                )}

              </>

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

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>

          <button

            className="category"

            onClick={() => {

              setShowFounders(!showFounders);

              setShowOrganiser(false);

              setMessage('');

            }}

          >

            🏆 Founders

          </button>

          <button

            className="category"

            onClick={() => {

              setShowOrganiser(!showOrganiser);

              setShowFounders(false);

              setMessage('');

            }}

          >

            {user ? 'Organiser area' : 'Organiser login'}

          </button>

        </div>

      </header>

      {/* ORGANISER AREA */}

      {showOrganiser && (

        <section ref={organiserRef} style={panel}>

          {!user ? (

            <>

              <h2>

                {authMode === 'signup'

                  ? 'Create an organiser account'

                  : 'Welcome back'}

              </h2>

              <p>

                Register your business to advertise family events and activities.

                Standard event listings are free.

              </p>

              <form onSubmit={authSubmit}>

                {authMode === 'signup' && (

                  <>

                    <input

                      style={field}

                      placeholder="Business name"

                      value={businessName}

                      onChange={e => setBusinessName(e.target.value)}

                      required

                    />

                    <input

                      style={field}

                      type="tel"

                      placeholder="Contact phone"

                      value={phone}

                      onChange={e => setPhone(e.target.value)}

                    />

                    <input

                      style={field}

                      type="url"

                      placeholder="Business website (optional)"

                      value={website}

                      onChange={e => setWebsite(e.target.value)}

                    />

                  </>

                )}

                <input

                  style={field}

                  type="email"

                  placeholder="Email address"

                  value={email}

                  onChange={e => setEmail(e.target.value)}

                  required

                />

                <input

                  style={field}

                  type="password"

                  placeholder="Password (at least 6 characters)"

                  value={password}

                  onChange={e => setPassword(e.target.value)}

                  minLength={6}

                  required

                />

                <button className="hero-button" disabled={authLoading}>

                  {authLoading

                    ? 'Please wait...'

                    : authMode === 'signup'

                      ? 'Create account'

                      : 'Log in'}

                </button>

              </form>

              <p>

                {authMode === 'signup' ? 'Already registered?' : 'Need an account?'}

                <button

                  style={btn}

                  onClick={() => {

                    setAuthMode(authMode === 'signup' ? 'login' : 'signup');

                    setMessage('');

                  }}

                >

                  {authMode === 'signup' ? 'Log in' : 'Sign up'}

                </button>

              </p>

            </>

          ) : (

            <>

              <h2>

                {isAdmin ? 'Administrator / organiser dashboard' : 'Organiser dashboard'}

              </h2>

              <p>Signed in as {user.email}</p>

              {isAdmin && (

                <section style={{

                  border: '2px solid #2563eb',

                  borderRadius: 12, padding: 16, margin: '16px 0'

                }}>

                  <h2>Administrator event approval</h2>

                  <p>

                    Standard event listings are free. Review submissions and

                    approve them before they appear publicly.

                  </p>

                  <button style={btn} onClick={() => loadDashboard()} disabled={busy}>

                    Refresh events

                  </button>

                  {adminEvents.length === 0 ? (

                    <p>There are no events waiting for approval.</p>

                  ) : adminEvents.map(ev => (

                    <div key={ev.id} style={{

                      border: '1px solid #ddd', borderRadius: 10,

                      padding: 12, marginTop: 12

                    }}>

                      <h3>{ev.title}</h3>

                      <p>📍 {ev.town}{ev.county ? `, ${ev.county}` : ''}</p>

                      <p>📅 {dateText(ev.start_date)}</p>

                      <p>Status: <strong>{ev.status}</strong></p>

                      <p><strong>Listing fee:</strong> FREE</p>

                      <button style={btn} disabled={busy} onClick={() => approveFreeEvent(ev.id)}>

                        Approve event

                      </button>

                      <button style={btn} disabled={busy} onClick={() => rejectEvent(ev.id)}>

                        Reject event

                      </button>

                    </div>

                  ))}

                </section>

              )}

              {isAdmin && (

                <section style={{

                  border: '1px solid #cbd5e1',

                  borderRadius: 12, padding: 16, margin: '16px 0'

                }}>

                  <h2>Older payment records / future promotions</h2>

                  <p>

                    Standard listings are free. This section retains older

                    payment records. It does not create a new paid advertising

                    checkout.

                  </p>

                  <button style={btn} onClick={() => loadDashboard()} disabled={busy}>

                    Refresh payment records

                  </button>

                  {payments.length === 0 ? (

                    <p>No older payment records found.</p>

                  ) : payments.map(p => {

                    const ev = paymentDetails[p.event_id] || {};

                    const org = paymentDetails[p.organiser_id] || {};

                    return (

                      <div key={p.id} style={{

                        border: '1px solid #ddd', borderRadius: 10,

                        padding: 12, marginTop: 12

                      }}>

                        <h3>{ev.title || 'Event'}</h3>

                        <p><strong>Business:</strong> {org.business_name || 'Business'}</p>

                        <p><strong>Contact:</strong> {org.contact_email || '—'}</p>

                        <p>

                          <strong>Payment:</strong>{' '}

                          £{(p.amount_pence / 100).toFixed(2)} · {String(p.status).toUpperCase()}

                        </p>

                        <p><strong>Reference:</strong> {p.payment_reference}</p>

                        <p><strong>Event status:</strong> {ev.status || 'Unknown'}</p>

                        {p.status === 'pending' && (

                          <button style={btn} disabled={busy} onClick={() => markPaid(p)}>

                            Mark as paid

                          </button>

                        )}

                        {p.status === 'paid' && ev.status !== 'approved' && (

                          <button style={btn} disabled={busy} onClick={() => approveEvent(p)}>

                            Approve event

                          </button>

                        )}

                        {p.status === 'paid' && ev.status === 'approved' && (

                          <strong style={{ color: 'green' }}>Paid and published ✓</strong>

                        )}

                      </div>

                    );

                  })}

                </section>

              )}

              {!organiser ? (

                <>

                  <h3>Complete your business profile</h3>

                  <form onSubmit={saveProfile}>

                    <input

                      style={field}

                      placeholder="Business name"

                      value={businessName}

                      onChange={e => setBusinessName(e.target.value)}

                      required

                    />

                    <input

                      style={field}

                      type="tel"

                      placeholder="Contact phone"

                      value={phone}

                      onChange={e => setPhone(e.target.value)}

                    />

                    <input

                      style={field}

                      type="url"

                      placeholder="Business website (optional)"

                      value={website}

                      onChange={e => setWebsite(e.target.value)}

                    />

                    <button className="hero-button" disabled={authLoading}>

                      Save business profile

                    </button>

                  </form>

                </>

              ) : (

                <>

                  <h3>{organiser.business_name}</h3>

                  <p>{organiser.contact_email}</p>

                  {organiser.founding_organiser_number != null ? (

                    <>

                      <p style={{

                        display: 'inline-block', background: '#eff6ff',

                        color: '#1d4ed8', padding: '8px 12px',

                        borderRadius: 8, fontWeight: 'bold'

                      }}>

                        🏆 Founding Organiser #{organiser.founding_organiser_number}

                      </p>

                      <div>

                        <button

                          type="button"

                          style={{ ...btn, background: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b' }}

                          disabled={busy}

                          onClick={removeFoundingNumber}

                        >

                          Remove Founding Organiser

                        </button>

                      </div>

                    </>

                  ) : (

                    <p>You are not currently listed as a Founding Organiser.</p>

                  )}

                  <p style={{

                    background: '#f0fdf4', padding: 12,

                    borderRadius: 8, marginTop: 12

                  }}>

                    🎉 Standard event listings are FREE. Submit events for

                    approval at no cost. Paid advertising packages can be added

                    separately when the advertising checkout is implemented.

                  </p>

                  <h3>Your events</h3>

                  <button style={btn} onClick={() => loadDashboard()} disabled={busy}>

                    {busy ? 'Loading...' : 'Refresh events'}

                  </button>

                  {myEvents.length === 0 ? (

                    <p>You haven't submitted any events yet.</p>

                  ) : myEvents.map(ev => (

                    <div key={ev.id} style={{

                      border: '1px solid #ddd', borderRadius: 10,

                      padding: 14, marginTop: 12

                    }}>

                      <h4>{ev.title}</h4>

                      <p>📍 {ev.town}</p>

                      <p>📅 {dateText(ev.start_date)}</p>

                      <p>Status: <strong>{ev.status}</strong></p>

                      {ev.status === 'approved' && (

                        <span style={{ color: 'green' }}>Your event is live on the website.</span>

                      )}

                      {ev.status === 'pending' && (

                        <p>Your free event is waiting for administrator approval.</p>

                      )}

                      {ev.status === 'rejected' && (

                        <p>Your event was not approved. Please contact us if you need help.</p>

                      )}

                      <div style={{

                        background: '#f8fafc', padding: 10,

                        borderRadius: 8, marginTop: 10

                      }}>

                        <strong>Event listing fee: FREE</strong>

                        <p>No payment is required for a standard event listing.</p>

                        {paymentFor(ev.id) && (

                          <p>Older payment record: {paymentFor(ev.id).status.toUpperCase()}</p>

                        )}

                      </div>

                      <div style={{

                        display: 'grid',

                        gridTemplateColumns: 'repeat(auto-fill,minmax(90px,1fr))',

                        gap: 8, marginTop: 12

                      }}>

                        {photosFor(ev.id).map(photo => (

                          <div key={photo.id}>

                            <img

                              src={photo.image_url}

                              alt="Event"

                              style={{

                                width: '100%', height: 85,

                                objectFit: 'cover', borderRadius: 8,

                                border: photo.is_cover ? '3px solid #2563eb' : '1px solid #ddd'

                              }}

                            />

                            {photo.is_cover && <small>⭐ Cover photo</small>}

                            <button style={btn} onClick={() => makeCover(photo)} disabled={busy}>

                              Make cover

                            </button>

                            <button style={btn} onClick={() => removePhoto(photo)} disabled={busy}>

                              Delete photo

                            </button>

                          </div>

                        ))}

                      </div>

                      {['pending', 'draft', 'rejected'].includes(ev.status) && (

                        <>

                          <button style={btn} onClick={() => editEvent(ev)} disabled={busy || authLoading}>

                            Edit event

                          </button>

                          <button style={btn} onClick={() => deleteEvent(ev.id)} disabled={busy || authLoading}>

                            Delete event

                          </button>

                        </>

                      )}

                    </div>

                  ))}

                  <div id="event-form" style={{ scrollMarginTop: 20 }}>

                    <h3>{editingId ? 'Edit your event' : 'Submit a new event'}</h3>

                    <form onSubmit={submitEvent}>

                      {input('title', 'Event title', 'text', true)}

                      <textarea

                        style={field}

                        placeholder="Describe your event"

                        value={form.description}

                        onChange={e => setForm({ ...form, description: e.target.value })}

                        required

                      />

                      <select

                        style={field}

                        value={form.category_id}

                        onChange={e => setForm({ ...form, category_id: e.target.value })}

                        required

                      >

                        <option value="">Choose a category</option>

                        {categories.map(c => (

                          <option key={c.id} value={c.id}>{c.name}</option>

                        ))}

                      </select>

                      {input('venue_name', 'Venue name')}

                      {input('address', 'Street address')}

                      {input('town', 'Town', 'text', true)}

                      {input('county', 'County')}

                      {input('postcode', 'Postcode')}

                      <p style={{ color: '#315e46', fontSize: 13 }}>

                        📍 We'll use the postcode to locate your event for nearby searches.

                      </p>

                      <label>Event start date and time</label>

                      {input('start_date', '', 'datetime-local', true)}

                      <label>Event end date and time (optional)</label>

                      {input('end_date', '', 'datetime-local')}

                      {input('ticket_price', 'Ticket price (£)', 'number')}

                      {input('minimum_age', 'Minimum age (optional)', 'number')}

                      {input('maximum_age', 'Maximum age (optional)', 'number')}

                      {input('website_url', 'Event website or booking link (optional)', 'url')}

                      <div style={{

                        border: '1px solid #cbd5e1',

                        borderRadius: 12, padding: 15, marginBottom: 16

                      }}>

                        <h3>📸 Event photo gallery</h3>

                        <p>

                          Upload up to {MAX_PHOTOS} JPG, PNG or WebP photos.

                          Maximum 5MB each.

                        </p>

                        {editingId && (

                          <p>Existing photos: {photosFor(editingId).length} / {MAX_PHOTOS}</p>

                        )}

                        <input

                          style={field}

                          type="file"

                          accept="image/jpeg,image/png,image/webp"

                          multiple

                          onChange={onFiles}

                        />

                        {previews.length > 0 && (

                          <>

                            <h4>New photo previews</h4>

                            <div style={{

                              display: 'grid',

                              gridTemplateColumns: 'repeat(auto-fill,minmax(110px,1fr))',

                              gap: 10

                            }}>

                              {previews.map((src, i) => (

                                <div key={src}>

                                  <img

                                    src={src}

                                    alt={`New event photo ${i + 1}`}

                                    style={{

                                      width: '100%', height: 100,

                                      objectFit: 'cover', borderRadius: 8

                                    }}

                                  />

                                  <button type="button" style={btn} onClick={() => removePreview(i)}>

                                    Remove

                                  </button>

                                </div>

                              ))}

                            </div>

                          </>

                        )}

                      </div>

                      <button className="hero-button" type="submit" disabled={authLoading}>

                        {authLoading

                          ? 'Saving...'

                          : editingId

                            ? 'Save changes'

                            : 'Submit event for approval – FREE'}

                      </button>

                      {editingId && (

                        <button

                          type="button"

                          style={btn}

                          onClick={() => {

                            setEditingId(null);

                            setForm(emptyForm);

                            clearPhotos();

                            setMessage('Editing cancelled.');

                          }}

                        >

                          Cancel editing

                        </button>

                      )}

                    </form>

                  </div>

                </>

              )}

              <button className="category" onClick={logout} style={{ marginTop: 20 }}>

                Log out

              </button>

            </>

          )}

          {message && <p className="message">{message}</p>}

          <button className="category" onClick={() => setShowOrganiser(false)}>

            Close

          </button>

        </section>

      )}

      {/* FOUNDING ORGANISERS */}

      {showFounders && (

        <section style={panel}>

          <button style={btn} onClick={() => setShowFounders(false)}>

            ← Back to home

          </button>

          <div style={{ textAlign: 'center', padding: 20 }}>

            <h1>🏆 Founding Organisers</h1>

            <h3>Celebrating our first 100 supporters</h3>

            <p>The businesses helping Family Days Out grow from the very beginning.</p>

          </div>

          <div style={{

            display: 'grid',

            gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))',

            gap: 12

          }}>

            {foundingOrganisers.map(org => (

              <div key={org.id} style={{

                background: '#eff6ff', borderRadius: 12,

                padding: 18, textAlign: 'center',

                border: '1px solid #bfdbfe'

              }}>

                <div style={{

                  display: 'flex', justifyContent: 'space-between',

                  alignItems: 'center'

                }}>

                  <span style={{ fontSize: 28 }}>🏆</span>

                  {isAdmin && (

                    <button

                      type="button"

                      title="Remove this Founding Organiser"

                      aria-label={`Remove ${org.business_name} from Founding Organisers`}

                      onClick={() => removeFoundingOrganiser(org)}

                      disabled={busy}

                      style={{

                        background: '#fee2e2', color: '#991b1b',

                        border: 'none', borderRadius: '50%',

                        width: 30, height: 30, fontSize: 18,

                        fontWeight: 'bold', cursor: 'pointer'

                      }}

                    >

                      ×

                    </button>

                  )}

                </div>

                <strong>#{org.founding_organiser_number}</strong>

                <p>{org.business_name}</p>

                <small>Founding Organiser</small>

              </div>

            ))}

          </div>

          {foundingOrganisers.length === 0 && (

            <p style={{ textAlign: 'center' }}>Our founding organisers will appear here soon.</p>

          )}

          <p style={{ textAlign: 'center', marginTop: 20 }}>

            {foundingOrganisers.length} of 100 founding places claimed.

          </p>

          {message && <p className="message">{message}</p>}

        </section>

      )}

      {/* HERO */}

      <section className="hero">

        <div className="hero-content">

          <span className="eyebrow">MAKE MEMORIES TOGETHER</span>

          <h1>Little adventures.<br />Big memories.</h1>

          <p>

            Discover amazing family days out, parks, attractions and events

            across Kent.

          </p>

          <a href="#discover" className="hero-button">Explore Kent →</a>

        </div>

        <div className="hero-emoji">🌳 🎡 🐑</div>

      </section>

      {/* DISCOVERY */}

      <section className="discover" id="discover">

        <div className="section-heading">

          <div>

            <span className="eyebrow">FIND YOUR NEXT ADVENTURE</span>

            <h2>Discover Kent</h2>

          </div>

          <span className="event-count">

            {visible.length} events · {visiblePlaces.length} places

          </span>

        </div>

        <input

          className="search"

          type="search"

          placeholder="Search parks, attractions, events, venues or towns..."

          value={search}

          onChange={e => setSearch(e.target.value)}

        />

        <div style={{

          background: '#fff', border: '1px solid #e2eae2',

          borderRadius: 16, padding: 16, marginBottom: 18

        }}>

          <h3 style={{ color: '#244d3b', marginTop: 0 }}>

            🔎 Find your perfect day out

          </h3>

          <label style={{

            display: 'block', fontWeight: 'bold',

            marginBottom: 7, color: '#405749'

          }}>

            📍 Where do you want to go?

          </label>

          <input

            style={filterStyle}

            type="search"

            placeholder="Enter town, county or postcode..."

            value={locationSearch}

            onChange={e => setLocationSearch(e.target.value)}

          />

          <div style={{

            display: 'flex', flexWrap: 'wrap',

            gap: 8, marginTop: 12

          }}>

            <button

              type="button"

              style={{

                ...btn, background: '#315e46',

                color: '#fff', borderColor: '#315e46'

              }}

              onClick={useMyLocation}

            >

              📍 Use my location

            </button>

            {userLocation && (

              <button

                type="button"

                style={btn}

                onClick={() => {

                  setUserLocation(null);

                  setDistanceFilter('Any');

                  setLocationStatus('Location search cleared.');

                }}

              >

                Clear my location

              </button>

            )}

          </div>

          {locationStatus && (

            <p style={{ color: '#315e46', fontSize: 14 }}>{locationStatus}</p>

          )}

          <div style={{ marginTop: 12 }}>

            <label style={{

              display: 'block', fontWeight: 'bold',

              marginBottom: 7, color: '#405749'

            }}>

              📏 How far away?

            </label>

            <select

              style={filterStyle}

              value={distanceFilter}

              disabled={!userLocation}

              onChange={e => setDistanceFilter(e.target.value)}

            >

              <option value="Any">Any distance</option>

              <option value="5">Within 5 miles</option>

              <option value="10">Within 10 miles</option>

              <option value="25">Within 25 miles</option>

              <option value="50">Within 50 miles</option>

            </select>

            {userLocation && (

              <small style={{ display: 'block', marginTop: 6, color: '#315e46' }}>

                Events and places with coordinates are sorted nearest first.

              </small>

            )}

          </div>

          <div style={{

            display: 'grid',

            gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))',

            gap: 12, marginTop: 16

          }}>

            <div>

              <label style={{

                display: 'block', fontWeight: 'bold',

                marginBottom: 7, color: '#405749'

              }}>

                📅 When?

              </label>

              <select

                style={filterStyle}

                value={dateFilter}

                onChange={e => setDateFilter(e.target.value)}

              >

                <option value="All">Any date</option>

                <option value="Today">Today</option>

                <option value="Tomorrow">Tomorrow</option>

                <option value="Weekend">This weekend</option>

                <option value="Next7">Next 7 days</option>

              </select>

            </div>

            <div>

              <label style={{

                display: 'block', fontWeight: 'bold',

                marginBottom: 7, color: '#405749'

              }}>

                👨‍👩‍👧‍👦 Age group

              </label>

              <select

                style={filterStyle}

                value={ageFilter}

                onChange={e => setAgeFilter(e.target.value)}

              >

                <option value="All">All ages</option>

                <option value="Baby">Babies (0–1)</option>

                <option value="Toddler">Toddlers (1–3)</option>

                <option value="Preschool">Preschool (3–5)</option>

                <option value="Children">Children (5–12)</option>

                <option value="Teens">Teenagers (13–17)</option>

              </select>

            </div>

            <div>

              <label style={{

                display: 'block', fontWeight: 'bold',

                marginBottom: 7, color: '#405749'

              }}>

                💷 Event price

              </label>

              <select

                style={filterStyle}

                value={priceFilter}

                onChange={e => setPriceFilter(e.target.value)}

              >

                <option value="All">Any price</option>

                <option value="Free">Free events</option>

                <option value="Under10">Under £10</option>

                <option value="Under20">Under £20</option>

              </select>

            </div>

          </div>

          <button

            type="button"

            onClick={resetFilters}

            style={{

              ...btn, marginTop: 14, marginLeft: 0,

              color: '#315e46', borderColor: '#315e46'

            }}

          >

            ↻ Clear all filters

          </button>

        </div>

        {/* CONTENT TYPE SELECTOR */}

        <div style={{

          display: 'flex', flexWrap: 'wrap',

          gap: 8, margin: '18px 0'

        }}>

          {['All', 'Events', 'Places'].map(type => (

            <button

              key={type}

              type="button"

              onClick={() => setContentType(type)}

              style={{

                ...btn,

                padding: '11px 18px',

                background: contentType === type ? '#315e46' : '#fff',

                color: contentType === type ? '#fff' : '#315e46',

                borderColor: '#315e46',

                fontWeight: 'bold'

              }}

            >

              {type === 'All' ? '✨ Everything' : type === 'Events' ? '🎉 Events' : '📍 Parks & attractions'}

            </button>

          ))}

        </div>

        {contentType !== 'Places' && (

          <>

            <h3>🎉 Events and activities</h3>

            <div className="categories">

              <button

                className={category === 'All' ? 'category active' : 'category'}

                onClick={() => setCategory('All')}

              >

                ✨ All events

              </button>

              {categories.map(c => (

                <button

                  key={c.id}

                  className={category === String(c.id) ? 'category active' : 'category'}

                  onClick={() => setCategory(String(c.id))}

                >

                  {c.icon} {c.name}

                </button>

              ))}

            </div>

            <p className="event-count">

              {visible.length} of {events.length} approved events

            </p>

            {!loading && visible.length === 0 && (

              <div className="empty">

                <span>🔎</span>

                <h3>No events found</h3>

                <p>Try changing your search or filters.</p>

                <button className="hero-button" onClick={resetFilters}>

                  Show all events

                </button>

              </div>

            )}

            <div className="event-grid">

              {visible.map(ev => {

                const c = categories.find(x => x.id === ev.category_id);

                const photo = coverFor(ev.id);

                const hasCoordinates = ev.latitude != null && ev.longitude != null;

                const eventDistance = userLocation && hasCoordinates

                  ? distanceMiles(userLocation, {

                      latitude: Number(ev.latitude),

                      longitude: Number(ev.longitude)

                    })

                  : null;

                return (

                  <article

                    className="event-card"

                    key={ev.id}

                    onClick={() => openEvent(ev)}

                    style={{ cursor: 'pointer' }}

                  >

                    <div className="event-picture">

                      {photo ? (

                        <img

                          src={photo.image_url}

                          alt={ev.title}

                          style={{

                            width: '100%', height: '100%',

                            objectFit: 'cover', borderRadius: 12

                          }}

                        />

                      ) : (

                        <span className="event-picture-icon">{c?.icon || '🎉'}</span>

                      )}

                      <button

                        className="favourite"

                        onClick={e => {

                          e.stopPropagation();

                          setFavourites(old =>

                            old.includes(ev.id)

                              ? old.filter(x => x !== ev.id)

                              : [...old, ev.id]

                          );

                        }}

                        aria-label="Save favourite"

                      >

                        {favourites.includes(ev.id) ? '❤️' : '🤍'}

                      </button>

                    </div>

                    <div className="event-details">

                      <span className="event-category">{c?.name || 'Family activity'}</span>

                      <h3>{ev.title}</h3>

                      <p className="event-description">

                        {ev.description || 'A great day out for the family.'}

                      </p>

                      <p className="event-location">

                        📍 {ev.town}{ev.county ? `, ${ev.county}` : ''}

                      </p>

                      {eventDistance !== null && (

                        <p style={{

                          fontSize: 13, color: '#315e46', fontWeight: 'bold'

                        }}>

                          📍 {eventDistance.toFixed(1)} miles away

                        </p>

                      )}

                      <p className="event-date">📅 {dateText(ev.start_date)}</p>

                      <div className="event-footer">

                        <strong>{money(ev.ticket_price)}</strong>

                        <span>Ages {ev.minimum_age ?? 'All'}–{ev.maximum_age ?? 'All'}</span>

                      </div>

                    </div>

                  </article>

                );

              })}

            </div>

          </>

        )}

        {/* PERMANENT PLACES DIRECTORY */}

        {contentType !== 'Events' && (

          <section style={{ marginTop: 35 }}>

            <div style={{

              display: 'flex', justifyContent: 'space-between',

              alignItems: 'center', flexWrap: 'wrap', gap: 10

            }}>

              <div>

                <h2>📍 Kent parks, attractions and places</h2>

                <p>

                  Discover family attractions and places to visit throughout Kent.

                  These are permanent place listings, not dated events.

                </p>

              </div>

              <strong>{visiblePlaces.length} places</strong>

            </div>

            <div style={{

              display: 'grid',

              gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))',

              gap: 12, margin: '16px 0'

            }}>

              <div>

                <label style={{

                  display: 'block', fontWeight: 'bold',

                  marginBottom: 7, color: '#405749'

                }}>

                  Type of place

                </label>

                <select

                  style={filterStyle}

                  value={placeTypeFilter}

                  onChange={e => setPlaceTypeFilter(e.target.value)}

                >

                  <option value="All">All places</option>

                  {placeTypes.map(type => (

                    <option key={type} value={type}>{type}</option>

                  ))}

                </select>

              </div>

            </div>

            {places.length === 0 && !loading && (

              <div style={{

                background: '#f8fafc', borderRadius: 12,

                padding: 18, margin: '15px 0'

              }}>

                <h3>The Kent places directory is ready for listings</h3>

                <p>

                  There are currently no approved place records in the

                  Supabase <code>places</code> table. Once places have been

                  added and approved, they will appear here automatically.

                </p>

                <p>

                  This directory is designed for country parks, local parks,

                  playgrounds, farms, zoos, wildlife parks, castles, museums,

                  gardens, beaches, nature reserves, soft play and adventure

                  centres.

                </p>

              </div>

            )}

            {places.length > 0 && visiblePlaces.length === 0 && (

              <div className="empty">

                <span>📍</span>

                <h3>No places match those filters</h3>

                <p>Try another town, place type or age group.</p>

                <button

                  className="hero-button"

                  onClick={() => {

                    setSearch('');

                    setLocationSearch('');

                    setPlaceTypeFilter('All');

                    setAgeFilter('All');

                    setDistanceFilter('Any');

                  }}

                >

                  Show all places

                </button>

              </div>

            )}

            <div className="event-grid">

              {visiblePlaces.map(place => {

                const hasCoordinates =

                  place.latitude != null && place.longitude != null;

                const placeDistance = userLocation && hasCoordinates

                  ? distanceMiles(userLocation, {

                      latitude: Number(place.latitude),

                      longitude: Number(place.longitude)

                    })

                  : null;

                return (

                  <article

                    className="event-card"

                    key={`place-${place.id}`}

                    onClick={() => openPlace(place)}

                    style={{ cursor: 'pointer' }}

                  >

                    <div className="event-picture">

                      {place.image_url ? (

                        <img

                          src={place.image_url}

                          alt={place.name}

                          style={{

                            width: '100%', height: '100%',

                            objectFit: 'cover', borderRadius: 12

                          }}

                        />

                      ) : (

                        <span className="event-picture-icon">📍</span>

                      )}

                    </div>

                    <div className="event-details">

                      <span className="event-category">

                        {place.place_type || place.category || 'Family place'}

                      </span>

                      <h3>{place.name}</h3>

                      <p className="event-description">

                        {place.description || 'Discover this family-friendly place in Kent.'}

                      </p>

                      <p className="event-location">

                        📍 {[place.town, place.county].filter(Boolean).join(', ')}

                      </p>

                      {placeDistance !== null && (

                        <p style={{

                          fontSize: 13, color: '#315e46', fontWeight: 'bold'

                        }}>

                          📍 {placeDistance.toFixed(1)} miles away

                        </p>

                      )}

                      {place.price_info && (

                        <p><strong>Prices:</strong> {place.price_info}</p>

                      )}

                      {place.opening_hours && (

                        <p><strong>Hours:</strong> {place.opening_hours}</p>

                      )}

                      <div className="event-footer">

                        <strong>Explore place →</strong>

                        <span>Permanent listing</span>

                      </div>

                    </div>

                  </article>

                );

              })}

            </div>

          </section>

        )}

        {/* MAP */}

        <div style={{ margin: '24px 0' }}>

          <button

            type="button"

            style={{

              padding: '12px 18px', borderRadius: 10,

              border: 'none', background: '#315e46',

              color: '#fff', fontWeight: 'bold', cursor: 'pointer'

            }}

            onClick={() => setShowMap(value => !value)}

          >

            {showMap ? 'Hide map' : '🗺️ Show events, parks and attractions on map'}

          </button>

          {showMap && (

            <div style={{ marginTop: 12 }}>

              <EventMap

                events={contentType === 'Places' ? [] : visible}

                places={contentType === 'Events' ? [] : visiblePlaces}

                userLocation={userLocation}

                onSelectEvent={openEvent}

                onSelectPlace={openPlace}

              />

              <p style={{ color: '#52665a', fontSize: 13 }}>

                🎉 Event pins · 📍 Park and attraction pins · 🔵 Your location.

                Only listings with saved coordinates can appear on the map.

              </p>

            </div>

          )}

        </div>

      </section>

      {/* ORGANISER ADVERTISING */}

      <section className="advertise">

        <span className="eyebrow">ARE YOU AN EVENT ORGANISER?</span>

        <h2>Get your event noticed.</h2>

        <p>

          Reach families looking for their next great day out. Create an

          organiser account and submit your event for approval.

          Standard listings are FREE.

        </p>

        <button

          className="hero-button"

          onClick={() => {

            setAuthMode('signup');

            setMessage('');

            setShowFounders(false);

            setShowOrganiser(true);

          }}

        >

          Register your business →

        </button>

      </section>

      <footer>

        <strong>💙 Family Days Out</strong>

        <p>Making family memories across Kent and beyond.</p>

        <small>© 2027 Family Days Out</small>

      </footer>

    </main>

  );

}

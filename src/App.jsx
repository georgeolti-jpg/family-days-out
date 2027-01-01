

import React, { useEffect, useMemo, useState } from 'react';

import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;

const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const supabase = url && key ? createClient(url, key) : null;

const emptyForm = {

  title: '', description: '', category_id: '', venue_name: '', address: '',

  town: '', county: '', postcode: '', start_date: '', end_date: '',

  ticket_price: '0', minimum_age: '', maximum_age: '', website_url: ''

};

const MAX_PHOTOS = 8;

const money = value => Number(value) === 0 ? 'Free' : `£${Number(value).toFixed(2)}`;

const dateText = value => value ? new Date(value).toLocaleDateString('en-GB', {

  day: 'numeric', month: 'short', year: 'numeric'

}) : 'Date to be confirmed';

const localDate = value => {

  if (!value) return '';

  const d = new Date(value);

  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

};

export default function App() {

  const [events, setEvents] = useState([]);

  const [images, setImages] = useState([]);

  const [categories, setCategories] = useState([]);

  const [foundingOrganisers, setFoundingOrganisers] = useState([]);

  const [selected, setSelected] = useState(null);

  const [search, setSearch] = useState('');

  const [category, setCategory] = useState('All');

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

  const previewRef = React.useRef([]);

  const organiserRef = React.useRef(null);

  const field = {

    display: 'block', width: '100%', padding: 12, marginBottom: 12,

    border: '1px solid #ccc', borderRadius: 8, boxSizing: 'border-box',

    fontSize: 16

  };

  const panel = {

    maxWidth: 760, margin: '25px auto', padding: 22,

    background: '#fff', borderRadius: 14,

    boxShadow: '0 2px 14px rgba(0,0,0,.08)'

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

      organiserRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    }

  }, [showOrganiser]);

  async function refreshImages() {

    if (!supabase) return;

    const { data, error } = await supabase

      .from('event_images').select('*').order('display_order');

    if (!error) setImages(data || []);

  }

  async function loadPublic() {

    if (!supabase) {

      setError('Supabase connection details are not configured.');

      setLoading(false);

      return;

    }

    const [e, c, i, f] = await Promise.all([

      supabase.from('events')

        .select('*')

        .eq('status', 'approved')

        .order('start_date'),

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

    if (c.error) setError(c.error.message);

    else setCategories(c.data || []);

    if (!i.error) setImages(i.data || []);

    if (f.error) {

      console.error('Founding organisers:', f.error.message);

    } else {

      setFoundingOrganisers(f.data || []);

    }

    setLoading(false);

  }

  async function loadProfile(userId) {

    if (!supabase) return;

    const [o, a] = await Promise.all([

      supabase.from('organisers').select('*').eq('user_id', userId).maybeSingle(),

      supabase.from('admin_users').select('user_id').eq('user_id', userId).maybeSingle()

    ]);

    if (o.error) setMessage(o.error.message);

    else setOrganiser(o.data || null);

    setIsAdmin(!!a.data && !a.error);

  }

  // Remove your own Founding Organiser number without deleting your account.

  async function removeFoundingNumber() {

    if (!organiser || !supabase) return;

    if (!window.confirm(

      'Remove your Founding Organiser number? Your business account and events will remain safe.'

    )) return;

    setBusy(true);

    setMessage('');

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

  // ADMIN: Remove an individual organiser from the public Founding Organisers list.

  // Their business account and events are NOT deleted.

  async function removeFoundingOrganiser(org) {

    if (!isAdmin || !supabase) return;

    if (!window.confirm(

      `Remove ${org.business_name} from Founding Organisers? Their account and events will remain.`

    )) return;

    setBusy(true);

    setMessage('');

    const { error } = await supabase

      .from('organisers')

      .update({ founding_organiser_number: null })

      .eq('id', org.id);

    if (error) {

      setMessage('Could not remove organiser: ' + error.message);

    } else {

      setMessage(`${org.business_name} has been removed from Founding Organisers.`);

      await loadPublic();

    }

    setBusy(false);

  }

  async function loadDashboard(profile = organiser, admin = isAdmin) {

    if (!supabase) return;

    setBusy(true);

    if (profile) {

      const { data, error } = await supabase

        .from('events').select('*')

        .eq('organiser_id', profile.id)

        .order('created_at', { ascending: false });

      if (error) setMessage(error.message);

      else setMyEvents(data || []);

    } else {

      setMyEvents([]);

    }

    if (admin) {

      const { data, error } = await supabase

        .from('events').select('*')

        .eq('status', 'pending')

        .order('created_at', { ascending: false });

      if (error) setMessage(error.message);

      else setAdminEvents(data || []);

    } else {

      setAdminEvents([]);

    }

    if (admin || profile) {

      let q = supabase.from('event_payments').select('*')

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

                .select('id,business_name,contact_email').in('id', organiserIds)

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

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {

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

    });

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

  const visible = useMemo(() => events.filter(e => {

    const haystack = `${e.title} ${e.town} ${e.county} ${e.description || ''}`.toLowerCase();

    return haystack.includes(search.toLowerCase()) &&

      (category === 'All' || String(e.category_id) === String(category));

  }), [events, search, category]);

  const photosFor = id => images

    .filter(x => x.event_id === id)

    .sort((a, b) =>

      a.is_cover && !b.is_cover ? -1 :

      !a.is_cover && b.is_cover ? 1 :

      (a.display_order || 0) - (b.display_order || 0)

    );

  const coverFor = id => photosFor(id).find(x => x.is_cover) || photosFor(id)[0];

  const paymentFor = id => payments.find(p => p.event_id === id);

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

      const { error } = await supabase.storage.from('event-images').upload(path, f, {

        cacheControl: '3600', upsert: false

      });

      if (error) throw error;

      const { data } = supabase.storage.from('event-images').getPublicUrl(path);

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

        const { error } = await supabase.storage.from('event-images').remove([path]);

        if (error) throw error;

      }

      const { error } = await supabase.from('event_images')

        .delete().eq('id', photo.id).eq('event_id', photo.event_id);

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

      .update({ is_cover: false }).eq('event_id', photo.event_id);

    if (a.error) {

      setMessage(a.error.message);

    } else {

      const b = await supabase.from('event_images')

        .update({ is_cover: true }).eq('id', photo.id).eq('event_id', photo.event_id);

      if (b.error) {

        setMessage(b.error.message);

      } else {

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

    document.getElementById('event-form')?.scrollIntoView({ behavior: 'smooth' });

  }

  async function deleteEvent(id) {

    if (!window.confirm('Are you sure you want to delete this event?')) return;

    setBusy(true);

    const { error } = await supabase.from('events')

      .delete().eq('id', id).eq('organiser_id', organiser.id);

    if (error) {

      setMessage(error.message);

    } else {

      setMessage('Event deleted.');

      await loadDashboard();

      await refreshImages();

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

    if (error) {

      setMessage(error.message);

    } else {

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

      start_date: new Date(form.start_date).toISOString(),

      end_date: form.end_date ? new Date(form.end_date).toISOString() : null,

      ticket_price: Number(form.ticket_price || 0),

      minimum_age: form.minimum_age ? Number(form.minimum_age) : null,

      maximum_age: form.maximum_age ? Number(form.maximum_age) : null,

      website_url: form.website_url || null

    };

    try {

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

      // Standard event listings are free.

      // No event_payments record is created for a standard listing.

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

    } catch (err) {

      setMessage(

        'There was a problem saving your event: ' +

        (err.message || 'Unknown error')

      );

      await loadDashboard();

    } finally {

      setAuthLoading(false);

    }

  }

  // Approve a free event directly from the admin review list.

  async function approveFreeEvent(eventId) {

    if (!isAdmin) return;

    setBusy(true);

    setMessage('');

    const { error } = await supabase.from('events')

      .update({ status: 'approved' })

      .eq('id', eventId);

    if (error) {

      setMessage(error.message);

    } else {

      setMessage('Event approved and published.');

      await loadDashboard();

      await loadPublic();

    }

    setBusy(false);

  }

  // Reject a submitted event without deleting it.

  async function rejectEvent(eventId) {

    if (!isAdmin) return;

    if (!window.confirm('Are you sure you want to reject this event?')) return;

    setBusy(true);

    setMessage('');

    const { error } = await supabase.from('events')

      .update({ status: 'rejected' })

      .eq('id', eventId);

    if (error) {

      setMessage(error.message);

    } else {

      setMessage('Event rejected.');

      await loadDashboard();

    }

    setBusy(false);

  }

  // Retained for any older payment records and future paid promotions.

  async function markPaid(payment) {

    if (!isAdmin) return;

    setBusy(true);

    setMessage('');

    const { error } = await supabase.from('event_payments')

      .update({

        status: 'paid',

        paid_at: new Date().toISOString()

      })

      .eq('id', payment.id);

    if (error) {

      setMessage(error.message);

    } else {

      setMessage('Payment marked as received.');

      await loadDashboard();

    }

    setBusy(false);

  }

  // Legacy payment approval is retained separately from free event approval.

  async function approveEvent(payment) {

    if (!isAdmin || payment.status !== 'paid') return;

    setBusy(true);

    setMessage('');

    const { error } = await supabase.from('events')

      .update({ status: 'approved' })

      .eq('id', payment.event_id);

    if (error) {

      setMessage(error.message);

    } else {

      setMessage('Event approved and published.');

      await loadDashboard();

      await loadPublic();

    }

    setBusy(false);

  }

  const btn = {

    padding: '9px 13px',

    borderRadius: 8,

    border: '1px solid #cbd5e1',

    background: '#fff',

    cursor: 'pointer',

    margin: '4px'

  };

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

  if (selected) {

    const cat = categories.find(x => x.id === selected.category_id);

    const photos = photosFor(selected.id);

    const cover = coverFor(selected.id);

    return (

      <main className="app">

        <section className="discover">

          <button className="category" onClick={() => setSelected(null)}>

            ← Back to all events

          </button>

          {cover ? (

            <img

              src={cover.image_url}

              alt={selected.title}

              style={{

                width: '100%',

                maxHeight: 400,

                objectFit: 'cover',

                borderRadius: 12

              }}

            />

          ) : (

            <div className="event-picture">

              <span>{cat?.icon || '🎉'}</span>

            </div>

          )}

          {photos.length > 1 && (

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

                    width: '100%',

                    height: 100,

                    objectFit: 'cover',

                    borderRadius: 9

                  }}

                />

              ))}

            </div>

          )}

          <div className="event-details">

            <span className="event-category">

              {cat?.name || 'Family activity'}

            </span>

            <h1>{selected.title}</h1>

            <p>{selected.description}</p>

            <p>

              📍 {selected.town}

              {selected.county ? `, ${selected.county}` : ''}

            </p>

            <p>📅 {dateText(selected.start_date)}</p>

            <h2>{money(selected.ticket_price)}</h2>

            <p>

              Ages {selected.minimum_age ?? 'All'}–{selected.maximum_age ?? 'All'}

            </p>

            {selected.website_url && (

              <p>

                <a href={selected.website_url} target="_blank" rel="noreferrer">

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

        <div style={{

          display: 'flex',

          alignItems: 'center',

          gap: 8

        }}>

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

                {authMode === 'signup'

                  ? 'Register your business to advertise family events and activities.'

                  : 'Log in to manage your events.'}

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

                {authMode === 'signup'

                  ? 'Already registered?'

                  : 'Need an account?'}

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

                {isAdmin

                  ? 'Administrator / organiser dashboard'

                  : 'Organiser dashboard'}

              </h2>

              <p>Signed in as {user.email}</p>

              {isAdmin && (

                <section style={{

                  border: '2px solid #2563eb',

                  borderRadius: 12,

                  padding: 16,

                  margin: '16px 0'

                }}>

                  <h2>Administrator event approval</h2>

                  <p>

                    Standard event listings are free. Review submitted events

                    here and approve them before they appear on the website.

                  </p>

                  <button

                    style={btn}

                    onClick={() => loadDashboard()}

                    disabled={busy}

                  >

                    Refresh events

                  </button>

                  {adminEvents.length === 0 ? (

                    <p>There are no events waiting for approval.</p>

                  ) : (

                    adminEvents.map(ev => (

                      <div

                        key={ev.id}

                        style={{

                          border: '1px solid #ddd',

                          borderRadius: 10,

                          padding: 12,

                          marginTop: 12

                        }}

                      >

                        <h3>{ev.title}</h3>

                        <p>📍 {ev.town}{ev.county ? `, ${ev.county}` : ''}</p>

                        <p>📅 {dateText(ev.start_date)}</p>

                        <p>

                          Status: <strong>{ev.status}</strong>

                        </p>

                        <p>

                          <strong>Listing fee:</strong> FREE

                        </p>

                        <button

                          style={btn}

                          disabled={busy}

                          onClick={() => approveFreeEvent(ev.id)}

                        >

                          Approve event

                        </button>

                        <button

                          style={btn}

                          disabled={busy}

                          onClick={() => rejectEvent(ev.id)}

                        >

                          Reject event

                        </button>

                      </div>

                    ))

                  )}

                </section>

              )}

              {isAdmin && (

                <section style={{

                  border: '1px solid #cbd5e1',

                  borderRadius: 12,

                  padding: 16,

                  margin: '16px 0'

                }}>

                  <h2>Older payment records / future promotions</h2>

                  <p>

                    Standard listings are free. This section retains older

                    payment records and can be used for optional paid promotions

                    in the future.

                  </p>

                  <button

                    style={btn}

                    onClick={() => loadDashboard()}

                    disabled={busy}

                  >

                    Refresh payment records

                  </button>

                  {payments.length === 0 ? (

                    <p>No older payment records found.</p>

                  ) : (

                    payments.map(p => {

                      const ev = paymentDetails[p.event_id] || {};

                      const org = paymentDetails[p.organiser_id] || {};

                      return (

                        <div

                          key={p.id}

                          style={{

                            border: '1px solid #ddd',

                            borderRadius: 10,

                            padding: 12,

                            marginTop: 12

                          }}

                        >

                          <h3>{ev.title || 'Event'}</h3>

                          <p>

                            <strong>Business:</strong>{' '}

                            {org.business_name || 'Business'}

                          </p>

                          <p>

                            <strong>Contact:</strong>{' '}

                            {org.contact_email || '—'}

                          </p>

                          <p>

                            <strong>Payment:</strong>{' '}

                            £{(p.amount_pence / 100).toFixed(2)} · {p.status.toUpperCase()}

                          </p>

                          <p>

                            <strong>Reference:</strong> {p.payment_reference}

                          </p>

                          <p>

                            <strong>Event status:</strong> {ev.status || 'Unknown'}

                          </p>

                          {p.status === 'pending' && (

                            <button

                              style={btn}

                              disabled={busy}

                              onClick={() => markPaid(p)}

                            >

                              Mark as paid

                            </button>

                          )}

                          {p.status === 'paid' && ev.status !== 'approved' && (

                            <button

                              style={btn}

                              disabled={busy}

                              onClick={() => approveEvent(p)}

                            >

                              Approve event

                            </button>

                          )}

                          {p.status === 'paid' && ev.status === 'approved' && (

                            <strong style={{ color: 'green' }}>

                              Paid and published ✓

                            </strong>

                          )}

                        </div>

                      );

                    })

                  )}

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

                        display: 'inline-block',

                        background: '#eff6ff',

                        color: '#1d4ed8',

                        padding: '8px 12px',

                        borderRadius: 8,

                        fontWeight: 'bold'

                      }}>

                        🏆 Founding Organiser #{organiser.founding_organiser_number}

                      </p>

                      <div>

                        <button

                          type="button"

                          style={{

                            ...btn,

                            background: '#fee2e2',

                            borderColor: '#fca5a5',

                            color: '#991b1b'

                          }}

                          disabled={busy}

                          onClick={removeFoundingNumber}

                        >

                          {busy ? 'Please wait...' : 'Remove Founding Organiser'}

                        </button>

                      </div>

                    </>

                  ) : (

                    <p style={{

                      background: '#f8fafc',

                      padding: 12,

                      borderRadius: 8

                    }}>

                      You are not currently listed as a Founding Organiser.

                    </p>

                  )}

                  <p style={{

                    background: '#f0fdf4',

                    padding: 12,

                    borderRadius: 8,

                    marginTop: 12

                  }}>

                    🎉 Standard event listings are FREE!

                    Submit your events for approval at no cost.

                    Optional paid promotions may be introduced in the future.

                  </p>

                  <h3>Your events</h3>

                  <button

                    style={btn}

                    onClick={() => loadDashboard()}

                    disabled={busy}

                  >

                    {busy ? 'Loading...' : 'Refresh events'}

                  </button>

                  {myEvents.length === 0 ? (

                    <p>You haven't submitted any events yet.</p>

                  ) : (

                    myEvents.map(ev => (

                      <div

                        key={ev.id}

                        style={{

                          border: '1px solid #ddd',

                          borderRadius: 10,

                          padding: 14,

                          marginTop: 12

                        }}

                      >

                        <h4>{ev.title}</h4>

                        <p>📍 {ev.town}</p>

                        <p>📅 {dateText(ev.start_date)}</p>

                        <p>

                          Status: <strong>{ev.status}</strong>

                        </p>

                        {ev.status === 'approved' && (

                          <span style={{ color: 'green' }}>

                            Your event is live on the website.

                          </span>

                        )}

                        {ev.status === 'pending' && (

                          <p>Your free event is waiting for administrator approval.</p>

                        )}

                        {ev.status === 'rejected' && (

                          <p>Your event was not approved. Please contact us if you need help.</p>

                        )}

                        <div style={{

                          background: '#f8fafc',

                          padding: 10,

                          borderRadius: 8,

                          marginTop: 10

                        }}>

                          <strong>Event listing fee: FREE</strong>

                          <p>

                            No payment is required for a standard event listing.

                          </p>

                          {paymentFor(ev.id) && (

                            <p>

                              Older payment record: {paymentFor(ev.id).status.toUpperCase()}

                            </p>

                          )}

                        </div>

                        <div style={{

                          display: 'grid',

                          gridTemplateColumns: 'repeat(auto-fill,minmax(90px,1fr))',

                          gap: 8,

                          marginTop: 12

                        }}>

                          {photosFor(ev.id).map(photo => (

                            <div key={photo.id}>

                              <img

                                src={photo.image_url}

                                alt="Event"

                                style={{

                                  width: '100%',

                                  height: 85,

                                  objectFit: 'cover',

                                  borderRadius: 8,

                                  border: photo.is_cover

                                    ? '3px solid #2563eb'

                                    : '1px solid #ddd'

                                }}

                              />

                              {photo.is_cover && <small>⭐ Cover photo</small>}

                              <button

                                style={btn}

                                onClick={() => makeCover(photo)}

                                disabled={busy}

                              >

                                Make cover

                              </button>

                              <button

                                style={btn}

                                onClick={() => removePhoto(photo)}

                                disabled={busy}

                              >

                                Delete photo

                              </button>

                            </div>

                          ))}

                        </div>

                        {(ev.status === 'pending' || ev.status === 'draft' || ev.status === 'rejected') && (

                          <>

                            <button

                              style={btn}

                              onClick={() => editEvent(ev)}

                              disabled={busy || authLoading}

                            >

                              Edit event

                            </button>

                            <button

                              style={btn}

                              onClick={() => deleteEvent(ev.id)}

                              disabled={busy || authLoading}

                            >

                              Delete event

                            </button>

                          </>

                        )}

                      </div>

                    ))

                  )}

                  <div id="event-form" style={{ scrollMarginTop: 20 }}>

                    <h3>

                      {editingId ? 'Edit your event' : 'Submit a new event'}

                    </h3>

                    <form onSubmit={submitEvent}>

                      {input('title', 'Event title', 'text', true)}

                      <textarea

                        style={field}

                        placeholder="Describe your event"

                        value={form.description}

                        onChange={e => setForm({

                          ...form,

                          description: e.target.value

                        })}

                        required

                      />

                      <select

                        style={field}

                        value={form.category_id}

                        onChange={e => setForm({

                          ...form,

                          category_id: e.target.value

                        })}

                        required

                      >

                        <option value="">Choose a category</option>

                        {categories.map(c => (

                          <option key={c.id} value={c.id}>

                            {c.name}

                          </option>

                        ))}

                      </select>

                      {input('venue_name', 'Venue name')}

                      {input('address', 'Street address')}

                      {input('town', 'Town', 'text', true)}

                      {input('county', 'County')}

                      {input('postcode', 'Postcode')}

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

                        borderRadius: 12,

                        padding: 15,

                        marginBottom: 16

                      }}>

                        <h3>📸 Event photo gallery</h3>

                        <p>

                          Upload up to {MAX_PHOTOS} JPG, PNG or WebP photos.

                          Maximum 5MB each.

                        </p>

                        {editingId && (

                          <p>

                            Existing photos: {photosFor(editingId).length} / {MAX_PHOTOS}

                          </p>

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

                                      width: '100%',

                                      height: 100,

                                      objectFit: 'cover',

                                      borderRadius: 8

                                    }}

                                  />

                                  <button

                                    type="button"

                                    style={btn}

                                    onClick={() => removePreview(i)}

                                  >

                                    Remove

                                  </button>

                                </div>

                              ))}

                            </div>

                          </>

                        )}

                      </div>

                      <button

                        className="hero-button"

                        type="submit"

                        disabled={authLoading}

                      >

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

              <button

                className="category"

                onClick={logout}

                style={{ marginTop: 20 }}

              >

                Log out

              </button>

            </>

          )}

          {message && <p className="message">{message}</p>}

          <button

            className="category"

            onClick={() => setShowOrganiser(false)}

          >

            Close

          </button>

        </section>

      )}

      {showFounders && (

        <section style={panel}>

          <button

            style={btn}

            onClick={() => setShowFounders(false)}

          >

            ← Back to home

          </button>

          <div style={{ textAlign: 'center', padding: 20 }}>

            <h1>🏆 Founding Organisers</h1>

            <h3>Celebrating our first 100 supporters</h3>

            <p>

              The businesses helping Family Days Out grow from the very beginning.

            </p>

          </div>

          <div style={{

            display: 'grid',

            gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))',

            gap: 12

          }}>

            {foundingOrganisers.map(org => (

              <div

                key={org.id}

                style={{

                  background: '#eff6ff',

                  borderRadius: 12,

                  padding: 18,

                  textAlign: 'center',

                  border: '1px solid #bfdbfe'

                }}

              >

                {/* Trophy and admin-only remove button */}

                <div style={{

                  display: 'flex',

                  justifyContent: 'space-between',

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

                        background: '#fee2e2',

                        color: '#991b1b',

                        border: 'none',

                        borderRadius: '50%',

                        width: 30,

                        height: 30,

                        fontSize: 18,

                        fontWeight: 'bold',

                        cursor: 'pointer'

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

            <p style={{ textAlign: 'center' }}>

              Our founding organisers will appear here soon.

            </p>

          )}

          <p style={{ textAlign: 'center', marginTop: 20 }}>

            {foundingOrganisers.length} of 100 founding places claimed.

          </p>

          {message && (

            <p className="message" style={{ textAlign: 'center' }}>

              {message}

            </p>

          )}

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

        {loading && <p className="message">Loading family adventures...</p>}

        {error && <p className="message error">{error}</p>}

        {!loading && !error && visible.length === 0 && (

          <div className="empty">

            <span>🔎</span>

            <h3>No events found</h3>

            <p>Try another search or choose a different category.</p>

          </div>

        )}

        <div className="event-grid">

          {visible.map(ev => {

            const c = categories.find(x => x.id === ev.category_id);

            const photo = coverFor(ev.id);

            return (

              <article

                className="event-card"

                key={ev.id}

                onClick={() => setSelected(ev)}

                style={{ cursor: 'pointer' }}

              >

                <div className="event-picture">

                  {photo ? (

                    <img

                      src={photo.image_url}

                      alt={ev.title}

                      style={{

                        width: '100%',

                        height: '100%',

                        objectFit: 'cover',

                        borderRadius: 12

                      }}

                    />

                  ) : (

                    <span className="event-picture-icon">

                      {c?.icon || '🎉'}

                    </span>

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

                  <span className="event-category">

                    {c?.name || 'Family activity'}

                  </span>

                  <h3>{ev.title}</h3>

                  <p className="event-description">

                    {ev.description || 'A great day out for the family.'}

                  </p>

                  <p className="event-location">

                    📍 {ev.town}{ev.county ? `, ${ev.county}` : ''}

                  </p>

                  <p className="event-date">

                    📅 {dateText(ev.start_date)}

                  </p>

                  <div className="event-footer">

                    <strong>{money(ev.ticket_price)}</strong>

                    <span>

                      Ages {ev.minimum_age ?? 'All'}–{ev.maximum_age ?? 'All'}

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

        <p>Making family memories across the UK.</p>

        <small>© 2027 Family Days Out</small>

      </footer>

    </main>

  );

}

import { useEffect, useRef, useState } from 'react';
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Images, Info, Loader2, MapPin, Minus, Music2, Plus, ReceiptText, UsersRound, Utensils, X } from 'lucide-react';
import EventHeroCarousel from '../components/EventHeroCarousel.jsx';
import ModalTitle from '../components/ModalTitle.jsx';
import { events } from '../data/siteData.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { apiAppendRecord, apiCompleteFlowPayment, apiCreateFlowPayment, apiReadRecords, apiReadSiteSetting } from '../utils/api.js';
import { appendRecord, getCurrentUser, readJson } from '../utils/storage.js';
import { cleanText, firstError, validateEmail, validatePhone, validateRequired } from '../utils/validation.js';
import { normalizeEventMemories } from '../utils/eventMemories.js';

function getEventImage(event) {
  if (event.photo) return event.photo;

  const title = (event.title || '').toLowerCase();
  if (title.includes('rajyotsava')) return '/assets/hero/events-hero.png';
  if (title.includes('showcase')) return '/assets/feature/events-feature.png';
  if (title.includes('class')) return '/assets/classes/kannada-language-class.png';
  if (title.includes('music')) return '/assets/culture-feature/music-traditions-feature.png';
  if (title.includes('dance')) return '/assets/culture-feature/classical-dance-feature.png';
  return '/assets/feature/events-feature.png';
}

function eventAmount(event) {
  if (event.isPaymentRequired === false) return 0;
  return Number(String(event.fee || event.price || event.donationAmount || event.amount || 0).replace(/[^\d.]/g, '')) || 0;
}

function eventRegistrationOpen(event) {
  return event.enabled !== false && event.isOpenForRegistration !== false;
}

function eventPriceOptions(event) {
  const menu = event.priceMenu || event.price_menu;
  const items = Array.isArray(menu) ? menu : menu?.items || menu?.options || [];
  return items.map((item, index) => ({
    key: item.id || item.key || item.name || item.label || `price-${index}`,
    label: item.label || item.name || item.title || `Option ${index + 1}`,
    amount: Number(item.amount || item.price || 0)
  }));
}

function eventProgrammeDetails(event) {
  const registration = event?.registrationInfo || event?.registration_info || {};
  return registration.eventDetails || registration.event_details || {};
}

function programmeLines(value) {
  return String(value || '').split('\n').map((item) => item.trim()).filter(Boolean);
}

function priceSelectionKeys(value) {
  const values = Array.isArray(value) ? value : String(value || '').split(',');
  return [...new Set(values.map((item) => String(item).trim()).filter(Boolean))];
}

function shouldSelectPriceOption(option, index, draft) {
  const selected = priceSelectionKeys(draft?.priceSelections || draft?.priceSelection);
  if (selected.length) return selected.includes(String(option.key));
  const label = String(option.label || '').toLowerCase();
  if (label.includes('adult')) return Number(draft?.adults || 0) > 0;
  if (label.includes('child') || label.includes('kid')) return Number(draft?.kids || 0) + Number(draft?.youngKids || 0) > 0;
  return index === 0;
}

function memberOptions(user) {
  if (!user?.email) return [];
  const email = String(user.email).toLowerCase();
  const profile = readJson(`kb-member-profile-${email}`, {});
  const children = readJson(`kb-member-children-${email}`, []);
  const names = [
    [`${profile.firstName || user.name || user.email} ${profile.lastName || ''}`.trim(), 'Self'],
    profile.spouseFirstName ? [`${profile.spouseFirstName} ${profile.spouseLastName || ''}`.trim(), 'Spouse'] : null,
    ...children.map((child) => [`${child.firstName || child.childFirstName} ${child.lastName || child.childLastName || ''}`.trim(), 'Child'])
  ].filter(Boolean);
  return names.map(([name, relation]) => ({ name, relation, label: `${name} (${relation.toLowerCase()})` }));
}

export default function Events() {
  const { t, tr } = useLanguage();
  const [dbEvents, setDbEvents] = useState([]);
  const [eventMemories, setEventMemories] = useState([]);

  useEffect(() => {
    let ignore = false;
    apiReadRecords('kb-admin-events')
      .then((records) => {
        if (!ignore) setDbEvents(records);
      })
      .catch(() => {
        if (!ignore) setDbEvents([]);
      });
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    apiReadSiteSetting('event-memories')
      .then((value) => {
        if (!ignore) setEventMemories(normalizeEventMemories(value, { includeDisabled: false }));
      })
      .catch(() => {});
    return () => { ignore = true; };
  }, []);

  // Database events are additions or updates, not a replacement for the
  // curated public catalogue. Merge by stable event id / URL key / title so
  // newly created events and supplied featured events remain visible together.
  const eventKey = (event) => String(event.eventId || event.id || event.urlKey || event.title || '').trim().toLowerCase();
  const eventMap = new Map(events.map((event) => [eventKey(event), event]));
  dbEvents.forEach((event) => {
    const key = eventKey(event);
    eventMap.set(key, { ...(eventMap.get(key) || {}), ...event });
  });
  // The Makara Sankranti draft was removed from the public events list.
  // Keep the user-facing page on the existing event catalogue and memories.
  const hiddenPublicEvents = new Set(['makara-sankranti-republic-day-2027']);
  const allEvents = [...eventMap.values()].filter((event) => (
    event.enabled !== false && !hiddenPublicEvents.has(eventKey(event))
  ));
  const [featuredEvent, ...upcomingEvents] = allEvents;
  const uploadedPastPhotos = allEvents.filter((event) => event.photo).map((event) => ({
    title: event.title,
    date: event.month,
    image: event.photo
  }));
  const fallbackPastCelebrations = [
    ...uploadedPastPhotos,
    { title: 'Kannada Rajyotsava Memories', date: 'Past celebration', image: '/assets/hero/events-hero.png', initial: 'ರ' },
    { title: 'Student Showcase Highlights', date: 'Past celebration', image: '/assets/classes/sandalwood-dance-photo.png', initial: 'ಶ' },
    { title: 'Community Food Festival', date: 'Past celebration', image: '/assets/culture-feature/cuisine-feature.png', initial: 'ಊ' },
    { title: 'Music and Dance Night', date: 'Past celebration', image: '/assets/culture-feature/music-traditions-feature.png', initial: 'ಸ' }
  ];
  const pastCelebrations = eventMemories.length ? eventMemories : fallbackPastCelebrations;
  const [pastGalleryVisible, setPastGalleryVisible] = useState(true);
  const [showPastPhotos, setShowPastPhotos] = useState(false);
  const pastGalleryRef = useRef(null);
  const [registeringEvent, setRegisteringEvent] = useState(null);
  const [registrationStep, setRegistrationStep] = useState(1);
  const [eventError, setEventError] = useState('');
  const [eventSaved, setEventSaved] = useState(false);
  const [eventMessage, setEventMessage] = useState('');
  const [eventDraft, setEventDraft] = useState(null);
  const [eventToast, setEventToast] = useState(null);
  const [eventSubmitting, setEventSubmitting] = useState(false);
  const user = getCurrentUser();
  const availableMembers = memberOptions(user);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const payment = params.get('payment');
    const token = params.get('token');
    const registrationId = params.get('registrationId');
    const kind = params.get('kind') || 'guest-event';
    if (payment === 'cancel') {
      setEventError('Payment was cancelled. Your registration remains pending.');
      return;
    }
    if (payment !== 'complete' || !token || !registrationId) return;
    setEventMessage('Confirming payment...');
    apiCompleteFlowPayment(kind, { token, registrationId })
      .then(() => setEventMessage('Payment confirmed. Your registration is complete.'))
      .catch((error) => setEventError(error.message || 'Payment could not be confirmed.'));
  }, []);

  function openRegistration(event) {
    setRegisteringEvent(event);
    setRegistrationStep(1);
    setEventError('');
    setEventSaved(false);
    setEventDraft(null);
    setEventToast(null);
    setEventSubmitting(false);
  }

  function scrollPastGallery(direction) {
    pastGalleryRef.current?.scrollBy({ left: direction * 340, behavior: 'smooth' });
  }

  function showEventToast(type, title, message) {
    setEventToast({ type, title, message, id: Date.now() });
    window.setTimeout(() => {
      setEventToast((current) => (current?.title === title && current?.message === message ? null : current));
    }, 4200);
  }

  function buildRegistrationRecord(form) {
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    const priceSelections = priceSelectionKeys(formData.getAll('priceSelection'));
    if (registrationStep === 3 && eventDraft) return eventDraft;
    if (registrationStep > 1 && eventDraft) {
      const amount = eventAmount(registeringEvent);
      const priceOptions = eventPriceOptions(registeringEvent);
      if (priceOptions.length && !priceSelections.length) throw new Error('Select at least one price option.');
      const selectedOptions = priceOptions.filter((option) => priceSelections.includes(String(option.key)));
      return {
        ...eventDraft,
        amount: selectedOptions.length
          ? selectedOptions.reduce((sum, option) => sum + option.amount, 0)
          : eventDraft.amount || amount,
        rsvp: payload.rsvp || eventDraft.rsvp || '',
        priceSelections,
        priceSelection: priceSelections.join(', ')
      };
    }
    const guest = payload.registrationMode === 'guest' || !user;
    const validation = guest ? firstError([
      validateRequired(payload.name, 'Name'),
      validateEmail(cleanText(payload.email)),
      validatePhone(cleanText(payload.phone))
    ]) : validateRequired(payload.memberName, 'Member');
    if (validation) throw new Error(validation);

    const amount = eventAmount(registeringEvent);
    const adults = Number(payload.adults || 1);
    const kids = Number(payload.kids || 0);
    const youngKids = Number(payload.youngKids || 0);
    return {
      parentName: guest ? cleanText(payload.name) : user.name || user.email,
      studentName: guest ? cleanText(payload.name) : cleanText(payload.memberName),
      familyMember: guest ? cleanText(payload.name) : cleanText(payload.memberName),
      email: guest ? cleanText(payload.email).toLowerCase() : user.email,
      phone: guest ? cleanText(payload.phone) : user.phone || '-',
      program: registeringEvent.title,
      eventId: registeringEvent.eventId,
      status: 'Submitted',
      registrationType: guest ? 'guest' : 'event',
      adults,
      kids,
      youngKids,
      totalMembers: adults + kids + youngKids,
      seats: adults + kids + youngKids,
      amount,
      rsvp: payload.rsvp || '',
      priceSelections: [],
      priceSelection: '',
      priceMenu: registeringEvent.priceMenu || registeringEvent.price_menu || null
    };
  }

  async function handleEventRegistration(eventSubmit) {
    eventSubmit.preventDefault();
    setEventError('');
    setEventSaved(false);
    const form = eventSubmit.currentTarget;
    let record;
    try {
      record = buildRegistrationRecord(form);
    } catch (error) {
      setEventError(error.message);
      showEventToast('error', 'Check registration details', error.message);
      return;
    }

    if (registrationStep < 3) {
      setEventDraft(record);
      setRegistrationStep((step) => step + 1);
      return;
    }

    let savedRegistration = record;
    setEventSubmitting(true);
    try {
      savedRegistration = await apiAppendRecord('kb-registration-submissions', record);
      if (record.amount > 0) {
        const payment = await apiCreateFlowPayment(record.registrationType === 'guest' ? 'guest-event' : 'event', {
          registrationId: savedRegistration?.id,
          email: record.email,
          name: record.parentName,
          familyMember: record.familyMember,
          program: record.program,
          eventId: record.eventId,
          amount: record.amount,
          rsvp: record.rsvp,
          priceSelection: record.priceSelection,
          returnUrl: `${window.location.origin}/events?payment=complete&kind=${record.registrationType === 'guest' ? 'guest-event' : 'event'}&registrationId=${encodeURIComponent(savedRegistration?.id || '')}`,
          cancelUrl: `${window.location.origin}/events?payment=cancel`
        });
        setEventSaved(true);
        setRegisteringEvent(null);
        showEventToast('success', 'Registration saved', 'Registration saved successfully. Opening payment now.');
        if (payment.approvalUrl) {
          window.setTimeout(() => {
            window.location.href = payment.approvalUrl;
          }, 900);
        }
        return;
      }
    } catch (error) {
      if (!/payment/i.test(error.message || '')) appendRecord('kb-registration-submissions', record);
      const message = error.message || 'Registration could not be submitted.';
      setEventError(message);
      showEventToast('error', 'Registration failed', message);
      setEventSubmitting(false);
      return;
    }
    setEventSubmitting(false);
    setEventSaved(true);
    setRegisteringEvent(null);
    showEventToast('success', 'Registration submitted', 'Registration submitted successfully. We sent the email confirmation.');
  }

  return (
    <>
      <EventHeroCarousel
        pageKey="events"
        eyebrow={t('eventsTitle')}
        title={t('eventsHeroTitle')}
        text={t('eventsHeroText')}
      />
      <section className="section events-page">
        <div className="section-toolbar events-toolbar">
          <div>
            <p className="eyebrow">{t('eventsTitle')}</p>
            <h2>{t('calendarTitle')}</h2>
            <p className="events-intro">Celebrate culture, learning, and community through Kannada Bharati gatherings across Washington.</p>
          </div>
        </div>

        {featuredEvent && (
          <article className="featured-event">
            <div className="featured-event-media">
              <img src={getEventImage(featuredEvent)} alt={featuredEvent.title} />
            </div>
            <div className="featured-event-copy">
              <span className="featured-event-date"><CalendarDays size={16} /> {featuredEvent.month}</span>
              <h2>{featuredEvent.title}</h2>
              <p className="featured-event-kannada">{eventProgrammeDetails(featuredEvent).kannadaTitle || featuredEvent.kannadaTitle || 'ಕನ್ನಡ ಸಂಸ್ಕೃತಿಯ ಸಂಭ್ರಮ'}</p>
              <p>{featuredEvent.body}</p>
              <div className="featured-event-meta" aria-label="Event information">
                {featuredEvent.location && <span><MapPin size={19} /> {featuredEvent.location}</span>}
                {(featuredEvent.time || featuredEvent.startTime || featuredEvent.schedule) && <span><Clock3 size={19} /> {featuredEvent.time || featuredEvent.startTime || featuredEvent.schedule}</span>}
              </div>
              <button className="featured-event-register" type="button" disabled={!eventRegistrationOpen(featuredEvent)} onClick={() => openRegistration(featuredEvent)}>
                {eventRegistrationOpen(featuredEvent) ? <><span>{tr(eventProgrammeDetails(featuredEvent).registrationCta || 'Register now')}</span><CalendarDays size={19} /></> : <><span>{tr('Registration closed')}</span><CheckCircle2 size={19} /></>}
              </button>
            </div>
          </article>
        )}

        <div className="events-grid">
          {upcomingEvents.map((event) => (
            <article className="event-card" key={`${event.title}-${event.month}`}>
              <div className="event-card-media">
                <img className="event-card-photo" src={getEventImage(event)} alt={event.title} />
                <span className="event-card-date"><CalendarDays size={14} /> {event.month}</span>
              </div>
              <div className="event-card-body">
                <h3>{event.title}</h3>
                <div className="event-card-footer">
                  {event.location ? <span className="event-card-location"><MapPin size={15} /> {event.location}</span> : <span />}
                  <button className="event-card-details" type="button" disabled={!eventRegistrationOpen(event)} onClick={() => openRegistration(event)}>
                    <span>{eventRegistrationOpen(event) ? tr('View details') : tr('Registration closed')}</span><ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <section className="past-events-panel">
          <div className="past-events-heading">
            <div>
              <p className="eyebrow"><Images size={20} /> {tr('Memories')}</p>
              <h2>{tr('Old celebrated events photos')}</h2>
              <p>{tr('Browse highlights from earlier Kannada Bharati celebrations and showcases.')}</p>
            </div>
            <div className="gallery-actions">
              {pastGalleryVisible && <button className="button secondary-dark gallery-toggle" type="button" onClick={() => setShowPastPhotos((value) => !value)}>
                <Images size={18} /> {showPastPhotos ? tr('Show less') : tr('View more')}
              </button>}
              <button className="button secondary-dark gallery-toggle" type="button" onClick={() => setPastGalleryVisible((value) => !value)}>
                <Images size={18} /> {pastGalleryVisible ? tr('Hide photos') : tr('View photos')}
              </button>
            </div>
          </div>
          {pastGalleryVisible && <div className="past-gallery-frame">
              <button className="past-gallery-scroll previous" type="button" aria-label="Previous memories" onClick={() => scrollPastGallery(-1)}><ChevronLeft size={23} /></button>
              <div className="past-gallery" ref={pastGalleryRef}>
                {(showPastPhotos ? pastCelebrations : pastCelebrations.slice(0, 2)).map((item) => (
                  <article className="past-photo-card" key={`${item.title}-${item.date}`}>
                    {item.image ? (
                      <img src={item.image} alt={item.alt || item.title} />
                    ) : (
                      <div className="past-photo-fallback">
                        <span>{item.initial}</span>
                      </div>
                    )}
                    <div className="past-photo-overlay">
                      <span className="past-photo-date"><CalendarDays size={15} /> {item.year || item.date || 'Memories'}</span>
                      <div>
                        <strong>{item.title}</strong>
                        <small><MapPin size={15} /> {tr('Past celebration')}</small>
                      </div>
                      <span className="past-photo-arrow"><ChevronRight size={21} /></span>
                    </div>
                  </article>
                ))}
              </div>
              <button className="past-gallery-scroll next" type="button" aria-label="Next memories" onClick={() => scrollPastGallery(1)}><ChevronRight size={23} /></button>
            </div>
          }
        </section>
      </section>
      {eventMessage && <p className="success floating-payment-message">{eventMessage}</p>}
      {registeringEvent && (
        <div className="popup-backdrop" role="presentation">
          <form className="popup-panel class-detail-popup event-registration-popup" onSubmit={handleEventRegistration} role="dialog" aria-modal="true" aria-label={`${registeringEvent.title} registration`}>
            <button className="popup-close" type="button" aria-label="Close registration" onClick={() => setRegisteringEvent(null)}><X size={20} /></button>
            <div className="registration-stepper" role="tablist" aria-label="Registration steps">
              {['Details', 'Pricing', 'Review'].map((label, index) => (
                <button key={label} type="button" role="tab" aria-selected={registrationStep === index + 1} className={registrationStep === index + 1 ? 'is-active' : ''} onClick={() => index + 1 <= registrationStep && setRegistrationStep(index + 1)}>
                  <b>{index + 1}</b>{tr(label)}
                </button>
              ))}
            </div>
            <div className="event-registration-modal-layout">
              <aside className="event-registration-story">
                <div className="event-registration-brand"><span>ಕನ್ನಡ ಭಾರತಿ</span><strong>Kannada Bharathi</strong></div>
                <div className="event-registration-heading">
                  <span>{tr(user ? 'Member registration' : 'Guest registration')}</span>
                  <ModalTitle matchText="Event registration">{registeringEvent.title}</ModalTitle>
                  <p>{registeringEvent.body}</p>
                </div>
                {(() => {
                  const details = eventProgrammeDetails(registeringEvent);
                  return <>
                    {details.invitationMessage && <p className="event-registration-invitation">{details.invitationMessage}</p>}
                    <div className="event-registration-info-grid">
                      <article><CalendarDays /><span><strong>Event date</strong>{details.eventTimeLabel || registeringEvent.time || 'Date to be announced'}</span></article>
                      <article><MapPin /><span><strong>Venue</strong>{details.venueLabel || registeringEvent.location || 'Venue to be announced'}</span></article>
                      {details.mealDetails && <article><Utensils /><span><strong>{details.lunchTime ? `Lunch · ${details.lunchTime}` : 'Lunch'}</strong>{details.mealDetails}</span></article>}
                      {details.culturalProgram && <article><Music2 /><span><strong>{details.culturalTime ? `Cultural programme · ${details.culturalTime}` : 'Cultural programme'}</strong>{details.culturalProgram}</span></article>}
                    </div>
                  </>;
                })()}
              </aside>
              <section className="event-registration-form-card">
                <div className="event-registration-card-title"><UsersRound size={26} /> <strong>Event Registration</strong></div>
                {registrationStep === 1 && (
                  <section className="event-registration-step">
                {user && availableMembers.length > 0 ? (
                  <>
                    <label>Member <em>*</em>
                      <select name="memberName" required>
                        {availableMembers.map((member) => <option key={member.label} value={member.name}>{member.label}</option>)}
                      </select>
                    </label>
                    <input type="hidden" name="registrationMode" value="member" />
                  </>
                ) : (
                  <>
                    <input type="hidden" name="registrationMode" value="guest" />
                    <div className="form-two">
                      <label>Name <em>*</em><input name="name" required placeholder="Your full name" /></label>
                      <label>Email <em>*</em><input name="email" type="email" required placeholder="you@example.com" /></label>
                    </div>
                    <label>Phone <input name="phone" type="tel" placeholder="Phone number" /></label>
                  </>
                )}
                  <label className="attendee-count">Attendee count <em>*</em>
                    <span><button type="button" aria-label="Decrease attendees" onClick={(event) => event.currentTarget.parentElement.querySelector('input')?.stepDown()}><Minus size={18} /></button><input name="adults" type="number" min="1" defaultValue="1" /><button type="button" aria-label="Increase attendees" onClick={(event) => event.currentTarget.parentElement.querySelector('input')?.stepUp()}><Plus size={18} /></button></span>
                  </label>
                  <div className="form-two compact-event-counts">
                    <label>Kids 6–12 <input name="kids" type="number" min="0" defaultValue="0" /></label>
                    <label>Kids 5 and below <input name="youngKids" type="number" min="0" defaultValue="0" /></label>
                  </div>
                  <fieldset className="event-register-for"><legend>Register for <em>*</em></legend><label><input type="radio" name="programmeChoice" value="event" defaultChecked /> Event only</label><label><input type="radio" name="programmeChoice" value="cultural" /> Cultural programme + event</label></fieldset>
                  <label>Special request <small>(Optional)</small><textarea name="specialRequest" maxLength="200" placeholder="Any special request…" /></label>
                  <p className="event-registration-seat-note"><Info size={19} /> Seats are limited. Please register early to secure your spot.</p>
                  </section>
                )}
                {registrationStep === 2 && (
                  <section className="event-registration-step">
                {(registeringEvent.rsvp || registeringEvent.rsvp === true) && (
                  <label>RSVP
                    <select name="rsvp" defaultValue="Yes">
                      <option>Yes</option>
                      <option>No</option>
                      <option>Maybe</option>
                    </select>
                  </label>
                )}
                {eventPriceOptions(registeringEvent).length > 0 ? (
                  <fieldset className="price-option-fieldset">
                    <legend>Select all that apply</legend>
                    <div className="price-option-grid">
                      {eventPriceOptions(registeringEvent).map((option, index) => (
                        <label key={option.key} className="price-option-card">
                          <input
                            name="priceSelection"
                            type="checkbox"
                            value={option.key}
                            defaultChecked={shouldSelectPriceOption(option, index, eventDraft)}
                          />
                          <span>{option.label}</span>
                          <strong>${option.amount.toFixed(2)}</strong>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ) : (
                  <p className="notice-box">Base payment amount: ${eventAmount(registeringEvent).toFixed(2)}</p>
                )}
                  </section>
                )}
                {registrationStep === 3 && (
                  <section className="event-registration-review">
                <article><UsersRound size={20} /><span>{tr('Registrant')}</span><strong>{eventDraft?.familyMember || tr('Ready to submit')}</strong></article>
                <article><ReceiptText size={20} /><span>{tr('Total members')}</span><strong>{eventDraft?.totalMembers || 1}</strong></article>
                <article><CheckCircle2 size={20} /><span>{tr('Amount')}</span><strong>${Number(eventDraft?.amount || eventAmount(registeringEvent)).toFixed(2)}</strong></article>
                  </section>
                )}
                {eventError && <p className="form-error">{eventError}</p>}
                {eventSaved && <p className="success">Registration submitted. {Number(eventDraft?.amount || 0) > 0 ? 'Opening payment...' : 'No payment is required.'}</p>}
                <div className="event-registration-actions">
                  {registrationStep > 1 && <button className="button secondary-dark" type="button" onClick={() => setRegistrationStep((step) => step - 1)}>{tr('Back')}</button>}
                  {registrationStep === 1 && <button className="button secondary-dark event-registration-cancel" type="button" onClick={() => setRegisteringEvent(null)}>Cancel</button>}
                  <button className="button primary submit-with-loader" type="submit" disabled={eventSubmitting}>
                    {eventSubmitting && <Loader2 className="spin-icon" size={17} aria-hidden="true" />}
                    {eventSubmitting ? tr('Saving...') : tr(registrationStep < 3 ? 'Continue' : Number(eventDraft?.amount || eventAmount(registeringEvent)) > 0 ? 'Save & Pay' : 'Register now')}
                  </button>
                </div>
              </section>
            </div>
          </form>
        </div>
      )}
      {eventToast && (
        <div className={`registration-toast is-${eventToast.type}`} role="status" aria-live="polite">
          <CheckCircle2 size={20} />
          <div>
            <strong>{eventToast.title}</strong>
            <span>{eventToast.message}</span>
          </div>
          <button type="button" aria-label="Close message" onClick={() => setEventToast(null)}><X size={16} /></button>
        </div>
      )}
    </>
  );
}

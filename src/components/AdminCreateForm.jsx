import { useEffect, useState } from 'react';
import { appendAdminRecordAsync, readJson } from '../utils/storage.js';
import { apiUploadFile } from '../utils/api.js';
import DatePicker from './DatePicker.jsx';
import ModalTitle from './ModalTitle.jsx';
import AppToast from './AppToast.jsx';
import {
  cleanText,
  firstError,
  validateAmount,
  validateDateOrder,
  validateImageFile,
  validateRequired,
  validateTimeOrder
} from '../utils/validation.js';

const weekDays = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
const defaultEventTypes = ['Classroom', 'Workshop', 'Seminar', 'Cultural'];
const defaultRecurrences = ['OneTime', 'Daily', 'Weekly', 'Monthly', 'Yearly'];

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file || file.size === 0) {
      resolve('');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function formatDate(value) {
  if (!value) return '';
  const dateValue = String(value).slice(0, 10);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(`${dateValue}T00:00:00Z`));
}

function formatTime(value) {
  if (!value) return '';
  const [hourText, minuteText] = value.split(':');
  const date = new Date();
  date.setHours(Number(hourText), Number(minuteText), 0, 0);
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);
}

function positiveAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return '';
  return `$${amount}`;
}

function parseJsonField(value, label) {
  const text = cleanText(value);
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${label} must be valid JSON.`);
  }
}

export default function AdminCreateForm({ type, onCreated }) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [eventTypes, setEventTypes] = useState(() => readJson('kb-event-types', defaultEventTypes));
  const [recurrences, setRecurrences] = useState(() => readJson('kb-recurrence-options', defaultRecurrences));
  const [priceRows, setPriceRows] = useState([{ label: 'Adult', price: '25' }, { label: 'Child', price: '10' }]);
  const [rsvpSettings, setRsvpSettings] = useState({ question: 'Will you attend?', options: ['Yes', 'No', 'Maybe'] });
  const isClass = type === 'class';
  const isFundraiser = type === 'fundraiser';
  const isEvent = !isClass && !isFundraiser;

  useEffect(() => {
    function syncSettings() {
      setEventTypes(readJson('kb-event-types', defaultEventTypes));
      setRecurrences(readJson('kb-recurrence-options', defaultRecurrences));
    }

    window.addEventListener('kb-data-change', syncSettings);
    window.addEventListener('storage', syncSettings);
    return () => {
      window.removeEventListener('kb-data-change', syncSettings);
      window.removeEventListener('storage', syncSettings);
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    const form = event.currentTarget;
    const formData = new FormData(form);
    const photoFile = formData.get('photo');
    const photoError = validateImageFile(photoFile);
    if (photoError) {
      setSaving(false);
      setError(photoError);
      setToast({ type: 'error', title: 'Check the image', message: photoError });
      return;
    }

    const photoDataUrl = await fileToDataUrl(photoFile);
    let photo = photoDataUrl;
    if (photoDataUrl) {
      try {
        const upload = await apiUploadFile({
          dataUrl: photoDataUrl,
          fileName: photoFile.name,
          container: 'assets',
          directory: isFundraiser ? 'fundraising' : isClass ? 'classes' : 'events'
        });
        photo = upload.url || photoDataUrl;
      } catch {
        photo = photoDataUrl;
      }
    }
    const key = isFundraiser ? 'kb-admin-fundraisers' : isClass ? 'kb-admin-classes' : 'kb-admin-events';
    const startDate = formData.get('startDate');
    const endDate = formData.get('endDate');
    const startTime = formData.get('startTime');
    const endTime = formData.get('endTime');
    const startOn = formData.get('startOn');
    const endOn = formData.get('endOn');
    const title = cleanText(formData.get('title'));
    const description = cleanText(formData.get('description'));
    const location = cleanText(formData.get('location'));
    const beneficiary = cleanText(formData.get('beneficiary'));
    const eventId = cleanText(formData.get('eventId'));
    const urlKey = cleanText(formData.get('urlKey'));
    const teachers = cleanText(formData.get('teachers')).split(',').map((item) => item.trim()).filter(Boolean);
    const registrationInfo = isEvent ? {
      heading: cleanText(formData.get('registrationHeading')) || 'Registration',
      instructions: cleanText(formData.get('registrationInstructions')),
      confirmationMessage: cleanText(formData.get('registrationConfirmation')),
      paymentMessage: cleanText(formData.get('paymentMessage')),
      eventDetails: {
        kannadaTitle: cleanText(formData.get('kannadaTitle')),
        subtitle: cleanText(formData.get('subtitle')),
        posterEyebrow: cleanText(formData.get('posterEyebrow')),
        venueLabel: cleanText(formData.get('venueLabel')),
        venueAddress: cleanText(formData.get('venueAddress')),
        eventTimeLabel: cleanText(formData.get('eventTimeLabel')),
        agenda: cleanText(formData.get('agenda')),
        lunchTime: cleanText(formData.get('lunchTime')),
        mealDetails: cleanText(formData.get('mealDetails')),
        culturalTime: cleanText(formData.get('culturalTime')),
        culturalProgram: cleanText(formData.get('culturalProgram')),
        organizer: cleanText(formData.get('organizer')),
        registrationCta: cleanText(formData.get('registrationCta')) || 'Register now',
        registrationUrl: cleanText(formData.get('registrationUrl')),
        invitationMessage: cleanText(formData.get('invitationMessage'))
      }
    } : null;
    const priceMenuItems = priceRows
      .map((row, index) => ({
        id: `price-${index + 1}`,
        label: cleanText(row.label),
        price: Number(row.price || 0)
      }))
      .filter((row) => row.label && Number.isFinite(row.price) && row.price >= 0);
    const rsvpOptions = rsvpSettings.options.map(cleanText).filter(Boolean);
    const rsvp = isEvent && rsvpOptions.length
      ? { question: cleanText(rsvpSettings.question) || 'Will you attend?', options: rsvpOptions }
      : null;
    const priceMenu = isEvent && priceMenuItems.length
      ? { name: 'Tickets', items: priceMenuItems }
      : null;

    const validationError = firstError([
      validateRequired(title, isFundraiser ? 'Cause title' : isClass ? 'Class name' : 'Event title'),
      validateRequired(description, isFundraiser ? 'Cause details' : 'Description'),
      description.length > (isFundraiser ? 520 : 320) ? `${isFundraiser ? 'Cause details' : 'Description'} is too long.` : '',
      isFundraiser ? validateRequired(beneficiary, 'Beneficiary') : '',
      isFundraiser ? validateAmount(formData.get('goal'), 'Target amount', { min: 1 }) : '',
      isFundraiser ? validateAmount(formData.get('raised'), 'Already raised', { min: 0 }) : '',
      isFundraiser ? validateRequired(formData.get('deadline'), 'Deadline') : '',
      isClass ? validateAmount(formData.get('fee'), 'Fee amount', { min: 0 }) : '',
      isClass ? validateRequired(formData.get('age'), 'Age group') : '',
      !isFundraiser ? validateRequired(location, 'Location') : '',
      isEvent ? validateRequired(urlKey, 'URL key') : '',
      isEvent ? validateRequired(formData.get('eventType'), 'Event type') : '',
      isEvent ? validateRequired(startOn, 'Start on') : '',
      isEvent ? validateRequired(endOn, 'End on') : '',
      isEvent ? validateRequired(formData.get('recurrence'), 'Recurrence') : '',
      isEvent ? validateAmount(formData.get('capacity'), 'Capacity', { min: 1 }) : '',
      isEvent ? validateDateOrder(startOn, endOn, 'Event end date cannot be before start date.') : '',
      isClass ? validateRequired(startDate, 'Start date') : '',
      isClass ? validateRequired(endDate, 'End date') : '',
      isClass ? validateRequired(startTime, 'Start time') : '',
      isClass ? validateRequired(endTime, 'End time') : '',
      isClass ? validateDateOrder(startDate, endDate, 'Class end date cannot be before start date.') : '',
      isClass ? validateTimeOrder(startTime, endTime, 'Class end time must be after start time.') : ''
    ]);

    if (validationError) {
      setSaving(false);
      setError(validationError);
      setToast({ type: 'error', title: 'Check required details', message: validationError });
      return;
    }

    if (isFundraiser && Number(formData.get('raised') || 0) > Number(formData.get('goal') || 0)) {
      setSaving(false);
      setError('Raised amount cannot be greater than target amount.');
      setToast({ type: 'error', title: 'Check fundraising amounts', message: 'Raised amount cannot be greater than target amount.' });
      return;
    }

    if (isClass && startDate && endDate && endDate < startDate) {
      setSaving(false);
      setError('Class end date cannot be before start date.');
      setToast({ type: 'error', title: 'Check class dates', message: 'Class end date cannot be before start date.' });
      return;
    }

    if (isClass && startTime && endTime && endTime <= startTime) {
      setSaving(false);
      setError('Class end time must be after start time.');
      setToast({ type: 'error', title: 'Check class times', message: 'Class end time must be after start time.' });
      return;
    }

    const payload = isFundraiser
      ? {
          title,
          category: formData.get('category'),
          beneficiary,
          purpose: description,
          goal: Number(formData.get('goal') || 0),
          raised: Number(formData.get('raised') || 0),
          deadline: formData.get('deadline'),
          status: formData.get('status'),
          photo
        }
      : isClass
      ? {
          title,
          category: formData.get('category'),
          status: formData.get('status'),
          date: `${formatDate(startDate)} - ${formatDate(endDate)}`,
          time: `${formData.get('weekday')}, ${formatTime(startTime)} - ${formatTime(endTime)}`,
          age: formData.get('age'),
          fee: positiveAmount(formData.get('fee')),
          location,
          focus: description,
          photo
        }
      : {
          eventId,
          urlKey,
          eventType: formData.get('eventType'),
          month: formatDate(startOn),
          title,
          body: description,
          location,
          startOn,
          endOn,
          recurrence: formData.get('recurrence'),
          capacity: Number(formData.get('capacity') || 0),
          price: Number(formData.get('price') || 0),
          isAllDay: Boolean(formData.get('isAllDay')),
          isAgeRestricted: Boolean(formData.get('isAgeRestricted')),
          minAge: formData.get('minAge') ? Number(formData.get('minAge')) : null,
          maxAge: formData.get('maxAge') ? Number(formData.get('maxAge')) : null,
          isPaymentRequired: Boolean(formData.get('isPaymentRequired')),
          enableDefaulterFine: Boolean(formData.get('enableDefaulterFine')),
          isOpenForRegistration: Boolean(formData.get('isOpenForRegistration')),
          isAutoApproved: Boolean(formData.get('isAutoApproved')),
          enabled: Boolean(formData.get('enabled')),
          displaySeatNumbers: Boolean(formData.get('displaySeatNumbers')),
          freeForVolunteers: Boolean(formData.get('freeForVolunteers')),
          enableCheckIn: Boolean(formData.get('enableCheckIn')),
          enableVolunteerDiscount: Boolean(formData.get('enableVolunteerDiscount')),
          volunteerDiscountPercentage: Number(formData.get('volunteerDiscountPercentage') || 0),
          defaulterFineAmount: Number(formData.get('defaulterFineAmount') || 0),
          registrationInfo,
          teachers,
          rsvp,
          priceMenu,
          registrationUrl: cleanText(formData.get('registrationUrl')),
          photo
        };

    try {
      await appendAdminRecordAsync(key, payload);
      form.reset();
      setPriceRows([{ label: 'Adult', price: '25' }, { label: 'Child', price: '10' }]);
      setRsvpSettings({ question: 'Will you attend?', options: ['Yes', 'No', 'Maybe'] });
      setMessage(`${isFundraiser ? 'Fundraising cause' : isClass ? 'Class' : 'Event'} added successfully and saved to database.`);
      setToast({ type: 'success', title: 'Saved successfully', message: `${isFundraiser ? 'Fundraising cause' : isClass ? 'Class' : 'Event'} is now available in the admin panel.` });
      onCreated?.();
    } catch (error) {
      const saveError = error.message || `Could not save ${isFundraiser ? 'fundraising cause' : isClass ? 'class' : 'event'} to database.`;
      setError(saveError);
      setToast({ type: 'error', title: 'Save failed', message: saveError });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-create-form" onSubmit={handleSubmit}>
      <AppToast toast={toast} onClose={() => setToast(null)} />
      <ModalTitle>{isFundraiser ? 'Add fundraising cause' : isClass ? 'Add class' : 'Add event'}</ModalTitle>
      <p className="admin-form-note">
        {isFundraiser
          ? 'Create a donation cause for education, health, emergency support, or community needs.'
          : isClass
          ? 'Use date and time pickers so class cards display consistently.'
          : 'Add the complete event setup so registration, check-in, and event cards stay consistent.'}
      </p>
      <div className="admin-form-grid">
        <label>
          {isFundraiser ? 'Cause title' : isClass ? 'Class name' : 'Event title'}
          <input
            name="title"
            required
            minLength="3"
            maxLength="90"
            placeholder={isFundraiser ? 'Education support for student' : isClass ? 'Yoga / Drama / Kannada Level 7' : 'Ugadi celebration'}
          />
        </label>
        {isFundraiser && (
          <>
            <label>
              Category
              <select name="category" required defaultValue="Education">
                <option>Education</option>
                <option>Health</option>
                <option>Emergency</option>
                <option>Community</option>
                <option>Memorial</option>
                <option>Other</option>
              </select>
            </label>
            <label>
              Beneficiary / family
              <input name="beneficiary" required minLength="3" maxLength="90" placeholder="Student name / Family name" />
            </label>
            <label>
              Target amount
              <input name="goal" type="number" min="1" step="1" required placeholder="5000" />
            </label>
            <label>
              Already raised
              <input name="raised" type="number" min="0" step="1" required defaultValue="0" />
            </label>
            <label>
              Deadline
              <DatePicker name="deadline" required placeholder="Choose deadline" />
            </label>
            <label>
              Status
              <select name="status" required defaultValue="Active">
                <option>Active</option>
                <option>Paused</option>
                <option>Completed</option>
              </select>
            </label>
          </>
        )}
        {isClass && (
          <>
            <label>
              Category
              <select name="category" required defaultValue="Arts">
                <option>Language</option>
                <option>Music</option>
                <option>Dance</option>
                <option>Arts</option>
              </select>
            </label>
            <label>
              Status
              <select name="status" required defaultValue="New and returning students">
                <option>New and returning students</option>
                <option>New students</option>
                <option>Returning students</option>
                <option>Online</option>
                <option>Waitlist</option>
              </select>
            </label>
            <label>
              Start date
              <DatePicker name="startDate" required placeholder="Choose start date" />
            </label>
            <label>
              End date
              <DatePicker name="endDate" required placeholder="Choose end date" />
            </label>
            <label>
              Weekday
              <select name="weekday" required defaultValue="Sundays">
                {weekDays.map((day) => <option key={day}>{day}</option>)}
              </select>
            </label>
            <label>
              Start time
              <input name="startTime" type="time" required />
            </label>
            <label>
              End time
              <input name="endTime" type="time" required />
            </label>
            <label>
              Fee amount
              <input name="fee" type="number" min="0" step="1" required placeholder="100" />
            </label>
            <label>
              Age group
              <input name="age" required minLength="3" maxLength="40" placeholder="Ages 8-14" />
            </label>
          </>
        )}
        {isEvent && (
          <>
            <label>
              URL key
              <input name="urlKey" required minLength="3" maxLength="80" placeholder="kb-ugadi-2027" />
            </label>
            <label>
              Event ID
              <input name="eventId" minLength="2" maxLength="30" placeholder="Optional" />
            </label>
            <label>
              Event type
              <select name="eventType" required defaultValue="">
                <option value="" disabled>-- Please select --</option>
                {eventTypes.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label>
              Start on
              <DatePicker name="startOn" mode="datetime" required placeholder="Choose start date and time" />
            </label>
            <label>
              End on
              <DatePicker name="endOn" mode="datetime" required placeholder="Choose end date and time" />
            </label>
            <label>
              Recurrence
              <select name="recurrence" required defaultValue="OneTime">
                {recurrences.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label>
              Capacity
              <input name="capacity" type="number" min="1" step="1" required />
            </label>
            <label>
              Base price
              <input name="price" type="number" min="0" step="0.01" defaultValue="0" />
            </label>
            <label>
              Min age
              <input name="minAge" type="number" min="0" max="100" placeholder="Optional" />
            </label>
            <label>
              Max age
              <input name="maxAge" type="number" min="0" max="100" placeholder="Optional" />
            </label>
            <label>
              Teachers
              <input name="teachers" placeholder="Teacher 1, Teacher 2" />
            </label>
            <label>
              Volunteer discount %
              <input name="volunteerDiscountPercentage" type="number" min="0" max="100" step="1" defaultValue="0" />
            </label>
            <label>
              Defaulter fine amount
              <input name="defaulterFineAmount" type="number" min="0" step="0.01" defaultValue="0" />
            </label>
          </>
        )}
        {!isFundraiser && (
          <label>
            Location
            <input name="location" required minLength="3" maxLength="120" placeholder="Bellevue / Online" />
          </label>
        )}
        {!isEvent && (
          <label>
            Photo upload
            <input name="photo" type="file" accept="image/*" />
          </label>
        )}
      </div>
      {isEvent && (
        <div className="admin-checkbox-grid">
          <label className="admin-checkbox"><input name="isAllDay" type="checkbox" /> Is all day event</label>
          <label className="admin-checkbox"><input name="isAgeRestricted" type="checkbox" /> Is age restricted</label>
          <label className="admin-checkbox"><input name="isPaymentRequired" type="checkbox" /> Is payment required</label>
          <label className="admin-checkbox"><input name="enableDefaulterFine" type="checkbox" /> Enable defaulter fine</label>
          <label className="admin-checkbox"><input name="isOpenForRegistration" type="checkbox" /> Is open for registration</label>
          <label className="admin-checkbox"><input name="isAutoApproved" type="checkbox" /> Is auto approved</label>
          <label className="admin-checkbox"><input name="enabled" type="checkbox" defaultChecked /> Enabled</label>
          <label className="admin-checkbox"><input name="displaySeatNumbers" type="checkbox" /> Display Seat Numbers</label>
          <label className="admin-checkbox"><input name="freeForVolunteers" type="checkbox" /> Free for Volunteers</label>
          <label className="admin-checkbox"><input name="enableCheckIn" type="checkbox" /> Enable check-in</label>
          <label className="admin-checkbox"><input name="enableVolunteerDiscount" type="checkbox" /> Enable Volunteer discount</label>
        </div>
      )}
      {isEvent && (
        <section className="admin-event-details-builder">
          <div className="panel-mini-heading">
            <span>Event poster & programme details</span>
            <strong>Optional public information</strong>
          </div>
          <p className="admin-form-note">Add every detail needed for an event flyer: poster heading, date and time note, venue, food, cultural programme, invitation and registration link.</p>
          <div className="admin-form-grid">
            <label>Kannada / poster title<input name="kannadaTitle" maxLength="120" placeholder="ಮಕರ ಸಂಕ್ರಾಂತಿ ಹಾಗೂ ಭಾರತ ಗಣರಾಜ್ಯೋತ್ಸವ" /></label>
            <label>Short event subtitle<input name="subtitle" maxLength="180" placeholder="Celebrating harvest, harmony and the spirit of India" /></label>
            <label>Poster eyebrow / presenter<input name="posterEyebrow" maxLength="100" placeholder="Kannada Bharati presents" /></label>
            <label>Venue label<input name="venueLabel" maxLength="120" placeholder="Bothell High School, WA" /></label>
            <label>Venue address / directions<input name="venueAddress" maxLength="220" placeholder="18800 44th Ave W, Lynnwood, WA" /></label>
            <label>Display time note<input name="eventTimeLabel" maxLength="100" placeholder="12:00 PM – 6:00 PM" /></label>
            <label>Lunch time<input name="lunchTime" maxLength="80" placeholder="12:00 PM – 3:00 PM" /></label>
            <label>Meal or food details<input name="mealDetails" maxLength="220" placeholder="Authentic South Indian banana leaf lunch" /></label>
            <label>Cultural programme time<input name="culturalTime" maxLength="80" placeholder="3:00 PM – 6:00 PM" /></label>
            <label>Cultural programme<input name="culturalProgram" maxLength="220" placeholder="Dance, singing, drama and more art forms" /></label>
            <label>Organiser / contact<input name="organizer" maxLength="150" placeholder="Kannada Bharati Cultural Committee" /></label>
            <label>Registration button text<input name="registrationCta" maxLength="48" defaultValue="Register now" placeholder="Register now" /></label>
            <label>External registration link<input name="registrationUrl" type="url" maxLength="500" placeholder="https://..." /></label>
          </div>
          <label>Programme schedule / agenda<textarea name="agenda" rows="5" maxLength="1400" placeholder={'One line per activity, for example:\n12:00 PM – 3:00 PM | Authentic South Indian lunch\n3:00 PM – 6:00 PM | Cultural programme\n6:00 PM | Community celebration'} /></label>
          <label>Invitation / flyer message<textarea name="invitationMessage" rows="3" maxLength="500" placeholder="Join us with your family and friends to celebrate our heritage, festivals and national pride!" /></label>
        </section>
      )}
      {isEvent && (
        <div className="advanced-pricing-builder">
          <section>
            <div className="panel-mini-heading">
              <span>RSVP workflow</span>
              <strong>{rsvpSettings.options.filter(Boolean).length} options</strong>
            </div>
            <label>
              RSVP question
              <input value={rsvpSettings.question} onChange={(event) => setRsvpSettings((current) => ({ ...current, question: event.target.value }))} />
            </label>
            <div className="dynamic-list">
              {rsvpSettings.options.map((option, index) => (
                <label key={`${option}-${index}`}>
                  Option {index + 1}
                  <span>
                    <input value={option} onChange={(event) => setRsvpSettings((current) => ({ ...current, options: current.options.map((item, itemIndex) => itemIndex === index ? event.target.value : item) }))} />
                    <button type="button" className="mini-action-link danger" onClick={() => setRsvpSettings((current) => ({ ...current, options: current.options.filter((_item, itemIndex) => itemIndex !== index) }))}>Remove</button>
                  </span>
                </label>
              ))}
            </div>
            <button type="button" className="mini-action-link secondary" onClick={() => setRsvpSettings((current) => ({ ...current, options: [...current.options, ''] }))}>Add RSVP option</button>
          </section>
          <section>
            <div className="panel-mini-heading">
              <span>Price menu</span>
              <strong>{priceRows.length} item(s)</strong>
            </div>
            <div className="dynamic-list">
              {priceRows.map((row, index) => (
                <div className="price-builder-row" key={`price-row-${index}`}>
                  <label>Label<input value={row.label} onChange={(event) => setPriceRows((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item))} /></label>
                  <label>Price<input type="number" min="0" step="0.01" value={row.price} onChange={(event) => setPriceRows((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, price: event.target.value } : item))} /></label>
                  <button type="button" className="mini-action-link danger" onClick={() => setPriceRows((current) => current.filter((_item, itemIndex) => itemIndex !== index))}>Remove</button>
                </div>
              ))}
            </div>
            <button type="button" className="mini-action-link secondary" onClick={() => setPriceRows((current) => [...current, { label: '', price: '0' }])}>Add price option</button>
          </section>
          <section>
            <div className="panel-mini-heading">
              <span>Registration info</span>
              <strong>Member flow</strong>
            </div>
            <label>Heading<input name="registrationHeading" defaultValue="Registration" /></label>
            <label>Instructions<textarea name="registrationInstructions" placeholder="Explain who can register, prerequisites, and approval steps." /></label>
            <label>Confirmation message<textarea name="registrationConfirmation" placeholder="Message shown after registration is submitted." /></label>
            <label>Payment message<textarea name="paymentMessage" placeholder="Message shown when payment is required." /></label>
          </section>
        </div>
      )}
      <label>
        {isFundraiser ? 'Cause details' : 'Description'}
        <textarea
          name="description"
          required
          minLength="10"
          maxLength={isFundraiser ? 520 : 320}
          placeholder={isFundraiser ? 'Explain why funds are being raised and how donations will help.' : isClass ? 'Short class description' : 'Event details'}
        />
      </label>
      <button className="button primary" type="submit" disabled={saving}>
        {saving ? 'Saving...' : isFundraiser ? 'Add Fundraising Cause' : isClass ? 'Add Class' : 'Add Event'}
      </button>
      {message && <p className="success">{message}</p>}
      {error && <p className="form-error">{error}</p>}
    </form>
  );
}

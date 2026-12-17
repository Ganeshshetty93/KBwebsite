import { useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, CheckCircle2, Clock, Languages, Loader2, MapPin, Music2, Palette, UserRound, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { getCurrentUser, readJson, writeJson } from '../utils/storage.js';
import { apiAppendRecord } from '../utils/api.js';
import { cleanText, firstError, validateEmail, validatePhone, validateRequired } from '../utils/validation.js';
import ModalTitle from './ModalTitle.jsx';

function getClassImage(item) {
  if (item.photo) return item.photo;

  const title = item.title.toLowerCase();
  if (title.includes('guitar')) return '/assets/classes/guitar-class-photo.png';
  if (title.includes('sandalwood')) return '/assets/classes/sandalwood-dance-photo.png';
  if (title.includes('bharatanatya')) return '/assets/culture-feature/classical-dance-feature.png';
  if (title.includes('hindustani')) return '/assets/culture-feature/music-traditions-feature.png';
  if (title.includes('carnatic')) return '/assets/culture-feature/music-traditions-feature.png';
  if ((item.category || '').toLowerCase() === 'music') return '/assets/culture-feature/music-traditions-feature.png';
  if ((item.category || '').toLowerCase() === 'dance') return '/assets/culture-feature/classical-dance-feature.png';
  return '/assets/classes/kannada-language-class.png';
}

function getRegistrationArtwork(item) {
  const title = String(item.title || '').toLowerCase();
  const category = String(item.category || '').toLowerCase();
  if (title.includes('yakshagana')) return { src: '/assets/culture-feature/yakshagana-feature.png', position: '88% center' };
  if (title.includes('bharatanatya') || title.includes('classical')) return { src: '/assets/culture-feature/classical-dance-feature.png', position: '84% center' };
  if (title.includes('sandalwood')) return { src: '/assets/classes/sandalwood-dance-photo.png', position: '48% center' };
  if (category.includes('dance')) return { src: '/assets/culture-feature/classical-dance-feature.png', position: '84% center' };
  if (category.includes('music') || title.includes('music')) return { src: '/assets/culture-feature/music-traditions-feature.png', position: '58% center' };
  if (title.includes('guitar')) return { src: '/assets/classes/guitar-class-photo.png', position: '48% center' };
  return { src: getClassImage(item), position: 'center' };
}

function getFeeText(item) {
  const value = item.fee ?? item.registrationFee ?? item.price ?? item.donationAmount;
  if (value === null || value === undefined || value === '') return 'the listed donation/fee';
  if (typeof value === 'number') return `$${value}`;
  return String(value);
}

function getFeeAmount(item) {
  const value = item.fee ?? item.registrationFee ?? item.price ?? item.donationAmount;
  const parsed = Number(String(value || '').replace(/[^\d.]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

function getClassSummary(item) {
  const fallback = `${item.title} classes for Kannada Bharati families and community learners.`;
  const text = String(item.focus || item.description || fallback).trim();
  // Older class records may contain the entire registration procedure inside
  // their short description. Keep list cards concise; the full procedure is
  // rendered deliberately in the Details modal below.
  const processStart = text.search(/\bclass\s+registration\s+process\s*:?/i);
  return (processStart >= 0 ? text.slice(0, processStart) : text).trim() || fallback;
}

function getDateBadge(value) {
  const match = String(value || '').match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})/i);
  return match ? { month: match[1].slice(0, 3), day: match[2] } : { month: 'Open', day: 'Now' };
}

function CategoryIcon({ category }) {
  const value = String(category || '').toLowerCase();
  if (value.includes('music')) return <Music2 size={16} />;
  if (value.includes('art')) return <Palette size={16} />;
  return <Languages size={16} />;
}

function fullName(...parts) {
  return parts.map((part) => String(part || '').trim()).filter(Boolean).join(' ');
}

function getBirthYear(value) {
  if (!value) return '';
  const year = new Date(value).getFullYear();
  return Number.isFinite(year) ? String(year) : '';
}

function buildMemberOptions(user) {
  if (!user?.email) return [];

  const email = String(user.email).toLowerCase();
  const profile = readJson(`kb-member-profile-${email}`, {});
  const children = readJson(`kb-member-children-${email}`, []);
  const selfName = fullName(profile.firstName, profile.lastName)
    || fullName(user.firstName, user.lastName)
    || user.name
    || user.email;
  const spouseName = fullName(profile.spouseFirstName, profile.spouseLastName);
  const members = [{
    value: `self:${selfName}`,
    label: `${selfName} (self)`,
    name: selfName,
    relation: 'Self',
    birthYear: getBirthYear(profile.birthDate || user.birthDate)
  }];

  if (spouseName) {
    members.push({
      value: `spouse:${spouseName}`,
      label: `${spouseName} (spouse)`,
      name: spouseName,
      relation: 'Spouse',
      birthYear: getBirthYear(profile.spouseBirthDate)
    });
  }

  children.forEach((child, index) => {
    const childName = fullName(child.firstName || child.childFirstName, child.lastName || child.childLastName) || `Child ${index + 1}`;
    members.push({
      value: `child-${index}:${childName}`,
      label: `${childName} (child)`,
      name: childName,
      relation: 'Child',
      birthYear: getBirthYear(child.birthDate || child.childBirthDate)
    });
  });

  return members;
}

export default function ClassCard({ item, registerSignal = 0 }) {
  const { tr } = useLanguage();
  const [activeModal, setActiveModal] = useState(null);
  const [showMemberRegister, setShowMemberRegister] = useState(false);
  const [selectedMember, setSelectedMember] = useState('');
  const [memberSaved, setMemberSaved] = useState(false);
  const [memberError, setMemberError] = useState('');
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [guestError, setGuestError] = useState('');
  const [guestSaved, setGuestSaved] = useState(false);
  const [guestSubmitting, setGuestSubmitting] = useState(false);
  const [memberSubmitting, setMemberSubmitting] = useState(false);
  const [registrationToast, setRegistrationToast] = useState(null);
  const classImage = getClassImage(item);
  const registrationArtwork = getRegistrationArtwork(item);
  const registerUrl = `/register?program=${encodeURIComponent(item.title)}`;
  const feeText = getFeeText(item);
  const feeAmount = getFeeAmount(item);
  const classSummary = getClassSummary(item);
  const dateBadge = getDateBadge(item.date);
  const user = getCurrentUser();
  const memberOptions = buildMemberOptions(user);

  function openMemberRegistration() {
    setActiveModal('register');
    setShowGuestForm(false);
    setShowMemberRegister(true);
    setSelectedMember(memberOptions[0]?.value || '');
    setMemberError('');
    setMemberSaved(false);
  }

  function openGuestRegistration() {
    setActiveModal('register');
    setShowMemberRegister(false);
    setShowGuestForm(true);
    setGuestError('');
    setGuestSaved(false);
  }

  function showRegistrationToast(type, title, message) {
    setRegistrationToast({ type, title, message, id: Date.now() });
    window.setTimeout(() => {
      setRegistrationToast((current) => (current?.title === title && current?.message === message ? null : current));
    }, 4200);
  }

  useEffect(() => {
    if (registerSignal > 0) openMemberRegistration();
  }, [registerSignal]);

  async function saveRegistration(record) {
    try {
      const saved = await apiAppendRecord('kb-registration-submissions', record);
      const existing = readJson('kb-registration-submissions', []);
      writeJson('kb-registration-submissions', [...existing, saved || { ...record, createdAt: new Date().toISOString() }]);
      window.dispatchEvent(new Event('kb-data-change'));
      return saved || record;
    } catch (error) {
      if (/already registered/i.test(error.message || '')) throw error;
      const existing = readJson('kb-registration-submissions', []);
      writeJson('kb-registration-submissions', [...existing, { ...record, createdAt: new Date().toISOString() }]);
      window.dispatchEvent(new Event('kb-data-change'));
      error.localSaved = true;
      throw error;
    }
  }

  async function handleGuestSubmit(event) {
    event.preventDefault();
    if (guestSubmitting) return;
    setGuestError('');
    setGuestSaved(false);

    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    const firstName = cleanText(payload.firstName);
    const lastName = cleanText(payload.lastName);
    const email = cleanText(payload.email).toLowerCase();
    const phone = cleanText(payload.phone);
    const validationError = firstError([
      validateRequired(firstName, 'First name'),
      validateRequired(lastName, 'Last name'),
      validateEmail(email),
      validatePhone(phone)
    ]);

    if (validationError) {
      setGuestError(validationError);
      showRegistrationToast('error', 'Check guest details', validationError);
      return;
    }

    const record = {
      parentName: `${firstName} ${lastName}`.trim(),
      studentName: cleanText(payload.studentName) || `${firstName} ${lastName}`.trim(),
      email,
      phone: phone || '-',
      program: item.title,
      status: 'Guest submitted',
      fee: feeText,
      amount: feeAmount,
      registrationType: 'guest'
    };

    event.currentTarget.reset();
    setGuestSubmitting(true);
    try {
      await saveRegistration(record);
      setGuestSaved(true);
      setActiveModal(null);
      showRegistrationToast('success', 'Guest registration submitted', 'We saved the registration. Email shaale@kannadabharati.org with your preferred time slot, then wait for the approval email before donating.');
    } catch (error) {
      const message = /already registered/i.test(error.message || '')
        ? error.message
        : error.localSaved
          ? 'Guest registration was saved locally, but could not reach the server.'
          : error.message || 'Guest registration could not be submitted.';
      setGuestError(message);
      showRegistrationToast('error', 'Guest registration failed', message);
    } finally {
      setGuestSubmitting(false);
    }
  }

  async function handleMemberSubmit(event) {
    event.preventDefault();
    if (memberSubmitting) return;
    setMemberSaved(false);
    setMemberError('');

    const member = memberOptions.find((option) => option.value === selectedMember);
    if (!user) {
      setMemberError('Please login before registering for this class.');
      showRegistrationToast('error', 'Login required', 'Please login before registering for this class.');
      return;
    }
    if (!member) {
      setMemberError('Please select the member to register.');
      showRegistrationToast('error', 'Select member', 'Please select the member to register.');
      return;
    }

    const existing = readJson('kb-registration-submissions', []).some((registration) => (
      String(registration.email || '').toLowerCase() === String(user.email || '').toLowerCase()
      && registration.program === item.title
      && (registration.studentName === member.name || registration.familyMember === member.name)
      && registration.status !== 'Deleted'
      && registration.enabled !== false
    ));
    if (existing) {
      setMemberError('This member is already registered for this class.');
      showRegistrationToast('error', 'Already registered', 'This member is already registered for this class.');
      return;
    }

    const record = {
      parentName: user.name || user.email,
      studentName: member.name,
      familyMember: member.name,
      birthYear: member.birthYear,
      email: user.email,
      phone: user.phone || '-',
      program: item.title,
      status: 'Submitted',
      fee: feeText,
      amount: feeAmount,
      registrationType: 'class',
      seats: 1,
      totalMembers: 1
    };

    setMemberSubmitting(true);
    try {
      await saveRegistration(record);
      setMemberSaved(true);
      setShowGuestForm(false);
      setActiveModal(null);
      showRegistrationToast('success', 'Registration submitted', 'We saved the class registration. Email shaale@kannadabharati.org with your preferred time slot, then wait for the approval email before donating.');
    } catch (error) {
      const message = /already registered/i.test(error.message || '')
        ? error.message
        : error.localSaved
          ? 'Registration was saved locally, but could not reach the server.'
          : error.message || 'Registration could not be submitted.';
      setMemberError(message);
      showRegistrationToast('error', 'Registration failed', message);
    } finally {
      setMemberSubmitting(false);
    }
  }

  return (
    <>
      <article className="class-card">
        <div className="class-card-media">
          <img className="card-photo" src={classImage} alt={`${item.title} class`} />
          <span className="class-category-badge"><CategoryIcon category={item.category} /> {item.category || 'Language'}</span>
          <span className="class-date-badge"><CalendarDays size={17} /><b>{dateBadge.month}</b><strong>{dateBadge.day}</strong></span>
        </div>
        <div className="class-card-body">
          <h3>{item.title}</h3>
          <p>{classSummary}</p>
          <ul className="icon-list">
            <li><Clock size={17} /> {item.time || item.date || 'Schedule to be announced'}</li>
            <li><MapPin size={17} /> {item.location || 'Virtual Google Classroom'}</li>
          </ul>
          <div className="class-card-actions">
            <button className="button secondary-dark" type="button" onClick={() => setActiveModal('details')}>
              {tr('Details')} <ArrowRight size={16} />
            </button>
            <button className="button compact" type="button" onClick={openMemberRegistration}>
              {tr('Register')} <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </article>

      {activeModal && (
        <div className="popup-backdrop" role="presentation">
          <div className={`popup-panel class-detail-popup ${activeModal === 'register' ? 'class-registration-popup' : ''} ${activeModal === 'details' ? 'class-detail-themed' : ''}`} style={{ '--class-modal-art': `url("${registrationArtwork.src}")`, '--class-modal-art-position': registrationArtwork.position }} role="dialog" aria-modal="true" aria-label={`${item.title} ${activeModal === 'details' ? 'class details' : 'registration'}`}>
            <button className="popup-close" type="button" aria-label="Close class modal" onClick={() => setActiveModal(null)}>
              <X size={20} />
            </button>
            {activeModal === 'details' ? (
              <>
                <div className="class-detail-top">
                  <div className="class-detail-hero">
                    <img src={classImage} alt={`${item.title} class`} />
                  </div>
                  <div className="class-detail-summary">
                  <div>
                    <span>{item.category || 'Language'}</span>
                    <ModalTitle matchText="Class details">{item.title}</ModalTitle>
                    <p>{classSummary}</p>
                  </div>
                    <div className="class-detail-grid">
                      <article><span>Status</span><strong>{item.status || 'Open'}</strong></article>
                      <article><span>Date</span><strong>{item.date || 'Sep 13, 2026 - Jun 20, 2027'}</strong></article>
                      <article><span>Time</span><strong>{item.time || '-'}</strong></article>
                      <article><span>Age</span><strong>{item.age || '-'}</strong></article>
                      <article><span>Donation/Fee</span><strong>{feeText}</strong></article>
                      <article><span>Location</span><strong>{item.location || 'Virtual Google Classroom'}</strong></article>
                    </div>
                  </div>
                </div>
                <section className="class-registration-process">
                  <h3>{tr('Registration process')}</h3>
                  <ol>
                    <li>{tr('Submit Registration')}</li>
                    <li>Send your preferred time slot by email to <a href="mailto:shaale@kannadabharati.org">shaale@kannadabharati.org</a>.</li>
                    <li>Wait for the <strong>Approved</strong> email as confirmation.</li>
                    <li>After receiving the Approved email, donate <strong>{feeText}</strong>.</li>
                    <li>Receive payment confirmation as proof of registration.</li>
                  </ol>
                </section>
                <div className="class-detail-actions">
                  <button className="button secondary-dark" type="button" onClick={openMemberRegistration}>
                    {tr('Register')}
                  </button>
                  <button className="button primary" type="button" onClick={openGuestRegistration}>
                    {tr('Register as Guest')}
                  </button>
                </div>
              </>
            ) : (
              <div className="class-registration-layout">
                <aside className="class-registration-visual" aria-hidden="true">
                  <span>{item.category || 'Kannada Bharati class'}</span>
                </aside>
                <div className="class-registration-content">
                <div className="class-registration-modal-header">
                  <span>{item.category || 'Class'} registration</span>
                  <ModalTitle matchText="Register">Register for {item.title}</ModalTitle>
                  <div className="class-registration-meta">
                    <span><Clock size={18} /> {item.time || 'Schedule to be announced'}</span>
                    <span><MapPin size={18} /> {item.location || 'Virtual Google Classroom'}</span>
                    <span><strong>Fee</strong> {feeText}</span>
                  </div>
                </div>
                <div className="class-detail-actions registration-type-actions">
                  <button className={`button ${showMemberRegister ? 'primary' : 'secondary-dark'}`} type="button" onClick={openMemberRegistration}>
                    {tr('Member registration')}
                  </button>
                  <button className={`button ${showGuestForm ? 'primary' : 'secondary-dark'}`} type="button" onClick={openGuestRegistration}>
                    {tr('Register as Guest')}
                  </button>
                </div>
                {showMemberRegister && (
                  <form className="guest-registration-form member-registration-form" onSubmit={handleMemberSubmit}>
                    <div className="notice-box">
                      Need to add a new person? Update it in your <Link to="/admin/profile">account</Link>.
                    </div>
                    <label>
                      Please select the member(s) to register <b>*</b>
                      <select value={selectedMember} onChange={(event) => setSelectedMember(event.target.value)} required>
                        <option value="">-- Please select --</option>
                        {memberOptions.map((member) => (
                          <option key={member.value} value={member.value}>{member.label}</option>
                        ))}
                      </select>
                    </label>
                    {!user && <p className="fine-print">Please <Link to="/login">login</Link> or <Link to={registerUrl}>create an account</Link> before registering.</p>}
                    {user && memberOptions.length === 1 && <p className="fine-print">Only self is available right now. Add spouse or children in your account profile to show them here.</p>}
                    {memberError && <p className="form-error">{memberError}</p>}
                    {memberSaved && <p className="success">Registration submitted. Admin will review and approve it before payment is completed.</p>}
                    <button className="blue-submit submit-with-loader" type="submit" disabled={!user || memberSubmitting}>
                      {memberSubmitting && <Loader2 className="spin-icon" size={17} aria-hidden="true" />}
                      {memberSubmitting ? tr('Registering...') : tr('Register')}
                    </button>
                  </form>
                )}
                {showGuestForm && (
                  <form className="guest-registration-form" onSubmit={handleGuestSubmit}>
                    <h3>{tr('Guest Registration')}</h3>
                    <div className="form-two">
                      <label>First name <input name="firstName" required minLength="2" maxLength="40" /></label>
                      <label>Last name <input name="lastName" required minLength="2" maxLength="40" /></label>
                    </div>
                    <label>Student / participant name <input name="studentName" maxLength="80" placeholder="Leave blank if same as parent" /></label>
                    <div className="form-two">
                      <label>Email <input name="email" type="email" required /></label>
                      <label>Phone <input name="phone" type="tel" placeholder="425 555 0100" /></label>
                    </div>
                    {guestError && <p className="form-error">{guestError}</p>}
                    {guestSaved && <p className="success">Guest registration submitted. Admin will review and approve it before payment is completed.</p>}
                    <button className="button primary submit-with-loader" type="submit" disabled={guestSubmitting}>
                      {guestSubmitting && <Loader2 className="spin-icon" size={17} aria-hidden="true" />}
                      {guestSubmitting ? tr('Registering...') : tr('Submit Registration')}
                    </button>
                  </form>
                )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {registrationToast && (
        <div className={`registration-toast is-${registrationToast.type}`} role="status" aria-live="polite">
          <CheckCircle2 size={20} />
          <div>
            <strong>{registrationToast.title}</strong>
            <span>{registrationToast.message}</span>
          </div>
          <button type="button" aria-label="Close message" onClick={() => setRegistrationToast(null)}><X size={16} /></button>
        </div>
      )}
    </>
  );
}

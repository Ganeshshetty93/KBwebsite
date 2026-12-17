import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, CreditCard, HeartPulse, HandHeart, Landmark, ShieldAlert, UsersRound } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { appendRecordAsync, readJson, writeJson } from '../utils/storage.js';
import { apiCapturePayPalOrder, apiCreatePayPalOrder, apiGetPayPalDonateLink, apiReadRecords } from '../utils/api.js';
import { cleanText, firstError, validateAmount, validateEmail, validateRequired } from '../utils/validation.js';

const amounts = [50, 80, 100, 250];
const fallbackDonateLink = 'https://www.paypal.com/donate?token=yXa3TfA1QxdZl-dL-PRMtJzuNTDf_55QcI_FQp48Twwc1UBYepRrXg79VpA_BqL2NoCnFjuGg9CrKgMJ';
const defaultFundraiser = {
  id: 'default-kb-paata-shaale',
  title: 'KB Paata Shaale',
  category: 'Education',
  beneficiary: 'Kannada Bharati students',
  purpose: 'Support Kannada language learning, books, curriculum, online classroom tools, and student program access.',
  goal: 5000,
  raised: 0,
  deadline: '2027-06-30',
  status: 'Active',
  photo: ''
};

const causeIcons = {
  Education: BookOpen,
  Health: HeartPulse,
  Emergency: ShieldAlert,
  Community: UsersRound,
  Memorial: Landmark,
  Other: HandHeart
};

const donationNotes = {
  en: {
    body: 'We strive to make sure that almost 100% of all donations get spent on projects for promoting and preserving language, arts and cultural traditions of India in USA. Our administrative expenses are kept to a bare minimum with the support and help from our amazing volunteers.',
    tax: 'Donations made to Kannada Bharati are tax-deductible in the US under Section 501(c)(3) of the IRS Code.'
  },
  kn: {
    body: 'ನಿಮ್ಮ ದೇಣಿಗೆಯ ಬಹುಪಾಲು ಅಮೆರಿಕಾದಲ್ಲಿ ಭಾರತೀಯ ಭಾಷೆ, ಕಲೆ ಮತ್ತು ಸಾಂಸ್ಕೃತಿಕ ಪರಂಪರೆಯನ್ನು ಉತ್ತೇಜಿಸುವ ಯೋಜನೆಗಳಿಗೆ ಬಳಸಲಾಗುತ್ತದೆ.',
    tax: 'ಕನ್ನಡ ಭಾರತಿಗೆ ನೀಡುವ ದೇಣಿಗೆಗಳು US Section 501(c)(3) ಅಡಿಯಲ್ಲಿ ತೆರಿಗೆ ವಿನಾಯಿತಿಗೆ ಅರ್ಹವಾಗಿವೆ.'
  }
};

const supportContent = {
  en: {
    eyebrow: 'Support us',
    title: 'Help Kannada Bharati grow',
    intro: 'Kannada Bharati is a volunteer-led non-profit organization registered in the State of Washington.',
    taxId: 'Washington Tax ID: 81-4636537',
    mission: 'We unite the Kannada diaspora and promote the art, literature, culture, and traditional values of Karnataka.',
    invitation: 'You can support our cause with a donation, your time, or your expertise. Funds collected through donations are used for projects and events that advance our mission.',
    together: 'Together, we can make a difference.',
    helpsTitle: 'Your support helps with',
    checkTitle: 'Donate by check',
    checkIntro: 'Please make your check payable to Kannada Bharati and mail it to:',
    cardNote: 'Debit and credit cards are processed securely through PayPal.'
  },
  kn: {
    eyebrow: 'ನಮ್ಮನ್ನು ಬೆಂಬಲಿಸಿ',
    title: 'ಕನ್ನಡ ಭಾರತಿಯ ಬೆಳವಣಿಗೆಗೆ ಕೈಜೋಡಿಸಿ',
    intro: 'ಕನ್ನಡ ಭಾರತಿ ವಾಷಿಂಗ್ಟನ್ ರಾಜ್ಯದಲ್ಲಿ ನೋಂದಾಯಿತ ಸ್ವಯಂಸೇವಕ-ನಿರ್ವಹಿತ ಲಾಭರಹಿತ ಸಂಸ್ಥೆಯಾಗಿದೆ.',
    taxId: 'Washington Tax ID: 81-4636537',
    mission: 'ನಾವು ಕನ್ನಡ ಸಮುದಾಯವನ್ನು ಒಗ್ಗೂಡಿಸಿ ಕರ್ನಾಟಕದ ಕಲೆ, ಸಾಹಿತ್ಯ, ಸಂಸ್ಕೃತಿ ಮತ್ತು ಪರಂಪರೆಯ ಮೌಲ್ಯಗಳನ್ನು ಉತ್ತೇಜಿಸುತ್ತೇವೆ.',
    invitation: 'ನೀವು ದೇಣಿಗೆ, ಸಮಯ ಅಥವಾ ನಿಮ್ಮ ಪರಿಣತಿಯ ಮೂಲಕ ನಮ್ಮ ಉದ್ದೇಶವನ್ನು ಬೆಂಬಲಿಸಬಹುದು. ದೇಣಿಗೆಯ ಹಣವನ್ನು ನಮ್ಮ ಧ್ಯೇಯಕ್ಕೆ ನೆರವಾಗುವ ಯೋಜನೆಗಳು ಮತ್ತು ಕಾರ್ಯಕ್ರಮಗಳಿಗೆ ಬಳಸಲಾಗುತ್ತದೆ.',
    together: 'ಒಟ್ಟಾಗಿ ನಾವು ಬದಲಾವಣೆ ತರಬಹುದು.',
    helpsTitle: 'ನಿಮ್ಮ ಬೆಂಬಲ ಸಹಾಯ ಮಾಡುವ ಕ್ಷೇತ್ರಗಳು',
    checkTitle: 'ಚೆಕ್ ಮೂಲಕ ದೇಣಿಗೆ',
    checkIntro: 'ಚೆಕ್ ಅನ್ನು Kannada Bharati ಹೆಸರಿಗೆ ಬರೆಯಿರಿ ಮತ್ತು ಈ ವಿಳಾಸಕ್ಕೆ ಕಳುಹಿಸಿ:',
    cardNote: 'ಡೆಬಿಟ್ ಮತ್ತು ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ ಪಾವತಿಗಳನ್ನು PayPal ಮೂಲಕ ಸುರಕ್ಷಿತವಾಗಿ ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲಾಗುತ್ತದೆ.'
  }
};

function withDefaultFundraiser(records) {
  const activeRecords = Array.isArray(records) ? records : [];
  if (activeRecords.some((record) => record.id === defaultFundraiser.id || record.title === defaultFundraiser.title)) {
    return activeRecords;
  }

  return [defaultFundraiser, ...activeRecords];
}

export default function Donate() {
  const [selected, setSelected] = useState(80);
  const [custom, setCustom] = useState('');
  const [fundraisers, setFundraisers] = useState(() => withDefaultFundraiser(readJson('kb-admin-fundraisers', [])));
  const [selectedCause, setSelectedCause] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [hostedPayment, setHostedPayment] = useState({ donateUrl: fallbackDonateLink, environment: 'unknown' });
  const donationFormRef = useRef(null);
  const { language, t } = useLanguage();
  const support = supportContent[language] || supportContent.en;
  const causes = useMemo(() => fundraisers.filter((cause) => cause.status !== 'Completed'), [fundraisers]);
  const publicFundraisers = useMemo(() => causes.filter((cause) => cause.id !== defaultFundraiser.id), [causes]);
  const selectedCauseRecord = causes.find((item) => item.id === selectedCause) || causes[0];

  useEffect(() => {
    let ignore = false;
    apiReadRecords('kb-admin-fundraisers')
      .then((records) => {
        if (!ignore) {
          const fallbackRecords = readJson('kb-admin-fundraisers', []);
          const nextRecords = withDefaultFundraiser(records.length ? records : fallbackRecords);
          setFundraisers(nextRecords);
          if (!selectedCause && nextRecords.length) {
            setSelectedCause(nextRecords[0].id);
          }
        }
      })
      .catch(() => {
        const records = withDefaultFundraiser(readJson('kb-admin-fundraisers', []));
        if (!ignore) {
          setFundraisers(records);
          if (!selectedCause && records.length) {
            setSelectedCause(records[0].id);
          }
        }
      });

    return () => {
      ignore = true;
    };
  }, [selectedCause]);

  useEffect(() => {
    let ignore = false;
    apiGetPayPalDonateLink()
      .then((config) => {
        if (!ignore && config?.donateUrl) setHostedPayment(config);
      })
      .catch(() => {
        if (!ignore) setHostedPayment({ donateUrl: fallbackDonateLink, environment: 'unknown' });
      });

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const isDonationReturn = params.get('paypalDonation') === '1';
    const isDonationCancel = params.get('paypalCancel') === '1';
    const orderId = params.get('token') || params.get('orderId');
    const donationId = params.get('donationId');

    if (isDonationCancel) {
      setMessage('');
      setError(language === 'kn' ? 'PayPal ಪಾವತಿ ರದ್ದುಪಡಿಸಲಾಗಿದೆ.' : 'PayPal payment was cancelled.');
      window.history.replaceState(null, '', window.location.pathname);
      return;
    }

    if (!isDonationReturn || !orderId) return;

    let ignore = false;
    setPaymentProcessing(true);
    setMessage(language === 'kn' ? 'PayPal ಪಾವತಿ ದೃಢೀಕರಿಸಲಾಗುತ್ತಿದೆ...' : 'Confirming PayPal payment...');
    setError('');

    apiCapturePayPalOrder(orderId, { donationId })
      .then((result) => {
        if (ignore) return;
        const existing = readJson('kb-donation-submissions', []);
        writeJson('kb-donation-submissions', existing.map((item) => (
          item.id === donationId
            ? {
                ...item,
                paymentStatus: 'Paid',
                paypalOrderId: result.orderId,
                paypalCaptureId: result.captureId
              }
            : item
        )));
        window.dispatchEvent(new Event('kb-data-change'));
        setMessage(language === 'kn' ? 'ದೇಣಿಗೆ ಪಾವತಿ ಯಶಸ್ವಿಯಾಗಿದೆ.' : 'Donation payment completed successfully.');
        window.history.replaceState(null, '', window.location.pathname);
      })
      .catch((captureError) => {
        if (!ignore) setError(captureError.message || 'PayPal payment could not be confirmed.');
      })
      .finally(() => {
        if (!ignore) setPaymentProcessing(false);
      });

    return () => {
      ignore = true;
    };
  }, [language]);

  function createPayPalWindow() {
    const width = Math.min(620, window.screen?.availWidth || 620);
    const height = Math.min(820, window.screen?.availHeight || 820);
    const left = Math.max(0, ((window.screen?.availWidth || width) - width) / 2);
    const top = Math.max(0, ((window.screen?.availHeight || height) - height) / 2);
    const popup = window.open(
      'about:blank',
      'kb-paypal-checkout',
      `popup=yes,width=${Math.round(width)},height=${Math.round(height)},left=${Math.round(left)},top=${Math.round(top)},resizable=yes,scrollbars=yes`
    );

    if (popup) {
      popup.document.title = 'Opening PayPal';
      const status = popup.document.createElement('p');
      status.textContent = 'Preparing your secure PayPal checkout...';
      status.style.cssText = 'font:600 16px system-ui,sans-serif;color:#073f3c;padding:32px;text-align:center';
      popup.document.body.appendChild(status);
      popup.focus();
    }

    return popup;
  }

  function openPayPalCheckout(url, checkoutWindow) {
    if (checkoutWindow && !checkoutWindow.closed) {
      checkoutWindow.location.replace(url);
      checkoutWindow.focus();
      return true;
    }

    window.location.assign(url);
    return false;
  }

  function checkoutUrlForMode(url, paymentMode) {
    if (paymentMode !== 'card') return url;
    try {
      const checkoutUrl = new URL(url);
      checkoutUrl.searchParams.set('fundingSource', 'card');
      checkoutUrl.searchParams.set('payment_source', 'card');
      return checkoutUrl.toString();
    } catch {
      const separator = String(url).includes('?') ? '&' : '?';
      return `${url}${separator}fundingSource=card&payment_source=card`;
    }
  }

  async function startDonationPayment(form, paymentMode = 'paypal') {
    if (!form) return;
    const payload = Object.fromEntries(new FormData(form).entries());
    const amount = Number(custom || selected);
    const customCause = cleanText(payload.causeDetails);
    const cause = selectedCauseRecord;
    const causeTitle = customCause || cause?.title || '';
    setMessage('');
    setError('');
    const validationError = firstError([
      validateRequired(payload.name, 'Name'),
      validateEmail(payload.email),
      validateRequired(causeTitle, 'Donation cause'),
      validateAmount(amount, 'Donation amount', { min: 1 })
    ]);

    if (validationError) {
      setError(validationError);
      return;
    }

    if (!causeTitle) {
      setError(language === 'kn' ? 'ದಯವಿಟ್ಟು ದೇಣಿಗೆ ಉದ್ದೇಶವನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಬರೆಯಿರಿ.' : 'Please select or type a donation cause.');
      return;
    }

    const checkoutWindow = createPayPalWindow();
    setPaymentProcessing(true);

    try {
      const donationRecord = await appendRecordAsync('kb-donation-submissions', {
        ...Object.fromEntries(Object.entries(payload).map(([key, value]) => [key, cleanText(value)])),
        causeId: cause?.id || null,
        cause: causeTitle,
        paymentStatus: 'Pending payment',
        amount
      });
      const returnParams = new URLSearchParams({ paypalDonation: '1' });
      const cancelParams = new URLSearchParams({ paypalCancel: '1' });

      if (donationRecord?.id) {
        returnParams.set('donationId', donationRecord.id);
        cancelParams.set('donationId', donationRecord.id);
      }

      const returnUrl = `${window.location.origin}${window.location.pathname}?${returnParams.toString()}`;
      const cancelUrl = `${window.location.origin}${window.location.pathname}?${cancelParams.toString()}`;
      const order = await apiCreatePayPalOrder({
        donationId: donationRecord?.id,
        amount,
        cause: causeTitle,
        name: payload.name,
        email: payload.email,
        landingPage: paymentMode === 'card' ? 'BILLING' : 'LOGIN',
        returnUrl,
        cancelUrl
      });

      if (!order.approvalUrl) {
        throw new Error('PayPal approval link was not returned.');
      }

      const sandbox = hostedPayment?.environment === 'sandbox';
      setMessage(language === 'kn'
        ? `PayPal${sandbox ? ' Sandbox' : ''} ಗೆ ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ: $${amount}.`
        : `Opening PayPal${sandbox ? ' Sandbox' : ''} for $${amount}.`);
      openPayPalCheckout(checkoutUrlForMode(order.approvalUrl, paymentMode), checkoutWindow);
      form.reset();
      setCustom('');
      setPaymentProcessing(false);
    } catch (paymentError) {
      const hostedUrl = hostedPayment?.donateUrl || fallbackDonateLink;
      setError(paymentError.message || 'PayPal checkout could not be started.');
      setMessage(language === 'kn' ? 'PayPal hosted donation ಪುಟವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ.' : 'Opening the Kannada Bharati hosted PayPal donation page.');
      openPayPalCheckout(hostedUrl, checkoutWindow);
      setPaymentProcessing(false);
    }
  }

  async function handleDonate(event) {
    event.preventDefault();
    await startDonationPayment(event.currentTarget, 'paypal');
  }

  function chooseCause(causeId) {
    setSelectedCause(causeId);
    donationFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return (
    <>
      <PageHero
        eyebrow={t('donateEyebrow')}
        title={t('donateTitle')}
        text={t('donateText')}
        className="donate-hero"
      />
      <section className="section fundraising-section">
        <div className="section-toolbar">
          <div>
            <p className="eyebrow">{language === 'kn' ? 'ನಿಧಿ ಸಂಗ್ರಹ' : 'Fund raising'}</p>
            <h2>{language === 'kn' ? 'ನಿಮ್ಮ ದೇಣಿಗೆ ಯಾವ ಉದ್ದೇಶಕ್ಕೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ' : 'Choose the cause your donation supports'}</h2>
          </div>
          <p>
            {language === 'kn'
              ? 'ನಿರ್ವಾಹಕರು ಶಿಕ್ಷಣ, ಆರೋಗ್ಯ ಅಥವಾ ತುರ್ತು ಅಗತ್ಯಗಳಿಗೆ ನಿಧಿ ಸಂಗ್ರಹ ಆರಂಭಿಸಿದಾಗ ಇಲ್ಲಿ ಕಾಣುತ್ತದೆ.'
              : 'Admin-created education, health, emergency, and community causes appear here for direct donation.'}
          </p>
        </div>
        {publicFundraisers.length === 0 ? (
          <div className="empty-fundraising">
            <strong>{language === 'kn' ? 'ಈಗ ಯಾವುದೇ ನಿಧಿ ಸಂಗ್ರಹ ಇಲ್ಲ.' : 'No active fundraising causes yet.'}</strong>
            <span>{language === 'kn' ? 'ನಿರ್ವಾಹಕರು ಹೊಸ cause ಸೇರಿಸಿದ ನಂತರ ಅದು ಇಲ್ಲಿ ಕಾಣುತ್ತದೆ.' : 'When admin adds a new cause, it will appear here for donation.'}</span>
          </div>
        ) : (
          <div className="fundraising-grid">
            {publicFundraisers.map((cause, index) => {
              const Icon = causeIcons[cause.category] || HandHeart;
              const progress = cause.goal > 0 ? Math.min(Math.round((cause.raised / cause.goal) * 100), 100) : 0;

              return (
                <button
                  className={`fundraising-card ${selectedCauseRecord?.id === cause.id ? 'is-active' : ''}`}
                  key={cause.id || cause.title}
                  onClick={() => chooseCause(cause.id)}
                  style={{ '--delay': `${index * 80}ms`, '--progress': `${progress}%` }}
                  type="button"
                >
                  {cause.photo && <img className="fundraising-photo" src={cause.photo} alt={cause.title} />}
                  <span className="fundraising-icon"><Icon size={22} /></span>
                  <small className="fundraising-category">{cause.category || 'Cause'}</small>
                  <strong>{cause.title}</strong>
                  {cause.beneficiary && <em>For {cause.beneficiary}</em>}
                  <span>{cause.purpose}</span>
                  <span className="fundraising-progress" aria-label={`${progress}% raised`}>
                    <span />
                  </span>
                  <small>${Number(cause.raised || 0).toLocaleString()} raised of ${Number(cause.goal || 0).toLocaleString()}</small>
                  {cause.deadline && <small>Needed by {new Date(`${cause.deadline}T00:00:00`).toLocaleDateString()}</small>}
                </button>
              );
            })}
          </div>
        )}
      </section>
      <section className="section two-column">
        <div className="donate-support-copy">
          <p className="eyebrow">{support.eyebrow}</p>
          <h2>{support.title}</h2>
          <p>{support.intro}</p>
          <p className="support-tax-id">{support.taxId}</p>
          <p>{support.mission}</p>
          <p>{support.invitation}</p>
          <p className="support-together">{support.together}</p>
          <h3>{support.helpsTitle}</h3>
          <ul className="check-list">
            <li>Kannada language education</li>
            <li>Classroom and venue costs</li>
            <li>Community events and performances</li>
            <li>Student showcases and volunteer operations</li>
          </ul>
          <article className="donation-check-card">
            <div>
              <h3>{support.checkTitle}</h3>
              <p>{support.checkIntro}</p>
              <address>
                Kannada Bharati<br />
                PO Box 7294<br />
                Bellevue, WA 98008
              </address>
            </div>
          </article>
        </div>
        <form className="donation-panel" onSubmit={handleDonate} ref={donationFormRef}>
          <div className="donation-purpose-note">
            <p>{donationNotes[language].body}</p>
            <strong>{donationNotes[language].tax}</strong>
          </div>
          <label>
            {t('donationName')}
            <input name="name" placeholder="Your name" required />
          </label>
          <label>
            {t('email')}
            <input name="email" type="email" placeholder="you@example.com" required />
          </label>
          <label>
            {language === 'kn' ? 'ದೇಣಿಗೆ ಉದ್ದೇಶ' : 'Donation cause'}
            <select name="causeId" value={selectedCauseRecord?.id || ''} onChange={(event) => setSelectedCause(event.target.value)}>
              <option value="" disabled>{language === 'kn' ? 'ಉದ್ದೇಶ ಆಯ್ಕೆಮಾಡಿ' : 'Select a cause'}</option>
              {causes.map((cause) => (
                <option key={cause.id} value={cause.id}>{cause.title}</option>
              ))}
            </select>
          </label>
          <label>
            {language === 'kn' ? 'ಉದ್ದೇಶವನ್ನು ಬರೆಯಿರಿ' : 'Type cause / details'}
            <textarea name="causeDetails" placeholder={language === 'kn' ? 'ದೇಣಿಗೆ ಉದ್ದೇಶವನ್ನು ಬರೆಯಿರಿ' : 'Type a custom cause or details'} />
          </label>
          <div className="amount-row">
            {amounts.map((amount) => (
              <button
                key={amount}
                type="button"
                className={selected === amount && !custom ? 'is-selected' : ''}
                onClick={() => {
                  setSelected(amount);
                  setCustom('');
                }}
              >
                ${amount}
              </button>
            ))}
          </div>
          <label>
            {t('donationAmount')}
            <input
              value={custom}
              onChange={(event) => setCustom(event.target.value)}
              type="number"
              min="1"
              step="1"
              placeholder="Enter amount"
            />
          </label>
          <div className="paypal-smart-buttons" aria-label={language === 'kn' ? 'PayPal ಪಾವತಿ ಆಯ್ಕೆಗಳು' : 'PayPal payment options'}>
            {hostedPayment?.environment === 'sandbox' && (
              <p className="payment-mode-notice">
                <strong>PayPal test mode</strong>
                <span>Use a PayPal Sandbox buyer account. Real PayPal accounts and cards will not work until live credentials are configured.</span>
              </p>
            )}
            <button className="paypal-smart-button paypal-smart-button-primary" type="submit" disabled={paymentProcessing}>
              {paymentProcessing ? (
                <span>{language === 'kn' ? 'ತೆರೆಯಲಾಗುತ್ತಿದೆ...' : 'Opening...'}</span>
              ) : (
                <span>{language === 'kn' ? 'ಉಳಿಸಿ ಮತ್ತು ಪಾವತಿಸಿ' : hostedPayment?.environment === 'sandbox' ? 'Test with PayPal Sandbox' : 'Save and Pay'}</span>
              )}
            </button>
            <button
              className="paypal-smart-button paypal-smart-button-card"
              type="button"
              disabled={paymentProcessing}
              onClick={() => startDonationPayment(donationFormRef.current, 'card')}
            >
              <CreditCard size={26} />
              <span>{language === 'kn' ? 'ಡೆಬಿಟ್ ಅಥವಾ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್' : 'Debit or Credit Card'}</span>
            </button>
            <small className="paypal-powered">
              Powered by <strong>PayPal</strong>
            </small>
            <small className="paypal-card-note">{support.cardNote}</small>
          </div>
          {hostedPayment && hostedPayment.environment !== 'sandbox' && (
            <a
              className="paypal-hosted-link"
              href={hostedPayment.donateUrl || fallbackDonateLink}
              rel="noreferrer"
              target="_blank"
            >
              <span>{language === 'kn' ? 'Hosted PayPal ದೇಣಿಗೆ' : 'Hosted PayPal donation'}</span>
              <small>{language === 'kn' ? 'ಹಳೆಯ Kannada Bharati PayPal ಬಟನ್' : `Legacy button ${hostedPayment.legacyHostedButtonId || 'EY5YVURQPDWEE'}`}</small>
            </a>
          )}
          {error && <p className="form-error">{error}</p>}
          {message && <p className="success">{message}</p>}
        </form>
      </section>
    </>
  );
}

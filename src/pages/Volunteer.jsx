import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import PageHeroCarousel from '../components/EventHeroCarousel.jsx';
import FormPanel from '../components/FormPanel.jsx';
import ModalTitle from '../components/ModalTitle.jsx';
import { volunteerAreas } from '../data/siteData.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { readJson } from '../utils/storage.js';
import { apiReadSiteSetting } from '../utils/api.js';

const defaultVolunteerGoogleForm = {
  enabled: false,
  url: 'https://docs.google.com/forms/d/e/1FAIpQLSc1etxiGQgKR7XKhpSBd5UuLR-9-_0KDmxg7Zxd98RXK1w2Kg/viewform?embedded=true'
};

function normalizeGoogleForm(setting = defaultVolunteerGoogleForm) {
  return {
    enabled: setting.enabled === true || setting.enabled === 'true' || setting.enabled === 'Yes' || setting.enabled === 1,
    url: String(setting.url || defaultVolunteerGoogleForm.url).trim()
  };
}

function googleFormEmbedUrl(url) {
  if (!url) return '';
  const separator = url.includes('?') ? '&' : '?';
  return url.includes('embedded=true') ? url : `${url}${separator}embedded=true`;
}

export default function Volunteer() {
  const { t, tr } = useLanguage();
  const [googleForm, setGoogleForm] = useState(() => normalizeGoogleForm(readJson('kb-volunteer-google-form', defaultVolunteerGoogleForm)));
  const [showGoogleForm, setShowGoogleForm] = useState(false);
  const isGoogleFormEnabled = Boolean(googleForm.enabled && googleForm.url);
  const embedUrl = googleFormEmbedUrl(googleForm.url);

  useEffect(() => {
    let ignore = false;
    apiReadSiteSetting('volunteer-google-form')
      .then((setting) => {
        if (ignore) return;
        const normalized = normalizeGoogleForm(setting || defaultVolunteerGoogleForm);
        setGoogleForm(normalized);
      })
      .catch(() => {});

    function syncSettings() {
      setGoogleForm(normalizeGoogleForm(readJson('kb-volunteer-google-form', defaultVolunteerGoogleForm)));
    }

    window.addEventListener('kb-data-change', syncSettings);
    window.addEventListener('storage', syncSettings);
    return () => {
      ignore = true;
      window.removeEventListener('kb-data-change', syncSettings);
      window.removeEventListener('storage', syncSettings);
    };
  }, []);

  return (
    <>
      <PageHeroCarousel
        pageKey="volunteer"
        eyebrow={t('navVolunteer')}
        title={t('volunteerTitle')}
        text={t('volunteerText')}
        className="volunteer-hero"
        />
      <section className="section two-column">
        <div>
          <h2>{t('waysToHelp')}</h2>
          <div className="tag-cloud">
            {volunteerAreas.map((area) => <span key={area}>{area}</span>)}
          </div>
          <article className="volunteer-google-card">
            <p className="eyebrow">{tr('Volunteer Registration')}</p>
            <h3>{tr('Google Form registration')}</h3>
            <p>Admins can enable a Google Form for formal volunteer registration. When it is not enabled, the registration action remains unavailable.</p>
            {isGoogleFormEnabled ? (
              <button className="button primary" type="button" onClick={() => setShowGoogleForm(true)}>{tr('Open Google Form')}</button>
            ) : (
              <button className="button primary" type="button" disabled>{tr('Google Form Disabled')}</button>
            )}
          </article>
        </div>
        <FormPanel
          type="volunteer"
          submitLabel={tr('Send Volunteer Interest')}
          fields={[
            { name: 'name', label: tr('Name'), required: true, placeholder: tr('Your name') },
            { name: 'email', label: t('email'), type: 'email', required: true, placeholder: 'you@example.com' },
            { name: 'interest', label: tr('Volunteer interest'), type: 'select', required: true, options: volunteerAreas.map(tr) },
            { name: 'message', label: tr('Message'), type: 'textarea', placeholder: tr('Tell us how you would like to help') }
          ]}
        />
      </section>
      {showGoogleForm && isGoogleFormEnabled && (
        <div className="popup-backdrop volunteer-form-backdrop" role="presentation" onClick={() => setShowGoogleForm(false)}>
          <div
            className="popup-panel volunteer-form-popup"
            role="dialog"
            aria-modal="true"
            aria-label="Volunteer Google Form registration"
            onClick={(event) => event.stopPropagation()}
          >
            <button className="popup-close" type="button" aria-label="Close Google Form" onClick={() => setShowGoogleForm(false)}>
              <X size={20} />
            </button>
            <div className="volunteer-form-popup-heading">
              <ModalTitle matchText="Volunteer registration">Volunteer registration</ModalTitle>
              <p>Complete the Kannada Bharati volunteer interest form below.</p>
            </div>
            <div className="google-form-frame-wrap">
              <iframe
                title="Kannada Bharati volunteer Google Form"
                src={embedUrl}
                loading="lazy"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

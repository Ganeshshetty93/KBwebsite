import { useEffect, useMemo, useState } from 'react';
import { Award, BookOpenCheck, ChevronLeft, ChevronRight, Gift, Globe2, HeartHandshake, Mail, Pause, Phone, Play, ShoppingCart, Sparkles, UsersRound, X } from 'lucide-react';
import PageHeroCarousel from '../components/EventHeroCarousel.jsx';
import ModalTitle from '../components/ModalTitle.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { apiReadAboutContent, apiReadSiteSetting } from '../utils/api.js';
import { defaultAboutContent, normalizeAboutContent } from '../utils/aboutContent.js';
import { defaultPaataTeachers, normalizePaataTeachers } from '../utils/paataTeachers.js';
import { readJson, writeJson } from '../utils/storage.js';

const aboutPaataFaqs = [
  {
    q: 'What is Kannada Bharati [KB]?',
    a: 'Kannada Bharati is a volunteer-led non-profit and a Washington Kannada Association (WAKA) serving Kannada families across the state. It promotes Karnataka’s cultural heritage through language classes, arts, dance, music, and community events.'
  },
  {
    q: 'What is Kannada Academy?',
    a: 'Kannada Academy is a non-profit organization dedicated to making Kannada an accessible, contemporary spoken language for everyday use.'
  },
  {
    q: 'What is Kannada Bharati Paata Shaale?',
    a: 'Kannada Bharati Paata Shaale teaches Kannada reading, writing, and speaking through structured lessons, weekly practice, homework support, and trained volunteer teachers.'
  },
  {
    q: 'How does Paata Shaale work?',
    a: 'Students learn through weekly online classes, Kannada Academy curriculum, guided homework, and assessments during the school year.'
  }
];

const storyItems = [
  {
    title: 'Art',
    image: '/assets/about/art.png',
    text: 'Art helps children process the world around them and express their interpretations with creativity, imagination, and confidence.'
  },
  {
    title: 'Dance',
    image: '/assets/about/dance.png',
    text: 'Students are introduced to Indian dance, including film dance and classical Bharatanatya foundations.'
  },
  {
    title: 'Drama',
    image: '/assets/about/drama.png',
    text: 'Drama builds confidence, stage presence, voice, creative self-expression, and teamwork for students of all ages.'
  },
  {
    title: 'Music',
    image: '/assets/about/music.png',
    text: 'Students can learn and embrace music through Hindustani, Carnatic, and devotional traditions for different age groups.'
  },
  {
    title: 'Yoga',
    image: '/assets/about/yoga.png',
    text: 'Yoga builds a sturdy foundation through guided practice, flexibility, balance, and mindful movement.'
  }
];

function AutoSlideTrack({ className, items, renderItem }) {
  const repeatedItems = [...items, ...items];
  return (
    <div className="about-auto-scroll">
      <div className={`${className} about-auto-track`} aria-live="off">
        {repeatedItems.map((item, index) => renderItem(item, `${item.id || item.name || item.title || index}-${index}`))}
      </div>
    </div>
  );
}

const sponsorShowcaseSlides = [
  { id: 'about-education-partners', name: 'Education Partners', level: 'Paata Shaale', note: 'Supporting Kannada learning and student programs.', shortLabel: 'EDU', accent: '#e5a51b', softAccent: '#fff0bd' },
  { id: 'about-cultural-partners', name: 'Cultural Partners', level: 'Arts and Events', note: 'Helping bring music, dance, theatre, and traditions to the community.', shortLabel: 'ART', accent: '#c41230', softAccent: '#ffd9df' },
  { id: 'about-community-partners', name: 'Community Partners', level: 'Local Support', note: 'Working with volunteers and families to strengthen our programs.', shortLabel: 'COMM', accent: '#08736b', softAccent: '#cdeee8' },
  { id: 'about-sponsor-invitation', name: 'Become a Sponsor', level: 'Partner With Us', note: 'Support language, arts, education, and cultural experiences.', shortLabel: 'JOIN', accent: '#7447a8', softAccent: '#eadcff' }
];

function AboutCoverFlow({ items, label, className = '', renderItem, onActivate }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);

  const move = (direction) => {
    if (!items.length) return;
    setActiveIndex((current) => (current + direction + items.length) % items.length);
  };

  useEffect(() => {
    if (isPaused || isInteracting || items.length < 2) return undefined;
    const timer = window.setInterval(() => move(1), 4400);
    return () => window.clearInterval(timer);
  }, [isPaused, isInteracting, items.length]);

  useEffect(() => {
    if (activeIndex < items.length) return;
    setActiveIndex(0);
  }, [activeIndex, items.length]);

  if (!items.length) return null;

  const offsetFromActive = (index) => {
    let offset = index - activeIndex;
    const halfway = items.length / 2;
    if (offset > halfway) offset -= items.length;
    if (offset < -halfway) offset += items.length;
    return offset;
  };

  return (
    <div
      className={`about-cover-flow ${className}`.trim()}
      aria-label={label}
      onMouseEnter={() => setIsInteracting(true)}
      onMouseLeave={() => setIsInteracting(false)}
      onFocus={() => setIsInteracting(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsInteracting(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') move(-1);
        if (event.key === 'ArrowRight') move(1);
      }}
    >
      <div className="about-cover-stage">
        {items.map((item, index) => {
          const offset = offsetFromActive(index);
          const distance = Math.abs(offset);
          const isActive = index === activeIndex;
          return (
            <div
              className={`about-cover-item${isActive ? ' is-active' : ''}${distance > 3 ? ' is-hidden' : ''}`}
              key={item.id || `${item.name || item.title || label}-${index}`}
              onClickCapture={(event) => {
                if (isActive) return;
                event.preventDefault();
                event.stopPropagation();
                setActiveIndex(index);
              }}
              onDoubleClick={() => isActive && onActivate?.(item)}
              style={{
                '--cover-offset': offset,
                '--cover-distance': distance,
                '--about-accent': item.accent || '#e5a51b',
                '--about-soft-accent': item.softAccent || '#fff3ce',
                zIndex: items.length - distance
              }}
            >
              {renderItem(item, isActive)}
            </div>
          );
        })}
      </div>
      {items.length > 1 && (
        <div className="about-cover-controls" aria-label={`${label} controls`}>
          <button type="button" onClick={() => move(-1)} aria-label="Previous slide"><ChevronLeft size={20} /></button>
          <div className="about-cover-dots" role="tablist" aria-label={`Choose ${label} slide`}>
            {items.map((item, index) => (
              <button
                className={index === activeIndex ? 'is-active' : ''}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                aria-label={`Show ${item.name || item.title || `slide ${index + 1}`}`}
                key={item.id || `about-dot-${index}`}
                onClick={() => setActiveIndex(index)}
              />
            ))}
          </div>
          <button type="button" onClick={() => setIsPaused((current) => !current)} aria-label={isPaused ? 'Play carousel' : 'Pause carousel'}>
            {isPaused ? <Play size={17} /> : <Pause size={17} />}
          </button>
          <button type="button" onClick={() => move(1)} aria-label="Next slide"><ChevronRight size={20} /></button>
        </div>
      )}
    </div>
  );
}

export default function About() {
  const { t, tr, language } = useLanguage();
  const [aboutContent, setAboutContent] = useState(() => normalizeAboutContent(readJson('kb-about-content', defaultAboutContent)));
  const [activeSection, setActiveSection] = useState('currentCommittee');
  const [activeFaq, setActiveFaq] = useState(0);
  const [paataTeachers, setPaataTeachers] = useState(() => normalizePaataTeachers(readJson('kb-paata-teachers', defaultPaataTeachers)));
  const [activeSponsor, setActiveSponsor] = useState(null);
  const [activeDetailTab, setActiveDetailTab] = useState('about');
  const committeeSlides = [...aboutContent.currentCommittee, ...defaultAboutContent.currentCommittee]
    .filter((member, index, rows) => rows.findIndex((row) => row.id === member.id) === index)
    .slice(0, Math.max(3, aboutContent.currentCommittee.length));
  const sponsorSlides = [...aboutContent.sponsors, ...sponsorShowcaseSlides]
    .filter((sponsor, index, rows) => rows.findIndex((row) => row.id === sponsor.id) === index)
    .slice(0, Math.max(5, aboutContent.sponsors.length));
  const committeeCount = committeeSlides.length;
  const sponsorCount = sponsorSlides.length;
  const pastCount = aboutContent.pastCommittees.length;
  const teacherCount = paataTeachers.length;
  const sponsorBenefits = (sponsor) => String(sponsor.benefits || 'Community support|Cultural programs|Family connections')
    .split(/[|\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 4);
  const sponsorDisplayName = (sponsor) => {
    const name = String(sponsor.name || '').trim();
    const level = String(sponsor.level || '').trim();
    return name.length > 3 ? name : level.length > 3 ? level : 'Community Partner';
  };
  const sponsorHeroImage = (sponsor) => sponsor.banner || sponsor.photo || '';
  const sponsorContactDetails = (sponsor) => {
    const website = String(sponsor.website || '').trim();
    const email = String(sponsor.email || '').trim();
    const websiteHref = website
      ? (/^https?:\/\//i.test(website) ? website : `https://${website}`)
      : 'https://kannadabharati.org';
    return {
      websiteHref,
      websiteLabel: website ? website.replace(/^https?:\/\//i, '') : 'kannadabharati.org',
      email: email || 'support@kannadabharati.org',
      isSponsorWebsite: Boolean(website)
    };
  };
  const highlights = useMemo(() => [
    { label: tr('Committee members'), value: committeeCount, icon: UsersRound },
    { label: tr('Sponsors'), value: sponsorCount, icon: HeartHandshake },
    { label: tr('Past committees'), value: pastCount, icon: Award }
  ], [committeeCount, pastCount, sponsorCount, tr]);
  const sectionTabs = useMemo(() => [
    { key: 'currentCommittee', label: tr('Current Committee'), count: committeeCount, icon: UsersRound },
    { key: 'sponsors', label: tr('Our Sponsors'), count: sponsorCount, icon: HeartHandshake },
    { key: 'pastCommittees', label: tr('Past Committees'), count: pastCount, icon: Award },
    { key: 'paataTeachers', label: 'Paata Shaale Teachers', count: teacherCount, icon: BookOpenCheck }
  ], [committeeCount, pastCount, sponsorCount, teacherCount, tr]);

  useEffect(() => {
    let ignore = false;
    apiReadAboutContent()
      .then((setting) => {
        if (ignore) return;
        const normalized = normalizeAboutContent(setting);
        setAboutContent(normalized);
        writeJson('kb-about-content', normalized);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    apiReadSiteSetting('paata-teachers')
      .then((rows) => {
        if (ignore) return;
        const normalized = normalizePaataTeachers(rows);
        setPaataTeachers(normalized);
        writeJson('kb-paata-teachers', normalized);
      })
      .catch(() => {});
    return () => { ignore = true; };
  }, []);

  useEffect(() => {
    document.body.classList.toggle('sponsor-detail-open', Boolean(activeSponsor));
    return () => document.body.classList.remove('sponsor-detail-open');
  }, [activeSponsor]);

  return (
    <>
      <PageHeroCarousel
        pageKey="about"
        eyebrow={t('aboutEyebrow')}
        title={language === 'en' ? (
          <>
            <span className="about-hero-title-line">A cultural home for</span>
            <span className="about-hero-title-line"><em>Kannadigas</em> across Washington.</span>
          </>
        ) : t('aboutTitle')}
        text={t('aboutText')}
        className="about-hero"
      />
      <section className="section two-column">
        <div>
          <h2>{t('mission')}</h2>
          <p>{t('missionText')}</p>
        </div>
        <div className="info-stack">
          <article>
            <h3>{t('language')}</h3>
            <p>Kannada Paata Shaale helps children build confidence in reading, writing, and speaking Kannada.</p>
          </article>
          <article>
            <h3>{t('community')}</h3>
            <p>Volunteer-led events create a shared place for celebration, service, and belonging.</p>
          </article>
        </div>
      </section>

      <section className="about-program-details" aria-labelledby="about-program-details-title">
        <div className="about-program-details-copy">
          <p className="eyebrow">Program details</p>
          <h2 id="about-program-details-title">Built for families balancing weekends, school, and culture.</h2>
          <p>Classes are one hour per week and supported by online homework, assessments, teacher communication, and Kannada Academy material.</p>
        </div>
        <div className="about-program-detail-list">
          <article>
            <h3>Class format</h3>
            <p>Virtual Google Classroom with weekly Sunday sessions.</p>
          </article>
          <article>
            <h3>Student support</h3>
            <p>Homework and exams are completed online with teacher guidance.</p>
          </article>
          <article>
            <h3>Credit support</h3>
            <p>Advanced levels may support high-school credit pathways where applicable.</p>
          </article>
        </div>
      </section>

      <section className="section about-leadership-section" aria-labelledby="about-leadership-title">
        <div className="about-leadership-heading">
          <div>
            <p className="eyebrow">Our Community</p>
            <h2 id="about-leadership-title">Current <em>Committee</em></h2>
            <p>Meet our dedicated team working towards our community’s growth and cultural heritage.</p>
          </div>
          <button className="about-view-members" type="button" onClick={() => {
            setActiveSection('currentCommittee');
            document.getElementById('current-committee')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }}>
            {tr('View All Members')} <ChevronRight size={20} />
          </button>
          <div className="about-highlight-row">
            {highlights.map(({ label, value, icon: Icon }) => (
              <article key={label}>
                <Icon size={20} />
                <strong>{value}</strong>
                <span>{label}</span>
              </article>
            ))}
          </div>
        </div>

        <div className="about-anchor-tabs" role="tablist" aria-label="About sections">
          {sectionTabs.map(({ key, label, count, icon: Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeSection === key}
              className={activeSection === key ? 'is-active' : ''}
              onClick={() => setActiveSection(key)}
            >
              <Icon size={17} />
              <span>{label}</span>
              <strong>{count}</strong>
            </button>
          ))}
        </div>

        {activeSection === 'currentCommittee' && <div id="current-committee" className="about-directory-block committee-showcase active-about-panel" role="tabpanel">
          <div className="about-directory-title">
            <span><UsersRound size={18} /> Current Committee</span>
            <strong>{committeeCount}</strong>
          </div>
          <AboutCoverFlow
            className="is-committee"
            label="Current committee"
            items={committeeSlides}
            renderItem={(member) => (
              <article className="committee-card">
                <div className="committee-photo">
                  {member.photo ? <img src={member.photo} alt={member.name} /> : <UsersRound size={34} />}
                </div>
                <div>
                  <span>{member.role || 'Committee Member'}</span>
                  <h3>{member.name}</h3>
                  {member.bio && <p>{member.bio}</p>}
                  <div className="committee-contact">
                    {member.email && <a href={`mailto:${member.email}`}><Mail size={15} /> {member.email}</a>}
                    {member.phone && <a href={`tel:${member.phone}`}><Phone size={15} /> {member.phone}</a>}
                  </div>
                </div>
              </article>
            )}
          />
        </div>}

        {activeSection === 'paataTeachers' && <div id="paata-teachers" className="about-directory-block committee-showcase paata-teacher-showcase active-about-panel" role="tabpanel">
          <div className="about-directory-title">
            <span><BookOpenCheck size={18} /> Paata Shaale Teachers</span>
            <strong>{teacherCount}</strong>
          </div>
          <AboutCoverFlow
            className="is-committee"
            label="Paata Shaale teachers"
            items={paataTeachers}
            renderItem={(teacher) => (
              <article className="committee-card">
                <div className="committee-photo">
                  {teacher.photo ? <img src={teacher.photo} alt={teacher.name} /> : <BookOpenCheck size={34} />}
                </div>
                <div>
                  <span>{teacher.level || 'Paata Shaale'}</span>
                  <h3>{teacher.name || 'Paata Shaale Teacher'}</h3>
                  <strong className="paata-cover-role">{teacher.role || 'Kannada instructor'}</strong>
                  {teacher.bio && <p>{teacher.bio}</p>}
                  <div className="committee-contact">
                    {teacher.email && <a href={`mailto:${teacher.email}`}><Mail size={15} /> {teacher.email}</a>}
                    {teacher.phone && <a href={`tel:${teacher.phone}`}><Phone size={15} /> {teacher.phone}</a>}
                  </div>
                </div>
              </article>
            )}
          />
        </div>}

        {activeSection === 'sponsors' && <div id="our-sponsors" className="about-directory-block sponsor-block sponsor-showcase active-about-panel" role="tabpanel">
          <div className="about-directory-title">
            <span><HeartHandshake size={18} /> Our Sponsors</span>
            <strong>{sponsorCount}</strong>
          </div>
          <AboutCoverFlow
            className="is-sponsor"
            label="Our sponsors"
            items={sponsorSlides}
            renderItem={(sponsor, isActive) => {
              const hasDetails = Boolean(sponsor.name || sponsor.level || sponsor.note || sponsor.website);
              return (
                <button
                  className={hasDetails ? 'sponsor-card about-sponsor-card has-details' : 'sponsor-card about-sponsor-card image-only'}
                  type="button"
                  onClick={() => {
                    if (!isActive || !hasDetails) return;
                    setActiveDetailTab('about');
                    setActiveSponsor(sponsor);
                  }}
                  disabled={!hasDetails}
                  aria-label={isActive && hasDetails ? `View sponsor details for ${sponsor.name || sponsor.level || 'sponsor'}` : `Show ${sponsor.name || sponsor.level || 'sponsor'}`}
                >
                  <span className="sponsor-logo about-sponsor-logo">
                    {sponsor.photo
                      ? <img src={sponsor.photo} alt={sponsor.name || 'Sponsor logo'} />
                      : <span className="about-sponsor-placeholder-mark" aria-hidden="true">{sponsor.shortLabel || <Sparkles size={42} />}</span>}
                  </span>
                  <span className="about-cover-caption">
                    <strong>{sponsor.name || sponsor.level || 'Community sponsor'}</strong>
                    {sponsor.level && sponsor.name && <small>{sponsor.level}</small>}
                  </span>
                  {isActive && hasDetails && <span className="home-sponsor-detail-cue">View details</span>}
                </button>
              );
            }}
          />
        </div>}

        {activeSection === 'pastCommittees' && <div id="past-committees" className="about-directory-block past-showcase active-about-panel" role="tabpanel">
          <div className="about-directory-title">
            <span><Award size={18} /> Past Committees</span>
            <strong>{pastCount}</strong>
          </div>
          <AboutCoverFlow
            className="is-past"
            label="Past committees"
            items={aboutContent.pastCommittees}
            renderItem={(committee) => (
              <article className="past-committee-card">
                <div className="past-committee-image">
                  {committee.photo ? <img src={committee.photo} alt={committee.title || committee.term} /> : <Award size={32} />}
                </div>
                <div>
                  <span>{committee.term || 'Past Committee'}</span>
                  <h3>{committee.title || 'Committee team'}</h3>
                  {committee.members && <p>{committee.members}</p>}
                </div>
              </article>
            )}
          />
        </div>}
      </section>

      <section className="section about-story-section">
        <div className="about-story-heading">
          <p className="eyebrow">Programs</p>
          <h2>Explore arts and traditions across every generation</h2>
          <p>Being away from Karnataka does not stop us from staying rooted in our culture.</p>
        </div>

        <div className="about-story">
          {storyItems.map((item, index) => (
            <article className="story-item" key={item.title}>
              <div className="story-copy">
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
              <div className="story-marker">
                <img src={item.image} alt={`${item.title} program`} />
              </div>
            </article>
          ))}
          <div className="story-end">
            <span>Be part<br />of our<br />story.</span>
          </div>
        </div>
      </section>

      <section className="about-paata-faq" aria-labelledby="about-paata-faq-title">
        <div className="about-paata-faq-inner">
          <p className="eyebrow">FAQ</p>
          <h2 id="about-paata-faq-title">Frequently Asked Questions about<br />Kannada Bharati Paata Shaale</h2>
          <div className="about-paata-faq-list">
            {aboutPaataFaqs.map((item, index) => (
              <details key={item.q} open={activeFaq === index} onToggle={(event) => event.currentTarget.open && setActiveFaq(index)}>
                <summary><span>{activeFaq === index ? '⌄' : '›'}</span>{item.q}<b>{activeFaq === index ? '−' : '+'}</b></summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {activeSponsor && (
        <div className="sponsor-detail-modal" role="dialog" aria-modal="true" aria-label="Sponsor details" onClick={() => setActiveSponsor(null)}>
          <article className="sponsor-detail-card" onClick={(event) => event.stopPropagation()}>
            <button className="sponsor-detail-close" type="button" onClick={() => setActiveSponsor(null)} aria-label="Close sponsor details"><X size={20} /></button>
            <header className="sponsor-detail-hero">
              {sponsorHeroImage(activeSponsor) && <img className="sponsor-detail-banner" src={sponsorHeroImage(activeSponsor)} alt="" aria-hidden="true" />}
              <div className="sponsor-detail-image">
                {activeSponsor.photo ? <img src={activeSponsor.photo} alt={activeSponsor.name || 'Sponsor logo'} /> : <Sparkles size={54} />}
              </div>
              <div className="sponsor-detail-copy">
                {String(activeSponsor.level || '').trim().length > 3 && <span>{activeSponsor.level}</span>}
                <ModalTitle matchText="Sponsor details">{sponsorDisplayName(activeSponsor)}</ModalTitle>
                {activeSponsor.note && <p>{activeSponsor.note}</p>}
              </div>
            </header>
            <div className="sponsor-detail-tabs" role="tablist" aria-label="Sponsor information">
              <button className={activeDetailTab === 'about' ? 'is-active' : ''} type="button" role="tab" aria-selected={activeDetailTab === 'about'} onClick={() => setActiveDetailTab('about')}>{tr('About')}</button>
              <button className={activeDetailTab === 'benefits' ? 'is-active' : ''} type="button" role="tab" aria-selected={activeDetailTab === 'benefits'} onClick={() => setActiveDetailTab('benefits')}>{tr('Benefits')}</button>
              <button className={activeDetailTab === 'partnership' ? 'is-active' : ''} type="button" role="tab" aria-selected={activeDetailTab === 'partnership'} onClick={() => setActiveDetailTab('partnership')}>{tr('Our Partnership')}</button>
            </div>
            <div className="sponsor-detail-body">
              <section>
                {activeDetailTab === 'about' && <>
                  <h3>{tr('About')} {sponsorDisplayName(activeSponsor)}</h3>
                  <p>{activeSponsor.note || tr('A valued Kannada Bharati community partner.')}</p>
                  <div className="sponsor-benefits">
                    {sponsorBenefits(activeSponsor).map((benefit, index) => <span key={`${benefit}-${index}`}><Sparkles size={19} />{benefit}</span>)}
                  </div>
                </>}
                {activeDetailTab === 'benefits' && <>
                  <h3>{tr('Member benefits')}</h3>
                  <p>{activeSponsor.benefitsIntro || 'Enjoy the benefits made available through this Kannada Bharati community partnership.'}</p>
                  <div className="sponsor-benefit-list">
                    {sponsorBenefits(activeSponsor).map((benefit, index) => <div key={`${benefit}-${index}`}><Sparkles size={18} /><span><strong>{benefit}</strong><small>Available for our community members.</small></span></div>)}
                  </div>
                </>}
                {activeDetailTab === 'partnership' && <>
                  <h3>Our partnership</h3>
                  <p>{activeSponsor.partnershipText || activeSponsor.note || `${sponsorDisplayName(activeSponsor)} works alongside Kannada Bharati to strengthen cultural programs, community connections, and shared opportunities.`}</p>
                  <div className="sponsor-partnership-note"><HeartHandshake size={20} /><span>Supporting Kannada Bharati’s programs, families, and cultural heritage.</span></div>
                </>}
              </section>
              <aside className="sponsor-special-offer">
                <Gift size={26} />
                <h3>{activeSponsor.offerTitle || tr('Special Offer')}</h3>
                <p>{activeSponsor.offerText || 'Discover the benefits our community partners share with Kannada Bharati members.'}</p>
                <strong>{activeSponsor.couponCode || 'COMMUNITY'}</strong>
              </aside>
            </div>
            <footer className="sponsor-detail-footer">
              <div>
                <a href={sponsorContactDetails(activeSponsor).websiteHref} target="_blank" rel="noreferrer"><Globe2 size={18} />{sponsorContactDetails(activeSponsor).websiteLabel}</a>
                <a href={`mailto:${sponsorContactDetails(activeSponsor).email}`}><Mail size={18} />{sponsorContactDetails(activeSponsor).email}</a>
              </div>
              <a className="sponsor-visit-link" href={sponsorContactDetails(activeSponsor).websiteHref} target="_blank" rel="noreferrer"><ShoppingCart size={19} />{sponsorContactDetails(activeSponsor).isSponsorWebsite ? tr('Visit Website') : tr('Contact us')} <ChevronRight size={18} /></a>
            </footer>
          </article>
        </div>
      )}
    </>
  );
}

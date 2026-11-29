import { useEffect, useMemo, useState } from 'react';
import { Languages, Music2, Palette, PersonStanding } from 'lucide-react';
import PageHeroCarousel from '../components/EventHeroCarousel.jsx';
import ClassCard from '../components/ClassCard.jsx';
import { culturalClasses, paataShaaleLevels } from '../data/siteData.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { apiReadRecords } from '../utils/api.js';

const filters = ['All', 'Language', 'Music', 'Dance', 'Arts'];
const filterIcons = {
  Language: Languages,
  Music: Music2,
  Dance: PersonStanding,
  Arts: Palette
};
const fallbackClasses = [
  ...paataShaaleLevels.map((item) => ({
    ...item,
    category: 'Language',
    status: 'Online',
    date: 'Sep 13, 2026 - Jun 20, 2027',
    location: 'Virtual Google Classroom'
  })),
  ...culturalClasses
];

export default function Classes() {
  const [filter, setFilter] = useState('All');
  const [dbClasses, setDbClasses] = useState([]);
  const { t } = useLanguage();

  useEffect(() => {
    let ignore = false;
    apiReadRecords('kb-admin-classes')
      .then((records) => {
        if (!ignore) setDbClasses(records);
      })
      .catch(() => {
        if (!ignore) setDbClasses([]);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const allClasses = useMemo(() => {
    const records = dbClasses.length ? dbClasses : fallbackClasses;
    return records.filter((item) => {
      const status = String(item.status || '').trim().toLowerCase();
      return item.enabled !== false
        && item.isOpenForRegistration !== false
        && !['draft', 'disabled', 'deleted', 'closed', 'archived'].includes(status);
    });
  }, [dbClasses]);

  const visible = filter === 'All' ? allClasses : allClasses.filter((item) => item.category === filter);

  return (
    <>
      <PageHeroCarousel
        pageKey="classes"
        eyebrow={t('classesEyebrow')}
        title={t('classesTitle')}
        text={t('classesText')}
        actions={[{ label: t('registerNow'), href: '/register' }]}
        className="classes-hero"
      />
      <section className="section">
        <div className="section-toolbar">
          <div className="filter-row classes-filter-row" role="tablist" aria-label="Filter classes by category">
            {filters.map((item) => {
              const Icon = filterIcons[item];
              return (
                <button
                  key={item}
                  className={filter === item ? 'filter is-active' : 'filter'}
                  type="button"
                  role="tab"
                  aria-selected={filter === item}
                  onClick={() => setFilter(item)}
                >
                  {Icon && <Icon size={18} aria-hidden="true" />}
                  {item === 'All' ? t('all') : item === 'Language' ? t('language') : item === 'Music' ? t('music') : item === 'Dance' ? t('dance') : t('arts')}
                </button>
              );
            })}
          </div>
        </div>
        <div className="class-grid">
          {visible.map((item) => <ClassCard key={item.title} item={item} />)}
        </div>
      </section>
    </>
  );
}

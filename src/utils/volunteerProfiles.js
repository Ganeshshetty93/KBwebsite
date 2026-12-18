export const defaultVolunteerProfiles = [
  { id: 'volunteer-sowmya', name: 'Sowmya Rao', role: 'Volunteer Coordinator', note: 'Passionate about culture and community service.', email: 'sowmya@kannadabharati.org', phone: '+1 425 555 4321', photo: '' },
  { id: 'volunteer-raghavendra', name: 'Raghavendra Shetty', role: 'Event Support', note: 'Bringing people together through meaningful events.', email: 'raghavendra@kannadabharati.org', phone: '+1 425 555 3209', photo: '' },
  { id: 'volunteer-ananya', name: 'Ananya Pai', role: 'Class Coordinator', note: 'Guiding learners with care and enthusiasm.', email: 'ananya@kannadabharati.org', phone: '+1 425 555 6789', photo: '' },
  { id: 'volunteer-vijay', name: 'Vijay Kumar', role: 'Volunteer', note: 'Supporting community initiatives and events.', email: 'vijay@kannadabharati.org', phone: '+1 425 555 6655', photo: '' },
  { id: 'volunteer-manjunath', name: 'Manjunath Hegde', role: 'Cultural Programs', note: 'Promoting our rich heritage through art and culture.', email: 'manjunath@kannadabharati.org', phone: '+1 425 555 7890', photo: '' },
  { id: 'volunteer-deepa', name: 'Deepa Shenoy', role: 'Outreach Support', note: 'Connecting with the community and spreading our values.', email: 'deepa@kannadabharati.org', phone: '+1 425 555 4321', photo: '' },
  { id: 'volunteer-harish', name: 'Harish Rao', role: 'Tech Support', note: 'Building digital solutions for a greater reach.', email: 'harish@kannadabharati.org', phone: '+1 425 555 4568', photo: '' },
  { id: 'volunteer-divya', name: 'Divya Prakash', role: 'Content Team', note: 'Creating inspiring content for our community.', email: 'divya@kannadabharati.org', phone: '+1 425 555 2345', photo: '' }
];

export function normalizeVolunteerProfiles(rows) {
  const source = Array.isArray(rows) && rows.length ? rows : defaultVolunteerProfiles;
  return source.map((row, index) => ({
    id: String(row?.id || `volunteer-${Date.now()}-${index}`),
    name: String(row?.name || '').trim(),
    role: String(row?.role || '').trim(),
    note: String(row?.note || '').trim(),
    email: String(row?.email || '').trim().toLowerCase(),
    phone: String(row?.phone || '').trim(),
    photo: String(row?.photo || '').trim()
  }));
}

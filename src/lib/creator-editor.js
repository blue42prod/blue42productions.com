export const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Weeknight'];
export const services = {
  player: 'Player packages',
  game: 'Full game coverage',
  tournament: 'Tournament coverage',
  team: 'Team photo days',
};
export const payments = {
  venmo: 'Venmo', cashapp: 'Cash App', paypal: 'PayPal', apple: 'Apple Cash', zelle: 'Zelle',
};

export function creatorRoles(user) {
  return (user?.roles || []).filter((role) => role.startsWith('creator:')).map((role) => role.slice(8));
}

export async function findCreatorCity(query) {
  const endpoint = new URL('https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates');
  endpoint.search = new URLSearchParams({
    singleLine: query, f: 'json', category: 'City,Postal', sourceCountry: 'USA', maxLocations: '5',
    outFields: 'City,RegionAbbr',
  }).toString();
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('City lookup is unavailable.');
  const { candidates } = await response.json();
  return (candidates || []).filter((result) => result.score >= 80 && result.attributes?.City)
    .map(({ attributes, location }) => ({
      city: [attributes.City, attributes.RegionAbbr].filter(Boolean).join(', '),
      latitude: location.y, longitude: location.x,
    })).filter((result, index, all) => all.findIndex((other) => other.city === result.city) === index);
}

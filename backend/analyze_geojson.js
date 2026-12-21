const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'data', 'bengaluru_stores.geojson');
const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
const feats = data.features || [];

console.log('Total features:', feats.length);

// Count duplicate osmIds
const osmIdCounts = {};
feats.forEach(f => {
  const props = f.properties || {};
  const osmId = props['@id'] || props.id || f.id;
  if (osmId) {
    osmIdCounts[osmId] = (osmIdCounts[osmId] || 0) + 1;
  }
});

const duplicates = Object.entries(osmIdCounts).filter(([_, count]) => count > 1);
console.log('Duplicate osmIds:', Object.keys(osmIdCounts).filter(id => osmIdCounts[id] > 1));
console.log('Number of duplicates:', duplicates.length);

// Count missing names
const missingNames = feats.filter(f => !(f.properties || {}).name);
console.log('Missing names:', missingNames.length);

// Shop categories
const shopCounts = {};
feats.forEach(f => {
  const shop = (f.properties || {}).shop;
  if (shop) shopCounts[shop] = (shopCounts[shop] || 0) + 1;
});
console.log('Shop counts:', shopCounts);

// Coordinate validation
let invalidCoords = 0;
feats.forEach(f => {
  const geom = f.geometry;
  if (geom && geom.type === 'Point' && Array.isArray(geom.coordinates)) {
    const [lon, lat] = geom.coordinates;
    if (typeof lon !== 'number' || typeof lat !== 'number' || 
        lon < -180 || lon > 180 || lat < -90 || lat > 90) {
      invalidCoords++;
    }
  }
});
console.log('Invalid coordinates:', invalidCoords);
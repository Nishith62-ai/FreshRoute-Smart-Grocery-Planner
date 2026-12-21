# Data Cleaning Strategy for FreshRoute

## 1. Duplicate Detection
- Check for duplicate `osmId` values (using `@id` property)
- Current analysis shows: 0 duplicate osmIds
- No duplicates found in existing dataset

## 2. Missing Names Handling
- 80 features have missing `name` property
- Strategy: 
  - Keep `null` for missing names (don't invent names)
  - Use `@id` as fallback identifier
  - For display purposes, use "Unknown Store" or similar placeholder in UI
  - Consider adding "name:kn" if available (local language name)

## 3. Category Normalization
- Map `shop` values to standardized categories:
  - `supermarket` → "supermarket"
  - `convenience` → "convenience" 
  - `grocery` → "grocery"
  - Other values → "other"

## 4. Coordinate Validation
- Current analysis shows: 0 invalid coordinates
- All coordinates are valid [longitude, latitude] pairs

## 5. Preservation Requirements
- Preserve original OSM IDs (`@id`)
- Keep OpenStreetMap attribution
- Maintain [longitude, latitude] order in coordinates
- Preserve all original OSM properties where relevant

## 6. Store Model Requirements
- osmId: String, required, unique (already implemented)
- name: String, default null (already implemented)
- brand: String, default null (already implemented)
- category: String, enum ["supermarket", "convenience", "grocery", "other"], default "other" (already implemented)
- address: String, default "" (already implemented)
- location: GeoJSON Point type, required (already implemented)
- coordinates: [Number] 2D array, required, validated (already implemented)
- source: String, default "OpenStreetMap" (already implemented)
- 2dsphere index on location (already implemented)
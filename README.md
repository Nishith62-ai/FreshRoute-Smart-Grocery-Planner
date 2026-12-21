# FreshRoute — Smart Grocery Planner

FreshRoute is a MERN-stack web application designed to help shoppers in Bengaluru discover grocery stores, browse products, compare available prices, optimize shopping trips, and manage grocery shopping lists.

The application combines store discovery using OpenStreetMap data with a shopping optimizer that compares single-store and multi-store purchasing options.

> **Data transparency:** Product prices are sample/demo data, not verified live market prices. Store locations are sourced from OpenStreetMap.

## Features

### 1. Dashboard
- Overview of available grocery stores.
- Product catalogue summary.
- Price record statistics.
- Quick access to application modules.

### 2. Store Discovery
- Browse grocery stores in Bengaluru.
- Explore store locations on an interactive map.
- Search and filter stores.
- View available store information.

### 3. Product Catalogue
- Browse grocery products.
- Search available products.
- View product details and units.
- Identify sample/demo product information.

### 4. Price Comparison
- Compare available prices across stores.
- Sort prices from low to high or high to low.
- View the lowest listed price.
- Identify sample price records.

### 5. Shopping Optimizer
- Select products and quantities.
- Compare single-store and multi-store shopping options.
- Estimate shopping costs.
- Include estimated travel costs in comparisons.

### 6. Shopping Lists
- Create grocery shopping lists.
- Add and remove products.
- Update product quantities.
- Track estimated shopping costs.

## Screenshots

The following screenshots demonstrate the application's main modules.

### Dashboard
![FreshRoute Dashboard](screenshots/01-dashboard.png)

### Store Discovery
![FreshRoute Stores](screenshots/02-stores.png)

### Product Catalogue
![FreshRoute Products](screenshots/03-products.png)

### Price Comparison
![FreshRoute Price Comparison](screenshots/04-price-comparison.png)

### Shopping Optimizer
![FreshRoute Shopping Optimizer](screenshots/05-shopping-optimizer.png)

### Shopping Lists
![FreshRoute Shopping Lists](screenshots/06-shopping-lists.png)

### Responsive Layout
![FreshRoute Responsive View](screenshots/07-responsive-view.png)

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| API Communication | Axios, REST APIs |
| Maps | React Leaflet, OpenStreetMap |
| Testing | Node.js test runner |
| Version Control | Git, GitHub |

## Architecture

FreshRoute follows a client-server architecture.

```text
FreshRoute
│
├── frontend/
│   ├── React application
│   ├── Pages and components
│   ├── CSS styling
│   └── API communication
│
├── backend/
│   ├── Express server
│   ├── API routes
│   ├── Controllers
│   ├── Middleware
│   ├── Mongoose models
│   └── Database configuration
│
├── data/
│   └── OpenStreetMap store datasets
│
├── screenshots/
│   └── Application screenshots
│
└── README.md
```

### Application flow

1. React provides the user interface.
2. Axios sends requests to the Express backend.
3. Express routes requests to the appropriate controllers.
4. Mongoose communicates with MongoDB Atlas.
5. API responses are displayed in the React application.

## Database Collections

The application uses MongoDB collections for:

- **Stores:** Grocery store information and geographical coordinates.
- **Products:** Grocery product catalogue.
- **Prices:** Product prices associated with stores.
- **ShoppingLists:** User-created shopping lists and their items.

## Installation and Setup

### Prerequisites

Install the following:

- Node.js and npm
- MongoDB Atlas account
- Git

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd FreshRoute-Smart-Grocery-Planner
```

### 2. Backend setup

Open a terminal:

```bash
cd backend
```

Create the environment file:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**Git Bash:**

```bash
cp .env.example .env
```

Configure the environment variables in `backend/.env`:

```env
MONGO_URI=your_mongodb_atlas_connection_string
PORT=5000
CORS_ORIGINS=http://localhost:5173
```

Install dependencies and start the backend:

```bash
npm install
npm run diagnose:db
npm run dev
```

The backend runs at:

`http://localhost:5000`

### 3. Frontend setup

Open another terminal:

```bash
cd frontend
```

Create the environment file:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**Git Bash:**

```bash
cp .env.example .env
```

Configure:

```env
VITE_API_URL=http://localhost:5000/api
```

Install dependencies and start the frontend:

```bash
npm install
npm run dev
```

The frontend runs at:

`http://localhost:5173`

## API Reference

The backend exposes REST API endpoints under `/api`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | API and database health |
| GET | `/api/stats` | Dashboard statistics |
| GET | `/api/stores` | Retrieve stores |
| GET | `/api/stores/nearby` | Find nearby stores |
| GET | `/api/stores/categories` | Retrieve store categories |
| GET | `/api/stores/:id` | Retrieve a store |
| GET/POST/PUT/DELETE | `/api/products` | Product operations |
| GET | `/api/products/:id` | Retrieve a product |
| GET | `/api/products/categories` | Product categories |
| GET | `/api/prices` | Retrieve price records |
| GET | `/api/prices/:id` | Retrieve a price record |
| GET | `/api/prices/compare/:productId` | Compare product prices |
| POST | `/api/optimizer` | Calculate shopping options |
| GET/POST | `/api/shopping-lists` | Retrieve or create lists |
| GET/PUT/DELETE | `/api/shopping-lists/:id` | Manage shopping lists |
| POST/PUT/DELETE | `/api/shopping-lists/:id/items` | Manage list items |

Shopping-list endpoints use the `x-user-id` header to scope lists to an anonymous browser-generated user ID.

## Testing

### Backend automated tests

Run:

```bash
cd backend
npm test
```

The automated tests cover:

- API health and database failure responses.
- Unknown route handling.
- CORS configuration.
- Haversine distance calculations.
- Shopping optimizer calculations.
- Single-store and multi-store comparisons.
- Price and quantity calculations.

### Database connectivity check

```bash
npm run diagnose:db
```

This checks database connectivity and reports connection failures.

### Frontend production build

```bash
cd frontend
npm install
npm run build
```

## Data Sources and Transparency

### OpenStreetMap

Store location information is sourced from OpenStreetMap.

Data © OpenStreetMap contributors.

OpenStreetMap data is available under the Open Database License (ODbL). Attribution is provided within the application.

### Product prices

- Prices are sample/demo records.
- They are not verified live market prices.
- The application labels sample prices to distinguish them from verified prices.

### Travel cost estimation

The optimizer uses Haversine straight-line distance rather than road-network distance.

The default estimated travel rate is ₹10 per kilometre. This is an assumption for comparison, not a real transportation fare.

## Known Limitations

- Product prices are demonstration data rather than live market prices.
- Store coverage depends on available OpenStreetMap data.
- Travel distance is calculated using straight-line geographical distance.
- Travel costs use an assumed rate.
- Shopping lists use an anonymous browser-generated identifier rather than account authentication.
- The application does not process actual grocery purchases or payments.

## Security

- Environment files containing credentials are excluded through `.gitignore`.
- MongoDB credentials must remain in the backend environment.
- Never commit `.env` files or expose database connection strings.
- The frontend must not contain database credentials.

## Code0 Development Experience

Code0, a VS Code extension, was used as part of the development workflow.

Development activities should be documented using genuine records of the work performed:

1. Project planning and architecture exploration.
2. Development assistance and code suggestions.
3. Review and verification of generated suggestions.
4. Independent testing and debugging.
5. Final integration and documentation.

Code suggestions were reviewed and tested before being incorporated into the application.

Only original Code0 activity screenshots should be presented as original evidence. Any reconstructed activity notes must be clearly labelled as reconstructed documentation rather than original Code0 conversation captures.

## Future Improvements

- Integration with verified live grocery pricing sources.
- User authentication and personalized shopping lists.
- Road-network distance and route-based travel estimation.
- More detailed store and product information.
- Deployment with a publicly accessible application URL.

## License

No separate project-level license has been selected.

OpenStreetMap data remains subject to its applicable ODbL licensing terms.
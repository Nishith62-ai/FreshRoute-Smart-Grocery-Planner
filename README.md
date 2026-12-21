# FreshRoute — Smart Grocery Planner

**A MERN-stack grocery planning application for Bengaluru.**

FreshRoute helps users discover grocery stores, browse products, compare listed prices, optimise shopping across multiple stores, and manage shopping lists through one application.

**GitHub Repository:** [FreshRoute — Smart Grocery Planner](https://github.com/Nishith62-ai/FreshRoute-Smart-Grocery-Planner)

---

## 1. Problem Statement

Grocery shopping often requires visiting multiple stores, comparing prices manually, and managing shopping requirements separately.

FreshRoute aims to simplify this process by bringing store discovery, product browsing, price comparison, shopping optimisation, and shopping-list management into one platform.

The application focuses on helping users make more organised grocery-shopping decisions.

## 2. Features

- **Dashboard:** Displays an overview of stores, products, and grocery information.
- **Store Discovery:** Displays grocery stores imported from OpenStreetMap.
- **Product Catalogue:** Browse and search available products.
- **Price Comparison:** Compare available listed prices across stores.
- **Shopping Optimizer:** Evaluate single-store and multi-store shopping options.
- **Shopping Lists:** Create and manage grocery shopping lists.
- **Responsive Interface:** Supports desktop, tablet, and mobile screen sizes.
- **Data Transparency:** Identifies sample/demo prices rather than presenting them as verified live prices.

## 3. Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| API Communication | REST APIs, Axios |
| Maps | React Leaflet, OpenStreetMap |
| Testing | Node.js built-in test runner |
| Version Control | Git, GitHub |

## 4. Application Architecture

FreshRoute follows a client-server architecture.

1. The React frontend provides the user interface.
2. Axios communicates with the backend through REST API requests.
3. Express.js handles API routes and application logic.
4. Mongoose manages communication with MongoDB Atlas.
5. The backend returns JSON responses to the frontend.

### Architecture Diagram

```text
                 FRESHROUTE
                      |
          +-----------+-----------+
          |                       |
      FRONTEND                 BACKEND
    React + Vite          Node.js + Express
          |                       |
          |                  API Routes
          |                       |
          |                  Controllers
          |                       |
          |                    Models
          |                       |
          |                    Services
          |                       |
          |                       v
          |                  MongoDB Atlas
          |                       |
          +------ REST API -------+
```

### Project Structure

```text
FreshRoute/
│
├── backend/
│   ├── src/
│   ├── tests/
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   └── package.json
│
├── screenshots/
│   ├── application/
│   │   ├── screen shot  8.png
│   │   ├── screen shot 5.png
│   │   ├── screen shot 6.png
│   │   ├── screen shot 7.png
│   │   ├── screen shot 9.png
│   │   ├── screen shot 10.png
│   │   └── screen shot 11.png
│   │
│   └── code0/
│       ├── screen shot 2.png
│       ├── screen shot 3.png
│       └── screen shot 4.png
│
├── .gitignore
└── README.md
```

*This is a high-level overview. Refer to the actual source files for the complete implementation structure.*

## 5. Application Screenshots

The following screenshots demonstrate the implemented FreshRoute interface.

### 5.1 Dashboard

![Dashboard](./screenshots/application/screen%20shot%205.png)

### 5.2 Store Discovery

![Store Discovery](./screenshots/application/screen%20shot%206.png)

### 5.3 Product Catalogue

![Product Catalogue](./screenshots/application/screen%20shot%207.png)

### 5.4 Price Comparison

![Price Comparison](./screenshots/application/screen%20shot%20%208.png)

### 5.5 Shopping Optimizer

![Shopping Optimizer](./screenshots/application/screen%20shot%2010.png)

### 5.6 Shopping Lists

![Shopping Lists](./screenshots/application/screen%20shot%2011.png)

### 5.7 Additional Application View

![Additional Application View](./screenshots/application/screen%20shot%209.png)

## 6. Code0 Usage and Development Evidence

The Code0 VS Code extension was included in the development workflow for this assessment.

This section documents the available Code0 screenshots. The descriptions of individual activities should reflect the actual interactions and assistance received from Code0.

### 6.1 Code0 Evidence — Screenshot 1

![Code0 Evidence 1](./screenshots/code0/screen%20shot%202.png)

### 6.2 Code0 Evidence — Screenshot 2

![Code0 Evidence 2](./screenshots/code0/screen%20shot%203.png)

### 6.3 Code0 Evidence — Screenshot 3

![Code0 Evidence 3](./screenshots/code0/screen%20shot%204.png)

### 6.4 Development Activities

Document three to five genuine Code0 development activities. Use the following structure for each activity:

**Activity 1 — [Actual Activity Name]**

- **Task:** Describe the actual task given to Code0.
- **Code0 Assistance:** Explain what Code0 identified, explained, or helped implement.
- **Independent Verification:** Explain how the result was checked independently.
- **Outcome:** Describe the actual result.

**Activity 2 — [Actual Activity Name]**

- **Task:** Describe the actual task given to Code0.
- **Code0 Assistance:** Explain the assistance received.
- **Independent Verification:** Mention the API request, test, or code review performed.
- **Outcome:** Describe the actual result.

**Activity 3 — [Actual Activity Name]**

- **Task:** Describe the actual task given to Code0.
- **Code0 Assistance:** Explain the assistance received.
- **Independent Verification:** Describe how the implementation was checked.
- **Outcome:** Describe the actual result.

Only include activities that genuinely occurred through Code0. Do
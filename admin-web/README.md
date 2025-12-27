# Admin Web - Food Ordering App

Admin panel for managing categories, products, and orders.

## Tech Stack

- **React 18** + **TypeScript**
- **Vite** - Build tool
- **TailwindCSS** - Styling
- **React Query** - Server state management
- **React Router v6** - Routing
- **Axios** - HTTP client
- **React Hook Form** + **Zod** - Form handling
- **Sonner** - Toast notifications

## Getting Started

### Install dependencies
```bash
npm install
```

### Run development server
```bash
npm run dev
```

Server will start at: http://localhost:5173

### Build for production
```bash
npm run build
```

## Features

- ✅ JWT Authentication with role-based access control
- ✅ Category management (CRUD)
- ✅ Product management (CRUD with multi-image support)
- ✅ Order management (view, update status)
- ✅ Responsive design (mobile-friendly)

## Login Credentials

Use admin account from backend:
- Email: admin@example.com (or your admin account)
- Password: your admin password

**Note:** Only users with `role: 'admin'` can access this panel.

## API Configuration

Backend API URL is configured in `.env`:
```
VITE_API_URL=http://localhost:3000
```

Make sure your backend is running on port 3000.

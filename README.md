# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## API base URLs

API base URLs are configured centrally in `src/api/apiConfig.js`:

- `VITE_API_URL` for the admin backend (defaults to `https://api-admin-rouge.vercel.app`).
- `VITE_API_URL_USER` for the user backend (defaults to `http://localhost:2005` in development and `https://event-userbackend.vercel.app` in production).

For local development, set `VITE_API_URL` in `.env.local` if the Admin Backend is running locally. `VITE_API_URL_USER` defaults to `http://localhost:2005`. Set the corresponding variables in the production deployment environment to override the defaults.

The Bookings page reads `GET /booking/getBookings` from the User Backend and fetches each complete record using its `_id` with `GET /booking/getbooking/:id`. Confirmation-email status and resend continue to use the Admin Backend. Booking storage remains a server-to-server User Backend sync; the Admin Backend storage endpoint requires an internal service secret and must not be called from the browser.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

# TTMM 2026 Frontend | E-Cell IIT Bombay

Angular 20 frontend for the Ten Minute Million investor and public bidding portals.

## Run locally

1. Install Node.js (LTS) and npm.
2. From this folder run `npm install`.
3. Start the Django backend so it is reachable at `http://localhost:8000/ttmm26/` (or update `src/environments/environment.ts`).
4. Run `npm start` and open the local URL printed by Angular CLI.

Production API base URL is configured in `src/environments/environment.prod.ts`.

## Backend integration

This frontend uses the API routes present in the companion Django app: `token`, `portal_control`, `startup_fetch`, `get_investor_profile`, `get_own_funding`, and `bidding`. Investor sign-in uses the backend's SimpleJWT username/password endpoint. Bid submission sends `{ "startup": <id>, "bid": <amount> }` with a Bearer access token.

## Branding

The interface uses an E-Cell-inspired charcoal, warm amber/orange and cream palette, with Manrope + DM Sans typography. It is designed to sit alongside the main E-Cell IIT Bombay website; use of the official logo asset should be added only from an approved brand asset supplied by E-Cell.

## Important deployment note

The Django project settings, root URL configuration, dependency manifest and database are not included in the supplied backend ZIP. This folder contains the TTMM Django app code only. The app must be mounted by the full Django project at `/ttmm26/`, with Django REST Framework and SimpleJWT configured, before end-to-end testing.

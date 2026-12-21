# RoomRentExpense Calculator

Phone-number OTP sign-in for the existing Spring Boot API. The UI requests a code, verifies it, keeps the JWT in memory, and loads `/api/me`.

## Run

Backend, from the Spring Boot project:

```bash
mvn spring-boot:run
```

Frontend:

```bash
npm install
npm run dev
```

Open http://localhost:5173. The API base URL is `VITE_API_BASE_URL` in `.env` (default `http://localhost:8080`).

With the backend SMS provider left at `log`, the one-time code is printed in the Spring Boot console. It is not stored in the browser.

## Journey

1. Enter a mobile number. India (+91) is selected by default.
2. `POST /api/auth/request-otp`
3. Enter the 6-digit code.
4. `POST /api/auth/verify-otp`
5. The access token is held in memory and the app opens `/dashboard`.
6. `GET /api/me` with `Authorization: Bearer <token>`.

Refreshing the page clears the session. This API does not issue a refresh token or set an HttpOnly cookie, so the token is intentionally not written to `localStorage` or `sessionStorage`.

## Scripts

```bash
npm test
npm run build
```

## Backend notes

Success contracts are unchanged. Two additive backend settings are required for a browser on another origin:

- CORS for the Vite origin
- Include API error messages so invalid, expired, and cooldown responses can be shown

Details and the exact change live in [docs/BACKEND_NOTES.md](docs/BACKEND_NOTES.md).

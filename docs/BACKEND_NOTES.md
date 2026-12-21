# Backend notes

The React app calls the existing endpoints without changing their request or response contracts.

| Method | Path | Body | Success |
| --- | --- | --- | --- |
| POST | `/api/auth/request-otp` | `{ "phoneNumber": "+919876543210" }` | `{ "message": "OTP sent if the number is eligible" }` |
| POST | `/api/auth/verify-otp` | `{ "phoneNumber": "+919876543210", "otp": "123456" }` | `{ "accessToken": "...", "tokenType": "Bearer" }` |
| GET | `/api/me` | `Authorization: Bearer <jwt>` | `{ "phoneNumber": "...", "message": "User authenticated successfully" }` |

Phone numbers must match `^\+[1-9]\d{7,14}$`. OTP values must be 6 digits. The access token expires after `app.jwt.expiration-seconds` (3600). Resend is rejected for `app.otp.resend-cooldown-seconds` (60). Invalid, expired, and exhausted codes all use the message `Invalid or expired OTP`.

## Why the browser needs two additive settings

`SecurityConfig` already calls `.cors(Customizer.withDefaults())`, but there was no `CorsConfigurationSource` bean. A page on `http://localhost:5173` cannot call `http://localhost:8080` until that bean exists.

`server.error.include-message` defaults to `never`, so the cooldown and invalid-code exceptions were returned without their messages. The UI only treats a response as an invalid code or a resend cooldown when those exact messages are present. Other 500 responses stay generic, so an unexpected server message is not shown.

These settings do not rename endpoints or change the success DTOs.

## Change already applied

`src/main/java/com/example/otp/config/CorsConfig.java` registers CORS for `/api/**`.

`CorsConfig` always allows local Vite origins (`http://localhost:*`, `http://127.0.0.1:*`, `http://[::1]:*`) and the deployed UI at `https://room-expense-calculator.onrender.com`. Extra origins can be added with `app.cors.allowed-origins`.

The deployed API was rejecting that frontend with `403 Invalid CORS request` because `application.yml` replaced the default list and left the Render origin out.

Allowed methods are `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, and `OPTIONS`. All request headers are allowed. Credentials stay off because the token is sent in the Authorization header, not a cookie.

`src/main/resources/application.yml` also sets:

```yaml
server:
  error:
    include-message: always
    include-binding-errors: always
```

Restart the API after pulling these changes. No controller, DTO, or security matcher was renamed.

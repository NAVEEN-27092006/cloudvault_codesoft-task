# CloudVault authentication

CloudVault's authentication module: account registration, login, password recovery by email OTP, and secure password reset.

## Stack

- Frontend: React, Vite, React Router
- API: Node.js, Express, PostgreSQL (`pg`)
- Security: bcrypt password hashes, signed JWTs, SHA-256 plus server-side peppered OTP hashes, per-route rate limits
- Email: Nodemailer over SMTP

## Quick start

1. Create a PostgreSQL database named `cloudvault`.
2. Run the schema:

   ```powershell
   psql -U postgres -d cloudvault -f backend/database/schema.sql
   ```

3. Copy `backend/.env.example` to `backend/.env`, then replace every `CHANGE_ME` value. `JWT_SECRET`, `RESET_TOKEN_SECRET`, and `OTP_PEPPER` should each be independently generated 32+ byte secrets. For example:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

4. Configure SMTP in `backend/.env`. Without it, the app runs in local preview mode and intentionally does not deliver recovery emails.
5. Install dependencies and start both apps:

   ```powershell
   npm install
   npm run dev
   ```

The frontend is served at `http://localhost:5173` and the API at `http://localhost:4000`.

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Receive an access token |
| GET | `/api/auth/me` | Validate an access token |
| POST | `/api/auth/forgot-password` | Request a recovery OTP (always generic response) |
| POST | `/api/auth/verify-otp` | Exchange a valid OTP for a short-lived reset token |
| POST | `/api/auth/reset-password` | Reset password using the reset token |

## Security behavior

- Passwords and OTPs are never stored in plaintext.
- Recovery OTPs expire in five minutes, allow at most five wrong guesses, and become unusable after successful reset.
- Issuing a fresh OTP invalidates older unused OTPs for that user.
- The reset route verifies a dedicated, ten-minute signed reset authorization and locks the OTP record before changing the password.
- Forgot-password responses do not disclose whether an address exists.
- Configure `CLIENT_ORIGIN` to the deployed frontend origin(s), comma-separated.


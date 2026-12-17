# TTD Darshan

A MERN-based student project for temple darshan reservations. This is an independent demo, not an official TTD service. Ticket amounts are demonstration values and no payment gateway is connected.

## Run in VS Code (Windows)

1. Extract the ZIP into a new folder. Open the inner **TTD Darshan** folder in VS Code (it contains backend and frontend).
2. Make sure Node.js 22.12+ or a newer supported LTS and MongoDB Community Server are installed. Start the MongoDB service. Compass is optional.
3. Open a VS Code terminal at the project root:

   ```powershell
   cd backend
   npm install
   npm run dev
   ```

4. Open a second terminal at the project root:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

5. Open http://localhost:5173 for the devotee portal. The backend runs on port 5000.
   The MongoDB connection defaults to mongodb://127.0.0.1:27017/darshan_ease, retaining compatibility with the original app's local database. The included .env has a local development JWT secret; use your own unique secret for deployment. Existing sessions from the original app may need to sign out and sign in again.

## Create an administrator account (once)

Public registration creates devotees only. Create an administrator privately from the backend terminal:

1. In backend/.env, set ADMIN_EMAIL to the email you want (default: admin@ttddarshan.local) and ADMIN_PASSWORD to a private password at least 8 characters long. Do not share the password. If your password includes a # character, quote the value in the .env file.
2. In a third terminal opened at the project root:

   ```powershell
   cd backend
   npm run create-admin
   ```

3. Once the command says Admin created, clear ADMIN_PASSWORD from .env. Restart the backend if needed.
4. Open http://localhost:5173/admin/login or click Admin Login. Enter the credentials you defined.
   Existing legitimate administrator accounts in the original database can still sign in with their original credentials. The create-admin command will not silently change or promote existing accounts.

## Administrator workflow

- **Manage Slots**: choose today or any future date (India time), a start/end time and capacity, then click Add Slot.
- Change capacity (not below existing reservations).
- Close and reopen slots. Closing stops new bookings but preserves existing requests and approval history. To change the date/time, close the old slot and create a new one.
- **Booking Requests**: filter pending, approved, rejected, cancelled or all requests. Approve or reject pending requests.

## Devotee workflow

- Register and sign in. Select an available date/slot and ticket type, then request darshan.
- All new requests start Pending approval and reserve one place.
- My Bookings displays Pending approval, Approved, Rejected or Cancelled.
- Approval keeps the reserved place; rejection or cancellation releases it. Closing a slot does not cancel its existing requests.

## Verification

```powershell
cd backend
npm test
```

Six controller/middleware tests exercise registration roles, admin authorization, date and capacity validation, pending bookings, status transitions and release of capacity. These mock database methods; they do not replace integration testing against a real MongoDB server. Frontend ESLint checks passed in the build workspace. Full browser/build and live MongoDB testing were not possible there because the original dependencies were Windows-specific and MongoDB was not available.

The existing standalone MongoDB design updates booking and slot records separately. Status transitions are conditional to avoid double releases on repeated requests, but the two writes are not a single transaction if the database fails between them. This is suitable for the local academic demo, not production ticketing. Existing historic bookings retain their prior statuses.

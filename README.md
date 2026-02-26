# PingIt

**PingIt** is a comprehensive student complaint management and facility ticketing system designed for university campuses and hostels. It provides a secure, role-based platform for students to report issues and for administrators to track and resolve them efficiently.

## Features

- **Role-Based Access Control:** Distinct interfaces and permissions for Students and Administrators.
- **Secure Authentication:** Powered by Supabase Auth with Row Level Security (RLS) enforcement.
- **Real-Time Database:** Built on PostgreSQL (Supabase) for robust data management.
- **Automated Profile Creation:** Custom database triggers handle profile generation and email verification instantly upon registration.
- **Responsive Design:** Clean, modern, "Glassmorphism" UI built with vanilla HTML/CSS/JS and Phosphor Icons.
- **Cloud Storage:** Integrated Supabase Storage for complaint image uploads.

## Tech Stack

- **Frontend:** HTML5, Vanilla CSS (Custom Design System), Vanilla JavaScript (Modular)
- **Backend:** Node.js, Express.js (for serving static assets and config securely)
- **Database & Auth:** Supabase (PostgreSQL, GoTrue, Storage)

## Setup & Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd PingIt
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory:
   ```env
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_ANON_KEY=your_supabase_anon_key
   PORT=3000
   ```
   *(Note: The database requires specific schemas, RLS policies, and triggers which must be applied to your Supabase instance).*

4. **Run the local development server:**
   ```bash
   npm run dev
   ```
   Or to start in production mode:
   ```bash
   npm start
   ```

5. **Access the application:**
   Open your browser and navigate to `http://localhost:3000`

## Author
Built by harishnarayan-coder.

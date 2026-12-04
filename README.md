# Evapora — Geo-Intelligent Self-Destructing File Sharing

Evapora is a secure file-sharing SaaS concept designed around temporary access and controlled information exchange.

The platform explores an alternative to conventional file-sharing systems by introducing time-bound file availability, self-destructing sharing workflows, and location-aware access management.

**Live Application:** https://evapora-saas.vercel.app/

## Overview

Traditional file-sharing platforms often allow shared resources to remain accessible long after their original purpose has been fulfilled.

Evapora aims to address this through controlled file-sharing workflows where access is designed around expiration policies and contextual access conditions.

## Features

- **Temporary File Sharing:** Share files with controlled availability periods.
- **Self-Destructing Files:** Configure files to become unavailable after their expiration conditions are met.
- **Geo-Intelligent Access:** Incorporate geographical context into file access workflows.
- **Secure Sharing:** Design sharing workflows around controlled access rather than unrestricted distribution.
- **Cloud Metadata Management:** Manage file-related metadata using Firebase Firestore.
- **SaaS Architecture:** Separate frontend and backend responsibilities for application development and deployment.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, TypeScript |
| Backend | Python, FastAPI |
| Metadata Storage | Firebase Firestore |
| Styling | CSS |
| Deployment | Vercel |

## Architecture

```text
                 User
                   |
                   v
             Next.js Frontend
                   |
                   v
              FastAPI Backend
               /          \
              v            v
       File Operations   Access Logic
              |            |
              v            v
         File Storage   Expiration Rules
                           |
                           v
                     Geo-Context
                           
              Firebase Firestore
               Metadata Management
```

## Getting Started

### Prerequisites

- Node.js and npm
- Python 3.10+
- Firebase project and credentials

### Clone the repository

```bash
git clone https://github.com/srinath536/Evapora-saas.git

cd Evapora-saas
```

### Frontend Setup

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### Backend Setup

Set up a Python virtual environment in the backend project:

```bash
python -m venv venv
```

Activate it:

```bash
# Windows
venv\Scripts\activate

# Linux / macOS
source venv/bin/activate
```

Install the backend dependencies and configure the required Firebase credentials and environment variables.

Start the FastAPI service using the configured backend entry point.

## Repository Structure

```text
Evapora-saas/
│
├── app/
├── components/
├── lib/
├── pages/
│   └── api/
├── public/
├── styles/
├── package.json
└── next.config.ts
```

## Design Principles

- **Controlled Access:** File availability should follow explicit sharing policies.
- **Time-Bound Availability:** Shared resources should not remain accessible indefinitely.
- **Context-Aware Sharing:** Geographic context can be incorporated into access decisions.
- **Modular Architecture:** Separate application interfaces, backend logic, and metadata management.

## Future Scope

- More granular sharing policies
- Advanced access auditing
- Enhanced geographic restrictions
- Expiration event monitoring
- Improved file lifecycle management


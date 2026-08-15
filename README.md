# 🎓 BTEB Academic Portal & Administrative Command Center

<div align="center">

![BTEB Portal](https://img.shields.io/badge/BTEB-Diploma%20Engineering-0ea5e9?style=for-the-badge&logo=academic-tree)
![Python 3.12](https://img.shields.io/badge/Backend-Python%203.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Frontend](https://img.shields.io/badge/Frontend-Vanilla%20JS%20%7C%20CSS3-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Database](https://img.shields.io/badge/Cloud%20Database-Supabase%20PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Responsive](https://img.shields.io/badge/Mobile-Pixel%20Perfect%20Adaptive-emerald?style=for-the-badge)

<p align="center">
  <b>A comprehensive, lightning-fast Academic Results, CGPA Engine, Examination & Class Timetable Scheduler, and Administrative Management System built for Bangladesh Technical Education Board (BTEB) Diploma Engineering students and faculty.</b>
</p>

[🌐 Student Public Portal](#-website-frontend) • [🛡️ Admin Command Center](#-admin-control-center) • [📂 Complete File Breakdown](#-project-directory--file-architecture) • [🚀 Quickstart](#-quickstart-guide)

</div>

---

## 🏛️ System Architecture

```
                                  ┌──────────────────────────────────────────────┐
                                  │      BTEB Student & Faculty Users            │
                                  │   (Desktop 1280px+ & Mobile Viewports)       │
                                  └──────────────────────┬───────────────────────┘
                                                         │
                             HTTP / Static Assets        │ REST API Endpoints
                             (/index.html, /admin.html)   │ (/api/search, /api/routines)
                                                         ▼
                                  ┌──────────────────────────────────────────────┐
                                  │        Unified Python Web & API Server       │
                                  │           (python/server.py : 5000)          │
                                  └──────────────┬────────────────┬──────────────┘
                                                 │                │
                        O(1) Memory Database     │                │  Cloud Sync / Fallback
                        (python/data/*.json)     ▼                ▼  (REST API / JWT)
                         ┌──────────────────────────────┐ ┌──────────────────────────────┐
                         │  • 182,860+ Student Records  │ │     Supabase PostgreSQL      │
                         │  • 491 Polytechnic Institutes│ │     Cloud Infrastructure     │
                         │  • 527 Syllabus Textbooks    │ │   (Candidates, Timetables,   │
                         │  • 270 Exam Routines         │ │    Notices, Audit Security)  │
                         └──────────────────────────────┘ └──────────────────────────────┘
```

---

## 📂 Project Directory & File Architecture

The repository is structured into two clean directories separating the client-side user experience from the backend data engine.

```
📁 Root Directory
├── 📁 website/                  # 🌐 Frontend Web Application (HTML5, Vanilla CSS, JS)
│   ├── 📄 index.html            # Public Student Portal (Single Search, CGPA, Routine, Books)
│   ├── 📄 styles.css            # Dark/Light Modern Design Tokens, Glassmorphism, Responsive CSS
│   ├── 📄 app.js                # Core Student Portal Logic (Search Engine, CGPA Calc, Timetable)
│   ├── 📄 admin.html            # Comprehensive Administrator Command Center
│   ├── 📄 admin.css             # Dual-Layout Admin Styles (Desktop Table + Mobile Cards)
│   ├── 📄 admin.js              # Admin Controller (Candidate/Routine/Booklist Manager, Modals)
│   └── 📄 supabase_client.js    # Client-side Supabase Cloud Connector Helper
│
├── 📁 python/                   # 🐍 Backend Server, Data Engines & Migration Tools
│   ├── 📄 server.py             # Multithreaded Python HTTP & REST API Server (Port 5000)
│   ├── 📄 .env                  # Supabase Database URL, Anon Keys & Admin Passwords
│   ├── 📄 .env.example          # Environment Configuration Template
│   │
│   ├── 📁 data/                 # Indexed In-Memory JSON Database Stores
│   │   ├── 📊 results_db.json       # 182,860+ Candidate Records with GPA Breakdown
│   │   ├── 📊 results_compact.json  # Lightweight Rapid-Lookup Results Index
│   │   ├── 📊 summary_stats.json    # Aggregated System KPIs (Pass Rates, Top Institutes)
│   │   ├── 📊 institutes_db.json    # 491 Registered Polytechnic Institutes with Codes & Districts
│   │   ├── 📊 bteb_subjects.json    # 527 Curriculum Courses & Subjects Mapping
│   │   ├── 📊 notices_db.json       # Official Board & Campus Bulletin Notices
│   │   ├── 📊 exam_routines_db.json # 270+ Semester Final Exam Schedules with Shifts & Codes
│   │   ├── 📊 class_routines_db.json# Semester Class Timetables with Periods & Rooms
│   │   └── 📊 syllabus_books_db.json# 310+ Textbooks with Theory, Practical & Total Marks
│   │
│   ├── 📁 etl/                  # PDF Extraction & Cloud Synchronization Pipelines
│   │   ├── ⚙️ process_bteb_pdf.py   # Raw BTEB Gazette PDF Parser & Table Extractor
│   │   ├── ⚙️ convert_results.py    # Result JSON Normalizer & Institute Grouper
│   │   ├── ⚙️ supabase_ingest.py    # Batch Migration Engine to Supabase PostgreSQL
│   │   └── 📄 supabase_schema.sql   # Complete PostgreSQL Database Table Definitions
│   │
│   └── 📁 uploads/              # Local Storage for Batch Uploaded Timetable & Booklist JSONs
│
├── 🚀 start_server.py           # Root 1-Click Server Launcher
├── 📄 .gitignore                # Git Version Control Exclusions
└── 📄 README.md                 # Complete System Documentation
```

---

## 🔍 Detailed File Functionality Breakdown

### 🌐 1. Website Frontend (`/website`)

| File | Type | Function & Core Features |
| :--- | :--- | :--- |
| [`index.html`](file:///C:/Users/exten/Downloads/Documents/website/index.html) | HTML5 | **Student Academic Portal UI**: Single Roll Search with live marksheet viewer, GPA breakdown badges, Probidhan 2022/2016 CGPA Calculator, Exam Routine countdown timers, Class Routine timetables, and Syllabus textbook catalog. |
| [`styles.css`](file:///C:/Users/exten/Downloads/Documents/website/styles.css) | CSS3 | **Student Portal Design System**: Dark `#0b0f19` slate and light `#f8fafc` themes, CSS grid layouts, glowing status indicators, responsive cards, and mobile view optimization. |
| [`app.js`](file:///C:/Users/exten/Downloads/Documents/website/app.js) | JavaScript | **Student Engine Controller**: Handles roll search queries, renders interactive marksheet tables with referred subject alerts, runs 8-semester CGPA calculations, filters timetables by shift/department, and caches offline student profiles. |
| [`admin.html`](file:///C:/Users/exten/Downloads/Documents/website/admin.html) | HTML5 | **Admin Control Center**: Responsive administration portal with secure login gate, 4-card KPI metric counters, candidate editor, batch JSON uploader for exam routines and textbook curriculum, notice publisher, and audit stream. |
| [`admin.css`](file:///C:/Users/exten/Downloads/Documents/website/admin.css) | CSS3 | **Admin Adaptive Layouts**: Implements dual responsive architecture—desktop data tables for screens `≥900px` and mobile touch cards for screens `≤899px`. |
| [`admin.js`](file:///C:/Users/exten/Downloads/Documents/website/admin.js) | JavaScript | **Admin Control Controller**: Manages session auth tokens, candidate CRUD operations, batch JSON drag-and-drop file ingestion, mobile drawer navigation, and real-time Supabase cloud sync updates. |
| [`supabase_client.js`](file:///C:/Users/exten/Downloads/Documents/website/supabase_client.js) | JavaScript | **Cloud DB Adapter**: Browser-side helper providing unified fallback querying between local backend APIs and Supabase cloud endpoints. |

---

### 🐍 2. Python Backend & Data Engine (`/python`)

| File | Type | Function & Core Features |
| :--- | :--- | :--- |
| [`server.py`](file:///C:/Users/exten/Downloads/Documents/python/server.py) | Python 3 | **Unified Web & REST Server**: Multi-threaded HTTP server serving static frontend assets from `../website` and providing instant REST API responses for search, routines, notices, and admin actions. |
| [`results_db.json`](file:///C:/Users/exten/Downloads/Documents/python/data/results_db.json) | JSON | **Candidate Database**: Full archive of 182,860+ student records with institute names, roll numbers, GPA per semester, and backlog history. |
| [`exam_routines_db.json`](file:///C:/Users/exten/Downloads/Documents/python/data/exam_routines_db.json) | JSON | **Exam Timetables**: Complete schedule of Diploma Engineering semester finals with dates, day names, shift times, and course codes. |
| [`syllabus_books_db.json`](file:///C:/Users/exten/Downloads/Documents/python/data/syllabus_books_db.json) | JSON | **Textbook Curriculum**: Comprehensive curriculum catalog detailing Subject Codes, Theory/Practical credit structures, and total marks. |
| [`institutes_db.json`](file:///C:/Users/exten/Downloads/Documents/python/data/institutes_db.json) | JSON | **Polytechnic Directory**: 491 government and private polytechnic institutes indexed by institute code, district, and official name. |
| [`notices_db.json`](file:///C:/Users/exten/Downloads/Documents/python/data/notices_db.json) | JSON | **Notice Board**: Active bulletins, exam circulars, and administrative announcements. |
| [`supabase_ingest.py`](file:///C:/Users/exten/Downloads/Documents/python/etl/supabase_ingest.py) | Python 3 | **Cloud Ingestion Tool**: High-speed batch uploader to push local JSON databases into Supabase PostgreSQL tables. |
| [`supabase_schema.sql`](file:///C:/Users/exten/Downloads/Documents/python/etl/supabase_schema.sql) | SQL | **Database Schema**: Relational PostgreSQL schema with Row-Level Security (RLS), primary keys, and indexes for cloud deployment. |

---

## ⚡ REST API Reference

| Method | Endpoint | Description | Sample Query |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/search` | Fast single candidate result lookup | `/api/search?roll=700014` |
| `GET` | `/api/stats` | Global system statistics & counts | `/api/stats` |
| `GET` | `/api/exam-routines` | All semester final exam timetables | `/api/exam-routines` |
| `GET` | `/api/class-routines`| Shift-wise class periods & schedule | `/api/class-routines?group=CST%207%2F2` |
| `GET` | `/api/syllabus-books`| Course syllabus & textbook catalog | `/api/syllabus-books` |
| `GET` | `/api/notices` | Academic and examination notices | `/api/notices` |
| `POST`| `/api/admin/login` | Admin authentication endpoint | `{ "username": "admin", "password": "..." }` |
| `POST`| `/api/admin/candidate/save` | Add or update candidate record | `{ "roll": "700014", ... }` |
| `DELETE`| `/api/admin/candidate/delete` | Remove student record | `/api/admin/candidate/delete?roll=700014` |

---

## 🚀 Quickstart Guide

### Prerequisites
- Python 3.10+ (Standard library only, zero heavy external framework dependencies required)
- Modern Web Browser (Chrome, Firefox, Edge, Safari)

### 1. Launch the Server
From the root directory, simply run:
```bash
python start_server.py
```
*Or directly execute the server from the Python directory:*
```bash
cd python
python server.py
```

### 2. Access the Applications
- **Student Public Portal**: `http://localhost:5000/`
- **Admin Control Center**: `http://localhost:5000/admin.html`
  - **Default Username**: `admin`
  - **Default Password**: `admin123`

---

<div align="center">
  <sub>Developed for BTEB Diploma in Engineering Community. Pixel-perfect on both Desktop & Mobile.</sub>
</div>

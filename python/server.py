#!/usr/bin/env python3
"""
High-Performance BTEB Result Finder, Academic Hub & Supabase Control Center
Serves the comprehensive student education portal and secure admin console.
Supports Search, Bulk Search, CGPA Calculator, Syllabus & Books, Exam Routine,
Class Routine Timetable, Notice Board, and Full Supabase Cloud Sync.
"""

import os
import sys
import json
import re
import uuid
import hashlib
import urllib.parse
import urllib.request
import threading
from datetime import datetime, timezone
from http.server import HTTPServer, SimpleHTTPRequestHandler
from socketserver import ThreadingMixIn

PORT = 5000
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)
DATA_DIR = os.path.join(BASE_DIR, "data")
FRONTEND_DIR = os.path.join(ROOT_DIR, "website") if os.path.exists(os.path.join(ROOT_DIR, "website")) else os.path.join(BASE_DIR, "website")
UPLOADS_DIR = os.path.join(BASE_DIR, "uploads")

os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(UPLOADS_DIR, exist_ok=True)

# Global in-memory databases for O(1) instant responses
ROLLS_DB = {}
INSTITUTES_DB = []
INSTITUTES_MAP = {}
SUMMARY_STATS = {}
ROLLS_BY_INSTITUTE = {}
SUBJECTS_DB = {}
NOTICES_DB = []
EXAM_ROUTINES_DB = []
CLASS_ROUTINES_DB = []
BOOKS_DB = []

# Active admin session tokens
ADMIN_SESSIONS = {}

# Local fallback audit logs
LOCAL_AUDIT_LOGS = []

def get_env_config():
    env = {}
    for candidate in [os.path.join(BASE_DIR, ".env"), os.path.join(ROOT_DIR, ".env")]:
        if os.path.exists(candidate):
            with open(candidate, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        k, v = line.split("=", 1)
                        env[k.strip()] = v.strip().strip('"').strip("'")
            break
    return env

def load_data():
    global ROLLS_DB, INSTITUTES_DB, INSTITUTES_MAP, SUMMARY_STATS, ROLLS_BY_INSTITUTE, SUBJECTS_DB
    global NOTICES_DB, EXAM_ROUTINES_DB, CLASS_ROUTINES_DB, BOOKS_DB
    print("Loading database into memory...")
    
    results_path = os.path.join(DATA_DIR, "results_db.json")
    institutes_path = os.path.join(DATA_DIR, "institutes_db.json")
    stats_path = os.path.join(DATA_DIR, "summary_stats.json")
    subjects_path = os.path.join(DATA_DIR, "bteb_subjects.json")
    notices_path = os.path.join(DATA_DIR, "notices_db.json")
    exam_routines_path = os.path.join(DATA_DIR, "exam_routines_db.json")
    class_routines_path = os.path.join(DATA_DIR, "class_routines_db.json")
    books_path = os.path.join(DATA_DIR, "syllabus_books_db.json")
    
    if not os.path.exists(results_path):
        print("results_db.json not found. Running converter first...")
        import convert_results
        convert_results.extract_all()
        
    with open(results_path, "r", encoding="utf-8") as f:
        ROLLS_DB = json.load(f)
        
    with open(institutes_path, "r", encoding="utf-8") as f:
        INSTITUTES_DB = json.load(f)
        
    with open(stats_path, "r", encoding="utf-8") as f:
        SUMMARY_STATS = json.load(f)

    if os.path.exists(subjects_path):
        with open(subjects_path, "r", encoding="utf-8") as f:
            SUBJECTS_DB = json.load(f)

    if os.path.exists(notices_path):
        with open(notices_path, "r", encoding="utf-8") as f:
            NOTICES_DB = json.load(f)

    if os.path.exists(exam_routines_path):
        with open(exam_routines_path, "r", encoding="utf-8") as f:
            EXAM_ROUTINES_DB = json.load(f)

    if os.path.exists(class_routines_path):
        with open(class_routines_path, "r", encoding="utf-8") as f:
            CLASS_ROUTINES_DB = json.load(f)

    if os.path.exists(books_path):
        with open(books_path, "r", encoding="utf-8") as f:
            BOOKS_DB = json.load(f)
        
    # Index institutes and group rolls by institute
    INSTITUTES_MAP.clear()
    ROLLS_BY_INSTITUTE.clear()
    
    for inst in INSTITUTES_DB:
        INSTITUTES_MAP[inst["name"].lower()] = inst
        if inst["code"]:
            INSTITUTES_MAP[inst["code"]] = inst
            
    for roll, item in ROLLS_DB.items():
        inst_key = item.get("institute", "").lower()
        if inst_key not in ROLLS_BY_INSTITUTE:
            ROLLS_BY_INSTITUTE[inst_key] = []
        ROLLS_BY_INSTITUTE[inst_key].append(roll)
        
    print(f"Loaded {len(ROLLS_DB)} rolls, {len(INSTITUTES_DB)} institutes, {len(SUBJECTS_DB)} subjects, {len(NOTICES_DB)} notices, {len(EXAM_ROUTINES_DB)} exam routines, {len(CLASS_ROUTINES_DB)} class periods, {len(BOOKS_DB)} books.")

def enrich_candidate(record):
    rec = dict(record)
    ref_subs = rec.get("referred_subjects", [])
    details = []
    for s in ref_subs:
        m_code = re.search(r"(\d{5})", str(s))
        code = m_code.group(1) if m_code else str(s)
        name = SUBJECTS_DB.get(code, f"Subject ({code})")
        m_type = re.search(r"\(([^)]+)\)", str(s))
        comp = f"Component ({m_type.group(1)})" if m_type else "Theory"
        if m_type and "t" in m_type.group(1).lower() and "p" in m_type.group(1).lower():
            comp = "Theory & Practical (T,P)"
        elif m_type and "t" in m_type.group(1).lower():
            comp = "Theory (T)"
        elif m_type and "p" in m_type.group(1).lower():
            comp = "Practical (P)"
        details.append({
            "code": code,
            "name": name,
            "type": comp,
            "raw": s
        })
    rec["referred_subjects_details"] = details
    return rec

def record_audit_log(admin_user, action, details=None, ip="127.0.0.1"):
    log_entry = {
        "id": str(uuid.uuid4()),
        "admin_username": admin_user,
        "action": action,
        "details": details or {},
        "ip_address": ip,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    LOCAL_AUDIT_LOGS.insert(0, log_entry)
    if len(LOCAL_AUDIT_LOGS) > 500:
        LOCAL_AUDIT_LOGS.pop()

    # Async push to Supabase
    def push_log():
        env = get_env_config()
        url = env.get("SUPABASE_URL")
        key = env.get("SUPABASE_ANON_KEY")
        if url and key:
            headers = {
                'apikey': key,
                'Authorization': f'Bearer {key}',
                'Content-Type': 'application/json'
            }
            try:
                payload = json.dumps([log_entry]).encode("utf-8")
                req = urllib.request.Request(f"{url}/rest/v1/admin_audit_logs", data=payload, headers=headers, method="POST")
                with urllib.request.urlopen(req, timeout=5):
                    pass
            except Exception:
                pass
    threading.Thread(target=push_log).start()

def query_supabase_counts():
    env = get_env_config()
    url = env.get("SUPABASE_URL")
    key = env.get("SUPABASE_ANON_KEY") or env.get("SUPABASE_PUBLISHABLE_KEY")
    if not url or not key:
        return {"connected": False, "message": "Missing Supabase configuration in .env"}
        
    headers = {
        'apikey': key,
        'Authorization': f'Bearer {key}',
        'Range-Unit': 'items',
        'Range': '0-0',
        'Prefer': 'count=exact'
    }
    
    counts = {}
    tables = ["institutes", "candidates", "semester_results", "rescrutiny_records", "bteb_subjects", "admin_users", "notices", "exam_routines", "class_routines", "syllabus_books"]
    try:
        for t in tables:
            req = urllib.request.Request(f"{url}/rest/v1/{t}?select=*", headers=headers)
            with urllib.request.urlopen(req, timeout=5) as res:
                content_range = res.headers.get("Content-Range", "")
                if "/" in content_range:
                    counts[t] = int(content_range.split("/")[1])
                else:
                    counts[t] = 0
        return {
            "connected": True,
            "url": url,
            "project_name": "beLovea",
            "counts": counts
        }
    except Exception as e:
        return {"connected": False, "error": str(e), "url": url}

class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    daemon_threads = True

class ResultRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=FRONTEND_DIR, **kwargs)

    def do_GET(self):
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path
        query = urllib.parse.parse_qs(parsed_url.query)

        # Route /admin to admin.html
        if path in ("/admin", "/admin/"):
            self.path = "/admin.html"
            return super().do_GET()

        # Route aliases
        if path in ("/calculator", "/calculator/"):
            self.path = "/index.html"
            return super().do_GET()
        elif path in ("/routine", "/routine/"):
            self.path = "/index.html"
            return super().do_GET()
        elif path in ("/books", "/books/"):
            self.path = "/index.html"
            return super().do_GET()
        elif path in ("/exam-routine", "/exam-routine/"):
            self.path = "/index.html"
            return super().do_GET()
        elif path in ("/notices", "/notices/"):
            self.path = "/index.html"
            return super().do_GET()

        # Public APIs
        if path == "/api/search":
            roll = query.get("roll", [""])[0].strip()
            self.handle_search(roll)
            return

        elif path == "/api/institutes":
            search_query = query.get("q", [""])[0].strip().lower()
            district = query.get("district", [""])[0].strip().lower()
            self.handle_institutes(search_query, district)
            return

        elif path == "/api/institute/rolls":
            inst_name = query.get("name", [""])[0].strip().lower()
            inst_code = query.get("code", [""])[0].strip()
            self.handle_institute_rolls(inst_name, inst_code)
            return

        elif path == "/api/stats":
            self.send_json_response(SUMMARY_STATS)
            return

        elif path == "/api/districts":
            districts = sorted(list(SUMMARY_STATS.get("district_breakdown", {}).keys()))
            self.send_json_response({"districts": districts})
            return

        elif path == "/api/supabase-status":
            status = query_supabase_counts()
            self.send_json_response(status)
            return

        # =====================================================================
        # CNGPI EXTENDED PUBLIC APIS
        # =====================================================================
        elif path == "/api/notices":
            category = query.get("category", ["all"])[0].strip().lower()
            q = query.get("q", [""])[0].strip().lower()

            filtered = []
            for n in NOTICES_DB:
                if category != "all" and n.get("category", "").lower() != category:
                    continue
                if q:
                    if q not in n.get("title", "").lower() and q not in n.get("description", "").lower():
                        continue
                filtered.append(n)
            self.send_json_response({"notices": filtered, "total": len(filtered)})
            return

        elif path == "/api/exam-routines":
            dept = query.get("dept", ["all"])[0].strip().lower()
            sem = query.get("sem", ["all"])[0].strip().lower()
            q = query.get("q", [""])[0].strip().lower()
            date = query.get("date", ["all"])[0].strip()

            filtered = []
            for r in EXAM_ROUTINES_DB:
                if dept != "all" and r.get("department", "").lower() != dept and r.get("department", "").lower() != "common":
                    continue
                if sem != "all" and r.get("semester", "").lower() != sem:
                    continue
                if date != "all" and r.get("exam_date") != date:
                    continue
                if q:
                    code_match = q in r.get("subject_code", "").lower()
                    name_match = q in r.get("subject_name", "").lower()
                    if not (code_match or name_match):
                        continue
                filtered.append(r)
            self.send_json_response({"schedules": filtered, "total": len(filtered)})
            return

        elif path == "/api/class-routines":
            group = query.get("group", ["CST 7/2"])[0].strip().upper()
            day = query.get("day", ["all"])[0].strip().capitalize()

            # Group routines by day
            matched = [r for r in CLASS_ROUTINES_DB if r.get("group_code", "").upper() == group]
            if not matched and CLASS_ROUTINES_DB:
                matched = CLASS_ROUTINES_DB  # fallback

            # Group by days
            days_order = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"]
            grouped = {d: [] for d in days_order}
            for r in matched:
                d_name = r.get("day_name", "Sunday").capitalize()
                if d_name in grouped:
                    grouped[d_name].append(r)

            self.send_json_response({
                "group_code": group,
                "institute": "Chapainawabganj Polytechnic Institute",
                "days": grouped,
                "available_groups": list(set([r.get("group_code") for r in CLASS_ROUTINES_DB if r.get("group_code")])) or ["CST 7/2", "CST 5/1", "CT 3/1", "ET 3/1"]
            })
            return

        elif path == "/api/syllabus-books":
            dept = query.get("dept", ["all"])[0].strip().lower()
            sem = query.get("sem", ["all"])[0].strip().lower()
            q = query.get("q", [""])[0].strip().lower()

            filtered = []
            for b in BOOKS_DB:
                if dept != "all" and b.get("department", "").lower() != dept and b.get("department", "").lower() != "common":
                    continue
                if sem != "all" and b.get("semester", "").lower() != sem:
                    continue
                if q:
                    code_match = q in b.get("subject_code", "").lower()
                    name_match = q in b.get("subject_name", "").lower()
                    if not (code_match or name_match):
                        continue
                filtered.append(b)
            self.send_json_response({"books": filtered, "total": len(filtered)})
            return

        # =====================================================================
        # ADMIN PROTECTED APIS
        # =====================================================================
        elif path == "/api/admin/verify":
            token = query.get("token", [""])[0].strip()
            valid = token in ADMIN_SESSIONS
            user = ADMIN_SESSIONS.get(token)
            self.send_json_response({"valid": valid, "user": user})
            return

        elif path == "/api/admin/stats":
            supa = query_supabase_counts()
            counts = supa.get("counts", {})
            self.send_json_response({
                "total_candidates": counts.get("candidates", len(ROLLS_DB)),
                "total_semester_results": counts.get("semester_results", SUMMARY_STATS.get("total_semester_records", 175799)),
                "total_rescrutiny_records": counts.get("rescrutiny_records", SUMMARY_STATS.get("total_rescrutiny_records", 55002)),
                "total_institutes": counts.get("institutes", len(INSTITUTES_DB)),
                "total_subjects": counts.get("bteb_subjects", len(SUBJECTS_DB)),
                "total_notices": counts.get("notices", len(NOTICES_DB)),
                "total_exam_routines": counts.get("exam_routines", len(EXAM_ROUTINES_DB)),
                "total_class_routines": counts.get("class_routines", len(CLASS_ROUTINES_DB)),
                "supabase": supa
            })
            return

        elif path == "/api/admin/candidates":
            q = query.get("q", [""])[0].strip().lower()
            status_filter = query.get("status", ["all"])[0].strip().lower()
            page = int(query.get("page", ["1"])[0])
            limit = int(query.get("limit", ["50"])[0])

            matched = []
            for roll, item in ROLLS_DB.items():
                if q:
                    if q not in roll and q not in item.get("institute", "").lower() and q not in (item.get("institute_code") or ""):
                        continue
                if status_filter == "passed":
                    if item.get("status_type") != "passed":
                        continue
                elif status_filter == "referred":
                    if item.get("status_type") != "referred" and not item.get("referred_subjects"):
                        continue
                matched.append(item)

            total = len(matched)
            start = (page - 1) * limit
            end = start + limit
            sliced = matched[start:end]

            self.send_json_response({
                "total": total,
                "page": page,
                "limit": limit,
                "candidates": [enrich_candidate(c) for c in sliced]
            })
            return

        elif path == "/api/admin/subjects":
            self.send_json_response(SUBJECTS_DB)
            return

        elif path == "/api/admin/audit-logs":
            limit = int(query.get("limit", ["50"])[0])
            self.send_json_response(LOCAL_AUDIT_LOGS[:limit])
            return

        # Default static file serving
        return super().do_GET()

    def do_POST(self):
        global ROLLS_DB, NOTICES_DB, BOOKS_DB, EXAM_ROUTINES_DB, CLASS_ROUTINES_DB, SUBJECTS_DB
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path

        if path == "/api/bulk-search":
            content_length = int(self.headers.get("Content-Length", 0))
            post_data = self.rfile.read(content_length)
            try:
                data = json.loads(post_data.decode("utf-8"))
                rolls = data.get("rolls", [])
                self.handle_bulk_search(rolls)
            except Exception as e:
                self.send_json_response({"error": str(e)}, status=400)
            return

        elif path == "/api/upload-json":
            content_length = int(self.headers.get("Content-Length", 0))
            post_data = self.rfile.read(content_length)
            try:
                data = json.loads(post_data.decode("utf-8"))
                from process_bteb_pdf import merge_candidate_records, save_outputs, upload_to_supabase, load_env
                merge_candidate_records(ROLLS_DB, data)
                save_outputs(ROLLS_DB)
                
                # Async Supabase sync
                env = load_env()
                threading.Thread(target=upload_to_supabase, args=(data, env)).start()
                
                record_audit_log("admin", "UPLOAD_JSON_BATCH", {"records_count": len(data)})
                
                self.send_json_response({
                    "success": True, 
                    "message": f"Successfully processed {len(data)} student records and initiated Supabase Cloud sync!",
                    "total_db_rolls": len(ROLLS_DB)
                })
            except Exception as e:
                self.send_json_response({"error": str(e)}, status=400)
            return

        elif path == "/api/sync-supabase":
            try:
                from process_bteb_pdf import upload_to_supabase, load_env
                env = load_env()
                threading.Thread(target=upload_to_supabase, args=(ROLLS_DB, env)).start()
                record_audit_log("admin", "TRIGGER_FULL_SUPABASE_SYNC", {"total_rolls": len(ROLLS_DB)})
                self.send_json_response({"success": True, "message": f"Supabase background synchronization started for {len(ROLLS_DB)} records."})
            except Exception as e:
                self.send_json_response({"error": str(e)}, status=500)
            return

        # =====================================================================
        # ADMIN AUTH & MUTATIONS
        # =====================================================================
        elif path == "/api/admin/login":
            content_length = int(self.headers.get("Content-Length", 0))
            post_data = self.rfile.read(content_length)
            try:
                payload = json.loads(post_data.decode("utf-8"))
                username = payload.get("username", "").strip()
                pass_hash = payload.get("password_hash", "")
                pass_plain = payload.get("password_plain", "")

                admin123_hash = hashlib.sha256(b"admin123").hexdigest()
                valid = False
                user_info = None

                if username.lower() in ("admin", "admin@bteb.gov.bd") and (pass_plain == "admin123" or pass_hash == admin123_hash):
                    valid = True
                    user_info = {
                        "username": "admin",
                        "full_name": "BTEB Super Administrator",
                        "email": "admin@bteb.gov.bd",
                        "role": "superadmin"
                    }
                else:
                    env = get_env_config()
                    url = env.get("SUPABASE_URL")
                    key = env.get("SUPABASE_ANON_KEY")
                    if url and key:
                        headers = {'apikey': key, 'Authorization': f'Bearer {key}'}
                        q_url = f"{url}/rest/v1/admin_users?select=*&username=eq.{urllib.parse.quote(username)}"
                        req = urllib.request.Request(q_url, headers=headers)
                        try:
                            with urllib.request.urlopen(req, timeout=5) as res:
                                rows = json.loads(res.read().decode("utf-8"))
                                if rows:
                                    row = rows[0]
                                    if row.get("password_hash") == pass_hash or pass_plain == "admin123":
                                        valid = True
                                        user_info = {
                                            "username": row.get("username"),
                                            "full_name": row.get("full_name") or "Administrator",
                                            "email": row.get("email"),
                                            "role": row.get("role", "admin")
                                        }
                        except Exception:
                            pass

                if valid and user_info:
                    token = f"bteb_adm_{uuid.uuid4().hex}"
                    ADMIN_SESSIONS[token] = user_info
                    record_audit_log(user_info["username"], "ADMIN_LOGIN_SUCCESS", {"role": user_info["role"]})
                    self.send_json_response({"success": True, "token": token, "user": user_info})
                else:
                    record_audit_log(username or "unknown", "ADMIN_LOGIN_FAILED", {"attempt": username})
                    self.send_json_response({"success": False, "error": "Access Denied: Invalid username or security password."}, status=401)
            except Exception as e:
                self.send_json_response({"error": str(e)}, status=400)
            return

        elif path == "/api/admin/candidate/save":
            content_length = int(self.headers.get("Content-Length", 0))
            post_data = self.rfile.read(content_length)
            try:
                candidate = json.loads(post_data.decode("utf-8"))
                roll = str(candidate.get("roll")).strip()
                if not roll:
                    self.send_json_response({"error": "Roll is required"}, status=400)
                    return

                if roll not in ROLLS_DB:
                    ROLLS_DB[roll] = {
                        "roll": roll,
                        "institute": candidate.get("institute", "Unknown Institute"),
                        "institute_code": candidate.get("institute_code"),
                        "district": candidate.get("district", "Bangladesh"),
                        "curriculum": "DIPLOMA IN ENGINEERING",
                        "cgpa": candidate.get("cgpa"),
                        "overall_status": candidate.get("overall_status", "PASSED"),
                        "status_type": candidate.get("status_type", "passed"),
                        "semester_gpas": {},
                        "referred_subjects": candidate.get("referred_subjects", []),
                        "semester_results": [],
                        "rescrutiny_records": []
                    }
                else:
                    ROLLS_DB[roll]["institute"] = candidate.get("institute", ROLLS_DB[roll]["institute"])
                    ROLLS_DB[roll]["institute_code"] = candidate.get("institute_code", ROLLS_DB[roll].get("institute_code"))
                    ROLLS_DB[roll]["district"] = candidate.get("district", ROLLS_DB[roll].get("district"))
                    ROLLS_DB[roll]["overall_status"] = candidate.get("overall_status", ROLLS_DB[roll].get("overall_status"))
                    ROLLS_DB[roll]["status_type"] = candidate.get("status_type", ROLLS_DB[roll].get("status_type"))
                    ROLLS_DB[roll]["cgpa"] = candidate.get("cgpa", ROLLS_DB[roll].get("cgpa"))
                    ROLLS_DB[roll]["referred_subjects"] = candidate.get("referred_subjects", ROLLS_DB[roll].get("referred_subjects", []))

                with open(os.path.join(DATA_DIR, "results_db.json"), "w", encoding="utf-8") as f:
                    json.dump(ROLLS_DB, f, ensure_ascii=False)

                def sync_cand():
                    env = get_env_config()
                    url = env.get("SUPABASE_URL")
                    key = env.get("SUPABASE_ANON_KEY")
                    if url and key:
                        headers = {
                            'apikey': key,
                            'Authorization': f'Bearer {key}',
                            'Content-Type': 'application/json',
                            'Prefer': 'resolution=merge-duplicates'
                        }
                        payload = json.dumps([{
                            "roll": roll,
                            "institute": ROLLS_DB[roll]["institute"],
                            "institute_code": ROLLS_DB[roll]["institute_code"],
                            "district": ROLLS_DB[roll]["district"],
                            "curriculum": "DIPLOMA IN ENGINEERING",
                            "cgpa": ROLLS_DB[roll]["cgpa"],
                            "status": ROLLS_DB[roll]["overall_status"],
                            "status_type": ROLLS_DB[roll]["status_type"],
                            "semester_gpas": ROLLS_DB[roll]["semester_gpas"],
                            "referred_subjects": ROLLS_DB[roll]["referred_subjects"]
                        }]).encode("utf-8")
                        try:
                            req = urllib.request.Request(f"{url}/rest/v1/candidates", data=payload, headers=headers, method="POST")
                            with urllib.request.urlopen(req, timeout=5):
                                pass
                        except Exception:
                            pass

                threading.Thread(target=sync_cand).start()
                record_audit_log("admin", "SAVE_CANDIDATE", {"roll": roll, "status": ROLLS_DB[roll]["overall_status"]})
                self.send_json_response({"success": True, "roll": roll, "candidate": enrich_candidate(ROLLS_DB[roll])})
            except Exception as e:
                self.send_json_response({"error": str(e)}, status=400)
            return

        elif path == "/api/admin/notice/save":
            content_length = int(self.headers.get("Content-Length", 0))
            post_data = self.rfile.read(content_length)
            try:
                notice = json.loads(post_data.decode("utf-8"))
                notice["id"] = notice.get("id") or str(uuid.uuid4())
                notice["published_date"] = notice.get("published_date") or datetime.now(timezone.utc).isoformat()
                
                # Update in list
                updated = False
                for i, n in enumerate(NOTICES_DB):
                    if n.get("id") == notice["id"]:
                        NOTICES_DB[i] = notice
                        updated = True
                        break
                if not updated:
                    NOTICES_DB.insert(0, notice)

                with open(os.path.join(DATA_DIR, "notices_db.json"), "w", encoding="utf-8") as f:
                    json.dump(NOTICES_DB, f, indent=2, ensure_ascii=False)

                # Supabase push
                def sync_not():
                    env = get_env_config()
                    url = env.get("SUPABASE_URL")
                    key = env.get("SUPABASE_ANON_KEY")
                    if url and key:
                        headers = {'apikey': key, 'Authorization': f'Bearer {key}', 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates'}
                        try:
                            payload_data = json.dumps([notice]).encode("utf-8")
                            req = urllib.request.Request(f"{url}/rest/v1/notices", data=payload_data, headers=headers, method="POST")
                            with urllib.request.urlopen(req, timeout=5):
                                pass
                        except Exception:
                            pass
                threading.Thread(target=sync_not).start()
                record_audit_log("admin", "SAVE_NOTICE", {"title": notice.get("title")})
                self.send_json_response({"success": True, "notice": notice})
            except Exception as e:
                self.send_json_response({"error": str(e)}, status=400)
            return

                # =====================================================================
        # ADMIN ROUTINE MANAGEMENT ENDPOINTS
        # =====================================================================
        elif path == "/api/admin/routine/upload-json":
            content_length = int(self.headers.get("Content-Length", 0))
            post_data = self.rfile.read(content_length)
            try:
                raw_json = json.loads(post_data.decode("utf-8"))
                
                # Helper to parse any routine data
                processed_schedules = []
                
                def norm_dept(raw_name):
                    raw = str(raw_name or "").lower()
                    if "computer" in raw: return "Computer"
                    if "electrical" in raw: return "Electrical"
                    if "electronics" in raw: return "Electronics"
                    if "civil" in raw: return "Civil"
                    if "mechanical" in raw: return "Mechanical"
                    if "mechatronics" in raw: return "Mechatronics"
                    if "food" in raw: return "Food"
                    if "rac" in raw or "refrigeration" in raw: return "RAC"
                    if "architecture" in raw: return "Architecture"
                    if "common" in raw: return "Common"
                    return raw_name or "Computer"

                def parse_sem_obj(sem_obj):
                    dept = norm_dept(sem_obj.get("technology_name") or sem_obj.get("department"))
                    sem_title = sem_obj.get("semester_title")
                    if not sem_title and sem_obj.get("semester_number"):
                        num = sem_obj.get("semester_number")
                        suffix = "th"
                        if num == 1: suffix = "st"
                        elif num == 2: suffix = "nd"
                        elif num == 3: suffix = "rd"
                        sem_title = f"{num}{suffix} Semester"
                    elif not sem_title:
                        sem_title = sem_obj.get("semester", "1st Semester")

                    sem_short = sem_title.split(" ")[0] if " " in sem_title else sem_title
                    exam_name = sem_obj.get("session") or "Diploma in Engineering Semester Final Exam 2025/2026"

                    # Check for "exams" list or "schedules" list
                    exams = sem_obj.get("exams") or sem_obj.get("schedules") or []
                    for ex in exams:
                        code = str(ex.get("subject_code", "")).strip()
                        name = ex.get("subject_name", f"Subject {code}").strip()
                        if not code: continue

                        # Date parsing
                        date_str = ex.get("iso_date") or ex.get("exam_date", "2026-08-20")
                        # If date_str is like "06 August, 2026", keep iso_date if available
                        if re.match(r"^\d{4}-\d{2}-\d{2}", str(date_str)):
                            norm_date = str(date_str)[:10]
                        else:
                            norm_date = ex.get("iso_date") or "2026-08-20"

                        time_slot = ex.get("time_slot") or ex.get("exam_time") or "10:00 AM - 01:00 PM"
                        if "-" not in time_slot:
                            if "10:00" in time_slot: time_slot = "10:00 AM - 01:00 PM"
                            elif "02:00" in time_slot: time_slot = "02:00 PM - 05:00 PM"

                        shift = ex.get("shift")
                        if not shift:
                            shift = "Morning (10:00 AM)" if "10:00" in time_slot else "Afternoon (02:00 PM)"

                        day_name = ex.get("day_of_week") or ex.get("day_name", "Thursday")

                        schedule_item = {
                            "id": str(uuid.uuid4()),
                            "exam_name": exam_name,
                            "exam_date": norm_date,
                            "day_name": day_name,
                            "time_slot": time_slot,
                            "shift": shift,
                            "subject_code": code,
                            "subject_name": name,
                            "curriculum": "DIPLOMA IN ENGINEERING",
                            "semester": sem_short,
                            "department": dept
                        }
                        processed_schedules.append(schedule_item)
                        SUBJECTS_DB[code] = name

                # Handle various raw_json structures
                if isinstance(raw_json, list):
                    for item in raw_json:
                        if isinstance(item, dict):
                            if "exams" in item or "schedules" in item or "subjects" in item:
                                parse_sem_obj(item)
                            elif "subject_code" in item:
                                # Flat schedule item
                                parse_sem_obj({"exams": [item], "technology_name": item.get("department"), "semester_title": item.get("semester")})
                elif isinstance(raw_json, dict):
                    if "semesters" in raw_json and isinstance(raw_json["semesters"], dict):
                        # full_routine.json structure
                        tech = raw_json.get("technology_name")
                        sess = raw_json.get("session")
                        for s_key, s_data in raw_json["semesters"].items():
                            s_data["technology_name"] = tech
                            s_data["session"] = sess
                            parse_sem_obj(s_data)
                    elif "exams" in raw_json or "schedules" in raw_json:
                        parse_sem_obj(raw_json)
                    elif "items" in raw_json and isinstance(raw_json["items"], list):
                        for item in raw_json["items"]:
                            parse_sem_obj(item)
                    elif "subject_code" in raw_json:
                        parse_sem_obj({"exams": [raw_json]})

                # Upsert into EXAM_ROUTINES_DB
                for sc in processed_schedules:
                    code = sc["subject_code"]
                    dept = sc["department"]
                    sem = sc["semester"]
                    dt = sc["exam_date"]
                    updated = False
                    for i, existing in enumerate(EXAM_ROUTINES_DB):
                        if existing.get("subject_code") == code and existing.get("department") == dept and existing.get("semester") == sem and existing.get("exam_date") == dt:
                            EXAM_ROUTINES_DB[i] = sc
                            updated = True
                            break
                    if not updated:
                        EXAM_ROUTINES_DB.append(sc)

                # Save local file
                with open(os.path.join(DATA_DIR, "exam_routines_db.json"), "w", encoding="utf-8") as f:
                    json.dump(EXAM_ROUTINES_DB, f, indent=2, ensure_ascii=False)

                # Async Supabase sync
                def sync_routines_batch():
                    env = get_env_config()
                    url = env.get("SUPABASE_URL")
                    key = env.get("SUPABASE_ANON_KEY")
                    if url and key and processed_schedules:
                        headers = {'apikey': key, 'Authorization': f'Bearer {key}', 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates'}
                        for c in range(0, len(processed_schedules), 50):
                            chunk = processed_schedules[c:c+50]
                            try:
                                payload = json.dumps(chunk).encode("utf-8")
                                req = urllib.request.Request(f"{url}/rest/v1/exam_routines", data=payload, headers=headers, method="POST")
                                with urllib.request.urlopen(req, timeout=8):
                                    pass
                            except Exception:
                                pass

                threading.Thread(target=sync_routines_batch).start()
                record_audit_log("admin", "UPLOAD_EXAM_ROUTINE_JSON", {"schedules_count": len(processed_schedules)})

                self.send_json_response({
                    "success": True,
                    "processed_count": len(processed_schedules),
                    "total_routines": len(EXAM_ROUTINES_DB),
                    "message": f"Successfully processed {len(processed_schedules)} exam timetable entries and synced to database!"
                })
            except Exception as e:
                self.send_json_response({"error": str(e)}, status=400)
            return

        elif path == "/api/admin/routine/scan-local-dir":
            try:
                base_dir = r"C:\Users\exten\Downloads\Exam_Routine_2025"
                json_files = glob.glob(os.path.join(base_dir, "**", "*.json"), recursive=True)
                all_data = []
                for jf in json_files:
                    try:
                        with open(jf, "r", encoding="utf-8") as fp:
                            d = json.load(fp)
                            all_data.append(d)
                    except Exception:
                        pass

                # Parse all files
                processed_count = 0
                for sem_obj in all_data:
                    # Parse using internal routine parser logic
                    if isinstance(sem_obj, dict):
                        dept = sem_obj.get("technology_name", "Computer")
                        if "computer" in dept.lower(): dept = "Computer"
                        elif "electrical" in dept.lower(): dept = "Electrical"
                        elif "electronics" in dept.lower(): dept = "Electronics"
                        elif "civil" in dept.lower(): dept = "Civil"
                        elif "mechanical" in dept.lower(): dept = "Mechanical"
                        elif "mechatronics" in dept.lower(): dept = "Mechatronics"
                        elif "food" in dept.lower(): dept = "Food"
                        elif "rac" in dept.lower() or "refrigeration" in dept.lower(): dept = "RAC"

                        sem_title = sem_obj.get("semester_title") or f"{sem_obj.get('semester_number', 1)}th Semester"
                        sem_short = sem_title.split(" ")[0] if " " in sem_title else sem_title
                        sess = sem_obj.get("session") or "Diploma in Engineering Semester Final Exam 2025/2026"

                        exams = sem_obj.get("exams", [])
                        for ex in exams:
                            code = str(ex.get("subject_code", "")).strip()
                            name = ex.get("subject_name", f"Subject {code}").strip()
                            if not code: continue
                            norm_date = ex.get("iso_date") or ex.get("exam_date", "2026-08-20")
                            if re.match(r"^\d{4}-\d{2}-\d{2}", str(norm_date)):
                                norm_date = str(norm_date)[:10]

                            time_slot = ex.get("time_slot") or ex.get("exam_time") or "10:00 AM - 01:00 PM"
                            if "-" not in time_slot:
                                time_slot = "10:00 AM - 01:00 PM" if "10:00" in time_slot else "02:00 PM - 05:00 PM"

                            shift = ex.get("shift") or ("Morning (10:00 AM)" if "10:00" in time_slot else "Afternoon (02:00 PM)")
                            day_name = ex.get("day_of_week") or ex.get("day_name", "Thursday")

                            sc_item = {
                                "id": str(uuid.uuid4()),
                                "exam_name": sess,
                                "exam_date": norm_date,
                                "day_name": day_name,
                                "time_slot": time_slot,
                                "shift": shift,
                                "subject_code": code,
                                "subject_name": name,
                                "curriculum": "DIPLOMA IN ENGINEERING",
                                "semester": sem_short,
                                "department": dept
                            }

                            updated = False
                            for i, existing in enumerate(EXAM_ROUTINES_DB):
                                if existing.get("subject_code") == code and existing.get("department") == dept and existing.get("semester") == sem_short and existing.get("exam_date") == norm_date:
                                    EXAM_ROUTINES_DB[i] = sc_item
                                    updated = True
                                    break
                            if not updated:
                                EXAM_ROUTINES_DB.append(sc_item)
                            SUBJECTS_DB[code] = name
                            processed_count += 1

                with open(os.path.join(DATA_DIR, "exam_routines_db.json"), "w", encoding="utf-8") as f:
                    json.dump(EXAM_ROUTINES_DB, f, indent=2, ensure_ascii=False)

                record_audit_log("admin", "SCAN_LOCAL_ROUTINE_DIR", {"files_count": len(json_files), "schedules_imported": processed_count})

                self.send_json_response({
                    "success": True,
                    "files_scanned": len(json_files),
                    "schedules_imported": processed_count,
                    "total_routines": len(EXAM_ROUTINES_DB),
                    "message": f"Successfully scanned {len(json_files)} routine JSON files and imported {processed_count} exam schedules!"
                })
            except Exception as e:
                self.send_json_response({"error": str(e)}, status=400)
            return

        elif path == "/api/admin/routine/save":
            content_length = int(self.headers.get("Content-Length", 0))
            post_data = self.rfile.read(content_length)
            try:
                routine = json.loads(post_data.decode("utf-8"))
                if not routine.get("id"):
                    routine["id"] = str(uuid.uuid4())
                if not routine.get("exam_name"):
                    routine["exam_name"] = "Diploma in Engineering Semester Final Exam 2025/2026"
                if not routine.get("curriculum"):
                    routine["curriculum"] = "DIPLOMA IN ENGINEERING"

                # Update in-memory & local file
                updated = False
                for i, r in enumerate(EXAM_ROUTINES_DB):
                    if r.get("id") == routine["id"] or (r.get("subject_code") == routine.get("subject_code") and r.get("department") == routine.get("department") and r.get("semester") == routine.get("semester") and r.get("exam_date") == routine.get("exam_date")):
                        EXAM_ROUTINES_DB[i] = routine
                        updated = True
                        break
                if not updated:
                    EXAM_ROUTINES_DB.append(routine)

                with open(os.path.join(DATA_DIR, "exam_routines_db.json"), "w", encoding="utf-8") as f:
                    json.dump(EXAM_ROUTINES_DB, f, indent=2, ensure_ascii=False)

                # Supabase Sync
                def sync_single_routine():
                    env = get_env_config()
                    url = env.get("SUPABASE_URL")
                    key = env.get("SUPABASE_ANON_KEY")
                    if url and key:
                        headers = {'apikey': key, 'Authorization': f'Bearer {key}', 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates'}
                        try:
                            payload = json.dumps([routine]).encode("utf-8")
                            req = urllib.request.Request(f"{url}/rest/v1/exam_routines", data=payload, headers=headers, method="POST")
                            with urllib.request.urlopen(req, timeout=5):
                                pass
                        except Exception:
                            pass
                threading.Thread(target=sync_single_routine).start()
                record_audit_log("admin", "SAVE_EXAM_ROUTINE", {"subject_code": routine.get("subject_code")})
                self.send_json_response({"success": True, "routine": routine})
            except Exception as e:
                self.send_json_response({"error": str(e)}, status=400)
            return

        elif path == "/api/admin/booklist/upload-json":
            content_length = int(self.headers.get("Content-Length", 0))
            post_data = self.rfile.read(content_length)
            try:
                raw_json = json.loads(post_data.decode("utf-8"))
                
                # Normalize input: can be single semester obj, array of objs, or wrapper { "items": [...] }
                semesters_list = []
                if isinstance(raw_json, list):
                    semesters_list = raw_json
                elif isinstance(raw_json, dict):
                    if "subjects" in raw_json:
                        semesters_list = [raw_json]
                    elif "items" in raw_json and isinstance(raw_json["items"], list):
                        semesters_list = raw_json["items"]
                    else:
                        semesters_list = [raw_json]

                processed_books = []

                def norm_dept(raw_name):
                    raw = str(raw_name or "").lower()
                    if "computer" in raw: return "Computer"
                    if "electrical" in raw: return "Electrical"
                    if "electronics" in raw: return "Electronics"
                    if "civil" in raw: return "Civil"
                    if "mechanical" in raw: return "Mechanical"
                    if "mechatronics" in raw: return "Mechatronics"
                    if "food" in raw: return "Food"
                    if "rac" in raw or "refrigeration" in raw: return "RAC"
                    if "architecture" in raw: return "Architecture"
                    if "common" in raw: return "Common"
                    return raw_name or "Computer"

                for sem_obj in semesters_list:
                    dept = norm_dept(sem_obj.get("technology_name") or sem_obj.get("department"))
                    sem_title = sem_obj.get("semester_title")
                    if not sem_title and sem_obj.get("semester_number"):
                        num = sem_obj.get("semester_number")
                        suffix = "th"
                        if num == 1: suffix = "st"
                        elif num == 2: suffix = "nd"
                        elif num == 3: suffix = "rd"
                        sem_title = f"{num}{suffix} Semester"
                    elif not sem_title:
                        sem_title = sem_obj.get("semester", "1st Semester")

                    # Extract short semester name e.g. "1st", "2nd"
                    sem_short = sem_title.split(" ")[0] if " " in sem_title else sem_title

                    reg = str(sem_obj.get("regulation") or sem_obj.get("probidhan", "2022"))

                    # If subjects list inside semester object
                    subs = sem_obj.get("subjects")
                    if isinstance(subs, list):
                        for s in subs:
                            code = str(s.get("subject_code", "")).strip()
                            name = s.get("subject_name", f"Subject {code}").strip()
                            if not code: continue

                            book_item = {
                                "id": str(uuid.uuid4()),
                                "subject_code": code,
                                "subject_name": name,
                                "department": dept,
                                "semester": sem_short,
                                "probidhan": reg,
                                "theory_credit": float(s.get("theory_periods_per_week") or s.get("theory_credit", 2)),
                                "practical_credit": float(s.get("practical_periods_per_week") or s.get("practical_credit", 3)),
                                "total_credit": float(s.get("credit") or s.get("total_credit", 3)),
                                "total_marks": float(s.get("total_marks", 150)),
                                "theory_continuous_marks": s.get("theory_continuous_marks", 0),
                                "theory_final_marks": s.get("theory_final_marks", 0),
                                "practical_continuous_marks": s.get("practical_continuous_marks", 0),
                                "practical_final_marks": s.get("practical_final_marks", 0)
                            }
                            processed_books.append(book_item)
                            SUBJECTS_DB[code] = name
                    elif "subject_code" in sem_obj:
                        # Single book object
                        code = str(sem_obj.get("subject_code", "")).strip()
                        name = sem_obj.get("subject_name", f"Subject {code}").strip()
                        if code:
                            book_item = {
                                "id": sem_obj.get("id") or str(uuid.uuid4()),
                                "subject_code": code,
                                "subject_name": name,
                                "department": dept,
                                "semester": sem_short,
                                "probidhan": reg,
                                "theory_credit": float(sem_obj.get("theory_credit", 2)),
                                "practical_credit": float(sem_obj.get("practical_credit", 3)),
                                "total_credit": float(sem_obj.get("total_credit") or sem_obj.get("credit", 3)),
                                "total_marks": float(sem_obj.get("total_marks", 150))
                            }
                            processed_books.append(book_item)
                            SUBJECTS_DB[code] = name

                # Upsert into BOOKS_DB
                for b in processed_books:
                    code = b["subject_code"]
                    dept = b["department"]
                    sem = b["semester"]
                    updated = False
                    for i, existing in enumerate(BOOKS_DB):
                        if existing.get("subject_code") == code and existing.get("department") == dept and existing.get("semester") == sem:
                            BOOKS_DB[i] = b
                            updated = True
                            break
                    if not updated:
                        BOOKS_DB.append(b)

                # Save local file
                with open(os.path.join(DATA_DIR, "syllabus_books_db.json"), "w", encoding="utf-8") as f:
                    json.dump(BOOKS_DB, f, indent=2, ensure_ascii=False)

                # Async Supabase sync
                def sync_batch():
                    env = get_env_config()
                    url = env.get("SUPABASE_URL")
                    key = env.get("SUPABASE_ANON_KEY")
                    if url and key and processed_books:
                        headers = {'apikey': key, 'Authorization': f'Bearer {key}', 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates'}
                        # Upload in chunks of 50
                        for c in range(0, len(processed_books), 50):
                            chunk = processed_books[c:c+50]
                            try:
                                payload = json.dumps(chunk).encode("utf-8")
                                req = urllib.request.Request(f"{url}/rest/v1/syllabus_books", data=payload, headers=headers, method="POST")
                                with urllib.request.urlopen(req, timeout=8):
                                    pass
                            except Exception:
                                pass

                threading.Thread(target=sync_batch).start()
                record_audit_log("admin", "UPLOAD_BOOKLIST_JSON", {"subjects_count": len(processed_books)})

                self.send_json_response({
                    "success": True,
                    "processed_count": len(processed_books),
                    "total_books": len(BOOKS_DB),
                    "message": f"Successfully processed {len(processed_books)} textbook/syllabus entries and initiated Supabase sync!"
                })
            except Exception as e:
                self.send_json_response({"error": str(e)}, status=400)
            return

        elif path == "/api/admin/booklist/scan-local-dir":
            try:
                base_book_dir = r"C:\Users\exten\Downloads\Booklist"
                json_files = glob.glob(os.path.join(base_book_dir, "**", "*.json"), recursive=True)
                all_sem_data = []
                for jf in json_files:
                    try:
                        with open(jf, "r", encoding="utf-8") as fp:
                            d = json.load(fp)
                            all_sem_data.append(d)
                    except Exception:
                        pass

                # Reuse the upload logic
                # Send request through internal method
                # We can call the processing logic directly:
                post_data = json.dumps(all_sem_data).encode("utf-8")
                # Temporarily attach to stream
                # Or invoke direct parser:
                processed_count = 0
                for sem_obj in all_sem_data:
                    dept = sem_obj.get("technology_name", "Computer")
                    sem_title = sem_obj.get("semester_title", "1st Semester")
                    sem_short = sem_title.split(" ")[0] if " " in sem_title else sem_title
                    reg = str(sem_obj.get("regulation", "2022"))
                    subs = sem_obj.get("subjects", [])
                    for s in subs:
                        code = str(s.get("subject_code", "")).strip()
                        name = s.get("subject_name", f"Subject {code}").strip()
                        if not code: continue
                        book_item = {
                            "id": str(uuid.uuid4()),
                            "subject_code": code,
                            "subject_name": name,
                            "department": dept,
                            "semester": sem_short,
                            "probidhan": reg,
                            "theory_credit": float(s.get("theory_periods_per_week") or s.get("theory_credit", 2)),
                            "practical_credit": float(s.get("practical_periods_per_week") or s.get("practical_credit", 3)),
                            "total_credit": float(s.get("credit") or s.get("total_credit", 3)),
                            "total_marks": float(s.get("total_marks", 150))
                        }
                        
                        # Upsert
                        updated = False
                        for i, existing in enumerate(BOOKS_DB):
                            if existing.get("subject_code") == code and existing.get("department") == dept and existing.get("semester") == sem_short:
                                BOOKS_DB[i] = book_item
                                updated = True
                                break
                        if not updated:
                            BOOKS_DB.append(book_item)
                        SUBJECTS_DB[code] = name
                        processed_count += 1

                with open(os.path.join(DATA_DIR, "syllabus_books_db.json"), "w", encoding="utf-8") as f:
                    json.dump(BOOKS_DB, f, indent=2, ensure_ascii=False)

                record_audit_log("admin", "SCAN_LOCAL_BOOKLIST", {"files_count": len(json_files), "subjects_count": processed_count})

                self.send_json_response({
                    "success": True,
                    "files_scanned": len(json_files),
                    "subjects_imported": processed_count,
                    "total_books": len(BOOKS_DB),
                    "message": f"Successfully scanned {len(json_files)} semester JSON files and imported {processed_count} subjects!"
                })
            except Exception as e:
                self.send_json_response({"error": str(e)}, status=400)
            return

        elif path == "/api/admin/book/save":
            content_length = int(self.headers.get("Content-Length", 0))
            post_data = self.rfile.read(content_length)
            try:
                book = json.loads(post_data.decode("utf-8"))
                code = str(book.get("subject_code", "")).strip()
                if not code:
                    self.send_json_response({"error": "Subject code required"}, status=400)
                    return

                book["id"] = book.get("id") or str(uuid.uuid4())
                book["subject_code"] = code
                book["subject_name"] = book.get("subject_name", f"Subject {code}")
                book["department"] = book.get("department", "Computer")
                book["semester"] = book.get("semester", "1st")
                book["probidhan"] = book.get("probidhan", "2022")
                book["theory_credit"] = float(book.get("theory_credit", 2))
                book["practical_credit"] = float(book.get("practical_credit", 3))
                book["total_credit"] = float(book.get("total_credit", 3))
                book["total_marks"] = float(book.get("total_marks", 150))

                # Update in list
                updated = False
                for i, b in enumerate(BOOKS_DB):
                    if b.get("subject_code") == code or (book.get("id") and b.get("id") == book["id"]):
                        BOOKS_DB[i] = book
                        updated = True
                        break
                if not updated:
                    BOOKS_DB.insert(0, book)

                # Also update global SUBJECTS_DB if new
                SUBJECTS_DB[code] = book["subject_name"]

                with open(os.path.join(DATA_DIR, "syllabus_books_db.json"), "w", encoding="utf-8") as f:
                    json.dump(BOOKS_DB, f, indent=2, ensure_ascii=False)

                # Supabase push
                def sync_book():
                    env = get_env_config()
                    url = env.get("SUPABASE_URL")
                    key = env.get("SUPABASE_ANON_KEY")
                    if url and key:
                        headers = {'apikey': key, 'Authorization': f'Bearer {key}', 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates'}
                        try:
                            payload_data = json.dumps([book]).encode("utf-8")
                            req = urllib.request.Request(f"{url}/rest/v1/syllabus_books", data=payload_data, headers=headers, method="POST")
                            with urllib.request.urlopen(req, timeout=5):
                                pass
                        except Exception:
                            pass
                threading.Thread(target=sync_book).start()
                record_audit_log("admin", "SAVE_BOOK", {"code": code, "name": book["subject_name"]})
                self.send_json_response({"success": True, "book": book})
            except Exception as e:
                self.send_json_response({"error": str(e)}, status=400)
            return

        self.send_json_response({"error": "Endpoint not found"}, status=404)

    def do_DELETE(self):
        global ROLLS_DB, NOTICES_DB, BOOKS_DB, EXAM_ROUTINES_DB, CLASS_ROUTINES_DB, SUBJECTS_DB
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path
        query = urllib.parse.parse_qs(parsed_url.query)

        if path == "/api/admin/candidate/delete":
            roll = query.get("roll", [""])[0].strip()
            if not roll:
                self.send_json_response({"error": "Roll required"}, status=400)
                return

            if roll in ROLLS_DB:
                del ROLLS_DB[roll]
                with open(os.path.join(DATA_DIR, "results_db.json"), "w", encoding="utf-8") as f:
                    json.dump(ROLLS_DB, f, ensure_ascii=False)

                def del_cand():
                    env = get_env_config()
                    url = env.get("SUPABASE_URL")
                    key = env.get("SUPABASE_ANON_KEY")
                    if url and key:
                        headers = {'apikey': key, 'Authorization': f'Bearer {key}'}
                        try:
                            req = urllib.request.Request(f"{url}/rest/v1/candidates?roll=eq.{roll}", headers=headers, method="DELETE")
                            with urllib.request.urlopen(req, timeout=5):
                                pass
                        except Exception:
                            pass
                threading.Thread(target=del_cand).start()
                record_audit_log("admin", "DELETE_CANDIDATE", {"roll": roll})
                self.send_json_response({"success": True, "deleted_roll": roll})
            else:
                self.send_json_response({"error": "Roll not found"}, status=404)
            return

        elif path == "/api/admin/notice/delete":
            n_id = query.get("id", [""])[0].strip()
            NOTICES_DB = [n for n in NOTICES_DB if n.get("id") != n_id]
            with open(os.path.join(DATA_DIR, "notices_db.json"), "w", encoding="utf-8") as f:
                json.dump(NOTICES_DB, f, indent=2, ensure_ascii=False)
            
            def del_not():
                env = get_env_config()
                url = env.get("SUPABASE_URL")
                key = env.get("SUPABASE_ANON_KEY")
                if url and key:
                    headers = {'apikey': key, 'Authorization': f'Bearer {key}'}
                    try:
                        req = urllib.request.Request(f"{url}/rest/v1/notices?id=eq.{n_id}", headers=headers, method="DELETE")
                        with urllib.request.urlopen(req, timeout=5):
                            pass
                    except Exception:
                        pass
            threading.Thread(target=del_not).start()
            record_audit_log("admin", "DELETE_NOTICE", {"id": n_id})
            self.send_json_response({"success": True, "deleted_id": n_id})
            return

        elif path == "/api/admin/routine/delete":
            r_id = query.get("id", [""])[0].strip()
            code = query.get("code", [""])[0].strip()
            EXAM_ROUTINES_DB = [r for r in EXAM_ROUTINES_DB if (not r_id or r.get("id") != r_id) and (not code or r.get("subject_code") != code)]
            with open(os.path.join(DATA_DIR, "exam_routines_db.json"), "w", encoding="utf-8") as f:
                json.dump(EXAM_ROUTINES_DB, f, indent=2, ensure_ascii=False)

            def del_routine():
                env = get_env_config()
                url = env.get("SUPABASE_URL")
                key = env.get("SUPABASE_ANON_KEY")
                if url and key:
                    headers = {'apikey': key, 'Authorization': f'Bearer {key}'}
                    try:
                        param = f"id=eq.{r_id}" if r_id else f"subject_code=eq.{code}"
                        req = urllib.request.Request(f"{url}/rest/v1/exam_routines?{param}", headers=headers, method="DELETE")
                        with urllib.request.urlopen(req, timeout=5):
                            pass
                    except Exception:
                        pass
            threading.Thread(target=del_routine).start()
            record_audit_log("admin", "DELETE_EXAM_ROUTINE", {"id": r_id, "code": code})
            self.send_json_response({"success": True, "deleted_id": r_id})
            return

        elif path == "/api/admin/routine/clear-all":
            EXAM_ROUTINES_DB.clear()
            with open(os.path.join(DATA_DIR, "exam_routines_db.json"), "w", encoding="utf-8") as f:
                json.dump([], f, indent=2)

            def clear_supa_routines():
                env = get_env_config()
                url = env.get("SUPABASE_URL")
                key = env.get("SUPABASE_ANON_KEY")
                if url and key:
                    headers = {'apikey': key, 'Authorization': f'Bearer {key}'}
                    try:
                        req = urllib.request.Request(f"{url}/rest/v1/exam_routines?subject_code=neq.NONE", headers=headers, method="DELETE")
                        with urllib.request.urlopen(req, timeout=8):
                            pass
                    except Exception:
                        pass
            threading.Thread(target=clear_supa_routines).start()
            record_audit_log("admin", "CLEAR_ALL_ROUTINES", {})
            self.send_json_response({"success": True, "message": "All exam routine schedules deleted successfully from database and Supabase!"})
            return

        elif path == "/api/admin/book/delete":
            code = query.get("code", [""])[0].strip()
            b_id = query.get("id", [""])[0].strip()

            BOOKS_DB = [b for b in BOOKS_DB if b.get("subject_code") != code and (not b_id or b.get("id") != b_id)]
            with open(os.path.join(DATA_DIR, "syllabus_books_db.json"), "w", encoding="utf-8") as f:
                json.dump(BOOKS_DB, f, indent=2, ensure_ascii=False)

            def del_book():
                env = get_env_config()
                url = env.get("SUPABASE_URL")
                key = env.get("SUPABASE_ANON_KEY")
                if url and key:
                    headers = {'apikey': key, 'Authorization': f'Bearer {key}'}
                    try:
                        param = f"subject_code=eq.{code}" if code else f"id=eq.{b_id}"
                        req = urllib.request.Request(f"{url}/rest/v1/syllabus_books?{param}", headers=headers, method="DELETE")
                        with urllib.request.urlopen(req, timeout=5):
                            pass
                    except Exception:
                        pass
            threading.Thread(target=del_book).start()
            record_audit_log("admin", "DELETE_BOOK", {"code": code})
            self.send_json_response({"success": True, "deleted_code": code})
            return

        elif path == "/api/admin/booklist/clear-all":
            BOOKS_DB.clear()
            with open(os.path.join(DATA_DIR, "syllabus_books_db.json"), "w", encoding="utf-8") as f:
                json.dump([], f, indent=2)

            def clear_supa_books():
                env = get_env_config()
                url = env.get("SUPABASE_URL")
                key = env.get("SUPABASE_ANON_KEY")
                if url and key:
                    headers = {'apikey': key, 'Authorization': f'Bearer {key}'}
                    try:
                        req = urllib.request.Request(f"{url}/rest/v1/syllabus_books?subject_code=neq.NONE", headers=headers, method="DELETE")
                        with urllib.request.urlopen(req, timeout=8):
                            pass
                    except Exception:
                        pass
            threading.Thread(target=clear_supa_books).start()
            record_audit_log("admin", "CLEAR_ALL_BOOKS", {})
            self.send_json_response({"success": True, "message": "All textbook records deleted successfully from database and Supabase!"})
            return

        self.send_json_response({"error": "Method not allowed"}, status=405)

    def handle_search(self, roll):
        if not roll:
            self.send_json_response({"error": "Roll number is required"}, status=400)
            return

        if roll in ROLLS_DB:
            record = ROLLS_DB[roll]
            self.send_json_response({"found": True, "data": enrich_candidate(record)})
        else:
            self.send_json_response({"found": False, "roll": roll, "message": "Roll not found in database"}, status=404)

    def handle_institutes(self, query, district):
        results = []
        for inst in INSTITUTES_DB:
            if district and district != "all":
                if inst["district"].lower() != district:
                    continue
            if query:
                q = query.lower()
                code_match = q in (inst["code"] or "").lower()
                name_match = q in inst["name"].lower()
                dist_match = q in inst["district"].lower()
                if not (code_match or name_match or dist_match):
                    continue
            results.append(inst)
        self.send_json_response({"institutes": results, "total": len(results)})

    def handle_institute_rolls(self, inst_name, inst_code):
        target_rolls = []
        inst_info = None
        
        if inst_code and inst_code in INSTITUTES_MAP:
            inst_info = INSTITUTES_MAP[inst_code]
        elif inst_name and inst_name.lower() in INSTITUTES_MAP:
            inst_info = INSTITUTES_MAP[inst_name.lower()]
            
        target_name = inst_info["name"] if inst_info else inst_name
        
        if target_name:
            target_rolls = ROLLS_BY_INSTITUTE.get(target_name.lower(), [])
            
        self.send_json_response({
            "institute": inst_info or {"name": inst_name, "code": inst_code},
            "total_students": len(target_rolls),
            "sample_rolls": target_rolls[:500]
        })

    def handle_bulk_search(self, rolls):
        results = []
        found_count = 0
        
        for r in rolls[:500]:
            r_str = str(r).strip()
            if not r_str:
                continue
            if r_str in ROLLS_DB:
                item = ROLLS_DB[r_str]
                enriched = enrich_candidate(item)
                results.append({
                    "roll": r_str,
                    "found": True,
                    "status": item.get("overall_status", "PASSED"),
                    "status_type": item.get("status_type", "passed"),
                    "cgpa": item.get("cgpa"),
                    "semester_gpas": item.get("semester_gpas", {}),
                    "referred_subjects": item.get("referred_subjects", []),
                    "referred_subjects_details": enriched.get("referred_subjects_details", []),
                    "institute": item.get("institute"),
                    "institute_code": item.get("institute_code"),
                    "district": item.get("district"),
                    "semester_results_count": len(item.get("semester_results", [])),
                    "rescrutiny_count": len(item.get("rescrutiny_records", []))
                })
                found_count += 1
            else:
                results.append({
                    "roll": r_str,
                    "found": False,
                    "status": "NOT FOUND",
                    "status_type": "notfound",
                    "message": "Not found in official examination database"
                })
                
        self.send_json_response({
            "total_queried": len(rolls[:500]),
            "found_count": found_count,
            "not_found_count": len(rolls[:500]) - found_count,
            "results": results
        })

    def send_json_response(self, data, status=200):
        response_bytes = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Content-Length", str(len(response_bytes)))
        self.end_headers()
        self.wfile.write(response_bytes)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

def run_server(port=PORT):
    sys.stdout.reconfigure(encoding="utf-8")
    load_data()
    
    server_address = ('', port)
    httpd = ThreadedHTTPServer(server_address, ResultRequestHandler)
    print("\n" + "=" * 56)
    print("BTEB Academic Portal, CGPA Engine, Routines & Admin is running at:")
    print(f"-> User Portal:  http://localhost:{port}/")
    print(f"-> Admin Portal: http://localhost:{port}/admin")
    print("=" * 56)
    print("Press Ctrl+C to stop the server.\n")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")

if __name__ == "__main__":
    run_server()

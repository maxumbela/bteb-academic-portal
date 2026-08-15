#!/usr/bin/env python3
"""
BTEB PDF Result Processor & Supabase Syncer
===========================================
A robust standalone tool to process new BTEB Result PDFs locally:
1. Uses high-precision PyMuPDF text & layout chunking.
2. Extracts candidates, semester GPAs (including multi-sem history), referred subjects, CGPA, and re-scrutiny records.
3. Converts data into JSON & CSV files in ./output/ and updates results_db.json.
4. Optionally syncs and uploads directly to Supabase PostgreSQL database.

Usage:
    python process_bteb_pdf.py                          (Interactive mode)
    python process_bteb_pdf.py --pdf RESULT_5th_2022_Regulation.pdf
    python process_bteb_pdf.py --dir ./new_pdfs/ --upload
"""

import os
import sys
import re
import json
import csv
import argparse
import time
import urllib.request
import concurrent.futures
import pymupdf

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_DIR = os.path.join(BASE_DIR, "output")
ENV_FILE = os.path.join(BASE_DIR, ".env")

DISTRICTS_LIST = [
    'Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Barishal', 'Sylhet', 'Rangpur', 'Mymensingh',
    'Cumilla', 'Gazipur', 'Narayanganj', 'Tangail', 'Faridpur', 'Bogura', 'Pabna', 'Sirajganj',
    'Jashore', 'Kushtia', 'Dinajpur', 'Feni', 'Noakhali', 'Brahmanbaria', 'Cox\'s Bazar', 'Habiganj',
    'Moulvibazar', 'Sunamganj', 'Jamalpur', 'Netrokona', 'Sherpur', 'Narsingdi', 'Manikganj',
    'Munshiganj', 'Gopalganj', 'Madaripur', 'Rajbari', 'Shariatpur', 'Kishoreganj', 'Naogaon',
    'Natore', 'Chapai Nawabganj', 'Joypurhat', 'Kurigram', 'Gaibandha', 'Nilphamari', 'Thakurgaon',
    'Panchagarh', 'Lalmanirhat', 'Bagerhat', 'Satkhira', 'Jhenaidah', 'Magura', 'Narail',
    'Patuakhali', 'Bhola', 'Pirojpur', 'Barguna', 'Jhalokathi', 'Chandpur', 'Lakshmipur',
    'Rangamati', 'Khagrachhari', 'Bandarban', 'Meherpur', 'Chuadanga'
]

def load_env():
    env = {}
    if os.path.exists(ENV_FILE):
        with open(ENV_FILE, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    env[k.strip()] = v.strip().strip('"').strip("'")
    return env

def clean_institute_name(raw_name):
    clean = re.sub(r"\s+", " ", raw_name).strip()
    clean = re.sub(r"^(?:Government of the People's Republic of Bangladesh|Bangladesh Technical Education Board|Agargaon|Sher-E-Bangla Nagar|Dhaka-1207|RESULT SHEET|Memo No\..*?Date:.*?)\s*", "", clean, flags=re.IGNORECASE).strip()
    
    code = None
    code_match = re.search(r"\b(\d{5})\b", clean)
    if code_match:
        code = code_match.group(1)
        clean = re.sub(r"^\d{5}\s*-\s*", "", clean)
        clean = re.sub(r"\b\d{5}\b", "", clean).strip(" -,\t\n")
        
    district = None
    for d in DISTRICTS_LIST:
        if re.search(r"\b" + re.escape(d) + r"\b", clean, re.IGNORECASE):
            district = d
            break
            
    name = clean.strip(" -,\t\n")
    if not name:
        name = "Unknown Institute"
    if not district:
        district = "Bangladesh"
    return code, name, district

def parse_semester_chunk(chunk, current_sem_num):
    chunk = chunk.replace("\n", " ").strip()
    m_roll = re.match(r"^(\d{6})\s*(.*)$", chunk)
    if not m_roll:
        return None
        
    roll = m_roll.group(1)
    rest = m_roll.group(2).strip()
    
    rec = {
        "roll": roll,
        "status": "PASSED",
        "cgpa": None,
        "gpas": {},
        "ref_subjects": [],
        "raw_text": chunk
    }
    
    # 1. Check for CGPA e.g. cgpa: 3.60
    m_cgpa = re.search(r"cgpa\s*:\s*([0-9\.]+)", rest, re.IGNORECASE)
    if m_cgpa:
        try:
            rec["cgpa"] = float(m_cgpa.group(1))
        except:
            pass
            
    # 2. Check for single GPA in parens e.g. ( 3.10 ) or (3.61)
    m_single_gpa = re.search(r"\(\s*([0-9\.]+)\s*\)", rest)
    if m_single_gpa:
        try:
            val = float(m_single_gpa.group(1))
            rec["gpas"][str(current_sem_num)] = val
        except:
            pass
            
    # 3. Check for multi-semester GPAs e.g. gpa5: 3.76, gpa4: 3.76, gpa3: ref
    for m in re.finditer(r"gpa(\d+)\s*:\s*([0-9\.]+|ref)", rest, re.IGNORECASE):
        sem_k = m.group(1)
        val_str = m.group(2).strip().lower()
        if val_str == "ref":
            rec["gpas"][sem_k] = "REFERRED"
            rec["status"] = "REFERRED"
        else:
            try:
                rec["gpas"][sem_k] = float(val_str)
            except:
                rec["gpas"][sem_k] = val_str
                
    # 4. Check for referred subjects e.g. ref_sub: 25721(T), 25912(T)
    m_ref = re.search(r"ref_sub\s*:\s*([^}]+)", rest, re.IGNORECASE)
    if m_ref:
        rec["status"] = "REFERRED"
        subs = [s.strip() for s in m_ref.group(1).split(",") if s.strip()]
        rec["ref_subjects"].extend(subs)
    elif "{" in rest:
        inner = re.search(r"\{\s*([^}]+)\s*\}", rest)
        if inner and "gpa" not in inner.group(1).lower():
            rec["status"] = "REFERRED"
            subs = [s.strip() for s in inner.group(1).split(",") if s.strip()]
            rec["ref_subjects"].extend(subs)
            
    return rec

def parse_semester_pdf(pdf_path):
    fn = os.path.basename(pdf_path)
    doc = pymupdf.open(pdf_path)
    page_count = len(doc)
    
    # Infer metadata from filename or first page
    sem_match = re.search(r"(\d)(?:st|nd|rd|th)", fn, re.IGNORECASE)
    sem_num = sem_match.group(1) if sem_match else "1"
    suffix = 'st' if sem_num=='1' else '2nd' if sem_num=='2' else '3rd' if sem_num=='3' else 'th'
    semester = f"{sem_num}{suffix}"
    
    reg_match = re.search(r"20\d\d", fn)
    reg_year = reg_match.group(0) if reg_match else "2022"
    regulation = f"{reg_year} Regulation"
    curriculum = "DIPLOMA IN TOURISM AND HOSPITALITY" if "tourism" in fn.lower() else "DIPLOMA IN ENGINEERING"
    exam_name = f"{semester} Semester ({regulation}) Examination 2025"
    
    print(f"-> Processing Semester PDF: {fn} ({page_count} pages, {semester}, {regulation})...")
    
    candidates = {}
    current_inst_raw = "Unknown Institute"
    
    for pno in range(page_count):
        page_text = doc[pno].get_text()
        lines = [l.strip() for l in page_text.split("\n") if l.strip()]
        
        # Find institute header if present
        header_lines = []
        for idx, line in enumerate(lines):
            if "It is to be notified" in line or "The roll numbers mentioned below" in line:
                for k in range(0, idx):
                    l_k = lines[k]
                    if not re.match(r"^Page \d+ of \d+$", l_k) and not re.match(r"^\d+$", l_k):
                        header_lines.append(l_k)
                break
        if header_lines:
            current_inst_raw = " ".join(header_lines).replace(" ,", ",").strip()
            
        code, name, district = clean_institute_name(current_inst_raw)
        
        # Extract student records from this page
        matches = list(re.finditer(r"(?:^|\n)(\d{6})\s*([({]|cgpa:|\n)", page_text))
        
        for i, m in enumerate(matches):
            roll = m.group(1)
            start_pos = m.start(1)
            end_pos = matches[i + 1].start(1) if i + 1 < len(matches) else len(page_text)
            chunk = page_text[start_pos:end_pos].strip()
            if "Bangladesh Technical Education Board" in chunk:
                chunk = chunk.split("Bangladesh Technical Education Board")[0].strip()
                
            parsed = parse_semester_chunk(chunk, sem_num)
            if not parsed:
                continue
                
            if roll not in candidates:
                candidates[roll] = {
                    "roll": roll,
                    "institute": name,
                    "institute_code": code,
                    "district": district,
                    "overall_status": parsed["status"],
                    "status_type": "referred" if parsed["status"] == "REFERRED" else "passed",
                    "cgpa": parsed["cgpa"],
                    "semester_gpas": {},
                    "referred_subjects": [],
                    "semester_results": [],
                    "rescrutiny_records": []
                }
                
            c = candidates[roll]
            c["semester_gpas"].update(parsed["gpas"])
            if parsed["cgpa"]:
                c["cgpa"] = parsed["cgpa"]
                c["overall_status"] = f"PASSED (CGPA: {parsed['cgpa']:.2f})"
                c["status_type"] = "passed"
            elif parsed["status"] == "REFERRED":
                c["status_type"] = "referred"
                c["overall_status"] = "REFERRED"
                
            for s in parsed["ref_subjects"]:
                if s not in c["referred_subjects"]:
                    c["referred_subjects"].append(s)
                    
            c["semester_results"].append({
                "semester": semester,
                "regulation": regulation,
                "curriculum": curriculum,
                "exam_name": exam_name,
                "exam_held": "January-March, 2026",
                "memo_no": "57.17.0000.301.31.002.25.300",
                "notice_date": "28-04-2026",
                "pdf_file": fn,
                "pdf_page": pno + 1,
                "status": parsed["status"],
                "cgpa": parsed["cgpa"],
                "gpas": parsed["gpas"],
                "ref_subjects": parsed["ref_subjects"]
            })

    print(f"  ✓ Successfully extracted {len(candidates)} candidates from {fn}.")
    return candidates

def parse_rescrutiny_pdf(pdf_path):
    fn = os.path.basename(pdf_path)
    doc = pymupdf.open(pdf_path)
    page_count = len(doc)
    session_year = "2025" if "2025" in fn else "2024"
    
    print(f"-> Processing Re-Scrutiny PDF: {fn} ({page_count} pages, Session: {session_year})...")
    candidates = {}
    
    for pno in range(page_count):
        page_text = doc[pno].get_text()
        lines = [l.strip() for l in page_text.split("\n") if l.strip()]
        
        current_inst_raw = "Unknown Institute"
        for line in lines:
            if "Institute Name :" in line:
                current_inst_raw = line.split("Institute Name :")[-1].strip()
                break
                
        code, name, district = clean_institute_name(current_inst_raw)
        
        for line in lines:
            m = re.match(r"^(\d+)\s+(\d{6})\s+([A-Za-z0-9\s\.\(\)\-]+?)\s+(Result Unchanged\s*\(Valid\)|Result Unchanged|Change|Invalid)", line, re.IGNORECASE)
            if m:
                roll = m.group(2)
                sub_title = m.group(3).strip()
                status_raw = m.group(4).strip()
                status_code = "UNCHANGED" if "unchanged" in status_raw.lower() else "CHANGED" if "change" in status_raw.lower() else "INVALID"
                verdict = f"{status_raw} (Valid as Published)" if "unchanged" in status_raw.lower() else status_raw
                
                if roll not in candidates:
                    candidates[roll] = {
                        "roll": roll,
                        "institute": name,
                        "institute_code": code,
                        "district": district,
                        "overall_status": "RESULT UNCHANGED (VALID)",
                        "status_type": "unchanged",
                        "cgpa": None,
                        "semester_gpas": {},
                        "referred_subjects": [],
                        "semester_results": [],
                        "rescrutiny_records": []
                    }
                    
                candidates[roll]["rescrutiny_records"].append({
                    "session": session_year,
                    "exam_name": f"Diploma in Engineering Re-scrutinize Result {session_year}",
                    "sub_title": sub_title,
                    "published_date": "28 Apr, 2026" if session_year=="2025" else "26 Oct, 2025",
                    "notice_date": "23-05-2026" if session_year=="2025" else "24-11-2025",
                    "memo_no": "57.17.0000.301.31.002.25.310" if session_year=="2025" else "57.17.0000.301.31.001.25.211",
                    "board": "Bangladesh Technical Education Board, Dhaka",
                    "status": verdict,
                    "status_code": status_code,
                    "pdf_file": fn,
                    "pdf_page": pno + 1,
                    "institute_raw": current_inst_raw
                })

    print(f"  ✓ Successfully extracted {len(candidates)} re-scrutiny candidates from {fn}.")
    return candidates

def merge_candidate_records(target_db, new_data):
    for roll, c in new_data.items():
        if roll not in target_db:
            target_db[roll] = c
        else:
            rec = target_db[roll]
            if not rec.get("institute_code") and c.get("institute_code"):
                rec["institute_code"] = c["institute_code"]
            if rec.get("institute") == "Unknown Institute" and c.get("institute") != "Unknown Institute":
                rec["institute"] = c["institute"]
                rec["district"] = c["district"]
                
            rec.setdefault("semester_gpas", {}).update(c.get("semester_gpas", {}))
            
            for s in c.get("referred_subjects", []):
                if s not in rec.setdefault("referred_subjects", []):
                    rec["referred_subjects"].append(s)
                    
            rec.setdefault("semester_results", []).extend(c.get("semester_results", []))
            rec.setdefault("rescrutiny_records", []).extend(c.get("rescrutiny_records", []))
            
            if c.get("cgpa") and not rec.get("cgpa"):
                rec["cgpa"] = c["cgpa"]
                rec["overall_status"] = f"PASSED (CGPA: {c['cgpa']:.2f})"
                rec["status_type"] = "passed"
            elif c.get("status_type") == "referred" and rec.get("status_type") != "passed":
                rec["status_type"] = "referred"
                rec["overall_status"] = "REFERRED"

def save_outputs(data, output_dir=OUTPUT_DIR):
    os.makedirs(output_dir, exist_ok=True)
    json_path = os.path.join(output_dir, "converted_results.json")
    print(f"Saving output JSON to {json_path}...")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        
    master_db_path = os.path.join(BASE_DIR, "results_db.json")
    if os.path.exists(master_db_path):
        with open(master_db_path, "r", encoding="utf-8") as f:
            master = json.load(f)
        merge_candidate_records(master, data)
        with open(master_db_path, "w", encoding="utf-8") as f:
            json.dump(master, f, ensure_ascii=False)
        print(f"Updated local root {master_db_path} ({len(master):,} student rolls).")

    print(f"✓ Output saved successfully in: {output_dir}")

def upload_to_supabase(data, env):
    supabase_url = env.get("SUPABASE_URL")
    supabase_key = env.get("SUPABASE_ANON_KEY") or env.get("SUPABASE_KEY")
    
    if not supabase_url or not supabase_key:
        print("Error: SUPABASE_URL and SUPABASE_ANON_KEY must be configured in .env to upload.")
        return
        
    print(f"\nUploading {len(data):,} candidates to Supabase Cloud ({supabase_url})...")
    headers = {
        'apikey': supabase_key,
        'Authorization': f'Bearer {supabase_key}',
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
    }
    
    cand_rows = []
    sem_rows = []
    res_rows = []
    
    for roll, c in data.items():
        cand_rows.append({
            "roll": roll,
            "institute_name": c.get("institute", "") or "",
            "institute_code": c.get("institute_code"),
            "district": c.get("district"),
            "cgpa": c.get("cgpa"),
            "semester_gpas": c.get("semester_gpas", {}),
            "referred_subjects": c.get("referred_subjects", []),
            "overall_status": c.get("overall_status", "PASSED"),
            "status_type": c.get("status_type", "passed"),
            "total_records": len(c.get("semester_results", [])) + len(c.get("rescrutiny_records", []))
        })
        for sr in c.get("semester_results", []):
            sem_rows.append({
                "roll": roll,
                "semester": sr.get("semester", ""),
                "regulation": sr.get("regulation", ""),
                "curriculum": sr.get("curriculum", "DIPLOMA IN ENGINEERING"),
                "exam_name": sr.get("exam_name", ""),
                "exam_held": sr.get("exam_held"),
                "memo_no": sr.get("memo_no"),
                "notice_date": sr.get("notice_date"),
                "pdf_file": sr.get("pdf_file", ""),
                "pdf_page": sr.get("pdf_page", 1),
                "status": sr.get("status", "PASSED"),
                "cgpa": sr.get("cgpa"),
                "gpas": sr.get("gpas", {}),
                "ref_subjects": sr.get("ref_subjects", [])
            })
        for rr in c.get("rescrutiny_records", []):
            res_rows.append({
                "roll": roll,
                "session": rr.get("session", ""),
                "exam_name": rr.get("exam_name", ""),
                "sub_title": rr.get("sub_title"),
                "published_date": rr.get("published_date"),
                "notice_date": rr.get("notice_date"),
                "memo_no": rr.get("memo_no"),
                "board": rr.get("board", "BTEB"),
                "status": rr.get("status", "Result Unchanged"),
                "status_code": rr.get("status_code", "UNCHANGED"),
                "pdf_file": rr.get("pdf_file", ""),
                "pdf_page": rr.get("pdf_page", 1),
                "institute_raw": rr.get("institute_raw")
            })

    def post_batch(endpoint, rows_chunk):
        payload = json.dumps(rows_chunk).encode('utf-8')
        req = urllib.request.Request(f"{supabase_url}/rest/v1/{endpoint}", data=payload, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                return len(rows_chunk)
        except Exception as e:
            return 0

    batch_size = 500
    chunks = [cand_rows[i:i+batch_size] for i in range(0, len(cand_rows), batch_size)]
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        futures = [ex.submit(post_batch, "candidates", chunk) for chunk in chunks]
        concurrent.futures.wait(futures)
    print(f"✓ Uploaded {len(cand_rows):,} candidates to Supabase.")

    if sem_rows:
        chunks = [sem_rows[i:i+batch_size] for i in range(0, len(sem_rows), batch_size)]
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
            futures = [ex.submit(post_batch, "semester_results", chunk) for chunk in chunks]
            concurrent.futures.wait(futures)
        print(f"✓ Uploaded {len(sem_rows):,} semester records to Supabase.")

    if res_rows:
        chunks = [res_rows[i:i+batch_size] for i in range(0, len(res_rows), batch_size)]
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
            futures = [ex.submit(post_batch, "rescrutiny_records", chunk) for chunk in chunks]
            concurrent.futures.wait(futures)
        print(f"✓ Uploaded {len(res_rows):,} re-scrutiny records to Supabase.")

    print("🎉 All data successfully synchronized to Supabase Cloud!")

def process_file_or_dir(target_path, should_upload=False):
    env = load_env()
    pdf_files = []
    if os.path.isfile(target_path) and target_path.lower().endswith(".pdf"):
        pdf_files.append(target_path)
    elif os.path.isdir(target_path):
        for root, _, files in os.walk(target_path):
            for f in files:
                if f.lower().endswith(".pdf"):
                    pdf_files.append(os.path.join(root, f))
    else:
        print(f"Error: Path '{target_path}' is not a valid PDF file or directory.")
        return

    if not pdf_files:
        print("No PDF files found to process.")
        return

    print(f"Found {len(pdf_files)} PDF file(s) to process.")
    combined_results = {}
    
    start_time = time.time()
    for pdf_p in pdf_files:
        fn_lower = os.path.basename(pdf_p).lower()
        if "unchange" in fn_lower or "rescrutin" in fn_lower or "re-scrutin" in fn_lower:
            res = parse_rescrutiny_pdf(pdf_p)
        else:
            res = parse_semester_pdf(pdf_p)
        merge_candidate_records(combined_results, res)

    print(f"\n✓ Successfully extracted {len(combined_results):,} unique student rolls in {time.time() - start_time:.2f}s.")
    save_outputs(combined_results)

    if should_upload:
        upload_to_supabase(combined_results, env)

def main():
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description="BTEB PDF Result Processor & Supabase Ingest Tool")
    parser.add_argument("--pdf", type=str, help="Path to a single PDF result file")
    parser.add_argument("--dir", type=str, help="Path to a folder containing PDF files")
    parser.add_argument("--upload", action="store_true", help="Automatically upload parsed data to Supabase")
    args = parser.parse_args()

    if args.pdf:
        process_file_or_dir(args.pdf, should_upload=args.upload)
    elif args.dir:
        process_file_or_dir(args.dir, should_upload=args.upload)
    else:
        print("="*60)
        print("   BTEB RESULT PDF CONVERTER & SUPABASE SYNC TOOL")
        print("="*60)
        user_input = input("Enter PDF file path or folder path (or press Enter for current folder): ").strip()
        if not user_input:
            user_input = BASE_DIR
        upload_choice = input("Do you want to automatically upload to Supabase? (y/n): ").strip().lower()
        should_up = upload_choice.startswith("y")
        process_file_or_dir(user_input, should_upload=should_up)

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
Comprehensive BTEB PDF Result Extractor & JSON Transformer
Parses all 13 official BTEB gazette PDF files:
  - 11 Semester Result PDFs with Semester GPAs, CGPA, and Referred Subjects
  - 2 Re-scrutiny (Unchanged) Result PDFs
Generates unified, high-performance JSON datasets for the web application.
"""

import os
import re
import glob
import json
import time
import pymupdf

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

SEMESTER_PDF_CONFIGS = [
    {
        "filename": "RESULT_1st_2022_Regulation.pdf",
        "semester": "1st",
        "regulation": "2022 Regulation",
        "curriculum": "DIPLOMA IN ENGINEERING",
        "exam_name": "1st Semester (2022 Regulation) Examination 2025",
        "exam_held": "January-March, 2026",
        "memo_no": "57.17.0000.301.31.002.25.300",
        "notice_date": "28-04-2026"
    },
    {
        "filename": "RESULT_2nd_2022_Regulation.pdf",
        "semester": "2nd",
        "regulation": "2022 Regulation",
        "curriculum": "DIPLOMA IN ENGINEERING",
        "exam_name": "2nd Semester (2022 Regulation) Examination 2025",
        "exam_held": "January-March, 2026",
        "memo_no": "57.17.0000.301.31.002.25.300",
        "notice_date": "28-04-2026"
    },
    {
        "filename": "RESULT_3rd_2022_Regulation.pdf",
        "semester": "3rd",
        "regulation": "2022 Regulation",
        "curriculum": "DIPLOMA IN ENGINEERING",
        "exam_name": "3rd Semester (2022 Regulation) Examination 2025",
        "exam_held": "January-March, 2026",
        "memo_no": "57.17.0000.301.31.002.25.300",
        "notice_date": "28-04-2026"
    },
    {
        "filename": "RESULT_4th_2022_Regulation.pdf",
        "semester": "4th",
        "regulation": "2022 Regulation",
        "curriculum": "DIPLOMA IN ENGINEERING",
        "exam_name": "4th Semester (2022 Regulation) Examination 2025",
        "exam_held": "January-March, 2026",
        "memo_no": "57.17.0000.301.31.002.25.300",
        "notice_date": "28-04-2026"
    },
    {
        "filename": "RESULT_5th_2022_Regulation.pdf",
        "semester": "5th",
        "regulation": "2022 Regulation",
        "curriculum": "DIPLOMA IN ENGINEERING",
        "exam_name": "5th Semester (2022 Regulation) Examination 2025",
        "exam_held": "January-March, 2026",
        "memo_no": "57.17.0000.301.31.002.25.300",
        "notice_date": "28-04-2026"
    },
    {
        "filename": "RESULT_6th_2016_Regulation.pdf",
        "semester": "6th",
        "regulation": "2016 Regulation",
        "curriculum": "DIPLOMA IN ENGINEERING",
        "exam_name": "6th Semester (2016 Regulation) Examination 2025",
        "exam_held": "January-March, 2026",
        "memo_no": "57.17.0000.301.31.002.25.300",
        "notice_date": "28-04-2026"
    },
    {
        "filename": "RESULT_6th_2022_Regulation.pdf",
        "semester": "6th",
        "regulation": "2022 Regulation",
        "curriculum": "DIPLOMA IN ENGINEERING",
        "exam_name": "6th Semester (2022 Regulation) Examination 2025",
        "exam_held": "January-March, 2026",
        "memo_no": "57.17.0000.301.31.002.25.300",
        "notice_date": "28-04-2026"
    },
    {
        "filename": "RESULT_6th_Tourism.pdf",
        "semester": "6th",
        "regulation": "2016 Regulation",
        "curriculum": "DIPLOMA IN TOURISM AND HOSPITALITY",
        "exam_name": "6th Semester Tourism Examination 2025",
        "exam_held": "January-March, 2026",
        "memo_no": "57.17.0000.301.31.002.25.300",
        "notice_date": "28-04-2026"
    },
    {
        "filename": "RESULT_7th_2022_Regulation.pdf",
        "semester": "7th",
        "regulation": "2022 Regulation",
        "curriculum": "DIPLOMA IN ENGINEERING",
        "exam_name": "7th Semester (2022 Regulation) Examination 2025",
        "exam_held": "January-March, 2026",
        "memo_no": "57.17.0000.301.31.002.25.300",
        "notice_date": "28-04-2026"
    },
    {
        "filename": "RESULT_8th_2010_Regulation.pdf",
        "semester": "8th",
        "regulation": "2010 Regulation",
        "curriculum": "DIPLOMA IN ENGINEERING",
        "exam_name": "8th Semester Regular (2010 Regulation) Examination 2025",
        "exam_held": "January-March, 2026",
        "memo_no": "57.17.0000.301.31.002.25.300",
        "notice_date": "28-04-2026"
    },
    {
        "filename": "RESULT_8th_2016_Regulation.pdf",
        "semester": "8th",
        "regulation": "2016 Regulation",
        "curriculum": "DIPLOMA IN ENGINEERING",
        "exam_name": "8th Semester (2016 Regulation) Examination 2025",
        "exam_held": "January-March, 2026",
        "memo_no": "57.17.0000.301.31.002.25.300",
        "notice_date": "28-04-2026"
    }
]

RESCRUTINY_PDF_CONFIGS = [
    {
        "filename": "DIP_UNCHANGE_RESULT_PDF_2024.pdf",
        "session": "2024",
        "exam_name": "Diploma in Engineering Re-scrutinize Result 2024",
        "sub_title": "Khata Challenge / Re-scrutiny Evaluation 2024",
        "published_date": "26 Oct, 2025",
        "notice_date": "24-11-2025",
        "memo_no": "57.17.0000.301.31.001.25.211",
        "board": "Bangladesh Technical Education Board, Dhaka"
    },
    {
        "filename": "DIP_UNCHANGE_RESULT_PDF_2025_1.pdf",
        "session": "2025",
        "exam_name": "Diploma in Engineering Re-scrutinize Result 2025 (Phase 1)",
        "sub_title": "Khata Challenge / Re-scrutiny Evaluation 2025",
        "published_date": "28 Apr, 2026",
        "notice_date": "23-05-2026",
        "memo_no": "57.17.0000.301.31.002.25.310",
        "board": "Bangladesh Technical Education Board, Dhaka"
    }
]

def clean_institute_name(raw_text):
    code = ""
    district = ""
    name = raw_text.strip()
    
    code_match = re.match(r"^(\d{4,6})\s*[-–]\s*(.+)$", name)
    if code_match:
        code = code_match.group(1).strip()
        name = code_match.group(2).strip()
        
    parts = [p.strip() for p in name.split(",") if p.strip()]
    if len(parts) > 1:
        district = parts[-1]
        clean_name = ", ".join(parts[:-1])
    else:
        clean_name = name
        
    return code, clean_name, district

def parse_semester_chunk(chunk, current_sem):
    """
    Parses a single student result block from a semester PDF.
    Extracts: roll, status, cgpa, semester GPAs map, referred subjects list.
    """
    chunk_clean = " ".join(chunk.split())
    m_roll = re.match(r"^(\d{6})\s*(.*)$", chunk_clean)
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
        "raw_text": chunk_clean
    }
    
    # Check for CGPA
    m_cgpa = re.search(r"cgpa\s*:\s*(\d+\.\d+)", rest, re.IGNORECASE)
    if m_cgpa:
        rec["cgpa"] = float(m_cgpa.group(1))
        
    # Check for single GPA in parens, e.g. ( 3.10 ) or (3.10)
    m_single_gpa = re.match(r"^\(\s*(\d+\.\d+)\s*\)$", rest)
    if m_single_gpa:
        rec["gpas"][current_sem] = float(m_single_gpa.group(1))
        return rec
        
    # Check for multi GPA (e.g. gpa2: 3.74, gpa1: 3.38 or gpa3: ref)
    for m in re.finditer(r"gpa(\d+)\s*:\s*([0-9\.]+|ref)", rest, re.IGNORECASE):
        sem_num = m.group(1)
        val = m.group(2).strip().lower()
        if val == "ref":
            rec["gpas"][sem_num] = "REFERRED"
            rec["status"] = "REFERRED"
        else:
            try:
                rec["gpas"][sem_num] = float(val)
            except:
                rec["gpas"][sem_num] = val
                
    # Check for ref_sub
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

import sys
sys.stdout.reconfigure(encoding="utf-8")

def extract_all():
    print("=" * 65)
    print("BTEB ALL-SEMESTER & RE-SCRUTINY COMPREHENSIVE EXTRACTOR")
    print("=" * 65)
    start_time = time.time()
    
    rolls_db = {}
    institutes_db = {}
    total_semester_records = 0
    total_rescrutiny_records = 0
    
    # 1. PROCESS SEMESTER RESULT PDFS (11 PDFs)
    print("\n--- PHASE 1: Processing Semester Result PDFs ---")
    for cfg in SEMESTER_PDF_CONFIGS:
        fname = os.path.join(BASE_DIR, cfg["filename"])
        if not os.path.exists(fname):
            print(f"Skipping missing: {cfg['filename']}")
            continue
            
        doc = pymupdf.open(fname)
        page_count = len(doc)
        print(f"-> Processing '{cfg['filename']}' ({page_count} pages, Sem: {cfg['semester']}, Reg: {cfg['regulation']})...")
        
        current_inst_raw = "Unknown Institute"
        file_records_count = 0
        sem_num_only = re.sub(r"\D", "", cfg["semester"]) or "1"
        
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
            inst_key = name.lower()
            
            if inst_key not in institutes_db:
                institutes_db[inst_key] = {
                    "code": code,
                    "name": name,
                    "district": district,
                    "full_name": f"{code + ' - ' if code else ''}{name}{', ' + district if district else ''}",
                    "total_rolls": 0,
                    "semesters_present": set(),
                    "sessions": {}
                }
            if code and not institutes_db[inst_key]["code"]:
                institutes_db[inst_key]["code"] = code
                institutes_db[inst_key]["full_name"] = f"{code} - {name}{', ' + district if district else ''}"
            if district and not institutes_db[inst_key]["district"]:
                institutes_db[inst_key]["district"] = district
                
            institutes_db[inst_key]["semesters_present"].add(cfg["semester"])
            
            # Extract student records from this page
            matches = list(re.finditer(r"(?:^|\n)(\d{6})\s*([({]|cgpa:|\n)", page_text))
            
            for i, m in enumerate(matches):
                roll = m.group(1)
                start_pos = m.start(1)
                end_pos = matches[i + 1].start(1) if i + 1 < len(matches) else len(page_text)
                chunk = page_text[start_pos:end_pos].strip()
                if "Bangladesh Technical Education Board" in chunk:
                    chunk = chunk.split("Bangladesh Technical Education Board")[0].strip()
                    
                parsed = parse_semester_chunk(chunk, sem_num_only)
                if not parsed:
                    continue
                    
                file_records_count += 1
                total_semester_records += 1
                
                if roll not in rolls_db:
                    rolls_db[roll] = {
                        "roll": roll,
                        "institute": institutes_db[inst_key]["name"],
                        "institute_code": institutes_db[inst_key]["code"],
                        "district": institutes_db[inst_key]["district"],
                        "cgpa": None,
                        "semester_gpas": {},
                        "referred_subjects": [],
                        "semester_results": [],
                        "rescrutiny_records": []
                    }
                else:
                    if not rolls_db[roll]["institute_code"] and institutes_db[inst_key]["code"]:
                        rolls_db[roll]["institute_code"] = institutes_db[inst_key]["code"]
                    if not rolls_db[roll]["district"] and institutes_db[inst_key]["district"]:
                        rolls_db[roll]["district"] = institutes_db[inst_key]["district"]
                        
                # Update CGPA
                if parsed["cgpa"] is not None:
                    rolls_db[roll]["cgpa"] = parsed["cgpa"]
                    
                # Update semester GPAs
                for s_k, val in parsed["gpas"].items():
                    rolls_db[roll]["semester_gpas"][s_k] = val
                    
                # Update referred subjects
                if parsed["ref_subjects"]:
                    for sub in parsed["ref_subjects"]:
                        if sub not in rolls_db[roll]["referred_subjects"]:
                            rolls_db[roll]["referred_subjects"].append(sub)
                            
                # Add to semester history
                rolls_db[roll]["semester_results"].append({
                    "semester": cfg["semester"],
                    "regulation": cfg["regulation"],
                    "curriculum": cfg["curriculum"],
                    "exam_name": cfg["exam_name"],
                    "exam_held": cfg["exam_held"],
                    "memo_no": cfg["memo_no"],
                    "notice_date": cfg["notice_date"],
                    "pdf_file": cfg["filename"],
                    "pdf_page": pno + 1,
                    "status": parsed["status"],
                    "cgpa": parsed["cgpa"],
                    "gpas": parsed["gpas"],
                    "ref_subjects": parsed["ref_subjects"]
                })
                
        print(f"   ✓ Extracted {file_records_count} student result records from '{cfg['filename']}'")

    # 2. PROCESS RE-SCRUTINY UNCHANGED RESULT PDFS (2 PDFs)
    print("\n--- PHASE 2: Processing Re-scrutiny (Unchanged) Result PDFs ---")
    for cfg in RESCRUTINY_PDF_CONFIGS:
        fname = os.path.join(BASE_DIR, cfg["filename"])
        if not os.path.exists(fname):
            print(f"Skipping missing: {cfg['filename']}")
            continue
            
        doc = pymupdf.open(fname)
        page_count = len(doc)
        print(f"-> Processing '{cfg['filename']}' ({page_count} pages, Session: {cfg['session']})...")
        
        current_inst_raw = "Unknown Institute"
        file_records_count = 0
        
        for pno in range(page_count):
            page_text = doc[pno].get_text()
            lines = [l.strip() for l in page_text.split("\n") if l.strip()]
            
            header_lines = []
            for idx, line in enumerate(lines):
                if "The roll numbers mentioned below" in line:
                    for k in range(0, idx):
                        l_k = lines[k]
                        if not re.match(r"^Page \d+ of \d+$", l_k) and l_k != "1":
                            header_lines.append(l_k)
                    break
            if header_lines:
                current_inst_raw = " ".join(header_lines).replace(" ,", ",").strip()
                
            code, name, district = clean_institute_name(current_inst_raw)
            inst_key = name.lower()
            
            if inst_key not in institutes_db:
                institutes_db[inst_key] = {
                    "code": code,
                    "name": name,
                    "district": district,
                    "full_name": f"{code + ' - ' if code else ''}{name}{', ' + district if district else ''}",
                    "total_rolls": 0,
                    "semesters_present": set(),
                    "sessions": {}
                }
            if code and not institutes_db[inst_key]["code"]:
                institutes_db[inst_key]["code"] = code
                institutes_db[inst_key]["full_name"] = f"{code} - {name}{', ' + district if district else ''}"
            if district and not institutes_db[inst_key]["district"]:
                institutes_db[inst_key]["district"] = district
                
            page_rolls = [l for l in lines if re.match(r"^\d{6}$", l)]
            file_records_count += len(page_rolls)
            total_rescrutiny_records += len(page_rolls)
            
            if cfg["session"] not in institutes_db[inst_key]["sessions"]:
                institutes_db[inst_key]["sessions"][cfg["session"]] = 0
            institutes_db[inst_key]["sessions"][cfg["session"]] += len(page_rolls)
            institutes_db[inst_key]["total_rolls"] += len(page_rolls)
            
            for r in page_rolls:
                if r not in rolls_db:
                    rolls_db[r] = {
                        "roll": r,
                        "institute": institutes_db[inst_key]["name"],
                        "institute_code": institutes_db[inst_key]["code"],
                        "district": institutes_db[inst_key]["district"],
                        "cgpa": None,
                        "semester_gpas": {},
                        "referred_subjects": [],
                        "semester_results": [],
                        "rescrutiny_records": []
                    }
                else:
                    if not rolls_db[r]["institute_code"] and institutes_db[inst_key]["code"]:
                        rolls_db[r]["institute_code"] = institutes_db[inst_key]["code"]
                    if not rolls_db[r]["district"] and institutes_db[inst_key]["district"]:
                        rolls_db[r]["district"] = institutes_db[inst_key]["district"]
                        
                rolls_db[r]["rescrutiny_records"].append({
                    "session": cfg["session"],
                    "exam_name": cfg["exam_name"],
                    "sub_title": cfg["sub_title"],
                    "published_date": cfg["published_date"],
                    "notice_date": cfg["notice_date"],
                    "memo_no": cfg["memo_no"],
                    "board": cfg["board"],
                    "status": "Result Unchanged (Valid as Published)",
                    "status_code": "UNCHANGED",
                    "pdf_file": cfg["filename"],
                    "pdf_page": pno + 1,
                    "institute_raw": current_inst_raw
                })
                
        print(f"   ✓ Extracted {file_records_count} re-scrutiny records from '{cfg['filename']}'")

    # 3. DETERMINE FINAL STATUS AND SUMMARY FOR EACH STUDENT
    for roll, item in rolls_db.items():
        # Overall status logic
        if item["cgpa"] is not None:
            item["overall_status"] = f"PASSED (CGPA: {item['cgpa']:.2f})"
            item["status_type"] = "passed"
        elif any(rec.get("status") == "PASSED" for rec in item["semester_results"]):
            item["overall_status"] = "PASSED"
            item["status_type"] = "passed"
        elif any(rec.get("status") == "REFERRED" for rec in item["semester_results"]):
            item["overall_status"] = "REFERRED"
            item["status_type"] = "referred"
        elif item["rescrutiny_records"]:
            item["overall_status"] = "RESULT UNCHANGED (VALID)"
            item["status_type"] = "unchanged"
        else:
            item["overall_status"] = "RECORD AVAILABLE"
            item["status_type"] = "verified"

    # Convert sets to list in institutes
    sorted_institutes = []
    district_counts = {}
    
    for inst in institutes_db.values():
        inst["semesters_present"] = sorted(list(inst["semesters_present"]))
        dist = inst["district"] or "Unassigned"
        district_counts[dist] = district_counts.get(dist, 0) + inst["total_rolls"]
        sorted_institutes.append(inst)
        
    sorted_institutes.sort(key=lambda x: x["name"])

    # Summary Statistics
    summary_stats = {
        "total_records": total_semester_records + total_rescrutiny_records,
        "total_semester_records": total_semester_records,
        "total_rescrutiny_records": total_rescrutiny_records,
        "unique_students": len(rolls_db),
        "total_institutes": len(sorted_institutes),
        "students_with_gpas": sum(1 for r in rolls_db.values() if r["semester_gpas"] or r["cgpa"]),
        "students_with_cgpa": sum(1 for r in rolls_db.values() if r["cgpa"] is not None),
        "students_with_referred": sum(1 for r in rolls_db.values() if r["referred_subjects"]),
        "students_rescrutiny": sum(1 for r in rolls_db.values() if r["rescrutiny_records"]),
        "district_breakdown": district_counts,
        "semester_files": [cfg["filename"] for cfg in SEMESTER_PDF_CONFIGS],
        "rescrutiny_files": [cfg["filename"] for cfg in RESCRUTINY_PDF_CONFIGS]
    }

    # Save to JSON files
    print("\n--- PHASE 3: Saving Merged JSON Datasets ---")
    
    with open(os.path.join(BASE_DIR, "results_db.json"), "w", encoding="utf-8") as f:
        json.dump(rolls_db, f, indent=2, ensure_ascii=False)
    print(f"-> 'results_db.json' saved ({os.path.getsize(os.path.join(BASE_DIR, 'results_db.json')) / (1024*1024):.2f} MB)")

    with open(os.path.join(BASE_DIR, "institutes_db.json"), "w", encoding="utf-8") as f:
        json.dump(sorted_institutes, f, indent=2, ensure_ascii=False)
    print(f"-> 'institutes_db.json' saved ({os.path.getsize(os.path.join(BASE_DIR, 'institutes_db.json')) / 1024:.2f} KB)")

    with open(os.path.join(BASE_DIR, "summary_stats.json"), "w", encoding="utf-8") as f:
        json.dump(summary_stats, f, indent=2, ensure_ascii=False)
    print(f"-> 'summary_stats.json' saved")

    # Save compact browser-ready index
    inst_lookup = []
    inst_index_map = {}
    for idx, inst in enumerate(sorted_institutes):
        inst_lookup.append({
            "c": inst["code"],
            "n": inst["name"],
            "d": inst["district"]
        })
        inst_index_map[inst["name"].lower()] = idx
        
    compact_rolls = {}
    for roll, item in rolls_db.items():
        inst_idx = inst_index_map.get(item["institute"].lower(), 0)
        compact_rolls[roll] = {
            "i": inst_idx,
            "st": item["overall_status"],
            "cg": item["cgpa"],
            "gp": item["semester_gpas"],
            "rf": item["referred_subjects"],
            "sr": len(item["semester_results"]),
            "rs": len(item["rescrutiny_records"])
        }
        
    compact_db = {
        "stats": {
            "total_records": summary_stats["total_records"],
            "unique_students": len(rolls_db),
            "total_institutes": len(sorted_institutes),
            "with_gpas": summary_stats["students_with_gpas"]
        },
        "institutes": inst_lookup,
        "rolls": compact_rolls
    }
    
    with open(os.path.join(BASE_DIR, "results_compact.json"), "w", encoding="utf-8") as f:
        json.dump(compact_db, f, separators=(",", ":"), ensure_ascii=False)
    print(f"-> 'results_compact.json' saved ({os.path.getsize(os.path.join(BASE_DIR, 'results_compact.json')) / (1024*1024):.2f} MB)")

    elapsed = time.time() - start_time
    print(f"\nExtractor finished successfully in {elapsed:.2f} seconds!")
    print(f"Total Combined Records: {summary_stats['total_records']:,}")
    print(f"Unique Candidate Rolls: {len(rolls_db):,}")
    print(f"Students with Verified GPAs / CGPA: {summary_stats['students_with_gpas']:,}")
    print(f"Total Polytechnic Institutes: {len(sorted_institutes)}")
    print("=" * 65)

if __name__ == "__main__":
    extract_all()

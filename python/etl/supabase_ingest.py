#!/usr/bin/env python3
"""
High-Performance Supabase Data Ingestion and Migration Script for BTEB Datasets
Uploads 182,860 unique candidate records, 492 institutes, and 230,787 examination gazette
entries to Supabase PostgreSQL using batched streaming upserts.
"""

import os
import sys
import json
import time
import argparse
import csv
from typing import List, Dict, Any

sys.stdout.reconfigure(encoding="utf-8")

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def load_local_databases():
    results_path = os.path.join(BASE_DIR, "results_db.json")
    inst_path = os.path.join(BASE_DIR, "institutes_db.json")
    
    if not os.path.exists(results_path) or not os.path.exists(inst_path):
        print("Dataset files not found. Generating via convert_results.py...")
        import convert_results
        convert_results.extract_all()
        
    print(f"Loading 'results_db.json'...")
    with open(results_path, "r", encoding="utf-8") as f:
        rolls_db = json.load(f)
        
    print(f"Loading 'institutes_db.json'...")
    with open(inst_path, "r", encoding="utf-8") as f:
        institutes_db = json.load(f)
        
    return rolls_db, institutes_db

def export_csv_for_supabase(rolls_db: Dict[str, Any], institutes_db: List[Dict[str, Any]], out_dir: str):
    os.makedirs(out_dir, exist_ok=True)
    print(f"\n--- Generating CSV Exports for Supabase Table Editor in '{out_dir}' ---")
    
    # 1. institutes.csv
    inst_csv_path = os.path.join(out_dir, "institutes.csv")
    with open(inst_csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["code", "name", "district", "total_rolls", "semesters_present"])
        for inst in institutes_db:
            writer.writerow([
                inst.get("code") or "",
                inst.get("name") or "",
                inst.get("district") or "Bangladesh",
                inst.get("total_rolls") or 0,
                "{" + ",".join(f'"{s}"' for s in inst.get("semesters_present", [])) + "}"
            ])
    print(f"-> Exported {len(institutes_db):,} rows to '{inst_csv_path}'")
    
    # 2. candidates.csv
    cand_csv_path = os.path.join(out_dir, "candidates.csv")
    with open(cand_csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["roll", "institute_name", "institute_code", "district", "cgpa", "semester_gpas", "referred_subjects", "overall_status", "status_type", "total_records"])
        for roll, c in rolls_db.items():
            tot_recs = len(c.get("semester_results", [])) + len(c.get("rescrutiny_records", []))
            ref_pg_array = "{" + ",".join(f'"{s}"' for s in c.get("referred_subjects", [])) + "}"
            writer.writerow([
                roll,
                c.get("institute") or "",
                c.get("institute_code") or "",
                c.get("district") or "",
                c.get("cgpa") if c.get("cgpa") is not None else "",
                json.dumps(c.get("semester_gpas", {})),
                ref_pg_array,
                c.get("overall_status") or "PASSED",
                c.get("status_type") or "passed",
                tot_recs
            ])
    print(f"-> Exported {len(rolls_db):,} rows to '{cand_csv_path}'")
    
    # 3. semester_results.csv
    sem_csv_path = os.path.join(out_dir, "semester_results.csv")
    sem_count = 0
    with open(sem_csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["roll", "semester", "regulation", "curriculum", "exam_name", "exam_held", "memo_no", "notice_date", "pdf_file", "pdf_page", "status", "cgpa", "gpas", "ref_subjects"])
        for roll, c in rolls_db.items():
            for sr in c.get("semester_results", []):
                ref_pg_array = "{" + ",".join(f'"{s}"' for s in sr.get("ref_subjects", [])) + "}"
                writer.writerow([
                    roll,
                    sr.get("semester") or "",
                    sr.get("regulation") or "",
                    sr.get("curriculum") or "DIPLOMA IN ENGINEERING",
                    sr.get("exam_name") or "",
                    sr.get("exam_held") or "",
                    sr.get("memo_no") or "",
                    sr.get("notice_date") or "",
                    sr.get("pdf_file") or "",
                    sr.get("pdf_page") or 1,
                    sr.get("status") or "PASSED",
                    sr.get("cgpa") if sr.get("cgpa") is not None else "",
                    json.dumps(sr.get("gpas", {})),
                    ref_pg_array
                ])
                sem_count += 1
    print(f"-> Exported {sem_count:,} rows to '{sem_csv_path}'")
    
    # 4. rescrutiny_records.csv
    rescrutiny_csv_path = os.path.join(out_dir, "rescrutiny_records.csv")
    res_count = 0
    with open(rescrutiny_csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["roll", "session", "exam_name", "sub_title", "published_date", "notice_date", "memo_no", "board", "status", "status_code", "pdf_file", "pdf_page", "institute_raw"])
        for roll, c in rolls_db.items():
            for rr in c.get("rescrutiny_records", []):
                writer.writerow([
                    roll,
                    rr.get("session") or "",
                    rr.get("exam_name") or "",
                    rr.get("sub_title") or "",
                    rr.get("published_date") or "",
                    rr.get("notice_date") or "",
                    rr.get("memo_no") or "",
                    rr.get("board") or "Bangladesh Technical Education Board, Dhaka",
                    rr.get("status") or "Result Unchanged (Valid as Published)",
                    rr.get("status_code") or "UNCHANGED",
                    rr.get("pdf_file") or "",
                    rr.get("pdf_page") or 1,
                    rr.get("institute_raw") or ""
                ])
                res_count += 1
    print(f"-> Exported {res_count:,} rows to '{rescrutiny_csv_path}'")
    print("CSV generation completed!")

def upload_to_supabase_api(supabase_url: str, supabase_key: str, rolls_db: Dict[str, Any], institutes_db: List[Dict[str, Any]], batch_size: int = 500):
    try:
        from supabase import create_client, Client
    except ImportError:
        print("supabase package not found. Run 'pip install supabase' first.")
        return
        
    print(f"\nConnecting to Supabase at: {supabase_url}...")
    client: Client = create_client(supabase_url, supabase_key)
    
    start_time = time.time()
    
    # 1. Upload Institutes
    print(f"\n[1/4] Ingesting {len(institutes_db):,} Institutes...")
    inst_records = []
    for inst in institutes_db:
        inst_records.append({
            "code": inst.get("code") or None,
            "name": inst.get("name") or "",
            "district": inst.get("district") or "Bangladesh",
            "total_rolls": inst.get("total_rolls") or 0,
            "semesters_present": inst.get("semesters_present") or []
        })
    
    for i in range(0, len(inst_records), batch_size):
        chunk = inst_records[i:i + batch_size]
        client.table("institutes").upsert(chunk, on_conflict="code").execute()
        print(f"   ✓ Uploaded institutes {i+1} to {min(i+batch_size, len(inst_records))} of {len(inst_records):,}")
        
    # 2. Upload Candidates
    print(f"\n[2/4] Ingesting {len(rolls_db):,} Candidates...")
    all_rolls = list(rolls_db.keys())
    cand_records = []
    total_uploaded = 0
    
    for idx, (roll, c) in enumerate(rolls_db.items()):
        cand_records.append({
            "roll": roll,
            "institute_name": c.get("institute") or "",
            "institute_code": c.get("institute_code") or None,
            "district": c.get("district") or None,
            "cgpa": c.get("cgpa"),
            "semester_gpas": c.get("semester_gpas", {}),
            "referred_subjects": c.get("referred_subjects", []),
            "overall_status": c.get("overall_status") or "PASSED",
            "status_type": c.get("status_type") or "passed",
            "total_records": len(c.get("semester_results", [])) + len(c.get("rescrutiny_records", []))
        })
        
        if len(cand_records) >= batch_size or idx == len(rolls_db) - 1:
            client.table("candidates").upsert(cand_records, on_conflict="roll").execute()
            total_uploaded += len(cand_records)
            cand_records = []
            if total_uploaded % (batch_size * 10) == 0 or total_uploaded == len(rolls_db):
                print(f"   ✓ Uploaded candidates: {total_uploaded:,} / {len(rolls_db):,} ({total_uploaded/len(rolls_db)*100:.1f}%)")
                
    # 3. Upload Semester Results
    print(f"\n[3/4] Ingesting Semester Examination Records...")
    sem_records = []
    sem_uploaded = 0
    for roll, c in rolls_db.items():
        for sr in c.get("semester_results", []):
            sem_records.append({
                "roll": roll,
                "semester": sr.get("semester") or "",
                "regulation": sr.get("regulation") or "",
                "curriculum": sr.get("curriculum") or "DIPLOMA IN ENGINEERING",
                "exam_name": sr.get("exam_name") or "",
                "exam_held": sr.get("exam_held") or "",
                "memo_no": sr.get("memo_no") or "",
                "notice_date": sr.get("notice_date") or "",
                "pdf_file": sr.get("pdf_file") or "",
                "pdf_page": sr.get("pdf_page") or 1,
                "status": sr.get("status") or "PASSED",
                "cgpa": sr.get("cgpa"),
                "gpas": sr.get("gpas", {}),
                "ref_subjects": sr.get("ref_subjects", [])
            })
            if len(sem_records) >= batch_size:
                client.table("semester_results").insert(sem_records).execute()
                sem_uploaded += len(sem_records)
                sem_records = []
                if sem_uploaded % (batch_size * 10) == 0:
                    print(f"   ✓ Uploaded semester records: {sem_uploaded:,}...")
    if sem_records:
        client.table("semester_results").insert(sem_records).execute()
        sem_uploaded += len(sem_records)
        print(f"   ✓ Uploaded total semester records: {sem_uploaded:,}")
        
    # 4. Upload Re-scrutiny Records
    print(f"\n[4/4] Ingesting Re-scrutiny Records...")
    res_records = []
    res_uploaded = 0
    for roll, c in rolls_db.items():
        for rr in c.get("rescrutiny_records", []):
            res_records.append({
                "roll": roll,
                "session": rr.get("session") or "",
                "exam_name": rr.get("exam_name") or "",
                "sub_title": rr.get("sub_title") or "",
                "published_date": rr.get("published_date") or "",
                "notice_date": rr.get("notice_date") or "",
                "memo_no": rr.get("memo_no") or "",
                "board": rr.get("board") or "Bangladesh Technical Education Board, Dhaka",
                "status": rr.get("status") or "Result Unchanged (Valid as Published)",
                "status_code": rr.get("status_code") or "UNCHANGED",
                "pdf_file": rr.get("pdf_file") or "",
                "pdf_page": rr.get("pdf_page") or 1,
                "institute_raw": rr.get("institute_raw") or ""
            })
            if len(res_records) >= batch_size:
                client.table("rescrutiny_records").insert(res_records).execute()
                res_uploaded += len(res_records)
                res_records = []
                if res_uploaded % (batch_size * 10) == 0:
                    print(f"   ✓ Uploaded re-scrutiny records: {res_uploaded:,}...")
    if res_records:
        client.table("rescrutiny_records").insert(res_records).execute()
        res_uploaded += len(res_records)
        print(f"   ✓ Uploaded total re-scrutiny records: {res_uploaded:,}")
        
    elapsed = time.time() - start_time
    print(f"\nSupabase Migration Completed in {elapsed:.2f} seconds!")

def main():
    parser = argparse.ArgumentParser(description="Supabase Data Migration and Ingestion Tool for BTEB Result Portal")
    parser.add_argument("--export-csv", action="store_true", help="Generate CSV exports for Supabase Table Editor")
    parser.add_argument("--out-dir", default=os.path.join(BASE_DIR, "supabase_export"), help="Directory for CSV exports")
    parser.add_argument("--supabase-url", default=os.environ.get("SUPABASE_URL", ""), help="Supabase Project URL (e.g. https://xyz.supabase.co)")
    parser.add_argument("--supabase-key", default=os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_KEY", ""), help="Supabase Service Role Key or API Key")
    parser.add_argument("--batch-size", type=int, default=500, help="Batch size for upserts (default: 500)")
    
    args = parser.parse_args()
    
    print("=" * 65)
    print("BTEB RESULT PORTAL - SUPABASE INGESTION & MIGRATION")
    print("=" * 65)
    
    rolls_db, institutes_db = load_local_databases()
    print(f"Loaded {len(rolls_db):,} candidates and {len(institutes_db):,} institutes.")
    
    # Always generate CSV exports
    if args.export_csv or not (args.supabase_url and args.supabase_key):
        export_csv_for_supabase(rolls_db, institutes_db, args.out_dir)
        
    if args.supabase_url and args.supabase_key:
        upload_to_supabase_api(args.supabase_url, args.supabase_key, rolls_db, institutes_db, args.batch_size)
    else:
        print("\nNote: To upload directly via API, set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY or pass --supabase-url and --supabase-key.")
        print(f"-> SQL Schema ready in: '{os.path.join(BASE_DIR, 'supabase_schema.sql')}'")
        print(f"-> CSV datasets ready in: '{args.out_dir}'")

if __name__ == "__main__":
    main()

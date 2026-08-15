/**
 * Supabase Client Integration for BTEB Result Portal
 * Connects the web frontend directly to Supabase PostgREST & RPC APIs.
 */

class BtebSupabaseClient {
  constructor(supabaseUrl, supabaseAnonKey) {
    this.supabaseUrl = supabaseUrl;
    this.supabaseAnonKey = supabaseAnonKey;
    this.headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Search candidate by Roll Number using optimized RPC function
   */
  async searchRoll(roll) {
    try {
      const res = await fetch(`${this.supabaseUrl}/rest/v1/rpc/get_candidate_full_result`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({ p_roll: roll })
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      return await res.json();
    } catch (e) {
      console.warn('Supabase RPC call failed, trying direct table query...', e);
      return this.searchRollDirect(roll);
    }
  }

  /**
   * Fallback direct table query with foreign key joins
   */
  async searchRollDirect(roll) {
    try {
      const url = `${this.supabaseUrl}/rest/v1/candidates?roll=eq.${encodeURIComponent(roll)}&select=*,semester_results(*),rescrutiny_records(*)`;
      const res = await fetch(url, { headers: this.headers });
      const data = await res.json();

      if (data && data.length > 0) {
        const item = data[0];
        return {
          found: true,
          data: {
            roll: item.roll,
            institute: item.institute_name,
            institute_code: item.institute_code,
            district: item.district,
            cgpa: item.cgpa,
            semester_gpas: item.semester_gpas,
            referred_subjects: item.referred_subjects,
            overall_status: item.overall_status,
            status_type: item.status_type,
            semester_results: item.semester_results || [],
            rescrutiny_records: item.rescrutiny_records || []
          }
        };
      }
      return { found: false, roll, message: 'Candidate roll not found in published gazettes.' };
    } catch (err) {
      console.error('Supabase direct query failed:', err);
      return { found: false, roll, message: err.message };
    }
  }

  /**
   * Fetch all institutes or filter by district/query
   */
  async getInstitutes(query = '', district = '', limit = 100) {
    try {
      let url = `${this.supabaseUrl}/rest/v1/institutes?select=*&order=total_rolls.desc&limit=${limit}`;
      if (district) {
        url += `&district=ilike.*${encodeURIComponent(district)}*`;
      }
      if (query) {
        url += `&or=(name.ilike.*${encodeURIComponent(query)}*,code.ilike.*${encodeURIComponent(query)}*)`;
      }
      const res = await fetch(url, { headers: this.headers });
      const list = await res.json();
      return { institutes: list, total: list.length };
    } catch (e) {
      console.error('Supabase getInstitutes failed:', e);
      return { institutes: [], total: 0 };
    }
  }
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.BtebSupabaseClient = BtebSupabaseClient;
}

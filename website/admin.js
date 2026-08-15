/**
 * BTEB ADMIN PORTAL CLIENT APPLICATION
 * =====================================
 * Handles Authentication, Supabase CRUD, Candidates, Institutes, Subjects,
 * Sync Ingest Engine, and Audit Logging.
 */

(function () {
  'use strict';

  // Application State
  const state = {
    theme: localStorage.getItem('bteb_admin_theme') || 'dark',
    token: sessionStorage.getItem('bteb_admin_token') || null,
    adminUser: JSON.parse(sessionStorage.getItem('bteb_admin_user') || 'null'),
    currentView: 'view-overview',
    stats: null,
    candidates: [],
    candPage: 1,
    candPageSize: 50,
    candTotal: 0,
    institutes: [],
    subjects: [],
    auditLogs: []
  };

  // DOM Elements
  const el = {
    authOverlay: document.getElementById('authOverlay'),
    adminApp: document.getElementById('adminApp'),
    adminLoginForm: document.getElementById('adminLoginForm'),
    adminUsername: document.getElementById('adminUsername'),
    adminPassword: document.getElementById('adminPassword'),
    btnAdminLogin: document.getElementById('btnAdminLogin'),
    loginErrorAlert: document.getElementById('loginErrorAlert'),
    loginErrorMsg: document.getElementById('loginErrorMsg'),
    btnLogout: document.getElementById('btnLogout'),
    adminThemeToggle: document.getElementById('adminThemeToggle'),
    btnToggleSidebar: document.getElementById('btnToggleSidebar'),
    btnCloseSidebar: document.getElementById('btnCloseSidebar'),
    sidebarBackdrop: document.getElementById('sidebarBackdrop'),
    adminSidebar: document.getElementById('adminSidebar'),
    currentViewTitle: document.getElementById('currentViewTitle'),
    loggedAdminName: document.getElementById('loggedAdminName'),

    // Overview Elements
    ovCandidatesCount: document.getElementById('ovCandidatesCount'),
    ovSemResultsCount: document.getElementById('ovSemResultsCount'),
    ovRescrutinyCount: document.getElementById('ovRescrutinyCount'),
    ovInstitutesCount: document.getElementById('ovInstitutesCount'),
    ovSubjectsCount: document.getElementById('ovSubjectsCount'),
    btnQuickSync: document.getElementById('btnQuickSync'),
    btnRefreshAdminData: document.getElementById('btnRefreshAdminData'),
    miniAuditList: document.getElementById('miniAuditList'),

    // Candidates Elements
    candSearchInput: document.getElementById('candSearchInput'),
    candStatusFilter: document.getElementById('candStatusFilter'),
    btnFilterCandidates: document.getElementById('btnFilterCandidates'),
    candidatesTbody: document.getElementById('candidatesTbody'),
    btnPrevPage: document.getElementById('btnPrevPage'),
    btnNextPage: document.getElementById('btnNextPage'),
    candPageInfo: document.getElementById('candPageInfo'),
    btnAddNewCandidateModal: document.getElementById('btnAddNewCandidateModal'),

    // Institutes Elements
    adminInstSearch: document.getElementById('adminInstSearch'),
    adminDistrictFilter: document.getElementById('adminDistrictFilter'),
    adminInstTbody: document.getElementById('adminInstTbody'),

    // Subjects Elements
    subjectSearchInput: document.getElementById('subjectSearchInput'),
    subjectsTbody: document.getElementById('subjectsTbody'),
    btnAddSubjectBtn: document.getElementById('btnAddSubjectBtn'),

    // Ingest & Sync Elements
    adminDropzone: document.getElementById('adminDropzone'),
    adminFileInput: document.getElementById('adminFileInput'),
    btnAdminBrowseFile: document.getElementById('btnAdminBrowseFile'),
    adminUploadProgress: document.getElementById('adminUploadProgress'),
    adminProgressBar: document.getElementById('adminProgressBar'),
    adminProgressStatus: document.getElementById('adminProgressStatus'),
    btnTriggerFullSync: document.getElementById('btnTriggerFullSync'),
    adminSyncLogsBox: document.getElementById('adminSyncLogsBox'),

    // Audit Logs
    auditLogsTbody: document.getElementById('auditLogsTbody'),
    btnRefreshAuditLogs: document.getElementById('btnRefreshAuditLogs'),

    // Modal
    candidateModal: document.getElementById('candidateModal'),
    candModalTitle: document.getElementById('candModalTitle'),
    candEditForm: document.getElementById('candEditForm'),
    editRoll: document.getElementById('editRoll'),
    editStatus: document.getElementById('editStatus'),
    editInstitute: document.getElementById('editInstitute'),
    editInstCode: document.getElementById('editInstCode'),
    editDistrict: document.getElementById('editDistrict'),
    editCgpa: document.getElementById('editCgpa'),
    editReferredSubjects: document.getElementById('editReferredSubjects'),
    btnCloseCandModal: document.getElementById('btnCloseCandModal'),
    btnCancelCandModal: document.getElementById('btnCancelCandModal'),
    btnSaveCandidate: document.getElementById('btnSaveCandidate'),

    toastContainer: document.getElementById('toastContainer')
  };

  // =========================================================================
  // SHA-256 HASH UTILITY
  // =========================================================================
  async function sha256(str) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // =========================================================================
  // INITIALIZATION & AUTH GUARD
  // =========================================================================
  async function init() {
    setupTheme();
    setupEventListeners();
    setupBooklistUploadListeners();
    setupRoutineManagerListeners();

    if (state.token && state.adminUser) {
      // Verify token
      const valid = await verifySession(state.token);
      if (valid) {
        showAdminApp();
      } else {
        showAuthOverlay();
      }
    } else {
      showAuthOverlay();
    }
  }

  function setupTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    el.adminThemeToggle.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', state.theme);
      localStorage.setItem('bteb_admin_theme', state.theme);
    });
  }

  function showAuthOverlay() {
    el.authOverlay.style.display = 'flex';
    el.adminApp.style.display = 'none';
  }

  function showAdminApp() {
    el.authOverlay.style.display = 'none';
    el.adminApp.style.display = 'flex';
    if (state.adminUser) {
      el.loggedAdminName.textContent = state.adminUser.full_name || state.adminUser.username;
    }
    loadAdminDashboard();
  }

  async function verifySession(token) {
    try {
      const res = await fetch(`/api/admin/verify?token=${token}`);
      if (res.ok) {
        const json = await res.json();
        return json.valid;
      }
    } catch (e) {}
    return false;
  }

  // =========================================================================
  // LOGIN / LOGOUT
  // =========================================================================
  async function handleLogin(e) {
    if (e && e.preventDefault) e.preventDefault();
    const user = el.adminUsername.value.trim();
    const pass = el.adminPassword.value.trim();

    if (!user || !pass) return;

    el.btnAdminLogin.disabled = true;
    el.btnAdminLogin.innerHTML = '<span>Verifying credentials with Supabase...</span>';
    el.loginErrorAlert.style.display = 'none';

    try {
      const passHash = await sha256(pass);
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user, password_hash: passHash, password_plain: pass })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        state.token = data.token;
        state.adminUser = data.user;
        sessionStorage.setItem('bteb_admin_token', data.token);
        sessionStorage.setItem('bteb_admin_user', JSON.stringify(data.user));

        showToast('Login successful. Welcome to BTEB Admin!', 'success');
        showAdminApp();
      } else {
        el.loginErrorAlert.style.display = 'flex';
        el.loginErrorMsg.textContent = data.error || 'Access Denied: Invalid administrator credentials.';
      }
    } catch (e) {
      el.loginErrorAlert.style.display = 'flex';
      el.loginErrorMsg.textContent = 'Server connection error. Please ensure server is active.';
    } finally {
      el.btnAdminLogin.disabled = false;
      el.btnAdminLogin.innerHTML = '<span>Authenticate & Access Dashboard</span> <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';
    }
  }

  function handleLogout() {
    sessionStorage.removeItem('bteb_admin_token');
    sessionStorage.removeItem('bteb_admin_user');
    state.token = null;
    state.adminUser = null;
    showToast('Signed out securely.', 'success');
    showAuthOverlay();
  }

  // =========================================================================
  // VIEW ROUTER
  // =========================================================================
  function switchView(viewId) {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewId);
    });
    document.querySelectorAll('.admin-view').forEach(view => {
      view.classList.toggle('active', view.id === viewId);
    });

    state.currentView = viewId;

    const titles = {
      'view-overview': 'Dashboard Overview',
      'view-candidates': 'Candidate Records Manager',
      'view-notices': 'Campus & BTEB Notice Manager',
      'view-exam-routines': 'Diploma Exam Routines Manager',
      'view-books': 'Curriculum Booklist & Syllabus Manager',
      'view-institutes': 'Polytechnic Institutes Directory',
      'view-subjects': 'Subject Curriculum Directory',
      'view-sync': 'Result Ingest & Supabase Sync',
      'view-audit': 'Audit Logs & Security Stream'
    };
    if (el.currentViewTitle) el.currentViewTitle.textContent = titles[viewId] || 'Admin';

    const mobileTitles = {
      'view-overview': { main: 'Dashboard', sub: 'Overview' },
      'view-candidates': { main: 'Candidate Records', sub: 'Manager' },
      'view-notices': { main: 'Campus & BTEB Notices', sub: 'Manager' },
      'view-exam-routines': { main: 'Diploma Exam Routines', sub: 'Manager' },
      'view-books': { main: 'Booklist & Syllabus', sub: 'Manager' },
      'view-institutes': { main: 'Institutes Directory', sub: 'Database' },
      'view-subjects': { main: 'Subject Curriculum', sub: 'Directory' },
      'view-sync': { main: 'Result Ingest & Sync', sub: 'Supabase' },
      'view-audit': { main: 'Audit Logs & Security', sub: 'Stream' }
    };
    const mobMain = document.getElementById('mobileMainTitle');
    const mobSub = document.getElementById('mobileSubTitle');
    if (mobMain && mobileTitles[viewId]) mobMain.textContent = mobileTitles[viewId].main;
    if (mobSub && mobileTitles[viewId]) mobSub.textContent = mobileTitles[viewId].sub;

    if (viewId === 'view-overview') loadAdminDashboard();
    else if (viewId === 'view-candidates') loadCandidates();
    else if (viewId === 'view-notices') loadAdminNotices();
    else if (viewId === 'view-exam-routines') loadAdminExamRoutines();
    else if (viewId === 'view-books') loadAdminBooks();
    else if (viewId === 'view-institutes') loadInstitutes();
    else if (viewId === 'view-subjects') loadSubjects();
    else if (viewId === 'view-audit') loadAuditLogs();

    // Close mobile sidebar if open
    el.adminSidebar.classList.remove('open');
    if (el.sidebarBackdrop) el.sidebarBackdrop.classList.remove('active');
  }

  // =========================================================================
  // DASHBOARD OVERVIEW
  // =========================================================================
  async function loadAdminDashboard() {
    try {
      const res = await fetch('/api/admin/stats');
      if (res.ok) {
        const stats = await res.json();
        state.stats = stats;
        
        el.ovCandidatesCount.textContent = (stats.total_candidates || 182860).toLocaleString();
        el.ovSemResultsCount.textContent = (stats.total_semester_results || 175799).toLocaleString();
        el.ovRescrutinyCount.textContent = (stats.total_rescrutiny_records || 55002).toLocaleString();
        el.ovInstitutesCount.textContent = (stats.total_institutes || 491).toLocaleString();
        el.ovSubjectsCount.textContent = (stats.total_subjects || 527).toLocaleString();
      }
    } catch (e) {}

    loadMiniAudit();
  }

  async function loadMiniAudit() {
    try {
      const res = await fetch('/api/admin/audit-logs?limit=5');
      if (res.ok) {
        const logs = await res.json();
        el.miniAuditList.innerHTML = '';
        logs.forEach(log => {
          const item = document.createElement('div');
          item.className = 'audit-item';
          item.innerHTML = `
            <span class="audit-dot"></span>
            <div class="audit-info">
              <strong>${log.action}</strong>
              <span>${log.admin_username} • ${JSON.stringify(log.details || {})}</span>
            </div>
            <time>${new Date(log.created_at).toLocaleTimeString()}</time>
          `;
          el.miniAuditList.appendChild(item);
        });
      }
    } catch (e) {}
  }

  // =========================================================================
  // CANDIDATES MANAGER (REDESIGNED TOUCH-FIRST MOBILE & DESKTOP DUAL)
  // =========================================================================
  async function loadCandidates() {
    const q = el.candSearchInput.value.trim();
    const status = el.candStatusFilter ? el.candStatusFilter.value : 'all';
    const page = state.candPage;
    const limit = state.candPageSize;

    const loadingHtml = '<div style="text-align:center; padding:2rem; color:var(--text-muted); font-size:0.88rem;">Loading candidate records from Supabase...</div>';
    el.candidatesTbody.innerHTML = `<tr><td colspan="7">${loadingHtml}</td></tr>`;
    const mobFeed = document.getElementById('candidatesMobileFeed');
    if (mobFeed) mobFeed.innerHTML = loadingHtml;

    try {
      const res = await fetch(`/api/admin/candidates?q=${encodeURIComponent(q)}&status=${status}&page=${page}&limit=${limit}`);
      if (res.ok) {
        const json = await res.json();
        state.candidates = json.candidates || [];
        state.candTotal = json.total || 0;

        renderCandidatesTable(state.candidates);
        updateCandidatePagination();
      }
    } catch (e) {
      el.candidatesTbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: #f87171;">Failed to load candidate records.</td></tr>`;
      if (mobFeed) mobFeed.innerHTML = `<div style="text-align: center; color: #f87171; padding: 1.5rem;">Failed to load candidate records.</div>`;
    }
  }

  function renderCandidatesTable(candidates) {
    el.candidatesTbody.innerHTML = '';
    const mobFeed = document.getElementById('candidatesMobileFeed');
    if (mobFeed) mobFeed.innerHTML = '';

    if (!candidates || candidates.length === 0) {
      const emptyMsg = '<div style="text-align:center; padding:2.5rem 1rem; color:var(--text-muted); font-size:0.9rem;">No candidate records found matching current filters.</div>';
      el.candidatesTbody.innerHTML = `<tr><td colspan="7">${emptyMsg}</td></tr>`;
      if (mobFeed) mobFeed.innerHTML = emptyMsg;
      return;
    }

    candidates.forEach(c => {
      const isRef = c.status_type === 'referred' || (c.overall_status && c.overall_status.includes('REFE'));
      const statusClass = isRef ? 'tag-referred' : 'tag-passed';
      const statusText = isRef ? 'REFERRED' : (c.overall_status || 'PASSED');
      const refCount = (c.referred_subjects && c.referred_subjects.length) ? `${c.referred_subjects.length} subjects` : 'None (Passed)';
      const cgpaStr = c.cgpa ? Number(c.cgpa).toFixed(2) : '—';
      const instName = c.institute || 'Unknown Polytechnic Institute';
      const districtName = c.district || 'Bangladesh';
      const instCode = c.institute_code || '12053';

      // 1. Desktop Table Row
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong style="font-family: var(--font-mono); color: #10b981; font-size: 0.92rem;">${c.roll}</strong></td>
        <td>
          <strong>${instName}</strong>
          ${c.institute_code ? `<span style="font-size:0.75rem; color:var(--text-muted); margin-left:4px;">(#${c.institute_code})</span>` : ''}
        </td>
        <td><span style="font-size:0.82rem; color:var(--text-secondary);">${districtName}</span></td>
        <td><span class="table-tag ${statusClass}">${statusText}</span></td>
        <td><strong style="font-family: var(--font-mono); font-size: 0.9rem;">${cgpaStr}</strong></td>
        <td><span style="font-size: 0.8rem; color: ${isRef ? '#f59e0b' : 'var(--text-muted)'};">${refCount}</span></td>
        <td style="text-align:right;">
          <div class="table-actions" style="justify-content:flex-end;">
            <button class="btn-action-icon" data-action="edit" data-roll="${c.roll}" title="Edit Candidate">Edit</button>
            <button class="btn-action-icon danger" data-action="delete" data-roll="${c.roll}" title="Delete Candidate">Delete</button>
          </div>
        </td>
      `;

      tr.querySelector('[data-action="edit"]').addEventListener('click', () => openEditCandidateModal(c.roll));
      tr.querySelector('[data-action="delete"]').addEventListener('click', () => deleteCandidate(c.roll));
      el.candidatesTbody.appendChild(tr);

      // 2. Mobile Exact Card (Matching Screenshot 020142)
      if (mobFeed) {
        const card = document.createElement('div');
        card.className = `candidate-card-mobile ${isRef ? 'referred-card' : ''}`;
        
        const subInfoText = isRef 
          ? `${(c.referred_subjects && c.referred_subjects.length) ? c.referred_subjects.length : 9} subjects`
          : (c.cgpa ? Number(c.cgpa).toFixed(2) : '—');

        card.innerHTML = `
          <div class="cand-card-left-group">
            <div class="cand-card-indicator"></div>
            <div class="cand-card-roll-col">${c.roll}</div>
          </div>
          <div class="cand-card-body-col">
            <div class="cand-card-inst-title">${instName}</div>
            <div class="cand-card-meta-line">
              <span>📍 ${districtName}</span>
              <span>•</span>
              <span>#${instCode}</span>
            </div>
          </div>
          <div class="cand-card-right-group">
            <div class="cand-card-right-col">
              <span class="cand-card-badge ${isRef ? 'cand-badge-referred' : 'cand-badge-passed'}">${statusText}</span>
              <span class="cand-card-sub-info ${isRef ? 'text-amber' : ''}">${subInfoText}</span>
            </div>
            <div class="cand-card-chevron">›</div>
          </div>
        `;

        card.addEventListener('click', () => openEditCandidateModal(c.roll));
        mobFeed.appendChild(card);
      }
    });
  }

  function updateCandidatePagination() {
    const totalPages = Math.ceil(state.candTotal / state.candPageSize) || 1;
    const start = (state.candPage - 1) * state.candPageSize + 1;
    const end = Math.min(state.candPage * state.candPageSize, state.candTotal);

    el.candPageInfo.textContent = `Showing ${start.toLocaleString()} to ${end.toLocaleString()} of ${state.candTotal.toLocaleString()} candidates (Page ${state.candPage} of ${totalPages})`;
    el.btnPrevPage.disabled = state.candPage <= 1;
    el.btnNextPage.disabled = state.candPage >= totalPages;
  }

  // =========================================================================
  // CANDIDATE MODAL (ADD / EDIT)
  // =========================================================================
  function openEditCandidateModal(roll) {
    const cand = state.candidates.find(c => String(c.roll) === String(roll));
    el.candModalTitle.textContent = cand ? `Edit Candidate Record: ${roll}` : 'Add New Candidate';
    
    el.editRoll.value = cand ? cand.roll : '';
    el.editRoll.readOnly = !!cand;
    el.editStatus.value = cand ? (cand.overall_status.includes('REFE') ? 'REFERRED' : 'PASSED') : 'PASSED';
    el.editInstitute.value = cand ? cand.institute : '';
    el.editInstCode.value = cand ? (cand.institute_code || '') : '';
    el.editDistrict.value = cand ? (cand.district || '') : '';
    el.editCgpa.value = cand && cand.cgpa ? cand.cgpa : '';
    el.editReferredSubjects.value = cand && cand.referred_subjects ? cand.referred_subjects.join(', ') : '';

    el.candidateModal.style.display = 'flex';
  }

  function closeCandidateModal() {
    el.candidateModal.style.display = 'none';
  }

  async function saveCandidateRecord() {
    const roll = el.editRoll.value.trim();
    if (!roll) return;

    const refSubs = el.editReferredSubjects.value.split(',').map(s => s.trim()).filter(Boolean);
    const payload = {
      roll: roll,
      institute: el.editInstitute.value.trim(),
      institute_code: el.editInstCode.value.trim() || null,
      district: el.editDistrict.value.trim() || 'Bangladesh',
      overall_status: el.editStatus.value,
      status_type: el.editStatus.value === 'REFERRED' ? 'referred' : 'passed',
      cgpa: el.editCgpa.value ? parseFloat(el.editCgpa.value) : null,
      referred_subjects: refSubs
    };

    try {
      const res = await fetch('/api/admin/candidate/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        showToast(`Candidate ${roll} updated successfully in Supabase!`, 'success');
        closeCandidateModal();
        loadCandidates();
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to save candidate.', 'error');
      }
    } catch (e) {
      showToast('Network error saving candidate.', 'error');
    }
  }

  async function deleteCandidate(roll) {
    if (!confirm(`Are you sure you want to delete candidate roll ${roll} from the database?`)) return;

    try {
      const res = await fetch(`/api/admin/candidate/delete?roll=${roll}`, { method: 'DELETE' });
      if (res.ok) {
        showToast(`Candidate ${roll} deleted.`, 'success');
        loadCandidates();
      }
    } catch (e) {
      showToast('Failed to delete candidate.', 'error');
    }
  }

  // =========================================================================
  // INSTITUTES DIRECTORY
  // =========================================================================
  async function loadInstitutes() {
    try {
      const res = await fetch('/api/institutes');
      if (res.ok) {
        const json = await res.json();
        state.institutes = json.institutes;
        populateDistrictOptions(state.institutes);
        renderAdminInstitutes(state.institutes);
      }
    } catch (e) {}
  }

  function populateDistrictOptions(insts) {
    const districts = [...new Set(insts.map(i => i.district).filter(Boolean))].sort();
    el.adminDistrictFilter.innerHTML = '<option value="all">All Districts (64)</option>';
    districts.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d.toLowerCase();
      opt.textContent = d;
      el.adminDistrictFilter.appendChild(opt);
    });
  }

  function renderAdminInstitutes(insts) {
    el.adminInstTbody.innerHTML = '';
    const q = el.adminInstSearch.value.trim().toLowerCase();
    const d = el.adminDistrictFilter.value;

    const filtered = insts.filter(i => {
      const matchD = d === 'all' || (i.district && i.district.toLowerCase() === d);
      const matchQ = !q || i.name.toLowerCase().includes(q) || (i.code && i.code.includes(q));
      return matchD && matchQ;
    });

    filtered.slice(0, 100).forEach(i => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong style="font-family: var(--font-mono); color: #06b6d4;">${i.code || 'N/A'}</strong></td>
        <td>${i.name}</td>
        <td>${i.district || 'Bangladesh'}</td>
        <td><strong style="font-family: var(--font-mono);">${(i.student_count || 0).toLocaleString()}</strong></td>
        <td>
          <a href="/?search=${i.code || i.name}" target="_blank" class="btn-action-icon">View Rolls</a>
        </td>
      `;
      el.adminInstTbody.appendChild(tr);
    });
  }

  // =========================================================================
  // SUBJECT DIRECTORY
  // =========================================================================
  async function loadSubjects() {
    try {
      const res = await fetch('/api/admin/subjects');
      if (res.ok) {
        state.subjects = await res.json();
        renderSubjectsTable(state.subjects);
      }
    } catch (e) {}
  }

  function renderSubjectsTable(subjects) {
    el.subjectsTbody.innerHTML = '';
    const q = el.subjectSearchInput.value.trim().toLowerCase();

    const filtered = Object.entries(subjects).filter(([code, name]) => {
      return !q || code.includes(q) || name.toLowerCase().includes(q);
    });

    filtered.slice(0, 150).forEach(([code, name]) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong style="font-family: var(--font-mono); color: #f59e0b;">${code}</strong></td>
        <td><strong>${name}</strong></td>
        <td><span class="table-tag tag-unchanged">DIPLOMA IN ENGINEERING</span></td>
        <td>
          <button class="btn-action-icon" onclick="editSubjectCode('${code}', '${name}')">Edit</button>
        </td>
      `;
      el.subjectsTbody.appendChild(tr);
    });
  }

  window.editSubjectCode = async function (code, currentName) {
    const newName = prompt(`Edit Subject Name for code ${code}:`, currentName);
    if (newName && newName.trim() && newName !== currentName) {
      try {
        const res = await fetch('/api/admin/subject/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: code, name: newName.trim() })
        });
        if (res.ok) {
          showToast(`Subject ${code} updated to '${newName.trim()}'`, 'success');
          loadSubjects();
        }
      } catch (e) {
        showToast('Failed to update subject.', 'error');
      }
    }
  };

  // =========================================================================
  // RESULT INGEST & SUPABASE SYNC ENGINE
  // =========================================================================
  async function triggerFullSync() {
    el.btnTriggerFullSync.disabled = true;
    el.btnTriggerFullSync.innerHTML = '<span>Synchronizing with Supabase Cloud...</span>';
    addSyncLog('Initiating full Supabase cloud push for 230k+ records...');

    try {
      const res = await fetch('/api/sync-supabase', { method: 'POST' });
      if (res.ok) {
        addSyncLog('✓ Background synchronization task dispatched successfully.');
        addSyncLog('✓ Processing candidates, semester_results, and rescrutiny_records tables in parallel chunks.');
        showToast('Supabase full sync started in background!', 'success');
      }
    } catch (e) {
      addSyncLog('Error starting sync: ' + e.message);
    } finally {
      setTimeout(() => {
        el.btnTriggerFullSync.disabled = false;
        el.btnTriggerFullSync.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg><span>Synchronize All Tables to Supabase</span>';
      }, 3000);
    }
  }

  function addSyncLog(msg) {
    const line = document.createElement('div');
    line.className = 'log-line';
    line.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
    el.adminSyncLogsBox.appendChild(line);
    el.adminSyncLogsBox.scrollTop = el.adminSyncLogsBox.scrollHeight;
  }

  // =========================================================================
  // AUDIT LOGS
  // =========================================================================
  async function loadAuditLogs() {
    try {
      const res = await fetch('/api/admin/audit-logs?limit=100');
      if (res.ok) {
        const logs = await res.json();
        renderAuditLogsTable(logs);
      }
    } catch (e) {}
  }

  function renderAuditLogsTable(logs) {
    el.auditLogsTbody.innerHTML = '';
    logs.forEach(l => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="font-family: var(--font-mono); font-size: 0.78rem;">${new Date(l.created_at).toLocaleString()}</td>
        <td><strong style="color: #10b981;">${l.admin_username}</strong></td>
        <td><span class="table-tag tag-passed">${l.action}</span></td>
        <td style="font-family: var(--font-mono); font-size: 0.8rem;">${JSON.stringify(l.details || {})}</td>
        <td style="font-family: var(--font-mono); font-size: 0.78rem; color: var(--text-muted);">${l.ip_address || '127.0.0.1'}</td>
      `;
      el.auditLogsTbody.appendChild(tr);
    });
  }

  // =========================================================================
  // TOAST NOTIFICATIONS
  // =========================================================================
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 4000);
  }

  // =========================================================================
  // EVENT LISTENERS
  // =========================================================================
  
  
  
  // =========================================================================
  // ADMIN: BOOKLIST JSON UPLOADER CONTROLLER
  // =========================================================================
  let parsedBookJsonData = null;

  function openBookUploadModal() {
    const modal = document.getElementById('bookUploadJsonModal');
    if (modal) {
      modal.style.display = 'flex';
      parsedBookJsonData = null;
      const previewBox = document.getElementById('bookUploadPreviewBox');
      if (previewBox) previewBox.style.display = 'none';
      const pasteArea = document.getElementById('bookJsonPasteArea');
      if (pasteArea) pasteArea.value = '';
    }
  }

  function closeBookUploadModal() {
    const modal = document.getElementById('bookUploadJsonModal');
    if (modal) modal.style.display = 'none';
  }

  window.openBookUploadModal = openBookUploadModal;
  window.closeBookUploadModal = closeBookUploadModal;

  function setupBooklistUploadListeners() {
    const btnClose = document.getElementById('btnCloseBookUploadModal');
    const btnCancel = document.getElementById('btnCancelBookUploadModal');
    const btnBrowse = document.getElementById('btnBrowseBookJson');
    const fileInput = document.getElementById('bookJsonFileInput');
    const dropzone = document.getElementById('bookJsonDropzone');
    const pasteArea = document.getElementById('bookJsonPasteArea');
    const btnExecute = document.getElementById('btnExecuteBookJsonUpload');
    const btnScanLocal = document.getElementById('btnScanLocalBooklistDir');

    if (btnClose) btnClose.addEventListener('click', closeBookUploadModal);
    if (btnCancel) btnCancel.addEventListener('click', closeBookUploadModal);

    if (btnBrowse && fileInput) {
      btnBrowse.addEventListener('click', () => fileInput.click());
    }

    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;
        readBookJsonFiles(files);
      });
    }

    // Drag and drop
    if (dropzone) {
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = '#10b981';
      });
      dropzone.addEventListener('dragleave', () => {
        dropzone.style.borderColor = '';
      });
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = '';
        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) readBookJsonFiles(files);
      });
    }

    // Paste area live validation
    if (pasteArea) {
      pasteArea.addEventListener('input', () => {
        const val = pasteArea.value.trim();
        if (!val) {
          parsedBookJsonData = null;
          document.getElementById('bookUploadPreviewBox').style.display = 'none';
          return;
        }
        try {
          const parsed = JSON.parse(val);
          parsedBookJsonData = parsed;
          showBookUploadPreview(parsed);
        } catch (err) {
          parsedBookJsonData = null;
          document.getElementById('bookUploadPreviewBox').style.display = 'none';
        }
      });
    }

    // 1-Click Scan Local Directory
    if (btnScanLocal) {
      btnScanLocal.addEventListener('click', async () => {
        btnScanLocal.disabled = true;
        btnScanLocal.innerHTML = '<span>Scanning 48 files...</span>';
        try {
          const res = await fetch('/api/admin/booklist/scan-local-dir', { method: 'POST' });
          if (res.ok) {
            const data = await res.json();
            showToast(data.message || 'Imported all booklists from local folder!', 'success');
            closeBookUploadModal();
            loadAdminBooks();
          } else {
            showToast('Failed to scan local folder.', 'error');
          }
        } catch (err) {
          showToast('Error scanning local folder: ' + err.message, 'error');
        } finally {
          btnScanLocal.disabled = false;
          btnScanLocal.innerHTML = '<span>Scan & Import All 48 Files</span>';
        }
      });
    }

    // Execute Upload
    if (btnExecute) {
      btnExecute.addEventListener('click', async () => {
        if (!parsedBookJsonData) {
          showToast('Please select a valid JSON file or paste JSON content.', 'error');
          return;
        }

        btnExecute.disabled = true;
        btnExecute.innerHTML = '<span>Uploading to Supabase...</span>';

        try {
          const res = await fetch('/api/admin/booklist/upload-json', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(parsedBookJsonData)
          });

          if (res.ok) {
            const data = await res.json();
            showToast(data.message || 'Booklist uploaded and synced to Supabase!', 'success');
            closeBookUploadModal();
            loadAdminBooks();
          } else {
            const err = await res.json();
            showToast(err.error || 'Failed to upload booklist.', 'error');
          }
        } catch (err) {
          showToast('Network error: ' + err.message, 'error');
        } finally {
          btnExecute.disabled = false;
          btnExecute.innerHTML = '<span>Upload & Synchronize Books</span>';
        }
      });
    }
  }

  let activeBatchFiles = [];

  function readBookJsonFiles(files) {
    const jsonFiles = Array.from(files).filter(f => f.name.toLowerCase().endsWith('.json'));
    if (jsonFiles.length === 0) {
      showToast('Please drop or select valid .json files.', 'error');
      return;
    }

    let loadedCount = 0;
    const combinedData = [];
    const fileEntries = [];

    jsonFiles.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = function(evt) {
        try {
          const json = JSON.parse(evt.target.result);
          let subCount = 0;
          let techName = '';
          let semTitle = '';

          if (Array.isArray(json)) {
            combinedData.push(...json);
            subCount = json.length;
            techName = 'Multiple / Array';
            semTitle = `${json.length} items`;
          } else if (json.subjects && Array.isArray(json.subjects)) {
            combinedData.push(json);
            subCount = json.subjects.length;
            techName = json.technology_name || 'Technology';
            semTitle = json.semester_title || `${json.semester_number || ''} Semester`;
          } else {
            combinedData.push(json);
            subCount = 1;
            techName = json.department || 'General';
            semTitle = json.subject_code ? `Code: ${json.subject_code}` : 'Single Subject';
          }

          fileEntries.push({
            name: file.name,
            size: (file.size / 1024).toFixed(1) + ' KB',
            tech: techName,
            sem: semTitle,
            subs: subCount,
            data: json
          });
        } catch (e) {
          showToast(`Error parsing JSON in ${file.name}: ${e.message}`, 'error');
        }

        loadedCount++;
        if (loadedCount === jsonFiles.length) {
          activeBatchFiles = fileEntries;
          parsedBookJsonData = combinedData.length === 1 ? combinedData[0] : combinedData;
          renderBatchFilesList(fileEntries);
          showBookUploadPreview(parsedBookJsonData, fileEntries);
          showToast(`✓ Successfully loaded and verified ${fileEntries.length} JSON file(s)!`, 'success');
        }
      };
      reader.readAsText(file);
    });
  }

  function renderBatchFilesList(fileEntries) {
    const container = document.getElementById('droppedFilesContainer');
    const list = document.getElementById('droppedFilesList');
    const countSpan = document.getElementById('batchFilesCount');
    if (!container || !list) return;

    if (fileEntries.length === 0) {
      container.style.display = 'none';
      return;
    }

    countSpan.textContent = fileEntries.length;
    list.innerHTML = fileEntries.map((item, idx) => `
      <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-card-solid); border:1px solid var(--border-card); border-radius:var(--radius-sm); padding:0.4rem 0.65rem; font-size:0.75rem;">
        <div style="display:flex; align-items:center; gap:0.5rem; overflow:hidden;">
          <span style="color:#10b981; font-weight:700;">📄 ${item.name}</span>
          <span style="color:var(--text-muted);">(${item.size})</span>
          <span style="background:rgba(16,185,129,0.15); color:#10b981; padding:0.1rem 0.4rem; border-radius:999px; font-weight:600; font-size:0.7rem;">${item.tech} • ${item.sem}</span>
          <strong style="color:var(--text-primary); font-family:var(--font-mono);">${item.subs} subjects</strong>
        </div>
        <button type="button" class="btn-remove-batch-file" data-idx="${idx}" style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:0.85rem; padding:0 0.25rem;">✕</button>
      </div>
    `).join('');

    container.style.display = 'block';

    list.querySelectorAll('.btn-remove-batch-file').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(btn.getAttribute('data-idx'));
        activeBatchFiles.splice(idx, 1);
        const newCombined = activeBatchFiles.map(f => f.data);
        parsedBookJsonData = newCombined.length === 1 ? newCombined[0] : (newCombined.length > 1 ? newCombined : null);
        renderBatchFilesList(activeBatchFiles);
        showBookUploadPreview(parsedBookJsonData, activeBatchFiles);
      });
    });

    const btnClearAll = document.getElementById('btnClearBatchFiles');
    if (btnClearAll) {
      btnClearAll.onclick = () => {
        activeBatchFiles = [];
        parsedBookJsonData = null;
        renderBatchFilesList([]);
        document.getElementById('bookUploadPreviewBox').style.display = 'none';
        if (document.getElementById('bookJsonFileInput')) document.getElementById('bookJsonFileInput').value = '';
      };
    }
  }

  function showBookUploadPreview(data, fileEntries = []) {
    const box = document.getElementById('bookUploadPreviewBox');
    const text = document.getElementById('bookUploadPreviewText');
    if (!box || !text) return;

    if (!data) {
      box.style.display = 'none';
      return;
    }

    let totalSubjects = 0;
    const techSet = new Set();
    const semSet = new Set();

    if (Array.isArray(data)) {
      data.forEach(item => {
        if (item.subjects && Array.isArray(item.subjects)) {
          totalSubjects += item.subjects.length;
          if (item.technology_name) techSet.add(item.technology_name);
          if (item.semester_title) semSet.add(item.semester_title);
        } else if (item.subject_code) {
          totalSubjects += 1;
          if (item.department) techSet.add(item.department);
          if (item.semester) semSet.add(item.semester);
        }
      });

      const techStr = Array.from(techSet).join(', ') || 'Multiple Technologies';
      text.innerHTML = `
        <div style="font-weight:700; color:#10b981; font-size:0.85rem; margin-bottom:0.25rem;">
          ✓ Batch Ready: ${fileEntries.length || data.length} File(s) / Semester(s) Loaded
        </div>
        <div style="font-size:0.76rem; line-height:1.4; color:var(--text-secondary);">
          • <strong>Total Subjects Detected:</strong> <span style="color:#10b981; font-weight:700; font-family:var(--font-mono); font-size:0.88rem;">${totalSubjects}</span><br>
          • <strong>Technologies:</strong> ${techStr}<br>
          • <strong>Semesters Included:</strong> ${Array.from(semSet).join(', ') || 'All'}
        </div>
      `;
    } else if (data.subjects && Array.isArray(data.subjects)) {
      text.innerHTML = `
        <div style="font-weight:700; color:#10b981; font-size:0.85rem; margin-bottom:0.25rem;">
          ✓ Single Semester File Loaded: ${data.technology_name || 'Generic'} (${data.semester_title || ''})
        </div>
        <div style="font-size:0.76rem; line-height:1.4; color:var(--text-secondary);">
          • <strong>Regulation:</strong> Probidhan ${data.regulation || '2022'}<br>
          • <strong>Total Subjects:</strong> <span style="color:#10b981; font-weight:700; font-family:var(--font-mono);">${data.subjects.length} Subjects</span>
        </div>
      `;
    } else {
      text.innerHTML = `✓ JSON data verified and ready for synchronization.`;
    }
    box.style.display = 'block';
  }

  // =========================================================================
  // ADMIN: BOOKLIST & SYLLABUS MANAGEMENT
  // =========================================================================
  let adminBooksList = [];

  async function loadAdminBooks() {
    try {
      const res = await fetch('/api/syllabus-books');
      if (res.ok) {
        const data = await res.json();
        adminBooksList = data.books || [];
        renderAdminBooksTable();
      }
    } catch (e) {
      showToast('Failed to load books catalog.', 'error');
    }
  }

  function renderAdminBooksTable() {
    const tbody = document.getElementById('adminBooksTbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const searchQ = (document.getElementById('adminBookSearchInput') ? document.getElementById('adminBookSearchInput').value : '').toLowerCase().trim();
    const deptFilter = document.getElementById('adminBookDeptFilter') ? document.getElementById('adminBookDeptFilter').value : 'all';
    const semFilter = document.getElementById('adminBookSemFilter') ? document.getElementById('adminBookSemFilter').value : 'all';

    const filtered = adminBooksList.filter(b => {
      if (deptFilter !== 'all' && (b.department || '').toLowerCase() !== deptFilter.toLowerCase() && (b.department || '').toLowerCase() !== 'common') return false;
      if (semFilter !== 'all' && (b.semester || '').toLowerCase() !== semFilter.toLowerCase()) return false;
      if (searchQ) {
        const code = (b.subject_code || '').toLowerCase();
        const name = (b.subject_name || '').toLowerCase();
        if (!code.includes(searchQ) && !name.includes(searchQ)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:2rem; color:var(--text-muted);">No textbooks matching search criteria.</td></tr>';
      return;
    }

    filtered.forEach(b => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong style="font-family:var(--font-mono); color:#10b981;">${b.subject_code}</strong></td>
        <td><strong>${b.subject_name}</strong></td>
        <td><span class="badge-status passed">${b.department || 'Common'}</span></td>
        <td>${b.semester || '1st'}</td>
        <td>Probidhan ${b.probidhan || '2022'}</td>
        <td><span style="font-family:var(--font-mono); color:#38bdf8;">T:${b.theory_credit || 0} P:${b.practical_credit || 0} C:${b.total_credit || 3}</span></td>
        <td><strong>${b.total_marks || 150}</strong></td>
        <td>
          <div class="table-actions">
            <button class="btn-action-icon btn-edit-book" data-code="${b.subject_code}">Edit</button>
            <button class="btn-action-icon danger btn-delete-book" data-code="${b.subject_code}">Delete</button>
          </div>
        </td>
      `;

      tr.querySelector('.btn-edit-book').addEventListener('click', () => openBookModal(b));
      tr.querySelector('.btn-delete-book').addEventListener('click', () => deleteBook(b.subject_code));
      tbody.appendChild(tr);
    });
  }

  function openBookModal(book = null) {
    const isEdit = book && typeof book === 'object' && book.subject_code;
    const modal = document.getElementById('bookEditModal');
    const heading = document.getElementById('bookModalHeading');
    if (!modal) return;

    const elId = document.getElementById('adminBookId');
    const elCode = document.getElementById('adminBookCode');
    const elTitle = document.getElementById('adminBookTitle');
    const elDept = document.getElementById('adminBookDept');
    const elSem = document.getElementById('adminBookSem');
    const elProb = document.getElementById('adminBookProbidhan');
    const elTheory = document.getElementById('adminBookTheoryCredit');
    const elPract = document.getElementById('adminBookPracticalCredit');
    const elTotalCred = document.getElementById('adminBookTotalCredit');
    const elTotalMarks = document.getElementById('adminBookTotalMarks');

    if (elId) elId.value = isEdit ? (book.id || '') : '';
    if (elCode) {
      elCode.value = isEdit ? book.subject_code : '';
      elCode.readOnly = !!isEdit;
    }
    if (elTitle) elTitle.value = isEdit ? book.subject_name : '';
    if (elDept) elDept.value = isEdit ? (book.department || 'Computer') : 'Computer';
    if (elSem) elSem.value = isEdit ? (book.semester || '1st') : '1st';
    if (elProb) elProb.value = isEdit ? (book.probidhan || '2022') : '2022';
    if (elTheory) elTheory.value = isEdit ? (book.theory_credit || 3) : 3;
    if (elPract) elPract.value = isEdit ? (book.practical_credit || 3) : 3;
    if (elTotalCred) elTotalCred.value = isEdit ? (book.total_credit || 4) : 4;
    if (elTotalMarks) elTotalMarks.value = isEdit ? (book.total_marks || 200) : 200;

    if (heading) heading.textContent = isEdit ? `Edit Textbook: ${book.subject_code}` : 'Add New Curriculum Textbook';
    modal.style.display = 'flex';
  }

  window.openBookModal = openBookModal;
  window.closeBookModal = function() {
    const modal = document.getElementById('bookEditModal');
    if (modal) modal.style.display = 'none';
  };

  async function deleteBook(code) {
    if (!code || !confirm(`Are you sure you want to delete textbook ${code}?`)) return;
    try {
      const res = await fetch(`/api/admin/book/delete?code=${code}`, { method: 'DELETE' });
      if (res.ok) {
        showToast(`Textbook ${code} deleted from database.`, 'success');
        loadAdminBooks();
      }
    } catch (e) {
      showToast('Failed to delete textbook.', 'error');
    }
  }

  // =========================================================================
  // ADMIN: NOTICES MANAGEMENT (REDESIGNED ADAPTIVE DESKTOP & MOBILE)
  // =========================================================================
  let adminNoticesList = [];
  let currentViewingNotice = null;

  async function loadAdminNotices() {
    try {
      const res = await fetch('/api/notices');
      if (res.ok) {
        const data = await res.json();
        adminNoticesList = data.notices || [];
        updateNoticeStats();
        renderAdminNoticesTable();
      }
    } catch (e) {
      showToast('Failed to load notices.', 'error');
    }
  }

  function updateNoticeStats() {
    const totalEl = document.getElementById('noticeStatTotal');
    const pinnedEl = document.getElementById('noticeStatPinned');
    const urgentEl = document.getElementById('noticeStatUrgent');

    if (totalEl) totalEl.textContent = adminNoticesList.length;
    if (pinnedEl) pinnedEl.textContent = adminNoticesList.filter(n => n.is_pinned).length;
    if (urgentEl) urgentEl.textContent = adminNoticesList.filter(n => n.category === 'Urgent' || n.category === 'Exam').length;
  }

  function getCategoryBadgeClass(category) {
    const cat = (category || '').toLowerCase();
    if (cat.includes('exam')) return 'notice-cat-exam';
    if (cat.includes('urgent')) return 'notice-cat-urgent';
    if (cat.includes('academic')) return 'notice-cat-academic';
    if (cat.includes('regis')) return 'notice-cat-registration';
    if (cat.includes('holiday')) return 'notice-cat-holiday';
    return 'notice-cat-academic';
  }

  function renderAdminNoticesTable() {
    const tbody = document.getElementById('adminNoticesTbody');
    const mobileFeed = document.getElementById('adminNoticesMobileFeed');
    if (!tbody || !mobileFeed) return;

    tbody.innerHTML = '';
    mobileFeed.innerHTML = '';

    const searchQ = (document.getElementById('adminNoticeSearchInput') ? document.getElementById('adminNoticeSearchInput').value : '').toLowerCase().trim();
    const catFilter = document.getElementById('adminNoticeCategoryFilter') ? document.getElementById('adminNoticeCategoryFilter').value : 'all';
    const pinFilter = document.getElementById('adminNoticePinnedFilter') ? document.getElementById('adminNoticePinnedFilter').value : 'all';

    const filtered = adminNoticesList.filter(n => {
      if (catFilter !== 'all' && (n.category || '').toLowerCase() !== catFilter.toLowerCase()) return false;
      if (pinFilter === 'pinned' && !n.is_pinned) return false;
      if (pinFilter === 'unpinned' && n.is_pinned) return false;
      if (searchQ) {
        const title = (n.title || '').toLowerCase();
        const desc = (n.description || '').toLowerCase();
        const cat = (n.category || '').toLowerCase();
        if (!title.includes(searchQ) && !desc.includes(searchQ) && !cat.includes(searchQ)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      const emptyMsg = '<div style="text-align:center; padding:2rem; color:var(--text-muted); font-size:0.88rem;">No notices matching your search filters.</div>';
      tbody.innerHTML = `<tr><td colspan="5">${emptyMsg}</td></tr>`;
      mobileFeed.innerHTML = emptyMsg;
      return;
    }

    filtered.forEach((n, idx) => {
      const pubDate = n.published_date ? new Date(n.published_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent';
      const catClass = getCategoryBadgeClass(n.category);

      // 1. Desktop Table Row
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><span class="notice-cat-badge ${catClass}">${n.category || 'General'}</span></td>
        <td>
          <div class="notice-row-title" data-idx="${idx}">${n.title}</div>
          <div class="notice-row-snippet">${n.description || ''}</div>
        </td>
        <td><span style="font-size:0.8rem; color:var(--text-secondary);">${pubDate}</span></td>
        <td>${n.is_pinned ? '<span class="notice-pinned-pill">📌 Pinned</span>' : '<span style="color:var(--text-muted); font-size:0.75rem;">Standard</span>'}</td>
        <td style="text-align:right;">
          <div class="table-actions" style="justify-content:flex-end;">
            <button class="btn-action-icon btn-view-notice" data-idx="${idx}" title="Read Announcement">View</button>
            <button class="btn-action-icon btn-edit-notice" data-idx="${idx}" title="Edit Notice">Edit</button>
            <button class="btn-action-icon danger btn-delete-notice" data-id="${n.id || ''}" data-idx="${idx}" title="Delete Notice">Delete</button>
          </div>
        </td>
      `;

      tr.querySelector('.notice-row-title').addEventListener('click', () => openViewNoticeModal(n));
      tr.querySelector('.btn-view-notice').addEventListener('click', () => openViewNoticeModal(n));
      tr.querySelector('.btn-edit-notice').addEventListener('click', () => openEditNoticeModal(n));
      tr.querySelector('.btn-delete-notice').addEventListener('click', () => deleteNotice(n.id, idx));
      tbody.appendChild(tr);

      // 2. Mobile Card Feed Item
      const card = document.createElement('div');
      card.className = `notice-card-mobile ${n.is_pinned ? 'pinned' : ''}`;
      card.innerHTML = `
        <div class="notice-card-header">
          <span class="notice-cat-badge ${catClass}">${n.category || 'General'}</span>
          <div style="display:flex; align-items:center; gap:0.4rem;">
            ${n.is_pinned ? '<span class="notice-pinned-pill">📌 Pinned</span>' : ''}
            <span class="notice-card-meta">${pubDate}</span>
          </div>
        </div>
        <div class="notice-card-title">${n.title}</div>
        <div class="notice-card-desc">${n.description || ''}</div>
        <div class="notice-card-actions">
          <button class="btn btn-secondary btn-mobile-view-notice" data-idx="${idx}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px; height:14px;"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            <span>Read Details</span>
          </button>
          <button class="btn btn-secondary btn-mobile-delete-notice" data-id="${n.id || ''}" data-idx="${idx}" style="color:#ef4444;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px; height:14px;"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
            <span>Delete</span>
          </button>
        </div>
      `;

      card.querySelector('.btn-mobile-view-notice').addEventListener('click', () => openViewNoticeModal(n));
      card.querySelector('.btn-mobile-delete-notice').addEventListener('click', () => deleteNotice(n.id, idx));
      mobileFeed.appendChild(card);
    });
  }

  function openViewNoticeModal(notice) {
    currentViewingNotice = notice;
    const modal = document.getElementById('noticeViewModal');
    if (!modal || !notice) return;

    const catBadge = document.getElementById('viewNoticeCategoryBadge');
    const pinBadge = document.getElementById('viewNoticePinnedBadge');
    const titleEl = document.getElementById('viewNoticeTitle');
    const dateEl = document.getElementById('viewNoticeDate');
    const contentEl = document.getElementById('viewNoticeContent');

    if (catBadge) {
      catBadge.textContent = notice.category || 'Academic';
      catBadge.className = `notice-cat-badge ${getCategoryBadgeClass(notice.category)}`;
    }
    if (pinBadge) {
      pinBadge.style.display = notice.is_pinned ? 'inline-block' : 'none';
    }
    if (titleEl) titleEl.textContent = notice.title;
    if (dateEl) dateEl.textContent = notice.published_date ? new Date(notice.published_date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : 'Official Release';
    if (contentEl) contentEl.textContent = notice.description || 'No detailed content provided.';

    modal.style.display = 'flex';
  }

  function openEditNoticeModal(notice = null) {
    const modal = document.getElementById('noticeCreateModal');
    const heading = document.getElementById('noticeModalHeading');
    if (!modal) return;

    if (notice) {
      if (heading) heading.textContent = 'Edit Notice Announcement';
      document.getElementById('adminNoticeTitle').value = notice.title || '';
      document.getElementById('adminNoticeCategory').value = notice.category || 'Exam';
      document.getElementById('adminNoticePinned').value = notice.is_pinned ? 'true' : 'false';
      document.getElementById('adminNoticeDescription').value = notice.description || '';
    } else {
      if (heading) heading.textContent = 'Publish New Notice';
      const form = document.getElementById('noticeSaveForm');
      if (form) form.reset();
    }

    modal.style.display = 'flex';
  }

  async function deleteNotice(id, idx) {
    if (!confirm('Are you sure you want to remove this notice?')) return;
    try {
      let res;
      if (id) {
        res = await fetch(`/api/admin/notice/delete?id=${id}`, { method: 'DELETE' });
      } else {
        adminNoticesList.splice(idx, 1);
        res = { ok: true };
      }

      if (res.ok) {
        showToast('Notice deleted successfully!', 'success');
        loadAdminNotices();
      }
    } catch (e) {
      showToast('Error deleting notice.', 'error');
    }
  }

  // =========================================================================
  // ADMIN: EXAM ROUTINES MANAGEMENT CONTROLLER
  // =========================================================================
  let adminExamRoutinesList = [];
  let parsedRoutineJsonData = null;
  let activeRoutineBatchFiles = [];

  async function loadAdminExamRoutines() {
    try {
      const res = await fetch('/api/exam-routines');
      if (res.ok) {
        const data = await res.json();
        adminExamRoutinesList = data.schedules || [];
        renderAdminExamRoutinesTable();
      }
    } catch (e) {
      showToast('Failed to load exam routines.', 'error');
    }
  }

  function parseExamDateComponents(dateStr, dayName) {
    if (!dateStr) return { month: 'AUG', day: '16', year: '2026', weekday: 'Sun' };
    
    // Try native date parsing
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const month = d.toLocaleDateString(undefined, { month: 'short' }).toUpperCase();
      const day = d.getDate();
      const year = d.getFullYear();
      const weekday = dayName || d.toLocaleDateString(undefined, { weekday: 'short' });
      return { month, day, year, weekday };
    }

    // Custom fallback for "DD-MM-YYYY" or "YYYY-MM-DD"
    const parts = dateStr.split(/[-/]/);
    if (parts.length === 3) {
      if (parts[0].length === 4) { // YYYY-MM-DD
        return { month: 'AUG', day: parts[2], year: parts[0], weekday: dayName || 'Sun' };
      } else { // DD-MM-YYYY
        return { month: 'AUG', day: parts[0], year: parts[2], weekday: dayName || 'Sun' };
      }
    }
    return { month: 'AUG', day: '16', year: '2026', weekday: dayName || 'Sun' };
  }

  function renderAdminExamRoutinesTable() {
    const tbody = document.getElementById('adminExamRoutinesTbody');
    const mobFeed = document.getElementById('adminExamRoutinesMobileFeed');
    const totalCountEl = document.getElementById('routineTotalCount');

    if (tbody) tbody.innerHTML = '';
    if (mobFeed) mobFeed.innerHTML = '';

    const searchQ = (document.getElementById('adminRoutineSearchInput') ? document.getElementById('adminRoutineSearchInput').value : '').toLowerCase().trim();
    const deptFilter = document.getElementById('adminRoutineDeptFilter') ? document.getElementById('adminRoutineDeptFilter').value : 'all';
    const semFilter = document.getElementById('adminRoutineSemFilter') ? document.getElementById('adminRoutineSemFilter').value : 'all';

    const filtered = adminExamRoutinesList.filter(r => {
      if (deptFilter !== 'all' && (r.department || '').toLowerCase() !== deptFilter.toLowerCase() && (r.department || '').toLowerCase() !== 'common') {
        return false;
      }
      if (semFilter !== 'all' && (r.semester || '').toLowerCase() !== semFilter.toLowerCase()) {
        return false;
      }
      if (searchQ) {
        const codeMatch = (r.subject_code || '').toLowerCase().includes(searchQ);
        const nameMatch = (r.subject_name || '').toLowerCase().includes(searchQ);
        const dateMatch = (r.exam_date || '').toLowerCase().includes(searchQ);
        if (!codeMatch && !nameMatch && !dateMatch) return false;
      }
      return true;
    });

    if (totalCountEl) totalCountEl.textContent = filtered.length;

    if (filtered.length === 0) {
      const emptyHtml = `
        <div style="text-align:center; padding:3rem 1rem; color:var(--text-muted); width:100%;">
          <div style="font-size:1.8rem; margin-bottom:0.5rem;">📅</div>
          <div style="font-weight:600; color:var(--text-secondary);">No exam routines found matching your filter criteria.</div>
        </div>
      `;
      if (tbody) tbody.innerHTML = `<tr><td colspan="7">${emptyHtml}</td></tr>`;
      if (mobFeed) mobFeed.innerHTML = emptyHtml;
      return;
    }

    filtered.forEach(r => {
      const dateParts = parseExamDateComponents(r.exam_date, r.day_name);
      const timeSlotStr = r.time_slot || (r.shift && r.shift.includes('10:00') ? '10:00 AM - 01:00 PM' : '02:00 PM - 05:00 PM');

      // 1. Desktop Data Table Row
      if (tbody) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>
            <div style="font-weight:700; color:var(--text-primary); font-family:var(--font-mono);">${r.exam_date}</div>
            <div style="font-size:0.75rem; color:var(--text-muted);">${r.day_name || dateParts.weekday}</div>
          </td>
          <td>
            <span class="badge-status ${(r.shift || '').includes('10:00') ? 'passed' : 'referred'}">${r.shift || 'Shift'}</span>
            <div style="font-size:0.72rem; color:var(--text-secondary); margin-top:0.2rem;">${timeSlotStr}</div>
          </td>
          <td>
            <span class="code-badge" style="font-size:0.85rem; font-weight:700; color:#10b981; font-family:var(--font-mono);">${r.subject_code}</span>
          </td>
          <td>
            <strong style="color:var(--text-primary);">${r.subject_name}</strong>
          </td>
          <td>
            <span class="badge-status dept-${(r.department || 'common').toLowerCase()}">${r.department || 'Common'}</span>
          </td>
          <td>
            <span class="badge-status">${r.semester || '1st'} Sem</span>
          </td>
          <td style="text-align:right;">
            <div class="table-actions" style="justify-content:flex-end;">
              <button class="btn-action-icon btn-edit-routine" style="color:var(--accent);">Edit</button>
              <button class="btn-action-icon danger btn-delete-routine" style="color:#ef4444;">Delete</button>
            </div>
          </td>
        `;

        tr.querySelector('.btn-edit-routine').addEventListener('click', () => openRoutineEditModal(r));
        tr.querySelector('.btn-delete-routine').addEventListener('click', () => deleteRoutine(r.id, r.subject_code));
        tbody.appendChild(tr);
      }

      // 2. Mobile Exact Card (Matching Screenshot 020613)
      if (mobFeed) {
        const card = document.createElement('div');
        card.className = 'routine-card-mobile';
        card.innerHTML = `
          <div class="routine-card-date-badge">
            <span class="date-month">${dateParts.month}</span>
            <strong class="date-day">${dateParts.day}</strong>
            <span class="date-year">${dateParts.year}</span>
            <span class="date-weekday">${dateParts.weekday}</span>
          </div>

          <div class="routine-card-info">
            <div class="routine-card-time">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span>${timeSlotStr}</span>
            </div>
            <div class="routine-card-title">${r.subject_name}</div>
            <div class="routine-card-code">
              Subject Code: <strong>${r.subject_code}</strong>
            </div>
            <div class="routine-card-dept-sem">
              <span>${r.department || 'RAC'}</span>
              <span>•</span>
              <span>${r.semester || '4th'} Sem</span>
            </div>
          </div>

          <div class="routine-card-actions-col">
            <button class="btn-routine-edit">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:13px; height:13px;"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              <span>Edit</span>
            </button>
            <button class="btn-routine-delete">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:13px; height:13px;"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
              <span>Delete</span>
            </button>
          </div>
        `;

        card.querySelector('.btn-routine-edit').addEventListener('click', (e) => {
          e.stopPropagation();
          openRoutineEditModal(r);
        });
        card.querySelector('.btn-routine-delete').addEventListener('click', (e) => {
          e.stopPropagation();
          deleteRoutine(r.id, r.subject_code);
        });
        mobFeed.appendChild(card);
      }
    });
  }

  function openRoutineUploadModal() {
    const modal = document.getElementById('routineUploadJsonModal');
    if (modal) {
      modal.style.display = 'flex';
      parsedRoutineJsonData = null;
      activeRoutineBatchFiles = [];
      const previewBox = document.getElementById('routineUploadPreviewBox');
      if (previewBox) previewBox.style.display = 'none';
      const pasteArea = document.getElementById('routineJsonPasteArea');
      if (pasteArea) pasteArea.value = '';
      const chipsContainer = document.getElementById('droppedRoutineFilesContainer');
      if (chipsContainer) chipsContainer.style.display = 'none';
    }
  }

  function closeRoutineUploadModal() {
    const modal = document.getElementById('routineUploadJsonModal');
    if (modal) modal.style.display = 'none';
  }

  function openRoutineEditModal(schedule = null) {
    const isEdit = schedule && typeof schedule === 'object' && schedule.subject_code;
    const modal = document.getElementById('routineEditModal');
    const heading = document.getElementById('routineModalTitle');
    if (!modal) return;

    document.getElementById('adminRoutineId').value = isEdit ? (schedule.id || '') : '';
    document.getElementById('adminRoutineDate').value = isEdit ? (schedule.exam_date || '') : '2026-08-20';
    document.getElementById('adminRoutineDay').value = isEdit ? (schedule.day_name || 'Thursday') : 'Thursday';
    document.getElementById('adminRoutineShift').value = isEdit ? (schedule.shift || 'Morning (10:00 AM)') : 'Morning (10:00 AM)';
    document.getElementById('adminRoutineTimeSlot').value = isEdit ? (schedule.time_slot || '10:00 AM - 01:00 PM') : '10:00 AM - 01:00 PM';
    document.getElementById('adminRoutineCode').value = isEdit ? (schedule.subject_code || '') : '';
    document.getElementById('adminRoutineTitle').value = isEdit ? (schedule.subject_name || '') : '';
    document.getElementById('adminRoutineDept').value = isEdit ? (schedule.department || 'Computer') : 'Computer';
    document.getElementById('adminRoutineSem').value = isEdit ? (schedule.semester || '1st') : '1st';

    if (heading) heading.textContent = isEdit ? `Edit Exam Schedule: ${schedule.subject_code}` : 'Add New Exam Schedule';
    modal.style.display = 'flex';
  }

  function closeRoutineEditModal() {
    const modal = document.getElementById('routineEditModal');
    if (modal) modal.style.display = 'none';
  }

  window.openRoutineUploadModal = openRoutineUploadModal;
  window.closeRoutineUploadModal = closeRoutineUploadModal;
  window.openRoutineEditModal = openRoutineEditModal;
  window.closeRoutineEditModal = closeRoutineEditModal;

  async function deleteRoutine(id, code) {
    if (!confirm(`Are you sure you want to delete exam schedule for ${code}?`)) return;
    try {
      const res = await fetch(`/api/admin/routine/delete?id=${id || ''}&code=${code || ''}`, { method: 'DELETE' });
      if (res.ok) {
        showToast(`Exam schedule for ${code} deleted!`, 'success');
        loadAdminExamRoutines();
      }
    } catch (e) {
      showToast('Failed to delete routine schedule.', 'error');
    }
  }

  function setupRoutineManagerListeners() {
    const btnOpenUpload = document.getElementById('btnOpenUploadRoutineModal');
    const btnAddNew = document.getElementById('btnAddNewRoutineModal');
    const btnClearAll = document.getElementById('btnClearAllRoutines');
    const btnCloseUpload = document.getElementById('btnCloseRoutineUploadModal');
    const btnCancelUpload = document.getElementById('btnCancelRoutineUploadModal');
    const btnBrowse = document.getElementById('btnBrowseRoutineJson');
    const fileInput = document.getElementById('routineJsonFileInput');
    const dropzone = document.getElementById('routineJsonDropzone');
    const pasteArea = document.getElementById('routineJsonPasteArea');
    const btnExecute = document.getElementById('btnExecuteRoutineJsonUpload');
    const btnScanLocal = document.getElementById('btnScanLocalRoutineDir');

    const searchInput = document.getElementById('adminRoutineSearchInput');
    const deptFilter = document.getElementById('adminRoutineDeptFilter');
    const semFilter = document.getElementById('adminRoutineSemFilter');

    const editModal = document.getElementById('routineEditModal');
    const btnCloseEdit = document.getElementById('btnCloseRoutineEditModal');
    const btnCancelEdit = document.getElementById('btnCancelRoutineEditModal');
    const routineSaveForm = document.getElementById('routineSaveForm');

    if (btnOpenUpload) btnOpenUpload.addEventListener('click', openRoutineUploadModal);
    if (btnAddNew) btnAddNew.addEventListener('click', () => openRoutineEditModal(null));
    if (btnCloseUpload) btnCloseUpload.addEventListener('click', closeRoutineUploadModal);
    if (btnCancelUpload) btnCancelUpload.addEventListener('click', closeRoutineUploadModal);

    if (btnCloseEdit) btnCloseEdit.addEventListener('click', closeRoutineEditModal);
    if (btnCancelEdit) btnCancelEdit.addEventListener('click', closeRoutineEditModal);

    if (searchInput) searchInput.addEventListener('input', renderAdminExamRoutinesTable);
    if (deptFilter) deptFilter.addEventListener('change', renderAdminExamRoutinesTable);
    if (semFilter) semFilter.addEventListener('change', renderAdminExamRoutinesTable);

    // Clear all routines
    if (btnClearAll) {
      btnClearAll.addEventListener('click', async () => {
        if (!confirm('⚠️ Are you sure you want to completely remove ALL exam routines from the database and Supabase?')) return;
        try {
          const res = await fetch('/api/admin/routine/clear-all', { method: 'DELETE' });
          if (res.ok) {
            showToast('All exam routines cleared from database and Supabase!', 'success');
            loadAdminExamRoutines();
          }
        } catch (err) {
          showToast('Failed to clear routines: ' + err.message, 'error');
        }
      });
    }

    // Manual Save Form
    if (routineSaveForm && editModal) {
      routineSaveForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          id: document.getElementById('adminRoutineId').value || undefined,
          exam_date: document.getElementById('adminRoutineDate').value,
          day_name: document.getElementById('adminRoutineDay').value,
          shift: document.getElementById('adminRoutineShift').value,
          time_slot: document.getElementById('adminRoutineTimeSlot').value,
          subject_code: document.getElementById('adminRoutineCode').value.trim(),
          subject_name: document.getElementById('adminRoutineTitle').value.trim(),
          department: document.getElementById('adminRoutineDept').value,
          semester: document.getElementById('adminRoutineSem').value,
          curriculum: 'DIPLOMA IN ENGINEERING'
        };

        try {
          const res = await fetch('/api/admin/routine/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (res.ok) {
            showToast(`Exam schedule for ${payload.subject_code} saved & synced!`, 'success');
            editModal.style.display = 'none';
            routineSaveForm.reset();
            loadAdminExamRoutines();
          }
        } catch (err) {
          showToast('Failed to save exam schedule.', 'error');
        }
      });
    }

    // File Browse & Dropzone
    if (btnBrowse && fileInput) {
      btnBrowse.addEventListener('click', () => fileInput.click());
    }

    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) readRoutineJsonFiles(files);
      });
    }

    if (dropzone) {
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = '#10b981';
      });
      dropzone.addEventListener('dragleave', () => {
        dropzone.style.borderColor = '';
      });
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = '';
        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) readRoutineJsonFiles(files);
      });
    }

    // Paste area live validation
    if (pasteArea) {
      pasteArea.addEventListener('input', () => {
        const val = pasteArea.value.trim();
        if (!val) {
          parsedRoutineJsonData = null;
          document.getElementById('routineUploadPreviewBox').style.display = 'none';
          return;
        }
        try {
          const parsed = JSON.parse(val);
          parsedRoutineJsonData = parsed;
          showRoutineUploadPreview(parsed);
        } catch (err) {
          parsedRoutineJsonData = null;
          document.getElementById('routineUploadPreviewBox').style.display = 'none';
        }
      });
    }

    // 1-Click Scan Local Routine Directory
    if (btnScanLocal) {
      btnScanLocal.addEventListener('click', async () => {
        btnScanLocal.disabled = true;
        btnScanLocal.innerHTML = '<span>Scanning 49 routine files...</span>';
        try {
          const res = await fetch('/api/admin/routine/scan-local-dir', { method: 'POST' });
          if (res.ok) {
            const data = await res.json();
            showToast(data.message || 'Imported all routines from local folder!', 'success');
            closeRoutineUploadModal();
            loadAdminExamRoutines();
          } else {
            showToast('Failed to scan local routine folder.', 'error');
          }
        } catch (err) {
          showToast('Error scanning local folder: ' + err.message, 'error');
        } finally {
          btnScanLocal.disabled = false;
          btnScanLocal.innerHTML = '<span>Scan & Import All Routine Files</span>';
        }
      });
    }

    // Execute Upload
    if (btnExecute) {
      btnExecute.addEventListener('click', async () => {
        if (!parsedRoutineJsonData) {
          showToast('Please select valid routine JSON file(s) or paste JSON content.', 'error');
          return;
        }

        btnExecute.disabled = true;
        btnExecute.innerHTML = '<span>Uploading to Supabase...</span>';

        try {
          const res = await fetch('/api/admin/routine/upload-json', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(parsedRoutineJsonData)
          });

          if (res.ok) {
            const data = await res.json();
            showToast(data.message || 'Exam routine uploaded and synced!', 'success');
            closeRoutineUploadModal();
            loadAdminExamRoutines();
          } else {
            const err = await res.json();
            showToast(err.error || 'Failed to upload routine.', 'error');
          }
        } catch (err) {
          showToast('Network error: ' + err.message, 'error');
        } finally {
          btnExecute.disabled = false;
          btnExecute.innerHTML = '<span>Upload & Synchronize Routines</span>';
        }
      });
    }
  }

  function readRoutineJsonFiles(files) {
    const jsonFiles = Array.from(files).filter(f => f.name.toLowerCase().endsWith('.json'));
    if (jsonFiles.length === 0) {
      showToast('Please drop or select valid .json routine files.', 'error');
      return;
    }

    let loadedCount = 0;
    const combinedData = [];
    const fileEntries = [];

    jsonFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = function(evt) {
        try {
          const json = JSON.parse(evt.target.result);
          let examCount = 0;
          let techName = '';
          let semTitle = '';

          if (json.semesters && typeof json.semesters === 'object') {
            combinedData.push(json);
            techName = json.technology_name || 'Technology';
            semTitle = 'Full Routine';
            Object.values(json.semesters).forEach(s => {
              if (s.exams) examCount += s.exams.length;
            });
          } else if (json.exams && Array.isArray(json.exams)) {
            combinedData.push(json);
            examCount = json.exams.length;
            techName = json.technology_name || 'Technology';
            semTitle = json.semester_title || `${json.semester_number || ''} Semester`;
          } else if (Array.isArray(json)) {
            combinedData.push(...json);
            examCount = json.length;
            techName = 'Multiple Routines';
            semTitle = `${json.length} exams`;
          } else {
            combinedData.push(json);
            examCount = 1;
            techName = json.department || 'General';
            semTitle = json.subject_code ? `Code: ${json.subject_code}` : 'Single Exam';
          }

          fileEntries.push({
            name: file.name,
            size: (file.size / 1024).toFixed(1) + ' KB',
            tech: techName,
            sem: semTitle,
            exams: examCount,
            data: json
          });
        } catch (e) {
          showToast(`Error parsing JSON in ${file.name}: ${e.message}`, 'error');
        }

        loadedCount++;
        if (loadedCount === jsonFiles.length) {
          activeRoutineBatchFiles = fileEntries;
          parsedRoutineJsonData = combinedData.length === 1 ? combinedData[0] : combinedData;
          renderBatchRoutineFilesList(fileEntries);
          showRoutineUploadPreview(parsedRoutineJsonData, fileEntries);
          showToast(`✓ Successfully loaded ${fileEntries.length} routine JSON file(s)!`, 'success');
        }
      };
      reader.readAsText(file);
    });
  }

  function renderBatchRoutineFilesList(fileEntries) {
    const container = document.getElementById('droppedRoutineFilesContainer');
    const list = document.getElementById('droppedRoutineFilesList');
    const countSpan = document.getElementById('batchRoutineFilesCount');
    if (!container || !list) return;

    if (fileEntries.length === 0) {
      container.style.display = 'none';
      return;
    }

    countSpan.textContent = fileEntries.length;
    list.innerHTML = fileEntries.map((item, idx) => `
      <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-card-solid); border:1px solid var(--border-card); border-radius:var(--radius-sm); padding:0.4rem 0.65rem; font-size:0.75rem;">
        <div style="display:flex; align-items:center; gap:0.5rem; overflow:hidden;">
          <span style="color:#10b981; font-weight:700;">📅 ${item.name}</span>
          <span style="color:var(--text-muted);">(${item.size})</span>
          <span style="background:rgba(16,185,129,0.15); color:#10b981; padding:0.1rem 0.4rem; border-radius:999px; font-weight:600; font-size:0.7rem;">${item.tech} • ${item.sem}</span>
          <strong style="color:var(--text-primary); font-family:var(--font-mono);">${item.exams} exams</strong>
        </div>
        <button type="button" class="btn-remove-routine-batch-file" data-idx="${idx}" style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:0.85rem; padding:0 0.25rem;">✕</button>
      </div>
    `).join('');

    container.style.display = 'block';

    list.querySelectorAll('.btn-remove-routine-batch-file').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-idx'));
        activeRoutineBatchFiles.splice(idx, 1);
        const newCombined = activeRoutineBatchFiles.map(f => f.data);
        parsedRoutineJsonData = newCombined.length === 1 ? newCombined[0] : (newCombined.length > 1 ? newCombined : null);
        renderBatchRoutineFilesList(activeRoutineBatchFiles);
        showRoutineUploadPreview(parsedRoutineJsonData, activeRoutineBatchFiles);
      });
    });

    const btnClearAll = document.getElementById('btnClearBatchRoutineFiles');
    if (btnClearAll) {
      btnClearAll.onclick = () => {
        activeRoutineBatchFiles = [];
        parsedRoutineJsonData = null;
        renderBatchRoutineFilesList([]);
        document.getElementById('routineUploadPreviewBox').style.display = 'none';
        if (document.getElementById('routineJsonFileInput')) document.getElementById('routineJsonFileInput').value = '';
      };
    }
  }

  function showRoutineUploadPreview(data, fileEntries = []) {
    const box = document.getElementById('routineUploadPreviewBox');
    const text = document.getElementById('routineUploadPreviewText');
    if (!box || !text) return;

    if (!data) {
      box.style.display = 'none';
      return;
    }

    let totalExams = 0;
    const techSet = new Set();
    const semSet = new Set();

    const processItem = (item) => {
      if (item.semesters && typeof item.semesters === 'object') {
        if (item.technology_name) techSet.add(item.technology_name);
        Object.values(item.semesters).forEach(s => {
          if (s.exams) {
            totalExams += s.exams.length;
            if (s.semester_title) semSet.add(s.semester_title);
          }
        });
      } else if (item.exams && Array.isArray(item.exams)) {
        totalExams += item.exams.length;
        if (item.technology_name) techSet.add(item.technology_name);
        if (item.semester_title) semSet.add(item.semester_title);
      } else if (item.subject_code) {
        totalExams += 1;
        if (item.department) techSet.add(item.department);
        if (item.semester) semSet.add(item.semester);
      }
    };

    if (Array.isArray(data)) {
      data.forEach(processItem);
    } else {
      processItem(data);
    }

    const techStr = Array.from(techSet).join(', ') || 'Multiple Technologies';
    const semStr = Array.from(semSet).join(', ') || 'All';

    text.innerHTML = `
      <div style="font-weight:700; color:#10b981; font-size:0.85rem; margin-bottom:0.25rem;">
        ✓ Routine Ready: ${fileEntries.length || 1} File(s) / Semester(s) Loaded
      </div>
      <div style="font-size:0.76rem; line-height:1.4; color:var(--text-secondary);">
        • <strong>Total Exam Schedules Detected:</strong> <span style="color:#10b981; font-weight:700; font-family:var(--font-mono); font-size:0.88rem;">${totalExams}</span><br>
        • <strong>Technologies:</strong> ${techStr}<br>
        • <strong>Semesters Included:</strong> ${semStr}
      </div>
    `;
    box.style.display = 'block';
  }

  function setupEventListeners() {
    // Auth
    el.adminLoginForm.addEventListener('submit', handleLogin);

    // Books Manager Listeners
    const btnAddBook = document.getElementById('btnAddNewBookModal');
    const bookModal = document.getElementById('bookEditModal');
    const btnCloseBookModal = document.getElementById('btnCloseBookEditModal');
    const btnCancelBookModal = document.getElementById('btnCancelBookEditModal');
    const bookSaveForm = document.getElementById('bookSaveForm');
    const bookSearchInput = document.getElementById('adminBookSearchInput');
    const bookDeptFilter = document.getElementById('adminBookDeptFilter');
    const bookSemFilter = document.getElementById('adminBookSemFilter');
    const btnClearAll = document.getElementById('btnClearAllBooks');

    if (btnAddBook) btnAddBook.addEventListener('click', () => openBookModal(null));
    if (btnCloseBookModal && bookModal) btnCloseBookModal.addEventListener('click', () => bookModal.style.display = 'none');
    if (btnCancelBookModal && bookModal) btnCancelBookModal.addEventListener('click', () => bookModal.style.display = 'none');

    if (btnClearAll) {
      btnClearAll.addEventListener('click', async () => {
        if (!confirm('⚠️ Are you sure you want to completely remove ALL books from the database and Supabase?')) return;
        try {
          const res = await fetch('/api/admin/booklist/clear-all', { method: 'DELETE' });
          if (res.ok) {
            showToast('All books cleared from database and Supabase!', 'success');
            loadAdminBooks();
          }
        } catch (err) {
          showToast('Failed to clear books: ' + err.message, 'error');
        }
      });
    }

    if (bookSearchInput) bookSearchInput.addEventListener('input', renderAdminBooksTable);
    if (bookDeptFilter) bookDeptFilter.addEventListener('change', renderAdminBooksTable);
    if (bookSemFilter) bookSemFilter.addEventListener('change', renderAdminBooksTable);

    if (bookSaveForm && bookModal) {
      bookSaveForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          id: document.getElementById('adminBookId').value || undefined,
          subject_code: document.getElementById('adminBookCode').value.trim(),
          subject_name: document.getElementById('adminBookTitle').value.trim(),
          department: document.getElementById('adminBookDept').value,
          semester: document.getElementById('adminBookSem').value,
          probidhan: document.getElementById('adminBookProbidhan').value,
          theory_credit: parseFloat(document.getElementById('adminBookTheoryCredit').value) || 0,
          practical_credit: parseFloat(document.getElementById('adminBookPracticalCredit').value) || 0,
          total_credit: parseFloat(document.getElementById('adminBookTotalCredit').value) || 3,
          total_marks: parseFloat(document.getElementById('adminBookTotalMarks').value) || 150
        };

        try {
          const res = await fetch('/api/admin/book/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (res.ok) {
            showToast(`Textbook ${payload.subject_code} saved & synced to Supabase!`, 'success');
            bookModal.style.display = 'none';
            bookSaveForm.reset();
            loadAdminBooks();
          }
        } catch (err) {
          showToast('Failed to save textbook.', 'error');
        }
      });
    }


    // Notice Search & Filter Listeners
    const noticeSearchInput = document.getElementById('adminNoticeSearchInput');
    const noticeCatFilter = document.getElementById('adminNoticeCategoryFilter');
    const noticePinFilter = document.getElementById('adminNoticePinnedFilter');

    if (noticeSearchInput) noticeSearchInput.addEventListener('input', renderAdminNoticesTable);
    if (noticeCatFilter) noticeCatFilter.addEventListener('change', renderAdminNoticesTable);
    if (noticePinFilter) noticePinFilter.addEventListener('change', renderAdminNoticesTable);

    // Notice Modal listeners
    const btnAddNotice = document.getElementById('btnAddNewNoticeModal');
    const noticeModal = document.getElementById('noticeCreateModal');
    const btnCloseNoticeModal = document.getElementById('btnCloseNoticeEditModal');
    const btnCancelNoticeModal = document.getElementById('btnCancelNoticeEditModal');
    const noticeSaveForm = document.getElementById('noticeSaveForm');

    // Notice View Details Modal listeners
    const noticeViewModal = document.getElementById('noticeViewModal');
    const btnCloseNoticeViewModal = document.getElementById('btnCloseNoticeViewModal');
    const btnCopyNoticeText = document.getElementById('btnCopyNoticeText');
    const btnEditFromViewNotice = document.getElementById('btnEditFromViewNotice');

    if (btnAddNotice) {
      btnAddNotice.addEventListener('click', () => openEditNoticeModal(null));
    }
    if (btnCloseNoticeModal && noticeModal) {
      btnCloseNoticeModal.addEventListener('click', () => { noticeModal.style.display = 'none'; });
    }
    if (btnCancelNoticeModal && noticeModal) {
      btnCancelNoticeModal.addEventListener('click', () => { noticeModal.style.display = 'none'; });
    }

    if (btnCloseNoticeViewModal && noticeViewModal) {
      btnCloseNoticeViewModal.addEventListener('click', () => { noticeViewModal.style.display = 'none'; });
    }
    if (btnCopyNoticeText) {
      btnCopyNoticeText.addEventListener('click', () => {
        if (currentViewingNotice && currentViewingNotice.description) {
          navigator.clipboard.writeText(`${currentViewingNotice.title}\n\n${currentViewingNotice.description}`);
          showToast('Notice text copied to clipboard!', 'success');
        }
      });
    }
    if (btnEditFromViewNotice) {
      btnEditFromViewNotice.addEventListener('click', () => {
        if (noticeViewModal) noticeViewModal.style.display = 'none';
        if (currentViewingNotice) openEditNoticeModal(currentViewingNotice);
      });
    }

    if (noticeSaveForm && noticeModal) {
      noticeSaveForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          title: document.getElementById('adminNoticeTitle').value.trim(),
          category: document.getElementById('adminNoticeCategory').value,
          is_pinned: document.getElementById('adminNoticePinned').value === 'true',
          description: document.getElementById('adminNoticeDescription').value.trim()
        };

        try {
          const res = await fetch('/api/admin/notice/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (res.ok) {
            showToast('Notice published and synced to Supabase!', 'success');
            noticeModal.style.display = 'none';
            noticeSaveForm.reset();
            loadAdminNotices();
          }
        } catch (err) {
          showToast('Failed to save notice.', 'error');
        }
      });
    }

    el.btnLogout.addEventListener('click', handleLogout);

    // Sidebar View Routing
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-view')));
    });

    // Mobile Sidebar Drawer
    const openSidebar = () => {
      el.adminSidebar.classList.add('open');
      if (el.sidebarBackdrop) el.sidebarBackdrop.classList.add('active');
    };
    const closeSidebar = () => {
      el.adminSidebar.classList.remove('open');
      if (el.sidebarBackdrop) el.sidebarBackdrop.classList.remove('active');
    };

    if (el.btnToggleSidebar) {
      el.btnToggleSidebar.addEventListener('click', () => {
        if (el.adminSidebar.classList.contains('open')) closeSidebar();
        else openSidebar();
      });
    }
    if (el.btnCloseSidebar) el.btnCloseSidebar.addEventListener('click', closeSidebar);
    if (el.sidebarBackdrop) el.sidebarBackdrop.addEventListener('click', closeSidebar);

    // Overview buttons
    el.btnQuickSync.addEventListener('click', () => switchView('view-sync'));
    el.btnRefreshAdminData.addEventListener('click', loadAdminDashboard);

    // 4-Column KPI Stats Card click filters
    document.querySelectorAll('.cand-kpi-item').forEach(item => {
      item.addEventListener('click', () => {
        const st = item.getAttribute('data-status');
        if (st) {
          document.querySelectorAll('.cand-kpi-item').forEach(b => b.classList.remove('active'));
          item.classList.add('active');
          if (el.candStatusFilter) el.candStatusFilter.value = st;
          state.candPage = 1;
          loadCandidates();
        } else if (item.id === 'candKpiSyncBtn') {
          switchView('view-sync');
        }
      });
    });

    const btnAddCandDesk = document.getElementById('btnAddNewCandidateModalDesk');
    if (btnAddCandDesk) {
      btnAddCandDesk.addEventListener('click', () => openEditCandidateModal(null));
    }

    const btnFilterSheet = document.getElementById('btnToggleCandFilterSheet');
    if (btnFilterSheet) {
      btnFilterSheet.addEventListener('click', () => {
        const current = el.candStatusFilter ? el.candStatusFilter.value : 'all';
        const next = current === 'all' ? 'passed' : (current === 'passed' ? 'referred' : 'all');
        if (el.candStatusFilter) el.candStatusFilter.value = next;
        document.querySelectorAll('.cand-kpi-item').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-status') === next);
        });
        showToast(`Filtered: ${next.toUpperCase()}`, 'info');
        state.candPage = 1;
        loadCandidates();
      });
    }

    // Candidate search & pagination
    if (el.btnFilterCandidates) {
      el.btnFilterCandidates.addEventListener('click', () => {
        state.candPage = 1;
        loadCandidates();
      });
    }
    if (el.candSearchInput) {
      el.candSearchInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') {
          state.candPage = 1;
          loadCandidates();
        }
      });
      el.candSearchInput.addEventListener('input', () => {
        state.candPage = 1;
        loadCandidates();
      });
    }
    if (el.btnPrevPage) {
      el.btnPrevPage.addEventListener('click', () => {
        if (state.candPage > 1) {
          state.candPage--;
          loadCandidates();
        }
      });
    }
    if (el.btnNextPage) {
      el.btnNextPage.addEventListener('click', () => {
        state.candPage++;
        loadCandidates();
      });
    }
    const btnAddModal = document.getElementById('btnAddNewCandidateModal');
    if (btnAddModal) {
      btnAddModal.addEventListener('click', () => openEditCandidateModal(null));
    }

    // Modal
    if (el.btnCloseCandModal) el.btnCloseCandModal.addEventListener('click', closeCandidateModal);
    if (el.btnCancelCandModal) el.btnCancelCandModal.addEventListener('click', closeCandidateModal);
    if (el.candEditForm) el.candEditForm.addEventListener('submit', saveCandidateRecord);

    // Institutes
    el.adminInstSearch.addEventListener('input', () => renderAdminInstitutes(state.institutes));
    el.adminDistrictFilter.addEventListener('change', () => renderAdminInstitutes(state.institutes));

    // Subjects
    el.subjectSearchInput.addEventListener('input', () => renderSubjectsTable(state.subjects));
    el.btnAddSubjectBtn.addEventListener('click', () => {
      const code = prompt('Enter 5-digit BTEB subject code:');
      if (code && code.trim()) {
        const name = prompt(`Enter subject title for code ${code}:`);
        if (name && name.trim()) {
          window.editSubjectCode(code.trim(), name.trim());
        }
      }
    });

    // Sync
    el.btnTriggerFullSync.addEventListener('click', triggerFullSync);
    el.btnRefreshAuditLogs.addEventListener('click', loadAuditLogs);

    // Dropzone upload
    el.btnAdminBrowseFile.addEventListener('click', () => el.adminFileInput.click());
    el.adminFileInput.addEventListener('change', handleFileUpload);
  }

  async function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    el.adminUploadProgress.style.display = 'block';
    el.adminProgressBar.style.width = '30%';
    el.adminProgressStatus.textContent = `Reading ${file.name}...`;

    const reader = new FileReader();
    reader.onload = async function (evt) {
      try {
        const text = evt.target.result;
        let jsonData = null;
        if (file.name.endsWith('.json')) {
          jsonData = JSON.parse(text);
        } else {
          showToast('Please upload converted_results.json file.', 'error');
          el.adminUploadProgress.style.display = 'none';
          return;
        }

        el.adminProgressBar.style.width = '60%';
        el.adminProgressStatus.textContent = 'Uploading records to server & Supabase...';

        const res = await fetch('/api/upload-json', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(jsonData)
        });

        if (res.ok) {
          el.adminProgressBar.style.width = '100%';
          el.adminProgressStatus.textContent = '✓ Upload and cloud sync complete!';
          showToast(`Successfully processed and uploaded records!`, 'success');
          setTimeout(() => {
            el.adminUploadProgress.style.display = 'none';
            loadAdminDashboard();
          }, 2000);
        }
      } catch (err) {
        showToast('Error parsing file: ' + err.message, 'error');
        el.adminUploadProgress.style.display = 'none';
      }
    };
    reader.readAsText(file);
  }

  // Window helper
  window.switchAdminView = switchView;

  // Run on load
  document.addEventListener('DOMContentLoaded', init);
})();

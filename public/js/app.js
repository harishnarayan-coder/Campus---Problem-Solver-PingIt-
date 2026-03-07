// ===== APP ROUTER & INITIALIZATION =====

// --- View Management ---
const AUTH_VIEWS = ['viewLanding', 'viewStudentLogin', 'viewStudentRegister', 'viewAdminLogin', 'viewAdminRegister'];

// Map from hash routes to view IDs
const ROUTE_MAP = {
    'dashboard': 'viewStudentDashboard',
    'report': 'viewSubmitComplaint',
    'mycomplaints': 'viewMyComplaints',
    'profile': 'viewProfile',
    'admin': 'viewAdminDashboard',
    'admin-complaints': 'viewAdminComplaints',
    'analytics': 'viewAnalytics'
};

// Reverse map: viewId → hash
const VIEW_TO_ROUTE = {};
Object.entries(ROUTE_MAP).forEach(([hash, viewId]) => VIEW_TO_ROUTE[viewId] = hash);

function showView(viewId) {
    // Role-Based Access Control (RBAC) routing check
    if (currentUser && !AUTH_VIEWS.includes(viewId)) {
        if (currentUser.role === 'admin' && ['viewStudentDashboard', 'viewSubmitComplaint', 'viewMyComplaints'].includes(viewId)) {
            if (typeof showToast === 'function') showToast('Admins cannot access student pages.', 'error');
            viewId = 'viewAdminDashboard';
        } else if (currentUser.role === 'student' && ['viewAdminDashboard', 'viewAdminComplaints', 'viewAnalytics'].includes(viewId)) {
            if (typeof showToast === 'function') showToast('Students cannot access admin pages.', 'error');
            viewId = 'viewStudentDashboard';
        }
    }

    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const view = document.getElementById(viewId);
    if (view) view.classList.add('active');

    // Hide navbar on auth/landing pages, show on app pages
    const navbar = document.getElementById('navbar');
    navbar.style.display = AUTH_VIEWS.includes(viewId) ? 'none' : 'flex';

    // Update URL hash for app views (not auth views)
    if (currentUser && !AUTH_VIEWS.includes(viewId)) {
        const route = VIEW_TO_ROUTE[viewId];
        if (route && window.location.hash !== '#' + route) {
            history.replaceState(null, '', '#' + route);
        }
    }

    // Load data when switching views
    if (currentUser) {
        if (viewId === 'viewStudentDashboard') loadStudentDashboard();
        else if (viewId === 'viewMyComplaints') loadMyComplaints();
        else if (viewId === 'viewAdminDashboard') loadAdminDashboard();
        else if (viewId === 'viewAdminComplaints') loadAdminComplaints();
        else if (viewId === 'viewAnalytics') loadAnalytics();
        else if (viewId === 'viewProfile') loadProfile();
    }
}

// --- Get view from current URL hash ---
function getViewFromHash() {
    const hash = window.location.hash.replace('#', '');
    return ROUTE_MAP[hash] || null;
}

// --- Nav Click Handler ---
function navTo(viewId, el) {
    if (event) event.preventDefault();
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
    if (el) el.classList.add('active');
    showView(viewId);
}

// --- Sync active nav link with current view ---
function syncNavActiveLink(viewId) {
    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(a => {
        const onclick = a.getAttribute('onclick') || '';
        if (onclick.includes(viewId)) {
            a.classList.add('active');
        } else {
            a.classList.remove('active');
        }
    });
}

// --- Close modals on overlay click ---
document.addEventListener('click', function (e) {
    if (e.target.classList.contains('modal-overlay')) {
        e.target.classList.remove('active');
    }
});

// --- Keyboard shortcuts ---
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
    }
});

// --- Listen for hash changes (browser back/forward) ---
window.addEventListener('hashchange', function () {
    if (!currentUser) return;
    const viewId = getViewFromHash();
    if (viewId) {
        showView(viewId);
        syncNavActiveLink(viewId);
    }
});

// --- App Initialization ---
async function initApp() {
    try {
        showLoading();
        await initSupabase();
        const hasSession = await checkSession();
        if (!hasSession) {
            showView('viewLanding');
        }
    } catch (err) {
        console.error('App init error:', err);
        window.DEMO_MODE = true;
        showView('viewLanding');
    } finally {
        hideLoading();
    }
}

// Start app
initApp();

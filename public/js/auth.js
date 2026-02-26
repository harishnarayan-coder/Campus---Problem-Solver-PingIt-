// ===== AUTHENTICATION MODULE =====

let currentUser = null;

// --- Login (role-aware) ---
async function handleLogin(e, role) {
    e.preventDefault();
    const prefix = role === 'admin' ? 'adminLogin' : 'studentLogin';
    const email = document.getElementById(prefix + 'Email').value.trim();
    const password = document.getElementById(prefix + 'Password').value;
    showLoading();

    if (window.DEMO_MODE) {
        const demoUser = DEMO_USERS[email];
        if (demoUser && demoUser.role === role) {
            currentUser = { ...demoUser };
            sessionStorage.setItem('demo_user', JSON.stringify(currentUser));
            hideLoading();
            showToast(`Welcome back, ${currentUser.full_name}!`, 'success');
            onAuthSuccess();
        } else if (demoUser && demoUser.role !== role) {
            hideLoading();
            showToast(`This account is registered as ${demoUser.role}, not ${role}`, 'error');
        } else {
            // Auto-register in demo mode
            currentUser = { id: 'demo-' + Date.now(), email, full_name: email.split('@')[0], role };
            DEMO_USERS[email] = currentUser;
            sessionStorage.setItem('demo_user', JSON.stringify(currentUser));
            hideLoading();
            showToast(`Welcome, ${currentUser.full_name}!`, 'success');
            onAuthSuccess();
        }
        return;
    }

    try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const { data: profile } = await supabaseClient.from('profiles').select('*').eq('id', data.user.id).single();
        if (profile && profile.role !== role) {
            await supabaseClient.auth.signOut();
            hideLoading();
            showToast(`This account is registered as ${profile.role}, not ${role}`, 'error');
            return;
        }
        currentUser = profile;
        hideLoading();
        showToast(`Welcome back, ${currentUser.full_name}!`, 'success');
        onAuthSuccess();
    } catch (err) {
        hideLoading();
        showToast(err.message || 'Login failed', 'error');
    }
}

// --- Register (role-aware) ---
async function handleRegister(e, role) {
    e.preventDefault();
    if (role === 'admin') {
        showToast('Admin accounts must be created manually by the system owner.', 'error');
        return;
    }
    const prefix = role === 'admin' ? 'adminReg' : 'studentReg';
    const name = document.getElementById(prefix + 'Name').value.trim();
    const email = document.getElementById(prefix + 'Email').value.trim();
    const password = document.getElementById(prefix + 'Password').value;
    showLoading();

    if (window.DEMO_MODE) {
        currentUser = { id: 'demo-' + Date.now(), email, full_name: name, role };
        DEMO_USERS[email] = currentUser;
        sessionStorage.setItem('demo_user', JSON.stringify(currentUser));
        hideLoading();
        showToast('Account created successfully!', 'success');
        onAuthSuccess();
        return;
    }

    try {
        const { data, error } = await supabaseClient.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: name
                }
            }
        });
        if (error) throw error;

        currentUser = { id: data.user.id, full_name: name, email, role };
        hideLoading();
        showToast('Account created successfully!', 'success');
        onAuthSuccess();
    } catch (err) {
        hideLoading();
        showToast(err.message || 'Registration failed', 'error');
    }
}

// --- Logout ---
async function handleLogout() {
    if (!window.DEMO_MODE && supabaseClient) {
        await supabaseClient.auth.signOut();
    }
    currentUser = null;
    sessionStorage.removeItem('demo_user');
    history.replaceState(null, '', window.location.pathname);
    showView('viewLanding');
    updateNavbar(null);
    showToast('Logged out successfully', 'info');
}

// --- Auth Success Handler ---
function onAuthSuccess() {
    updateNavbar(currentUser);

    // Check URL hash for the view to restore
    const hashView = getViewFromHash();

    if (currentUser.role === 'admin') {
        const allowed = ['viewAdminDashboard', 'viewAdminComplaints', 'viewAnalytics', 'viewProfile'];
        const targetView = (hashView && allowed.includes(hashView)) ? hashView : 'viewAdminDashboard';
        showView(targetView);
        syncNavActiveLink(targetView);
    } else {
        const allowed = ['viewStudentDashboard', 'viewSubmitComplaint', 'viewMyComplaints', 'viewProfile'];
        const targetView = (hashView && allowed.includes(hashView)) ? hashView : 'viewStudentDashboard';
        showView(targetView);
        syncNavActiveLink(targetView);
    }
}

// --- Check Saved Session ---
async function checkSession() {
    const saved = sessionStorage.getItem('demo_user');
    if (saved) {
        try {
            currentUser = JSON.parse(saved);
            if (window.DEMO_MODE || !supabaseClient) {
                onAuthSuccess();
                return true;
            }
        } catch (e) {
            sessionStorage.removeItem('demo_user');
        }
    }

    if (supabaseClient) {
        try {
            const { data: { session } } = await supabaseClient.auth.getSession();
            if (session) {
                const { data: profile } = await supabaseClient.from('profiles').select('*').eq('id', session.user.id).single();
                if (profile) {
                    currentUser = profile;
                    onAuthSuccess();
                    return true;
                }
            }
        } catch (e) {
            console.log('No active session');
        }
    }
    return false;
}

// --- Update Navbar ---
function updateNavbar(user) {
    const navLinks = document.getElementById('navLinks');
    const navUser = document.getElementById('navUser');
    const userAvatar = document.getElementById('userAvatar');

    if (!user) {
        navLinks.innerHTML = '';
        navUser.style.display = 'none';
        return;
    }

    navUser.style.display = 'flex';
    userAvatar.textContent = user.full_name.charAt(0).toUpperCase();

    if (user.role === 'admin') {
        navLinks.innerHTML = `
            <a href="#" class="active" onclick="navTo('viewAdminDashboard',this)"><i class="ph ph-squares-four"></i> Dashboard</a>
            <a href="#" onclick="navTo('viewAdminComplaints',this)"><i class="ph ph-files"></i> Complaints</a>
            <a href="#" onclick="navTo('viewAnalytics',this)"><i class="ph ph-trend-up"></i> Analytics</a>
            <a href="#" onclick="navTo('viewProfile',this)"><i class="ph ph-user-circle"></i> Profile</a>
        `;
    } else {
        navLinks.innerHTML = `
            <a href="#" class="active" onclick="navTo('viewStudentDashboard',this)"><i class="ph ph-chart-bar"></i> Dashboard</a>
            <a href="#" onclick="navTo('viewSubmitComplaint',this)"><i class="ph ph-plus-circle"></i> Report</a>
            <a href="#" onclick="navTo('viewMyComplaints',this)"><i class="ph ph-list-dashes"></i> My Complaints</a>
            <a href="#" onclick="navTo('viewProfile',this)"><i class="ph ph-user-circle"></i> Profile</a>
        `;
    }
}

// --- Load Profile ---
async function loadProfile() {
    if (!currentUser) return;

    document.getElementById('profileAvatar').textContent = currentUser.full_name.charAt(0).toUpperCase();
    document.getElementById('profileName').textContent = currentUser.full_name;
    document.getElementById('profileEmail').textContent = currentUser.email;
    document.getElementById('profileId').textContent = currentUser.id;

    const roleBadge = currentUser.role === 'admin'
        ? '<span class="badge badge-resolved" style="font-size:0.9rem"><i class="ph ph-shield-check"></i> Administrator</span>'
        : '<span class="badge badge-progress" style="font-size:0.9rem"><i class="ph ph-student"></i> Student</span>';
    document.getElementById('profileRole').innerHTML = roleBadge;

    // Load stats
    let statsHtml = '';
    if (currentUser.role === 'student') {
        const complaints = await getMyComplaints();
        const resolved = complaints.filter(c => c.status === 'resolved').length;
        statsHtml = `
            <div style="display:flex;gap:1.5rem;justify-content:center;flex-wrap:wrap;margin-top:0.5rem">
                <div><span style="font-size:1.5rem;font-weight:700;color:var(--accent-1)">${complaints.length}</span><div style="font-size:0.8rem;color:var(--text-muted)">Total Complaints</div></div>
                <div><span style="font-size:1.5rem;font-weight:700;color:var(--accent-green)">${resolved}</span><div style="font-size:0.8rem;color:var(--text-muted)">Resolved</div></div>
                <div><span style="font-size:1.5rem;font-weight:700;color:var(--accent-amber)">${complaints.length - resolved}</span><div style="font-size:0.8rem;color:var(--text-muted)">Active</div></div>
            </div>`;
    } else {
        const complaints = await getAllComplaints();
        const resolved = complaints.filter(c => c.status === 'resolved').length;
        statsHtml = `
            <div style="display:flex;gap:1.5rem;justify-content:center;flex-wrap:wrap;margin-top:0.5rem">
                <div><span style="font-size:1.5rem;font-weight:700;color:var(--accent-1)">${complaints.length}</span><div style="font-size:0.8rem;color:var(--text-muted)">Total Complaints</div></div>
                <div><span style="font-size:1.5rem;font-weight:700;color:var(--accent-green)">${resolved}</span><div style="font-size:0.8rem;color:var(--text-muted)">Resolved</div></div>
                <div><span style="font-size:1.5rem;font-weight:700;color:var(--accent-amber)">${complaints.length > 0 ? Math.round(resolved / complaints.length * 100) : 0}%</span><div style="font-size:0.8rem;color:var(--text-muted)">Resolution Rate</div></div>
            </div>`;
    }
    document.getElementById('profileStats').innerHTML = statsHtml;
}

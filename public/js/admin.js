// ===== ADMIN MODULE =====

let adminFilter = 'all';
const STAFF_OPTIONS = ['Tech Team', 'IT Support', 'Plumbing Team', 'Electrical Team', 'Housekeeping', 'Security'];

// --- Load Admin Dashboard ---
async function loadAdminDashboard() {
    const complaints = await getAllComplaints();
    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'pending').length;
    const inProgress = complaints.filter(c => c.status === 'in_progress').length;
    const resolved = complaints.filter(c => c.status === 'resolved').length;

    document.getElementById('adminStats').innerHTML = `
        <div class="stat-card animate-in stagger-1">
            <div class="stat-icon blue"><i class="ph ph-file-text"></i></div>
            <div class="stat-value">${total}</div>
            <div class="stat-label">Total Complaints</div>
        </div>
        <div class="stat-card animate-in stagger-2">
            <div class="stat-icon amber"><i class="ph ph-hourglass"></i></div>
            <div class="stat-value">${pending}</div>
            <div class="stat-label">Pending</div>
        </div>
        <div class="stat-card animate-in stagger-3">
            <div class="stat-icon purple"><i class="ph ph-arrows-clockwise"></i></div>
            <div class="stat-value">${inProgress}</div>
            <div class="stat-label">In Progress</div>
        </div>
        <div class="stat-card animate-in stagger-4">
            <div class="stat-icon green"><i class="ph ph-check-circle"></i></div>
            <div class="stat-value">${resolved}</div>
            <div class="stat-label">Resolved</div>
        </div>
    `;

    // Charts
    renderAdminCharts(complaints);

    // Recent complaints
    const recent = complaints.slice(0, 5);
    document.getElementById('adminRecentComplaints').innerHTML = recent.length
        ? recent.map(c => renderAdminComplaintCard(c)).join('')
        : '<div class="empty-state"><div class="empty-icon"><i class="ph ph-mailbox"></i></div><h3>No complaints</h3></div>';
}

// --- Get All Complaints ---
async function getAllComplaints() {
    if (window.DEMO_MODE) {
        return [...DEMO_COMPLAINTS].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    try {
        const { data, error } = await supabaseClient
            .from('complaints')
            .select('*, profiles(full_name)')
            .order('created_at', { ascending: false });
        if (error) throw error;
        return (data || []).map(c => ({ ...c, user_name: c.profiles?.full_name || 'Unknown' }));
    } catch (err) {
        showToast('Failed to load complaints', 'error');
        return [];
    }
}

// --- Render Admin Charts ---
function renderAdminCharts(complaints) {
    const container = document.getElementById('adminCharts');
    if (!container) return;

    // Category distribution
    const categories = ['wifi', 'washroom', 'classroom', 'electrical', 'plumbing', 'other'];
    const catCounts = categories.map(cat => complaints.filter(c => c.category === cat).length);
    const maxCat = Math.max(...catCounts, 1);
    const colors = ['bar-purple', 'bar-blue', 'bar-green', 'bar-amber', 'bar-purple', 'bar-blue'];

    let catBars = categories.map((cat, i) => `
        <div class="chart-bar-item">
            <div class="chart-bar-label">${getCategoryIcon(cat)} ${getCategoryName(cat)}</div>
            <div class="chart-bar-track"><div class="chart-bar-fill ${colors[i]}" style="width:${(catCounts[i] / maxCat * 100)}%">${catCounts[i]}</div></div>
            <div class="chart-bar-value">${catCounts[i]}</div>
        </div>
    `).join('');

    // Status donut
    const statusCounts = {
        pending: complaints.filter(c => c.status === 'pending').length,
        in_progress: complaints.filter(c => c.status === 'in_progress').length,
        resolved: complaints.filter(c => c.status === 'resolved').length
    };
    const total = Math.max(complaints.length, 1);
    const donutData = [
        { label: 'Pending', count: statusCounts.pending, color: '#f59e0b' },
        { label: 'In Progress', count: statusCounts.in_progress, color: '#3b82f6' },
        { label: 'Resolved', count: statusCounts.resolved, color: '#10b981' }
    ];
    let offset = 0;
    const circumference = 2 * Math.PI * 56;
    let circles = donutData.map(d => {
        const pct = d.count / total;
        const dashLen = pct * circumference;
        const dashOff = offset * circumference;
        const svg = `<circle cx="80" cy="80" r="56" fill="none" stroke="${d.color}" stroke-width="16" stroke-dasharray="${dashLen} ${circumference - dashLen}" stroke-dashoffset="-${dashOff}" />`;
        offset += pct;
        return svg;
    }).join('');

    let legend = donutData.map(d =>
        `<div class="donut-legend-item"><div class="donut-legend-color" style="background:${d.color}"></div>${d.label}: ${d.count}</div>`
    ).join('');

    container.innerHTML = `
        <div class="chart-card">
            <h3><i class="ph ph-chart-bar"></i> Complaints by Category</h3>
            <div class="chart-bar-container">${catBars}</div>
        </div>
        <div class="chart-card">
            <h3><i class="ph ph-chart-pie"></i> Status Distribution</h3>
            <div class="donut-chart">
                <svg class="donut-svg" viewBox="0 0 160 160">${circles}</svg>
                <div class="donut-legend">${legend}</div>
            </div>
        </div>
    `;
}

// --- Load Admin Complaints List ---
async function loadAdminComplaints() {
    const complaints = await getAllComplaints();
    renderAdminComplaintsList(complaints);
}

function renderAdminComplaintsList(complaints) {
    let filtered = complaints;
    if (adminFilter !== 'all') filtered = complaints.filter(c => c.status === adminFilter);
    const searchTerm = (document.getElementById('adminSearch')?.value || '').toLowerCase();
    if (searchTerm) {
        filtered = filtered.filter(c =>
            c.description.toLowerCase().includes(searchTerm) ||
            c.location.toLowerCase().includes(searchTerm) ||
            c.category.toLowerCase().includes(searchTerm) ||
            (c.user_name || '').toLowerCase().includes(searchTerm)
        );
    }
    const container = document.getElementById('adminComplaintsList');
    container.innerHTML = filtered.length
        ? filtered.map(c => renderAdminComplaintCard(c)).join('')
        : '<div class="empty-state"><div class="empty-icon"><i class="ph ph-magnifying-glass"></i></div><h3>No complaints found</h3></div>';
}

function setAdminFilter(btn, filter) {
    adminFilter = filter;
    document.querySelectorAll('#viewAdminComplaints .filter-chip').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadAdminComplaints();
}
function filterAdminComplaints() { loadAdminComplaints(); }

// --- Render Admin Complaint Card ---
function renderAdminComplaintCard(c) {
    const staffSelect = STAFF_OPTIONS.map(s =>
        `<option value="${s}" ${c.assigned_to === s ? 'selected' : ''}>${s}</option>`
    ).join('');

    return `
    <div class="complaint-card ${getPriorityClass(c.priority)}">
        <div class="complaint-header">
            <div>
                <div class="complaint-title">${getCategoryIcon(c.category)} ${getCategoryName(c.category)} Issue</div>
                <div class="complaint-meta">
                    <span><i class="ph ph-user"></i> ${c.user_name || 'Student'}</span>
                    <span><i class="ph ph-map-pin"></i> ${c.location}</span>
                    <span><i class="ph ph-clock"></i> ${timeAgo(c.created_at)}</span>
                    <span><span class="priority-dot ${c.priority}"></span> ${c.priority}</span>
                </div>
            </div>
            ${getStatusBadge(c.status)}
        </div>
        <div class="complaint-desc">${c.description}</div>
        <div class="complaint-footer" style="gap:0.5rem">
            <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
                <select class="form-control btn-sm" style="width:auto;padding:.3rem .6rem;font-size:.8rem" onchange="assignStaff('${c.id}',this.value)" onclick="event.stopPropagation()">
                    <option value="">Assign Staff...</option>
                    ${staffSelect}
                </select>
                <select class="form-control btn-sm" style="width:auto;padding:.3rem .6rem;font-size:.8rem" onchange="updateStatus('${c.id}',this.value)" onclick="event.stopPropagation()">
                    <option value="pending" ${c.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="in_progress" ${c.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                    <option value="resolved" ${c.status === 'resolved' ? 'selected' : ''}>Resolved</option>
                    <option value="rejected" ${c.status === 'rejected' ? 'selected' : ''}>Rejected</option>
                </select>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="openComplaintModal('${c.id}')"><i class="ph ph-eye"></i> View</button>
        </div>
    </div>`;
}

// --- Update Complaint Status ---
async function updateStatus(id, newStatus) {
    if (window.DEMO_MODE) {
        const c = DEMO_COMPLAINTS.find(x => x.id === id);
        if (c) {
            c.status = newStatus;
            c.updated_at = new Date().toISOString();
            if (newStatus === 'resolved') c.resolved_at = new Date().toISOString();
        }
        showToast(`Status updated to ${newStatus.replace('_', ' ')}`, 'success');
        return;
    }
    try {
        const updates = { status: newStatus, updated_at: new Date().toISOString() };
        if (newStatus === 'resolved') updates.resolved_at = new Date().toISOString();
        const { error } = await supabaseClient.from('complaints').update(updates).eq('id', id);
        if (error) throw error;
        showToast(`Status updated to ${newStatus.replace('_', ' ')}`, 'success');
    } catch (err) { showToast('Failed to update status', 'error'); }
}

// --- Assign Staff ---
async function assignStaff(id, staff) {
    if (window.DEMO_MODE) {
        const c = DEMO_COMPLAINTS.find(x => x.id === id);
        if (c) { c.assigned_to = staff; c.updated_at = new Date().toISOString(); }
        if (staff) showToast(`Assigned to ${staff}`, 'success');
        return;
    }
    try {
        const { error } = await supabaseClient.from('complaints').update({ assigned_to: staff, updated_at: new Date().toISOString() }).eq('id', id);
        if (error) throw error;
        if (staff) showToast(`Assigned to ${staff}`, 'success');
    } catch (err) { showToast('Failed to assign staff', 'error'); }
}

// --- Analytics ---
async function loadAnalytics() {
    const complaints = await getAllComplaints();
    const total = complaints.length;
    const resolved = complaints.filter(c => c.status === 'resolved').length;
    const avgTime = resolved > 0
        ? complaints.filter(c => c.resolved_at).reduce((sum, c) => sum + (new Date(c.resolved_at) - new Date(c.created_at)), 0) / resolved / 3600000
        : 0;

    // Find most reported location
    const locCounts = {};
    complaints.forEach(c => { locCounts[c.location] = (locCounts[c.location] || 0) + 1; });
    const topLocation = Object.entries(locCounts).sort((a, b) => b[1] - a[1])[0];

    document.getElementById('analyticsStats').innerHTML = `
        <div class="stat-card animate-in stagger-1">
            <div class="stat-icon blue"><i class="ph ph-file-text"></i></div>
            <div class="stat-value">${total}</div>
            <div class="stat-label">Total Complaints</div>
        </div>
        <div class="stat-card animate-in stagger-2">
            <div class="stat-icon green"><i class="ph ph-trend-up"></i></div>
            <div class="stat-value">${total > 0 ? Math.round(resolved / total * 100) : 0}%</div>
            <div class="stat-label">Resolution Rate</div>
        </div>
        <div class="stat-card animate-in stagger-3">
            <div class="stat-icon cyan"><i class="ph ph-timer"></i></div>
            <div class="stat-value">${avgTime.toFixed(1)}h</div>
            <div class="stat-label">Avg Resolution Time</div>
        </div>
        <div class="stat-card animate-in stagger-4">
            <div class="stat-icon red"><i class="ph ph-map-pin"></i></div>
            <div class="stat-value" style="font-size:1.2rem">${topLocation ? topLocation[0] : 'N/A'}</div>
            <div class="stat-label">Most Reported Area</div>
        </div>
    `;

    // Location breakdown chart
    const locEntries = Object.entries(locCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxLoc = Math.max(...locEntries.map(e => e[1]), 1);
    const locBars = locEntries.map((e, i) => {
        const colors = ['bar-purple', 'bar-blue', 'bar-green', 'bar-amber', 'bar-purple', 'bar-blue'];
        return `<div class="chart-bar-item"><div class="chart-bar-label">${e[0]}</div><div class="chart-bar-track"><div class="chart-bar-fill ${colors[i % colors.length]}" style="width:${e[1] / maxLoc * 100}%">${e[1]}</div></div><div class="chart-bar-value">${e[1]}</div></div>`;
    }).join('');

    // Priority breakdown
    const priCounts = { high: complaints.filter(c => c.priority === 'high').length, medium: complaints.filter(c => c.priority === 'medium').length, low: complaints.filter(c => c.priority === 'low').length };
    const maxPri = Math.max(...Object.values(priCounts), 1);
    const priBars = [
        { label: 'High', count: priCounts.high, cls: 'bar-amber' },
        { label: 'Medium', count: priCounts.medium, cls: 'bar-purple' },
        { label: 'Low', count: priCounts.low, cls: 'bar-green' }
    ].map(p => `<div class="chart-bar-item"><div class="chart-bar-label">${p.label}</div><div class="chart-bar-track"><div class="chart-bar-fill ${p.cls}" style="width:${p.count / maxPri * 100}%">${p.count}</div></div><div class="chart-bar-value">${p.count}</div></div>`).join('');

    document.getElementById('analyticsCharts').innerHTML = `
        <div class="chart-card"><h3><i class="ph ph-map-pin"></i> Top Reported Locations</h3><div class="chart-bar-container">${locBars}</div></div>
        <div class="chart-card"><h3><i class="ph ph-lightning"></i> Priority Distribution</h3><div class="chart-bar-container">${priBars}</div></div>
    `;
}

// ===== UTILITY FUNCTIONS =====

// --- Toast Notifications ---
// --- Toast Notifications ---
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const icons = {
        success: '<i class="ph ph-check-circle"></i>',
        error: '<i class="ph ph-warning-circle"></i>',
        warning: '<i class="ph ph-warning"></i>',
        info: '<i class="ph ph-info"></i>'
    };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type] || ''} ${message}</span><button class="toast-close" onclick="this.parentElement.remove()">✕</button>`;
    container.appendChild(toast);
    setTimeout(() => { if (toast.parentElement) toast.remove(); }, 4000);
}

// --- Loading Overlay ---
function showLoading() { document.getElementById('loadingOverlay').classList.add('active'); }
function hideLoading() { document.getElementById('loadingOverlay').classList.remove('active'); }

// --- Date Formatting ---
function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
function formatDateTime(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function timeAgo(dateStr) {
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return formatDate(dateStr);
}

// --- Priority Helpers ---
function getPriorityBadge(priority) {
    // Icons moved to CSS or handled via classes, just text here or simple HTML
    const map = {
        high: '<span style="color:#ef4444;display:inline-flex;align-items:center;gap:4px"><i class="ph ph-warning"></i> High</span>',
        medium: '<span style="color:#f59e0b;display:inline-flex;align-items:center;gap:4px"><i class="ph ph-warning"></i> Medium</span>',
        low: '<span style="color:#10b981;display:inline-flex;align-items:center;gap:4px"><i class="ph ph-check"></i> Low</span>'
    };
    return map[priority] || priority;
}
function getPriorityClass(priority) {
    return `priority-${priority}-card`;
}

// --- Status Helpers ---
function getStatusBadge(status) {
    const map = {
        pending: '<span class="badge badge-pending"><i class="ph ph-hourglass"></i> Pending</span>',
        in_progress: '<span class="badge badge-progress"><i class="ph ph-arrows-clockwise"></i> In Progress</span>',
        resolved: '<span class="badge badge-resolved"><i class="ph ph-check-circle"></i> Resolved</span>',
        rejected: '<span class="badge badge-rejected"><i class="ph ph-x-circle"></i> Rejected</span>'
    };
    return map[status] || status;
}

// --- Category Helpers ---
function getCategoryIcon(cat) {
    const map = {
        wifi: '<i class="ph ph-wifi-high"></i>',
        washroom: '<i class="ph ph-drop"></i>',
        classroom: '<i class="ph ph-chalkboard"></i>',
        electrical: '<i class="ph ph-lightbulb"></i>',
        plumbing: '<i class="ph ph-wrench"></i>',
        other: '<i class="ph ph-clipboard-text"></i>'
    };
    return map[cat] || '<i class="ph ph-clipboard-text"></i>';
}
function getCategoryName(cat) {
    return cat.charAt(0).toUpperCase() + cat.slice(1);
}

// --- Status Timeline HTML ---
function getStatusTimeline(status) {
    const steps = ['pending', 'in_progress', 'resolved'];
    const currentIdx = steps.indexOf(status);
    let html = '<div class="status-timeline">';
    const labels = ['Submitted', 'In Progress', 'Resolved'];
    const icons = ['<i class="ph ph-paper-plane-right"></i>', '<i class="ph ph-arrows-clockwise"></i>', '<i class="ph ph-check"></i>'];

    steps.forEach((s, i) => {
        let cls = '';
        if (i < currentIdx) cls = 'completed';
        else if (i === currentIdx) cls = 'active';

        html += `<div class="timeline-step ${cls}">
            <div class="step-dot">${icons[i]}</div>
            <span class="step-label">${labels[i]}</span>
        </div>`;
    });
    html += '</div>';
    return html;
}

// --- File Preview ---
function previewFile(input) {
    const preview = document.getElementById('filePreview');
    preview.innerHTML = '';
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function (e) {
            preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
        };
        reader.readAsDataURL(input.files[0]);
    }
}

// --- Demo Data ---
const DEMO_USERS = {
    'student@campus.edu': { id: 'demo-student-1', email: 'student@campus.edu', full_name: 'Harish Kumar', role: 'student' },
    'admin@campus.edu': { id: 'demo-admin-1', email: 'admin@campus.edu', full_name: 'Admin User', role: 'admin' }
};

let DEMO_COMPLAINTS = [
    { id: 'c1', user_id: 'demo-student-1', category: 'wifi', location: 'Block A, Room 105', description: 'WiFi connectivity is extremely slow in the computer lab. Students are unable to access online resources for assignments.', priority: 'high', status: 'in_progress', assigned_to: 'Tech Team', admin_notes: 'Router replacement scheduled', created_at: new Date(Date.now() - 86400000 * 2).toISOString(), updated_at: new Date(Date.now() - 86400000).toISOString(), resolved_at: null, image_url: null, user_name: 'Harish Kumar' },
    { id: 'c2', user_id: 'demo-student-1', category: 'electrical', location: 'Block B, Corridor 2', description: 'Three tube lights are not working in the second floor corridor. The area is very dark during evening hours.', priority: 'medium', status: 'pending', assigned_to: null, admin_notes: null, created_at: new Date(Date.now() - 86400000).toISOString(), updated_at: new Date(Date.now() - 86400000).toISOString(), resolved_at: null, image_url: null, user_name: 'Harish Kumar' },
    { id: 'c3', user_id: 'demo-student-1', category: 'washroom', location: 'Block C, Ground Floor', description: 'Water leakage from the ceiling in the boys washroom. The floor is constantly wet and slippery.', priority: 'high', status: 'resolved', assigned_to: 'Plumbing Team', admin_notes: 'Fixed pipe leakage', created_at: new Date(Date.now() - 86400000 * 5).toISOString(), updated_at: new Date(Date.now() - 86400000 * 1).toISOString(), resolved_at: new Date(Date.now() - 86400000 * 1).toISOString(), image_url: null, user_name: 'Harish Kumar' },
    { id: 'c4', user_id: 'demo-student-2', category: 'classroom', location: 'Block A, Room 301', description: 'Projector is not functioning properly. The display keeps flickering making it impossible to see presentations.', priority: 'medium', status: 'in_progress', assigned_to: 'IT Support', admin_notes: 'Lamp replacement ordered', created_at: new Date(Date.now() - 86400000 * 3).toISOString(), updated_at: new Date(Date.now() - 86400000 * 2).toISOString(), resolved_at: null, image_url: null, user_name: 'Priya Sharma' },
    { id: 'c5', user_id: 'demo-student-2', category: 'plumbing', location: 'Hostel B, Room 412', description: 'The tap in the basin is broken and water runs continuously. Causing a lot of water wastage.', priority: 'low', status: 'pending', assigned_to: null, admin_notes: null, created_at: new Date(Date.now() - 3600000 * 5).toISOString(), updated_at: new Date(Date.now() - 3600000 * 5).toISOString(), resolved_at: null, image_url: null, user_name: 'Ankit Verma' },
    { id: 'c6', user_id: 'demo-student-1', category: 'other', location: 'Main Gate', description: 'The security cabin light is not working at night which raises safety concerns.', priority: 'high', status: 'pending', assigned_to: null, admin_notes: null, created_at: new Date(Date.now() - 3600000 * 2).toISOString(), updated_at: new Date(Date.now() - 3600000 * 2).toISOString(), resolved_at: null, image_url: null, user_name: 'Harish Kumar' }
];

let DEMO_FEEDBACK = [];

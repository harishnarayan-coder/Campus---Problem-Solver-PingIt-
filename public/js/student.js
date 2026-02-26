// ===== STUDENT MODULE =====

let studentFilter = 'all';

// --- Load Student Dashboard ---
async function loadStudentDashboard() {
    const complaints = await getMyComplaints();
    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'pending').length;
    const inProgress = complaints.filter(c => c.status === 'in_progress').length;
    const resolved = complaints.filter(c => c.status === 'resolved').length;

    document.getElementById('studentStats').innerHTML = `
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

    const recent = complaints.slice(0, 3);
    document.getElementById('studentRecentComplaints').innerHTML = recent.length
        ? recent.map(c => renderComplaintCard(c)).join('')
        : '<div class="empty-state"><div class="empty-icon"><i class="ph ph-mailbox"></i></div><h3>No complaints yet</h3><p>Click "New Complaint" to report an issue</p></div>';
}

// --- Get My Complaints ---
async function getMyComplaints() {
    if (window.DEMO_MODE) {
        return DEMO_COMPLAINTS.filter(c => c.user_id === currentUser.id)
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    try {
        const { data, error } = await supabaseClient
            .from('complaints')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
    } catch (err) {
        showToast('Failed to load complaints', 'error');
        return [];
    }
}

// --- Submit Complaint ---
async function handleSubmitComplaint(e) {
    e.preventDefault();
    const category = document.querySelector('input[name="category"]:checked');
    if (!category) { showToast('Please select a category', 'warning'); return; }

    const complaintData = {
        user_id: currentUser.id,
        category: category.value,
        location: document.getElementById('complaintLocation').value.trim(),
        description: document.getElementById('complaintDesc').value.trim(),
        priority: document.getElementById('complaintPriority').value,
        status: 'pending',
        assigned_to: null,
        admin_notes: null,
        image_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        resolved_at: null
    };

    showLoading();

    // Handle image upload
    const fileInput = document.getElementById('complaintImage');
    if (fileInput.files && fileInput.files[0] && !window.DEMO_MODE && supabaseClient) {
        try {
            const file = fileInput.files[0];
            const fileName = `${currentUser.id}/${Date.now()}_${file.name}`;
            const { data: uploadData, error: uploadError } = await supabaseClient.storage
                .from('complaint-images')
                .upload(fileName, file);
            if (!uploadError) {
                const { data: urlData } = supabaseClient.storage.from('complaint-images').getPublicUrl(fileName);
                complaintData.image_url = urlData.publicUrl;
            }
        } catch (err) { console.warn('Image upload failed:', err); }
    }

    if (window.DEMO_MODE) {
        complaintData.id = 'c' + Date.now();
        complaintData.user_name = currentUser.full_name;
        DEMO_COMPLAINTS.unshift(complaintData);
        hideLoading();
        showToast('Complaint submitted successfully!', 'success');
        document.getElementById('complaintForm').reset();
        document.getElementById('filePreview').innerHTML = '';
        showView('viewStudentDashboard');
        loadStudentDashboard();
        return;
    }

    try {
        const { error } = await supabaseClient.from('complaints').insert(complaintData);
        if (error) throw error;
        hideLoading();
        showToast('Complaint submitted successfully!', 'success');
        document.getElementById('complaintForm').reset();
        document.getElementById('filePreview').innerHTML = '';
        showView('viewStudentDashboard');
        loadStudentDashboard();
    } catch (err) {
        hideLoading();
        showToast(err.message || 'Failed to submit complaint', 'error');
    }
}

// --- Load My Complaints List ---
async function loadMyComplaints() {
    const complaints = await getMyComplaints();
    renderStudentComplaintsList(complaints);
}

function renderStudentComplaintsList(complaints) {
    let filtered = complaints;
    if (studentFilter !== 'all') {
        filtered = complaints.filter(c => c.status === studentFilter);
    }
    const searchTerm = (document.getElementById('studentSearch')?.value || '').toLowerCase();
    if (searchTerm) {
        filtered = filtered.filter(c =>
            c.description.toLowerCase().includes(searchTerm) ||
            c.location.toLowerCase().includes(searchTerm) ||
            c.category.toLowerCase().includes(searchTerm)
        );
    }
    const container = document.getElementById('myComplaintsList');
    container.innerHTML = filtered.length
        ? filtered.map(c => renderComplaintCard(c, true)).join('')
        : '<div class="empty-state"><div class="empty-icon"><i class="ph ph-magnifying-glass"></i></div><h3>No complaints found</h3><p>Try changing your filters</p></div>';
}

function setStudentFilter(btn, filter) {
    studentFilter = filter;
    document.querySelectorAll('#viewMyComplaints .filter-chip').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadMyComplaints();
}
function filterStudentComplaints() { loadMyComplaints(); }

// --- Render Complaint Card ---
function renderComplaintCard(c, showFeedback = false) {
    const feedbackBtn = (showFeedback && c.status === 'resolved' && !hasFeedback(c.id))
        ? `<button class="btn btn-success btn-sm" onclick="openFeedbackModal('${c.id}')"><i class="ph ph-star"></i> Rate</button>`
        : '';
    return `
    <div class="complaint-card ${getPriorityClass(c.priority)}" onclick="openComplaintModal('${c.id}')">
        <div class="complaint-header">
            <div>
                <div class="complaint-title">${getCategoryIcon(c.category)} ${getCategoryName(c.category)} Issue</div>
                <div class="complaint-meta">
                    <span><i class="ph ph-map-pin"></i> ${c.location}</span>
                    <span><i class="ph ph-clock"></i> ${timeAgo(c.created_at)}</span>
                    <span><span class="priority-dot ${c.priority}"></span> ${c.priority}</span>
                </div>
            </div>
            ${getStatusBadge(c.status)}
        </div>
        <div class="complaint-desc">${c.description}</div>
        <div class="complaint-footer">
            ${c.assigned_to ? `<span style="font-size:.8rem;color:var(--text-muted)"><i class="ph ph-hard-hat"></i> ${c.assigned_to}</span>` : '<span></span>'}
            ${feedbackBtn}
        </div>
    </div>`;
}

// --- Complaint Detail Modal ---
function openComplaintModal(id) {
    const c = DEMO_MODE ? DEMO_COMPLAINTS.find(x => x.id === id) : null;
    if (!c && DEMO_MODE) return;

    if (DEMO_MODE) {
        const modal = document.getElementById('complaintModal');
        document.getElementById('modalTitle').textContent = `${getCategoryIcon(c.category)} ${getCategoryName(c.category)} Issue`;
        document.getElementById('modalBody').innerHTML = `
            <div style="margin-bottom:1rem">
                ${getStatusBadge(c.status)}
                <span class="badge badge-category" style="margin-left:.5rem">${getCategoryName(c.category)}</span>
            </div>
            ${getStatusTimeline(c.status)}
            <div class="glass-card" style="margin:1.5rem 0">
                <p style="margin-bottom:.8rem"><strong><i class="ph ph-map-pin"></i> Location:</strong> ${c.location}</p>
                <p style="margin-bottom:.8rem"><strong><i class="ph ph-text-align-left"></i> Description:</strong> ${c.description}</p>
                <p style="margin-bottom:.8rem"><strong><i class="ph ph-warning"></i> Priority:</strong> <span class="priority-dot ${c.priority}"></span> ${getPriorityBadge(c.priority)}</p>
                <p style="margin-bottom:.8rem"><strong><i class="ph ph-calendar"></i> Submitted:</strong> ${formatDateTime(c.created_at)}</p>
                ${c.assigned_to ? `<p style="margin-bottom:.8rem"><strong><i class="ph ph-hard-hat"></i> Assigned to:</strong> ${c.assigned_to}</p>` : ''}
                ${c.admin_notes ? `<p style="margin-bottom:.8rem"><strong><i class="ph ph-clipboard-text"></i> Admin Notes:</strong> ${c.admin_notes}</p>` : ''}
                ${c.resolved_at ? `<p><strong><i class="ph ph-check-circle"></i> Resolved:</strong> ${formatDateTime(c.resolved_at)}</p>` : ''}
            </div>
            ${c.image_url ? `<img src="${c.image_url}" style="max-width:100%;border-radius:var(--radius-md);margin-top:1rem" alt="Complaint image">` : ''}
        `;
        modal.classList.add('active');
    }
}
function closeModal() { document.getElementById('complaintModal').classList.remove('active'); }

// --- Feedback ---
let feedbackComplaintId = null;
let feedbackRating = 0;

function hasFeedback(complaintId) {
    if (window.DEMO_MODE) return DEMO_FEEDBACK.some(f => f.complaint_id === complaintId);
    return false;
}

function openFeedbackModal(complaintId) {
    event.stopPropagation();
    feedbackComplaintId = complaintId;
    feedbackRating = 0;
    const starsHtml = [1, 2, 3, 4, 5].map(i =>
        `<button class="star-btn" data-rating="${i}" onclick="setFeedbackRating(${i})"><i class="ph ph-star-fill"></i></button>`
    ).join('');
    document.getElementById('feedbackStars').innerHTML = starsHtml;
    document.getElementById('feedbackComment').value = '';
    document.getElementById('feedbackModal').classList.add('active');
}
function closeFeedbackModal() { document.getElementById('feedbackModal').classList.remove('active'); }

function setFeedbackRating(rating) {
    feedbackRating = rating;
    document.querySelectorAll('#feedbackStars .star-btn').forEach((btn, i) => {
        btn.classList.toggle('active', i < rating);
    });
}

async function submitFeedback() {
    if (feedbackRating === 0) { showToast('Please select a rating', 'warning'); return; }
    const comment = document.getElementById('feedbackComment').value.trim();

    if (window.DEMO_MODE) {
        DEMO_FEEDBACK.push({ id: 'f' + Date.now(), complaint_id: feedbackComplaintId, user_id: currentUser.id, rating: feedbackRating, comment, created_at: new Date().toISOString() });
        closeFeedbackModal();
        showToast('Thank you for your feedback!', 'success');
        loadMyComplaints();
        return;
    }

    try {
        const { error } = await supabaseClient.from('feedback').insert({
            complaint_id: feedbackComplaintId, user_id: currentUser.id, rating: feedbackRating, comment
        });
        if (error) throw error;
        closeFeedbackModal();
        showToast('Thank you for your feedback!', 'success');
        loadMyComplaints();
    } catch (err) {
        showToast('Failed to submit feedback', 'error');
    }
}

function navigateToDashboard() {
    if (currentUser?.role === 'admin') {
        showView('viewAdminDashboard');
        loadAdminDashboard();
    } else {
        showView('viewStudentDashboard');
        loadStudentDashboard();
    }
}

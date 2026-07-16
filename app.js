// State
let patients = JSON.parse(localStorage.getItem('pediatric_patients')) || {};
let activePatientId = null;

// The 15 most frequent diseases in children
const frequentDiseases = [
    "Resfriado Común", "Otitis Media", "Gripe (Influenza)", "Bronquitis",
    "Virus Sincitial Respiratorio (VSR)", "Gastroenteritis", "Enfermedad de Boca-Mano-Pie",
    "Varicela", "Sarampión", "Asma", "Alergias", "Faringitis Estreptocócica",
    "Conjuntivitis", "Crup", "Infecciones del Tracto Urinario (ITU)"
];

// DOM Elements
const navLinks = document.querySelectorAll('.nav-links li');
const sections = document.querySelectorAll('.section');
const activePatientSelect = document.getElementById('active-patient-select');

// Patient Form
const patientForm = document.getElementById('patient-form');
const pDob = document.getElementById('p-dob');
const pAge = document.getElementById('p-age');

// Consultation Form
const consultationForm = document.getElementById('consultation-form');
const diseasesListContainer = document.getElementById('frequent-diseases-list');
let selectedDiseases = [];

// Appointments Form
const appointmentForm = document.getElementById('appointment-form');

// Initialize App
function initApp() {
    renderDiseases();
    updatePatientSelect();
    updateDashboardStats();
    setupNavigation();
    setupAgeCalculation();
}

// Navigation Logic
function setupNavigation() {
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            
            const targetId = link.getAttribute('data-target');
            sections.forEach(sec => sec.classList.remove('active'));
            document.getElementById(targetId).classList.add('active');
        });
    });
}

// Calculate Age from DOB
function setupAgeCalculation() {
    pDob.addEventListener('change', () => {
        if (!pDob.value) return;
        const dob = new Date(pDob.value);
        const today = new Date();
        let age = today.getFullYear() - dob.getFullYear();
        const m = today.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
            age--;
        }
        
        if (age === 0) {
            // Calculate months if less than 1 year
            const months = (today.getFullYear() - dob.getFullYear()) * 12 + today.getMonth() - dob.getMonth();
            pAge.value = `${months} meses`;
        } else {
            pAge.value = `${age} años`;
        }
    });
}

// Render Frequent Diseases Tags
function renderDiseases() {
    diseasesListContainer.innerHTML = '';
    frequentDiseases.forEach(disease => {
        const tag = document.createElement('div');
        tag.className = 'tag';
        tag.textContent = disease;
        tag.addEventListener('click', () => {
            tag.classList.toggle('selected');
            if (tag.classList.contains('selected')) {
                selectedDiseases.push(disease);
            } else {
                selectedDiseases = selectedDiseases.filter(d => d !== disease);
            }
        });
        diseasesListContainer.appendChild(tag);
    });
}

// Save Patient
patientForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const id = 'P' + Date.now();
    const newPatient = {
        id: id,
        name: document.getElementById('p-name').value,
        dob: document.getElementById('p-dob').value,
        age: document.getElementById('p-age').value,
        gender: document.getElementById('p-gender').value,
        tutor: document.getElementById('p-tutor').value,
        address: document.getElementById('p-address').value,
        phone: document.getElementById('p-phone').value,
        history: document.getElementById('p-history').value,
        consultations: [],
        appointments: []
    };
    
    patients[id] = newPatient;
    saveData();
    updatePatientSelect(id);
    
    patientForm.reset();
    showToast('Paciente registrado exitosamente');
    
    // Switch to dashboard
    navLinks[0].click();
});

// Update Patient Dropdown
function updatePatientSelect(selectId = null) {
    activePatientSelect.innerHTML = '<option value="">Seleccione un paciente...</option>';
    
    Object.values(patients).forEach(p => {
        const option = document.createElement('option');
        option.value = p.id;
        option.textContent = p.name;
        activePatientSelect.appendChild(option);
    });
    
    if (selectId) {
        activePatientSelect.value = selectId;
        setActivePatient(selectId);
    }
}

// Handle Patient Selection Change
activePatientSelect.addEventListener('change', (e) => {
    setActivePatient(e.target.value);
});

function setActivePatient(id) {
    activePatientId = id || null;
    
    const consAlert = document.getElementById('no-patient-consultation');
    const histAlert = document.getElementById('no-patient-history');
    const apptAlert = document.getElementById('no-patient-appointments');
    
    const consForm = document.getElementById('consultation-form');
    const histContainer = document.getElementById('patient-history-container');
    const apptContainer = document.getElementById('appointments-container');
    
    if (activePatientId) {
        consAlert.classList.add('hidden');
        histAlert.classList.add('hidden');
        apptAlert.classList.add('hidden');
        
        consForm.classList.remove('hidden');
        histContainer.classList.remove('hidden');
        apptContainer.classList.remove('hidden');
        document.getElementById('c-date').value = new Date().toISOString().split('T')[0];
        
        renderHistory();
        renderAppointments();
    } else {
        consAlert.classList.remove('hidden');
        histAlert.classList.remove('hidden');
        apptAlert.classList.remove('hidden');
        
        consForm.classList.add('hidden');
        histContainer.classList.add('hidden');
        apptContainer.classList.add('hidden');
    }
}

// Record Consultation
consultationForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activePatientId) return;
    
    const consultation = {
        id: 'C' + Date.now(),
        date: document.getElementById('c-date').value + 'T12:00:00Z',
        reason: document.getElementById('c-reason').value,
        diseases: [...selectedDiseases],
        vitalSigns: {
            weight: document.getElementById('c-weight').value,
            height: document.getElementById('c-height').value,
            temp: document.getElementById('c-temp').value
        },
        actions: document.getElementById('c-actions').value,
        medications: document.getElementById('c-meds').value,
        studies: document.getElementById('c-studies').value
    };
    
    patients[activePatientId].consultations.unshift(consultation); // Add to beginning
    saveData();
    
    // Reset Form
    consultationForm.reset();
    selectedDiseases = [];
    document.querySelectorAll('.disease-tags .tag.selected').forEach(t => t.classList.remove('selected'));
    
    showToast('Consulta registrada exitosamente');
    updateDashboardStats();
    renderHistory();
    
    // Switch to history view
    navLinks[3].click();
});

// Render History
function renderHistory() {
    if (!activePatientId) return;
    const p = patients[activePatientId];
    
    document.getElementById('hist-name').textContent = p.name;
    document.getElementById('hist-age').textContent = p.age + ' (' + p.gender + ')';
    document.getElementById('hist-tutor').textContent = p.tutor + ' | Tel: ' + p.phone;
    document.getElementById('hist-bg').textContent = p.history || 'Ninguno';
    
    const timeline = document.getElementById('consultation-timeline');
    timeline.innerHTML = '';
    
    if (p.consultations.length === 0) {
        timeline.innerHTML = '<p style="color: var(--text-muted); margin-left: 20px;">No hay consultas registradas aún.</p>';
        return;
    }
    
    p.consultations.forEach(c => {
        const dateObj = new Date(c.date);
        const formattedDate = dateObj.toLocaleDateString('es-ES', { 
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
        
        let diseasesHtml = c.diseases.length > 0 
            ? `<div class="detail-group full-width"><strong>Enfermedades/Diagnósticos:</strong><p>${c.diseases.join(', ')}</p></div>` 
            : '';
            
        let vitalsHtml = `Peso: ${c.vitalSigns.weight || '-'} kg | Talla: ${c.vitalSigns.height || '-'} cm | Temp: ${c.vitalSigns.temp || '-'} °C`;

        const item = document.createElement('div');
        item.className = 'timeline-item';
        item.innerHTML = `
            <div class="timeline-dot"></div>
            <div class="timeline-content">
                <span class="timeline-date">${formattedDate}</span>
                <h3 class="timeline-title">${c.reason}</h3>
                
                <div class="timeline-details">
                    <div class="detail-group full-width">
                        <strong>Signos Vitales</strong>
                        <p>${vitalsHtml}</p>
                    </div>
                    ${diseasesHtml}
                    <div class="detail-group full-width">
                        <strong>Realizado en Consulta</strong>
                        <p>${c.actions}</p>
                    </div>
                    <div class="detail-group">
                        <strong>Medicamentos Recetados</strong>
                        <p>${c.medications || 'Ninguno'}</p>
                    </div>
                    <div class="detail-group">
                        <strong>Estudios Solicitados</strong>
                        <p>${c.studies || 'Ninguno'}</p>
                    </div>
                </div>
            </div>
        `;
        timeline.appendChild(item);
    });
}

// Record Appointment
appointmentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activePatientId) return;
    
    const p = patients[activePatientId];
    if (p.appointments.length >= 5) {
        showToast('Límite de 5 citas futuras alcanzado.', true);
        return;
    }
    
    const appt = {
        id: 'A' + Date.now(),
        date: document.getElementById('a-date').value,
        time: document.getElementById('a-time').value,
        reason: document.getElementById('a-reason').value
    };
    
    // Sort appointments by date
    p.appointments.push(appt);
    p.appointments.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    saveData();
    appointmentForm.reset();
    showToast('Cita programada exitosamente');
    renderAppointments();
});

// Render Appointments
function renderAppointments() {
    if (!activePatientId) return;
    const p = patients[activePatientId];
    
    document.getElementById('appt-count').textContent = p.appointments.length;
    const list = document.getElementById('appointments-list');
    list.innerHTML = '';
    
    if (p.appointments.length === 0) {
        list.innerHTML = '<li style="color: var(--text-muted); text-align:center; padding: 20px;">No hay citas programadas.</li>';
        return;
    }
    
    p.appointments.forEach(a => {
        const li = document.createElement('li');
        li.className = 'appt-item';
        
        const dateObj = new Date(a.date + 'T12:00:00Z');
        const dateStr = dateObj.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        const timeStr = a.time ? ` a las ${a.time}` : '';
        
        li.innerHTML = `
            <div class="appt-info">
                <h4>${a.reason}</h4>
                <p class="appt-date"><i class="fa-regular fa-calendar"></i> ${dateStr}${timeStr}</p>
            </div>
            <div class="delete-appt" title="Cancelar cita" onclick="deleteAppointment('${a.id}')">
                <i class="fa-solid fa-trash"></i>
            </div>
        `;
        list.appendChild(li);
    });
}

// Delete Appointment (Global so it can be called from onclick)
window.deleteAppointment = function(apptId) {
    if (!activePatientId) return;
    if (confirm('¿Está seguro de cancelar esta cita?')) {
        patients[activePatientId].appointments = patients[activePatientId].appointments.filter(a => a.id !== apptId);
        saveData();
        renderAppointments();
        showToast('Cita cancelada');
    }
};

// Utils
function saveData() {
    localStorage.setItem('pediatric_patients', JSON.stringify(patients));
}

function updateDashboardStats() {
    document.getElementById('total-patients-count').textContent = Object.keys(patients).length;
}

function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.style.background = isError ? 'var(--danger)' : 'var(--text-main)';
    
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Start
initApp();

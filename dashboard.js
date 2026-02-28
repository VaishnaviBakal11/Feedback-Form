let allInquiries = [];

document.addEventListener('DOMContentLoaded', () => {
  allInquiries = JSON.parse(localStorage.getItem('inbo_inquiries') || '[]');
  renderDashboard();
});

function renderDashboard() {
  const searchTerm = document.getElementById('searchInput').value.toLowerCase();
  const serviceFilter = document.getElementById('filterService').value;
  const statusFilter = document.getElementById('filterStatus').value;

  const filtered = allInquiries.filter(iq => {
    const matchesSearch =
      iq.firstName.toLowerCase().includes(searchTerm) ||
      iq.lastName.toLowerCase().includes(searchTerm) ||
      iq.email.toLowerCase().includes(searchTerm) ||
      iq.businessName.toLowerCase().includes(searchTerm);

    const matchesService = !serviceFilter || iq.services.some(s => s.includes(serviceFilter));
    const matchesStatus = !statusFilter || iq.status === statusFilter;

    return matchesSearch && matchesService && matchesStatus;
  }).sort((a, b) => new Date(b.date) - new Date(a.date));

  updateStats(filtered);
  updateTable(filtered);
}

function updateStats(data) {
  document.getElementById('stat-total').textContent = data.length;
  document.getElementById('stat-pending').textContent = data.filter(d => d.status === 'pending').length;
  document.getElementById('stat-contacted').textContent = data.filter(d => d.status === 'contacted').length;
  document.getElementById('stat-scheduled').textContent = data.filter(d => d.status === 'appointment').length;
}

function updateTable(data) {
  const tbody = document.getElementById('tableBody');
  tbody.innerHTML = '';

  data.forEach(iq => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td onclick="openDetail(${iq.id})" style="cursor: pointer; font-weight: 600; color: var(--accent);">${iq.firstName} ${iq.lastName}</td>
      <td>${iq.businessName}</td>
      <td>${iq.services.join(', ')}</td>
      <td>${iq.industry}</td>
      <td>${new Date(iq.date).toLocaleDateString()}</td>
      <td><span class="status-badge status-${iq.status}">${iq.status}</span></td>
      <td><button class="action-btn" onclick="openDetail(${iq.id})">View Inquiry</button></td>
    `;
    tbody.appendChild(row);
  });
}

let activeInquiry = null;
let currentCalendarDate = new Date(); // State for dynamic calendar

function getStartOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day;
  return new Date(d.setDate(diff));
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function formatDateHeader(date) {
  return date.toLocaleDateString('en-US', { day: 'numeric' });
}

function formatMonthYear(date) {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function openDetail(id) {
  activeInquiry = allInquiries.find(iq => iq.id === id);
  const userInquiries = allInquiries.filter(iq => iq.email === activeInquiry.email);

  const detailBody = document.getElementById('detailBody');
  detailBody.innerHTML = `
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
      <div>
        <h3 class="mb-2">Contact Info</h3>
        <p><strong>Phone:</strong> ${activeInquiry.phone}</p>
        <p><strong>Email:</strong> ${activeInquiry.email}</p>
        <p><strong>Designation:</strong> ${activeInquiry.designation}</p>
        <p><strong>Website:</strong> ${activeInquiry.website || 'N/A'}</p>
      </div>
      <div>
        <h3 class="mb-2">Business Details</h3>
        <p><strong>Industry:</strong> ${activeInquiry.industry}</p>
        <p style="margin-top: 8px;"><strong>Status:</strong> <span class="status-badge status-${activeInquiry.status}">${activeInquiry.status}</span></p>
      </div>
    </div>
    <div class="mt-4">
      <h3>History Insight</h3>
      <p>This user has submitted <span class="highlight">${userInquiries.length}</span> inquiries.</p>
    </div>
  `;

  document.getElementById('detailModal').style.display = 'flex';
}

function closeModal(id) {
  document.getElementById(id).style.display = 'none';
}

function openComposer(type) {
  const composerTitle = document.getElementById('composerTitle');
  const composerBody = document.getElementById('composerBody');
  const modalContent = document.getElementById('composerModal').querySelector('.modal-content');
  const iq = activeInquiry;

  if (type === 'appointment') {
    modalContent.style.maxWidth = '1000px';
  } else {
    modalContent.style.maxWidth = '600px';
  }

  if (type === 'notification') {
    composerTitle.textContent = 'Send Notification';
    composerBody.innerHTML = `
      <div style="margin-bottom: 16px;">
        <label>Message Template</label>
        <textarea id="msgBody" style="width: 100%; height: 120px; padding: 12px; border: 1px solid var(--border); border-radius: 8px; margin-top: 8px; font-family: inherit;">Hi ${iq.firstName},\nThank you for your interest in ${iq.services[0]}. Our team is actively working on your request and will get back to you shortly.\nBest regards,\nINBO Team</textarea>
      </div>
      <button class="action-btn" style="width: 100%; background: var(--accent); color: white;" onclick="submitComposer('notification')">Send Notification</button>
    `;
  } else if (type === 'email') {
    composerTitle.textContent = 'Draft Email';
    composerBody.innerHTML = `
      <div style="margin-bottom: 12px;">
        <label>Subject</label>
        <input type="text" id="emailSubject" value="Follow-up: interest in ${iq.services[0]}" style="width:100%; padding:10px; border:1px solid var(--border); border-radius:8px; margin-top:4px;">
      </div>
      <div style="margin-bottom: 16px;">
        <label>Email Body</label>
        <textarea id="emailBody" style="width: 100%; height: 180px; padding:12px; border:1px solid var(--border); border-radius:8px; margin-top:8px; font-family: inherit;">Dear ${iq.firstName},\n\nHope you are doing well.\n\nWe are connecting with you regarding your interest in "${iq.services[0]}". We would like to schedule an appointment.\n\nThank you for connecting with INBO.\n\nBest regards,\nINBO Team</textarea>
      </div>
      <button class="action-btn" style="width: 100%; background: var(--accent); color: white;" onclick="submitComposer('email')">Send Email</button>
    `;
  } else if (type === 'appointment') {
    currentCalendarDate = new Date(); // Reset to today when opening
    renderAppointmentComposer();
  }

  document.getElementById('composerModal').style.display = 'flex';
}

function renderAppointmentComposer() {
  const composerTitle = document.getElementById('composerTitle');
  const composerBody = document.getElementById('composerBody');
  const iq = activeInquiry;

  composerTitle.textContent = 'Schedule Appointment';

  const startOfWeek = getStartOfWeek(currentCalendarDate);
  const daysOfWeek = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek, i));
  const monthYearStr = formatMonthYear(startOfWeek);

  const headerCellsHtml = daysOfWeek.map((d, i) => {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const isToday = d.toDateString() === new Date().toDateString();

    let dateStyles = `font-size:16px;font-weight:400;color:var(--text);`;
    let daySpan = `<span style="${dateStyles}">${formatDateHeader(d)}</span>`;

    if (isToday) {
      daySpan = `<span style="display:inline-block;width:24px;height:24px;line-height:24px;border-radius:50%;background:var(--accent);color:white;font-size:14px;font-weight:600;margin-top:2px;">${formatDateHeader(d)}</span>`;
    }

    return `<div>${dayNames[i]}<br>${daySpan}</div>`;
  }).join('');

  composerBody.innerHTML = `
    <div class="calendar-layout">
      <div class="calendar-sidebar">
        <div class="sidebar-section">
          <div class="mini-calendar">
            <div class="mc-header">
              <span>${monthYearStr}</span>
              <div>
                <span class="mc-nav" onclick="changeWeek(-1)">&lt;</span> 
                <span class="mc-nav" onclick="changeWeek(1)">&gt;</span>
              </div>
            </div>
            <!-- Mini grid omitted for brevity, logic applies to main grid -->
            <div class="mc-days">
              <div>S</div><div>M</div><div>T</div><div>W</div><div>T</div><div>F</div><div>S</div>
            </div>
          </div>
        </div>
        <div class="sidebar-section">
          <div class="sidebar-title">Meet with...</div>
          <input type="text" class="sidebar-search" placeholder="Search for people">
        </div>
        <div class="sidebar-section">
          <div class="sidebar-title collapsible">My calendars <span>▲</span></div>
          <label class="filter-item"><input type="checkbox" checked> ${iq.firstName} ${iq.lastName}</label>
          <label class="filter-item"><input type="checkbox" checked> INBO Team</label>
        </div>
      </div>

      <div class="calendar-main">
        <div style="display: flex; justify-content: space-between; align-items: center;" class="mb-2">
           <div><strong>Scheduling Service:</strong> ${iq.services[0]}</div>
           <div>
             <button class="action-btn" onclick="changeWeek(-1)" style="padding:4px 8px; margin-right:4px;">&lt;</button>
             <button class="action-btn" onclick="currentCalendarDate = new Date(); renderAppointmentComposer();" style="padding:4px 12px; margin-right:4px;">Today</button>
             <button class="action-btn" onclick="changeWeek(1)" style="padding:4px 8px;">&gt;</button>
           </div>
        </div>
        <div class="calendar-wrapper">
          <div class="calendar-header" id="calHeader">
            <div>GMT+05:30</div>
            ${headerCellsHtml}
          </div>
          <div class="calendar-grid" id="calGrid">
          </div>
        </div>
        <div class="mt-4" style="display: flex; justify-content: space-between; align-items: center;">
          <span id="selectedSlotInfo" class="highlight" style="font-size: 13px;">Please select an empty slot</span>
          <button class="action-btn" id="createApptBtn" disabled style="background: var(--accent); color: white;" onclick="submitComposer('appointment')">Create Appointment</button>
        </div>
      </div>
    </div>
  `;
  renderCalendarGrid();
}

function changeWeek(direction) {
  currentCalendarDate = addDays(currentCalendarDate, direction * 7);
  renderAppointmentComposer();
}

function submitComposer(type) {
  alert(type.charAt(0).toUpperCase() + type.slice(1) + ' sent successfully!');

  if (type === 'notification' || type === 'email') {
    updateInquiryStatus(activeInquiry.id, 'contacted');
  } else if (type === 'appointment') {
    updateInquiryStatus(activeInquiry.id, 'appointment', selectedSlot);
  }

  closeModal('composerModal');
  closeModal('detailModal');
}

function updateInquiryStatus(id, status, extraData = null) {
  const index = allInquiries.findIndex(iq => iq.id === id);
  if (index !== -1) {
    allInquiries[index].status = status;
    if (status === 'appointment' && extraData) {
      allInquiries[index].appointment = {
        iso: extraData.iso,
        pretty: extraData.pretty
      };
    }
    localStorage.setItem('inbo_inquiries', JSON.stringify(allInquiries));
    renderDashboard();
  }
}

let selectedSlot = null;

function renderCalendarGrid() {
  const grid = document.getElementById('calGrid');
  grid.innerHTML = '';

  const timeCol = document.createElement('div');
  timeCol.className = 'time-col';
  for (let h = 8; h <= 21; h++) {
    const label = document.createElement('div');
    label.className = 'time-slot-label';
    label.textContent = `${h > 12 ? h - 12 : h} ${h >= 12 ? 'PM' : 'AM'}`;
    timeCol.appendChild(label);
  }
  grid.appendChild(timeCol);

  const startOfWeek = getStartOfWeek(currentCalendarDate);
  const daysOfWeek = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek, i));
  const appointments = allInquiries.filter(iq => iq.status === 'appointment' && iq.appointment && iq.appointment.iso);

  daysOfWeek.forEach((dayDate) => {
    const dayCol = document.createElement('div');
    dayCol.className = 'day-col';

    // Normalize target date to begin of day for comparison
    const targetDate = new Date(dayDate);
    targetDate.setHours(0, 0, 0, 0);
    const targetTime = targetDate.getTime();

    const dayAppointments = appointments.filter(iq => {
      const apptDate = new Date(iq.appointment.iso);
      apptDate.setHours(0, 0, 0, 0);
      return apptDate.getTime() === targetTime;
    });

    for (let h = 8; h <= 21; h++) {
      const slotDate = new Date(dayDate);
      slotDate.setHours(h, 0, 0, 0);
      const isoStr = slotDate.toISOString();

      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.dataset.iso = isoStr;

      const isOccupied = dayAppointments.some(appt => {
        const d = new Date(appt.appointment.iso);
        return d.getHours() === h;
      });

      // Avoid booking dates in the past
      const now = new Date();
      const isPast = slotDate < now;

      if (isOccupied || isPast) {
        slot.classList.add('occupied');
      } else {
        const dOpts = { weekday: 'short', month: 'short', day: 'numeric' };
        const prettyTimeStr = `${dayDate.toLocaleDateString('en-US', dOpts)}, ${h > 12 ? h - 12 : h}:00 ${h >= 12 ? 'PM' : 'AM'}`;
        slot.onclick = () => selectSlot(slot, isoStr, prettyTimeStr);
      }

      dayCol.appendChild(slot);
    }

    dayAppointments.forEach(appt => {
      const apptDate = new Date(appt.appointment.iso);
      const hour = apptDate.getHours();
      if (hour >= 8 && hour <= 21) {
        const eventBlock = document.createElement('div');
        eventBlock.className = 'event-block';
        if (appt.email !== activeInquiry.email) {
          eventBlock.classList.add('other-event');
        }

        eventBlock.style.top = `${(hour - 8) * 60 + 4}px`;
        eventBlock.style.height = '52px';

        eventBlock.innerHTML = `
          <div class="event-title">${appt.firstName} - ${appt.services[0]}</div>
          <div class="event-time">${hour > 12 ? hour - 12 : hour}:00 ${hour >= 12 ? 'PM' : 'AM'}</div>
        `;
        dayCol.appendChild(eventBlock);
      }
    });

    grid.appendChild(dayCol);
  });

  setTimeout(() => {
    grid.scrollTop = 60;
  }, 10);
}

function selectSlot(el, iso, prettyStr) {
  document.querySelectorAll('.slot').forEach(s => s.classList.remove('selected'));
  el.classList.add('selected');
  selectedSlot = { iso, pretty: prettyStr };

  document.getElementById('selectedSlotInfo').textContent = `Selected: ${prettyStr}`;
  document.getElementById('createApptBtn').disabled = false;
}


"use strict";

const STORAGE_KEYS = {
    data: "sigcom_data_v2",
    users: "sigcom_users_v3",
    credentials: "sigcom_credentials_v2",
    profile: "sigcom_profile_v2",
    rememberedUser: "sigcom_remembered_user",
    session: "sigcom_session"
};

const ATTACHMENT_DB = {
    name: "sigcom_attachments_v1",
    store: "event_files",
    version: 1,
    maxFilesPerEvent: 10,
    maxFileSize: 15 * 1024 * 1024,
    acceptedExtensions: ["jpg", "jpeg", "png", "webp", "gif", "heic", "heif", "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv", "zip"]
};

const todayIso = toIsoLocal(new Date());
const currentYear = new Date().getFullYear();

const defaultData = {
    offices: [
        { id: 1, number: "OF-2026/0152", date: todayIso, secretary: "Saúde", subject: "Divulgação da campanha de vacinação", responsible: "Mariana Lima", deadline: todayIso, status: "Em andamento" },
        { id: 2, number: "OF-2026/0151", date: todayIso, secretary: "Educação", subject: "Cobertura da entrega de uniformes", responsible: "Carlos Mendes", deadline: todayIso, status: "Pendente" },
        { id: 3, number: "OF-2026/0150", date: offsetDate(-1), secretary: "Obras", subject: "Registro da inauguração da praça central", responsible: "Rafael Costa", deadline: offsetDate(1), status: "Em andamento" },
        { id: 4, number: "OF-2026/0149", date: offsetDate(-2), secretary: "Assistência Social", subject: "Criação de material para campanha solidária", responsible: "Ana Paula", deadline: offsetDate(3), status: "Pendente" },
        { id: 5, number: "OF-2026/0148", date: offsetDate(-4), secretary: "Cultura", subject: "Divulgação do festival municipal", responsible: "João Victor", deadline: offsetDate(-1), status: "Concluído" },
        { id: 6, number: "OF-2026/0147", date: offsetDate(-6), secretary: "Esporte", subject: "Cobertura do campeonato estudantil", responsible: "Carlos Mendes", deadline: offsetDate(-3), status: "Concluído" }
    ],
    events: [
        { id: 1, date: todayIso, time: "08:00", secretary: "Saúde", title: "Campanha de Vacinação", location: "UBS Central", responsible: "Mariana Lima", status: "Agendado" },
        { id: 2, date: todayIso, time: "10:00", secretary: "Educação", title: "Entrega de Uniformes", location: "Escola Municipal Aurora", responsible: "Carlos Mendes", status: "Agendado" },
        { id: 3, date: todayIso, time: "15:00", secretary: "Obras", title: "Inauguração da Praça Central", location: "Praça Central", responsible: "Rafael Costa", status: "Agendado" },
        { id: 4, date: offsetDate(1), time: "09:30", secretary: "Assistência Social", title: "Lançamento da Campanha do Agasalho", location: "Centro de Convivência", responsible: "Ana Paula", status: "Agendado" },
        { id: 5, date: offsetDate(3), time: "19:00", secretary: "Cultura", title: "Abertura do Festival Municipal", location: "Teatro Municipal", responsible: "João Victor", status: "Agendado" },
        { id: 6, date: offsetDate(-2), time: "14:00", secretary: "Esporte", title: "Coletiva do Campeonato Municipal", location: "Ginásio Poliesportivo", responsible: "Carlos Mendes", status: "Realizado" }
    ],
    team: [
        { id: 1, name: "Mariana Lima", role: "Coordenadora de Comunicação", email: "mariana@prefeitura.gov.br", phone: "(98) 99911-2200", initials: "ML" },
        { id: 2, name: "Carlos Mendes", role: "Fotógrafo e Videomaker", email: "carlos@prefeitura.gov.br", phone: "(98) 99922-3300", initials: "CM" },
        { id: 3, name: "Rafael Costa", role: "Jornalista", email: "rafael@prefeitura.gov.br", phone: "(98) 99933-4400", initials: "RC" },
        { id: 4, name: "Ana Paula", role: "Social Media", email: "ana@prefeitura.gov.br", phone: "(98) 99944-5500", initials: "AP" },
        { id: 5, name: "João Victor", role: "Designer Gráfico", email: "joao@prefeitura.gov.br", phone: "(98) 99955-6600", initials: "JV" },
        { id: 6, name: "Beatriz Souza", role: "Assessora de Imprensa", email: "beatriz@prefeitura.gov.br", phone: "(98) 99966-7700", initials: "BS" }
    ],
    secretaries: ["Saúde", "Educação", "Obras", "Assistência Social", "Cultura", "Esporte", "Administração", "Meio Ambiente"]
};

const defaultUsers = [
    {
        id: 1,
        name: "Administrador",
        username: "admin",
        email: "admin@prefeitura.gov.br",
        jobTitle: "Administrador do Sistema",
        role: "Administrador",
        password: "Sigcom@2026",
        active: true,
        createdAt: todayIso,
        lastLogin: ""
    }
];

let appData = loadJson(STORAGE_KEYS.data, clone(defaultData));
let users = loadUsers();
let currentUser = null;
let currentSection = "dashboard";
let editingRecord = null;
let modalType = null;
let confirmCallback = null;
let calendarDate = new Date();
let selectedDate = todayIso;
let pendingEventFiles = [];
let eventAttachmentsToRemove = new Set();

const elements = {};

document.addEventListener("DOMContentLoaded", initializeApp);

function initializeApp() {
    cacheElements();
    bindEvents();
    restoreRememberedUser();

    const sessionValue = sessionStorage.getItem(STORAGE_KEYS.session);
    if (sessionValue) {
        currentUser = sessionValue === "authenticated"
            ? users.find(user => user.active && user.role === "Administrador") || users.find(user => user.active)
            : users.find(user => String(user.id) === String(sessionValue) && user.active);
    }

    if (currentUser) showApp();
    else {
        sessionStorage.removeItem(STORAGE_KEYS.session);
        showLogin();
    }
}

function cacheElements() {
    [
        "loginPage", "loginForm", "loginUser", "loginPassword", "passwordToggle", "rememberUser", "userError", "passwordError", "forgotPassword",
        "appShell", "sidebar", "mobileOverlay", "menuButton", "closeSidebar", "logoutButton", "pageTitle", "pageSubtitle", "mainActionButton",
        "sidebarUserName", "sidebarUserRole", "welcomeUserName", "currentDateLabel", "todayDateLabel", "navOfficeCount", "navUserCount", "usersNavItem", "notificationButton",
        "totalOffices", "totalEvents", "totalCoverages", "totalCompleted", "officePendingLabel", "eventTodayLabel", "completionLabel",
        "dashboardEventsTable", "dailyAgendaList", "recentOfficesList", "statusSummary",
        "officeSearch", "officeStatusFilter", "officesTable", "officeResultsCount", "exportOfficesButton",
        "calendarMonthTitle", "calendarGrid", "previousMonth", "nextMonth", "selectedDayTitle", "selectedDaySubtitle", "selectedEventsList", "eventsTable",
        "teamGrid", "userSearch", "userRoleFilter", "userStatusFilter", "usersTable", "userResultsCount", "userTotalCount", "userActiveCount", "userAdminCount",
        "secretaryGrid", "printReportsButton", "printableReport", "reportGeneratedAt", "reportGeneratedBy", "reportCompletionRate", "reportCompletionBar", "reportOpenCount", "reportMonthlyEvents", "reportStatusTable", "reportSystemSummary", "secretaryBars",
        "profileForm", "profileName", "profileEmail", "profileRole", "passwordForm", "currentPassword", "newPassword", "confirmPassword", "resetDataButton",
        "modalBackdrop", "formModal", "modalForm", "modalBody", "modalTitle", "modalEyebrow", "closeModal", "cancelModal", "modalFooter", "modalSaveButton",
        "confirmBackdrop", "confirmMessage", "confirmCancel", "confirmAccept", "toastContainer"
    ].forEach(id => elements[id] = document.getElementById(id));
}

function bindEvents() {
    elements.loginForm.addEventListener("submit", handleLogin);
    elements.passwordToggle.addEventListener("click", togglePasswordVisibility);
    elements.forgotPassword.addEventListener("click", () => showToast("Acesso institucional", "Solicite a redefinição ao administrador do sistema.", "info"));
    elements.logoutButton.addEventListener("click", handleLogout);
    elements.menuButton.addEventListener("click", openMobileSidebar);
    elements.closeSidebar.addEventListener("click", closeMobileSidebar);
    elements.mobileOverlay.addEventListener("click", closeMobileSidebar);
    elements.notificationButton.addEventListener("click", () => showToast("Notificações", "Não há novas notificações no momento.", "info"));

    document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => navigateTo(button.dataset.section)));
    document.querySelectorAll("[data-go-to]").forEach(button => button.addEventListener("click", () => navigateTo(button.dataset.goTo)));

    elements.officeSearch.addEventListener("input", renderOffices);
    elements.officeStatusFilter.addEventListener("change", renderOffices);
    elements.exportOfficesButton.addEventListener("click", exportOfficesCsv);
    elements.printReportsButton.addEventListener("click", printReports);
    window.addEventListener("beforeprint", renderReports);
    elements.userSearch.addEventListener("input", renderUsers);
    elements.userRoleFilter.addEventListener("change", renderUsers);
    elements.userStatusFilter.addEventListener("change", renderUsers);
    elements.previousMonth.addEventListener("click", () => changeMonth(-1));
    elements.nextMonth.addEventListener("click", () => changeMonth(1));

    elements.modalForm.addEventListener("submit", saveModalRecord);
    elements.closeModal.addEventListener("click", closeModal);
    elements.cancelModal.addEventListener("click", closeModal);
    elements.modalBackdrop.addEventListener("click", event => { if (event.target === elements.modalBackdrop) closeModal(); });
    elements.confirmCancel.addEventListener("click", closeConfirm);
    elements.confirmAccept.addEventListener("click", acceptConfirm);
    elements.confirmBackdrop.addEventListener("click", event => { if (event.target === elements.confirmBackdrop) closeConfirm(); });

    elements.profileForm.addEventListener("submit", saveProfile);
    elements.passwordForm.addEventListener("submit", changePassword);
    elements.resetDataButton.addEventListener("click", confirmResetData);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            if (!elements.modalBackdrop.classList.contains("hidden")) closeModal();
            if (!elements.confirmBackdrop.classList.contains("hidden")) closeConfirm();
            closeMobileSidebar();
        }
    });
}

function showLogin() {
    elements.appShell.classList.add("hidden");
    elements.loginPage.classList.remove("hidden");
    elements.loginPassword.value = "";
    setTimeout(() => elements.loginUser.focus(), 50);
}

function showApp() {
    if (!currentUser || !currentUser.active) return showLogin();
    elements.loginPage.classList.add("hidden");
    elements.appShell.classList.remove("hidden");
    applyPermissions();
    updateProfileUI();
    renderAll();
    if (currentSection === "usuarios" && !isAdmin()) currentSection = "dashboard";
    navigateTo(currentSection);
}

function handleLogin(event) {
    event.preventDefault();
    clearLoginErrors();

    const emailInput = elements.loginUser.value.trim().toLowerCase();
    const password = elements.loginPassword.value;
    let valid = true;

    if (!emailInput) {
        elements.userError.textContent = "Informe o e-mail.";
        valid = false;
    }
    if (!password) {
        elements.passwordError.textContent = "Informe a senha.";
        valid = false;
    }
    if (!valid) return;

    // procura pelo e-mail (case-insensitive)
    const account = users.find(user =>
        String(user.email || "").trim().toLowerCase() === emailInput
    );

    if (account && account.password === password) {
        if (!account.active) {
            elements.passwordError.textContent = "Este usuário está desativado. Procure o administrador.";
            return;
        }

        currentUser = account;
        currentUser.lastLogin = new Date().toISOString();
        persistUsers();

        sessionStorage.setItem(STORAGE_KEYS.session, String(currentUser.id));

        // lembrar agora guarda o e-mail
        if (elements.rememberUser.checked) {
            localStorage.setItem(STORAGE_KEYS.rememberedUser, currentUser.email);
        } else {
            localStorage.removeItem(STORAGE_KEYS.rememberedUser);
        }

        showApp();
        showToast("Acesso realizado", `Bem-vindo, ${firstName(currentUser.name)}.`, "success");
        return;
    }

    elements.passwordError.textContent = "E-mail ou senha inválidos.";
    elements.loginPassword.select();
}

    elements.passwordError.textContent = "Usuário ou senha inválidos.";
    elements.loginPassword.select();


function clearLoginErrors() {
    elements.userError.textContent = "";
    elements.passwordError.textContent = "";
}

function togglePasswordVisibility() {
    const isPassword = elements.loginPassword.type === "password";
    elements.loginPassword.type = isPassword ? "text" : "password";
    const icon = elements.passwordToggle.querySelector("i");
    icon.className = isPassword ? "fa-regular fa-eye-slash" : "fa-regular fa-eye";
    elements.passwordToggle.setAttribute("aria-label", isPassword ? "Ocultar senha" : "Mostrar senha");
    elements.passwordToggle.title = isPassword ? "Ocultar senha" : "Mostrar senha";
}

function restoreRememberedUser() {
    let remembered = localStorage.getItem(STORAGE_KEYS.rememberedUser);
    if (!remembered) return;

    // migração: se antes estava salvando username, converte para e-mail (opcional, mas ajuda)
    if (!remembered.includes("@")) {
        const found = users.find(u => normalizeText(u.username) === normalizeText(remembered));
        if (found?.email) remembered = found.email;
    }

    elements.loginUser.value = remembered;
    elements.rememberUser.checked = true;
}


function handleLogout() {
    openConfirm("Deseja realmente sair do sistema?", () => {
        sessionStorage.removeItem(STORAGE_KEYS.session);
        currentUser = null;
        closeConfirm();
        showLogin();
    });
}

function navigateTo(section) {
    const titles = {
        dashboard: ["Dashboard", "Visão geral da Assessoria de Comunicação"],
        oficios: ["Ofícios", "Controle e acompanhamento das solicitações"],
        agenda: ["Agenda", "Compromissos, eventos e coberturas"],
        equipe: ["Equipe", "Profissionais da comunicação municipal"],
        usuarios: ["Usuários", "Cadastro, permissões e controle de acesso"],
        secretarias: ["Secretarias", "Órgãos atendidos pela Assessoria de Comunicação"],
        relatorios: ["Relatórios", "Indicadores gerenciais do sistema"],
        configuracoes: ["Configurações", "Perfil, acesso e dados do sistema"]
    };

    if (!titles[section]) return;
    if (section === "usuarios" && !isAdmin()) {
        showToast("Acesso restrito", "Somente administradores podem gerenciar usuários.", "error");
        section = "dashboard";
    }
    currentSection = section;

    document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.section === section));
    document.querySelectorAll(".page-section").forEach(page => page.classList.toggle("active", page.dataset.page === section));
    elements.pageTitle.textContent = titles[section][0];
    elements.pageSubtitle.textContent = titles[section][1];

    const actionMap = {
        dashboard: ["Novo Ofício", "fa-plus"],
        oficios: ["Novo Ofício", "fa-plus"],
        agenda: ["Novo Evento", "fa-calendar-plus"],
        equipe: ["Adicionar membro", "fa-user-plus"],
        usuarios: ["Novo usuário", "fa-user-plus"],
        secretarias: ["Nova secretaria", "fa-building-circle-arrow-right"]
    };

    const action = actionMap[section];
    const actionAllowed = Boolean(action) && (section === "usuarios" ? isAdmin() : canEdit());
    elements.mainActionButton.classList.toggle("hidden", !actionAllowed);
    if (actionAllowed) {
        elements.mainActionButton.querySelector("span").textContent = action[0];
        elements.mainActionButton.querySelector("i").className = `fa-solid ${action[1]}`;
    }

    if (section === "usuarios") elements.mainActionButton.onclick = () => openUserModal();
    else if (section === "equipe") elements.mainActionButton.onclick = () => openTeamModal();
    else if (section === "secretarias") elements.mainActionButton.onclick = () => openSecretaryModal();
    else if (section === "agenda") elements.mainActionButton.onclick = () => openEventModal();
    else elements.mainActionButton.onclick = () => openOfficeModal();

    renderSection(section);
    closeMobileSidebar();
}

function renderAll() {
    renderDashboard();
    renderOffices();
    renderCalendar();
    renderEventsTable();
    renderTeam();
    renderUsers();
    renderSecretaries();
    renderReports();
    populateSettings();
}

function renderSection(section) {
    if (section === "dashboard") renderDashboard();
    if (section === "oficios") renderOffices();
    if (section === "agenda") { renderCalendar(); renderEventsTable(); }
    if (section === "equipe") renderTeam();
    if (section === "usuarios") renderUsers();
    if (section === "secretarias") renderSecretaries();
    if (section === "relatorios") renderReports();
    if (section === "configuracoes") populateSettings();
}

function renderDashboard() {
    const offices = appData.offices;
    const events = [...appData.events].sort(sortEvents);
    const pending = offices.filter(item => item.status !== "Concluído").length;
    const completed = offices.filter(item => item.status === "Concluído").length;
    const completion = offices.length ? Math.round((completed / offices.length) * 100) : 0;
    const todayEvents = events.filter(item => item.date === todayIso);
    const upcoming = events.filter(item => item.date >= todayIso).slice(0, 5);

    elements.currentDateLabel.textContent = capitalize(formatLongDate(new Date()));
    elements.todayDateLabel.textContent = capitalize(formatLongDate(parseIsoDate(todayIso)));
    elements.totalOffices.textContent = offices.length;
    elements.totalEvents.textContent = events.filter(item => item.date >= todayIso && item.status !== "Cancelado").length;
    elements.totalCoverages.textContent = events.filter(item => ["Agendado", "Em andamento"].includes(item.status)).length;
    elements.totalCompleted.textContent = completed;
    elements.officePendingLabel.textContent = `${pending} ${pending === 1 ? "demanda aberta" : "demandas abertas"}`;
    elements.eventTodayLabel.textContent = `${todayEvents.length} para hoje`;
    elements.completionLabel.textContent = `${completion}% dos ofícios`;
    elements.navOfficeCount.textContent = offices.length;

    elements.dashboardEventsTable.innerHTML = upcoming.length ? upcoming.map(event => `
        <tr>
            <td>${formatShortDate(event.date)}</td><td>${escapeHtml(event.time)}</td><td>${escapeHtml(event.secretary)}</td>
            <td>${escapeHtml(event.title)}</td><td>${statusBadge(event.status)}</td>
        </tr>`).join("") : emptyTableRow(5, "Nenhum evento futuro cadastrado.");

    elements.dailyAgendaList.innerHTML = todayEvents.length ? todayEvents.map(event => `
        <div class="agenda-item"><div class="agenda-time">${escapeHtml(event.time)}</div><div class="agenda-line"></div>
        <div class="agenda-info"><strong>${escapeHtml(event.title)}</strong><small>${escapeHtml(event.secretary)} · ${escapeHtml(event.location)}</small></div></div>`).join("") : emptyState("fa-calendar-xmark", "Agenda livre", "Nenhum compromisso marcado para hoje.");

    const recent = [...offices].sort((a, b) => b.id - a.id).slice(0, 5);
    elements.recentOfficesList.innerHTML = recent.length ? recent.map(item => `
        <div class="recent-item"><div class="recent-icon"><i class="fa-solid fa-file-lines"></i></div><div><strong>${escapeHtml(item.number)} · ${escapeHtml(item.subject)}</strong><small>${escapeHtml(item.secretary)} · ${formatShortDate(item.date)}</small></div>${statusBadge(item.status)}</div>`).join("") : emptyState("fa-file-circle-xmark", "Nenhum ofício", "Cadastre a primeira solicitação.");

    const statusCounts = ["Pendente", "Em andamento", "Concluído"].map(status => ({ status, count: offices.filter(item => item.status === status).length }));
    const max = Math.max(offices.length, 1);
    elements.statusSummary.innerHTML = statusCounts.map(item => `
        <div><div class="summary-row-header"><span>${item.status}</span><strong>${item.count}</strong></div><div class="progress-track"><span style="width:${(item.count / max) * 100}%"></span></div></div>`).join("");
}

function renderOffices() {
    const query = elements.officeSearch.value.trim().toLowerCase();
    const status = elements.officeStatusFilter.value;
    const records = [...appData.offices]
        .filter(item => status === "todos" || item.status === status)
        .filter(item => [item.number, item.subject, item.secretary, item.responsible].some(value => value.toLowerCase().includes(query)))
        .sort((a, b) => b.id - a.id);

    elements.officeResultsCount.textContent = `${records.length} ${records.length === 1 ? "registro encontrado" : "registros encontrados"}`;
    elements.navOfficeCount.textContent = appData.offices.length;
    elements.officesTable.innerHTML = records.length ? records.map(item => `
        <tr>
            <td><strong>${escapeHtml(item.number)}</strong></td><td>${formatShortDate(item.date)}</td><td>${escapeHtml(item.secretary)}</td>
            <td title="${escapeHtml(item.subject)}">${escapeHtml(truncate(item.subject, 38))}</td><td>${escapeHtml(item.responsible)}</td><td>${formatShortDate(item.deadline)}</td>
            <td>${statusBadge(item.status)}</td><td>${tableActions("office", item.id, "openOfficeModal")}</td>
        </tr>`).join("") : emptyTableRow(8, "Nenhum ofício corresponde aos filtros.");
}

function renderCalendar() {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    elements.calendarMonthTitle.textContent = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(calendarDate);

    const firstDay = new Date(year, month, 1);
    const start = new Date(year, month, 1 - firstDay.getDay());
    const days = [];

    for (let i = 0; i < 42; i++) {
        const date = new Date(start);
        date.setDate(start.getDate() + i);
        const iso = toIsoLocal(date);
        const events = appData.events.filter(item => item.date === iso);
        const classes = ["calendar-day"];
        if (date.getMonth() !== month) classes.push("outside");
        if (iso === todayIso) classes.push("today");
        if (iso === selectedDate) classes.push("selected");
        days.push(`<button class="${classes.join(" ")}" type="button" data-date="${iso}"><span class="day-number">${date.getDate()}</span><span class="event-dots">${events.slice(0,4).map(() => '<span class="event-dot"></span>').join("")}</span></button>`);
    }

    elements.calendarGrid.innerHTML = days.join("");
    elements.calendarGrid.querySelectorAll("[data-date]").forEach(button => button.addEventListener("click", () => selectCalendarDate(button.dataset.date)));
    renderSelectedDate();
}

function selectCalendarDate(date) {
    selectedDate = date;
    const selected = parseIsoDate(date);
    if (selected.getMonth() !== calendarDate.getMonth() || selected.getFullYear() !== calendarDate.getFullYear()) calendarDate = new Date(selected.getFullYear(), selected.getMonth(), 1);
    renderCalendar();
}

function renderSelectedDate() {
    const records = appData.events.filter(item => item.date === selectedDate).sort(sortEvents);
    const date = parseIsoDate(selectedDate);
    elements.selectedDayTitle.textContent = capitalize(new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long" }).format(date));
    elements.selectedDaySubtitle.textContent = `${records.length} ${records.length === 1 ? "evento cadastrado" : "eventos cadastrados"}`;
    elements.selectedEventsList.innerHTML = records.length ? records.map(item => {
        const attachmentCount = getAttachmentMetadata(item).length;
        return `<div class="selected-event"><time>${escapeHtml(item.time)}</time><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.secretary)} · ${escapeHtml(item.location)}</small>
            ${attachmentCount ? `<button class="event-attachment-link" type="button" onclick="openEventAttachments(${item.id})"><i class="fa-solid fa-paperclip"></i> ${attachmentCount} ${attachmentCount === 1 ? "anexo" : "anexos"}</button>` : ""}</div>`;
    }).join("") : emptyState("fa-calendar-day", "Nenhum evento", "Use o botão “Novo Evento” para cadastrar.");
}

function renderEventsTable() {
    const records = [...appData.events].sort(sortEvents);
    elements.eventsTable.innerHTML = records.length ? records.map(item => {
        const attachmentCount = getAttachmentMetadata(item).length;
        return `<tr><td>${formatShortDate(item.date)}</td><td>${escapeHtml(item.time)}</td><td>${escapeHtml(item.title)}</td><td>${escapeHtml(item.secretary)}</td><td>${escapeHtml(item.location)}</td><td>${escapeHtml(item.responsible)}</td><td>${statusBadge(item.status)}</td>
        <td>${attachmentCount ? `<button class="attachment-count-button" type="button" onclick="openEventAttachments(${item.id})" title="Abrir anexos"><i class="fa-solid fa-paperclip"></i><span>${attachmentCount}</span></button>` : '<span class="no-attachments">—</span>'}</td>
        <td>${tableActions("event", item.id, "openEventModal")}</td></tr>`;
    }).join("") : emptyTableRow(9, "Nenhum evento cadastrado.");
}

function renderTeam() {
    if (!appData.team.length) {
        elements.teamGrid.innerHTML = emptyState("fa-user-group", "Nenhum membro cadastrado", "Use o botão “Adicionar membro” para montar a equipe.");
        return;
    }

    elements.teamGrid.innerHTML = appData.team.map(member => `
        <article class="panel team-card">
            ${canEdit() ? `<button class="team-delete-button" type="button" title="Excluir membro" aria-label="Excluir ${escapeHtml(member.name)}" onclick="deleteRecord('team', ${member.id})"><i class="fa-solid fa-trash"></i></button>` : ""}
            <div class="team-avatar">${escapeHtml(member.initials || initials(member.name))}</div>
            <h3>${escapeHtml(member.name)}</h3>
            <p>${escapeHtml(member.role)}</p>
            <div class="team-meta"><span><i class="fa-regular fa-envelope"></i> ${escapeHtml(member.email)}</span></div>
            <div class="team-meta"><span><i class="fa-solid fa-phone"></i> ${escapeHtml(member.phone)}</span></div>
        </article>`).join("");
}

function renderUsers() {
    if (!isAdmin()) {
        if (elements.usersTable) elements.usersTable.innerHTML = emptyTableRow(7, "Acesso restrito aos administradores.");
        return;
    }

    const query = elements.userSearch.value.trim().toLowerCase();
    const role = elements.userRoleFilter.value;
    const status = elements.userStatusFilter.value;
    const records = [...users]
        .filter(user => role === "todos" || user.role === role)
        .filter(user => status === "todos" || (user.active ? "Ativo" : "Inativo") === status)
        .filter(user => [user.name, user.username, user.email, user.jobTitle].some(value => String(value || "").toLowerCase().includes(query)))
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

    elements.userTotalCount.textContent = users.length;
    elements.userActiveCount.textContent = users.filter(user => user.active).length;
    elements.userAdminCount.textContent = users.filter(user => user.role === "Administrador").length;
    elements.navUserCount.textContent = users.length;
    elements.userResultsCount.textContent = `${records.length} ${records.length === 1 ? "usuário encontrado" : "usuários encontrados"}`;

    elements.usersTable.innerHTML = records.length ? records.map(user => {
        const ownAccount = currentUser && user.id === currentUser.id;
        const statusText = user.active ? "Ativo" : "Inativo";
        return `<tr>
            <td><div class="user-cell"><div class="user-table-avatar">${escapeHtml(initials(user.name))}</div><div><strong>${escapeHtml(user.name)}</strong><small>${escapeHtml(user.jobTitle || "Sem cargo informado")}${ownAccount ? " · Você" : ""}</small></div></div></td>
            <td><strong>${escapeHtml(user.username)}</strong></td>
            <td>${escapeHtml(user.email)}</td>
            <td>${roleBadge(user.role)}</td>
            <td>${statusBadge(statusText)}</td>
            <td>${user.lastLogin ? formatDateTime(user.lastLogin) : "Nunca"}</td>
            <td>
                <button class="table-action" type="button" title="Editar usuário" onclick="openUserModal(${user.id})"><i class="fa-solid fa-pen"></i></button>
                ${ownAccount ? "" : `<button class="table-action" type="button" title="${user.active ? "Desativar" : "Ativar"} usuário" onclick="toggleUserStatus(${user.id})"><i class="fa-solid ${user.active ? "fa-user-slash" : "fa-user-check"}"></i></button>`}
                ${ownAccount ? "" : `<button class="table-action delete" type="button" title="Excluir usuário" onclick="deleteUser(${user.id})"><i class="fa-solid fa-trash"></i></button>`}
            </td>
        </tr>`;
    }).join("") : emptyTableRow(7, "Nenhum usuário corresponde aos filtros.");
}

function renderSecretaries() {
    elements.secretaryGrid.innerHTML = appData.secretaries.map((name, index) => {
        const offices = appData.offices.filter(item => item.secretary === name).length;
        const events = appData.events.filter(item => item.secretary === name).length;
        return `<article class="panel secretary-card"><div class="secretary-card-head"><div class="secretary-icon"><i class="fa-solid fa-building"></i></div><div><h3>${escapeHtml(name)}</h3><p>Secretaria Municipal</p></div></div><div class="secretary-stats"><span><strong>${offices}</strong>Ofícios</span><span><strong>${events}</strong>Eventos</span>${canEdit() ? `<button class="table-action delete" type="button" title="Excluir" onclick="deleteRecord('secretary', ${index})"><i class="fa-solid fa-trash"></i></button>` : ""}</div></article>`;
    }).join("");
}

function renderReports() {
    const offices = appData.offices;
    const completed = offices.filter(item => item.status === "Concluído").length;
    const open = offices.length - completed;
    const completion = offices.length ? Math.round((completed / offices.length) * 100) : 0;
    const monthEvents = appData.events.filter(item => {
        const date = parseIsoDate(item.date);
        return date.getMonth() === calendarDate.getMonth() && date.getFullYear() === calendarDate.getFullYear();
    }).length;

    elements.reportGeneratedAt.textContent = new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
    }).format(new Date());
    elements.reportGeneratedBy.textContent = currentUser?.name || "Usuário do sistema";
    elements.reportCompletionRate.textContent = `${completion}%`;
    elements.reportCompletionBar.style.width = `${completion}%`;
    elements.reportOpenCount.textContent = open;
    elements.reportMonthlyEvents.textContent = monthEvents;

    const statuses = ["Pendente", "Em andamento", "Concluído"];
    elements.reportStatusTable.innerHTML = statuses.map(status => {
        const count = offices.filter(item => item.status === status).length;
        const percentage = offices.length ? Math.round((count / offices.length) * 100) : 0;
        return `<tr><td>${statusBadge(status)}</td><td><strong>${count}</strong></td><td>${percentage}%</td></tr>`;
    }).join("");

    const activeUsers = users.filter(user => user.active).length;
    const summaryItems = [
        ["Total de ofícios", offices.length],
        ["Total de eventos", appData.events.length],
        ["Membros da equipe", appData.team.length],
        ["Secretarias atendidas", appData.secretaries.length],
        ["Usuários ativos", activeUsers]
    ];
    elements.reportSystemSummary.innerHTML = summaryItems.map(([label, value]) => `
        <div class="report-summary-item"><span>${label}</span><strong>${value}</strong></div>`).join("");

    const counts = appData.secretaries.map(secretary => ({ secretary, count: offices.filter(item => item.secretary === secretary).length })).sort((a, b) => b.count - a.count);
    const max = Math.max(...counts.map(item => item.count), 1);
    elements.secretaryBars.innerHTML = counts.map(item => `<div class="bar-row"><span>${escapeHtml(item.secretary)}</span><div class="bar-track"><span style="width:${(item.count / max) * 100}%"></span></div><strong>${item.count}</strong></div>`).join("");
}

function printReports() {
    renderReports();
    window.print();
}

function populateSettings() {
    if (!currentUser) return;
    elements.profileName.value = currentUser.name || "";
    elements.profileEmail.value = currentUser.email || "";
    elements.profileRole.value = currentUser.jobTitle || "";
}

function updateProfileUI() {
    if (!currentUser) return;
    const name = currentUser.name || "Usuário";
    elements.sidebarUserName.textContent = name;
    elements.sidebarUserRole.textContent = currentUser.role;
    elements.welcomeUserName.textContent = firstName(name);
    const avatar = document.querySelector(".user-mini-avatar");
    if (avatar) avatar.textContent = initials(name);
}

function openOfficeModal(id = null) {
    if (!canEdit()) return denyEditing();
    const record = id ? appData.offices.find(item => item.id === id) : null;
    modalType = "office";
    editingRecord = record || null;
    elements.modalEyebrow.textContent = record ? "Editar registro" : "Novo registro";
    elements.modalTitle.textContent = record ? "Editar ofício" : "Cadastrar ofício";
    elements.modalBody.innerHTML = `
        ${field("Número do ofício", "number", "text", record?.number || nextOfficeNumber(), true)}
        ${field("Data de entrada", "date", "date", record?.date || todayIso, true)}
        ${selectField("Secretaria", "secretary", appData.secretaries, record?.secretary || appData.secretaries[0], true)}
        ${field("Responsável", "responsible", "text", record?.responsible || "", true)}
        ${field("Prazo", "deadline", "date", record?.deadline || todayIso, true)}
        ${selectField("Status", "status", ["Pendente", "Em andamento", "Concluído"], record?.status || "Pendente", true)}
        ${textareaField("Assunto / solicitação", "subject", record?.subject || "", true, "full-width")}`;
    openModal();
}

function openEventModal(id = null) {
    if (!canEdit()) return denyEditing();
    const record = id ? appData.events.find(item => item.id === id) : null;
    modalType = "event";
    editingRecord = record || null;
    pendingEventFiles = [];
    eventAttachmentsToRemove = new Set();
    setModalFooterMode(true, "Cancelar");
    elements.modalEyebrow.textContent = record ? "Editar registro" : "Novo registro";
    elements.modalTitle.textContent = record ? "Editar evento" : "Cadastrar evento";
    elements.modalBody.innerHTML = `
        ${field("Data", "date", "date", record?.date || selectedDate || todayIso, true)}
        ${field("Horário", "time", "time", record?.time || "09:00", true)}
        ${selectField("Secretaria", "secretary", appData.secretaries, record?.secretary || appData.secretaries[0], true)}
        ${field("Responsável", "responsible", "text", record?.responsible || "", true)}
        ${field("Local", "location", "text", record?.location || "", true)}
        ${selectField("Status", "status", ["Agendado", "Realizado", "Cancelado"], record?.status || "Agendado", true)}
        ${field("Nome do evento", "title", "text", record?.title || "", true, "full-width")}
        ${eventAttachmentField()}`;
    openModal();
    bindEventAttachmentArea(record);
}

function openTeamModal() {
    if (!canEdit()) return denyEditing();
    modalType = "team";
    editingRecord = null;
    elements.modalEyebrow.textContent = "Novo cadastro";
    elements.modalTitle.textContent = "Adicionar membro da equipe";
    elements.modalBody.innerHTML = `
        ${field("Nome completo", "name", "text", "", true)}${field("Cargo / função", "role", "text", "", true)}
        ${field("E-mail", "email", "email", "", true)}${field("Telefone", "phone", "tel", "", true)}`;
    openModal();
}

function openUserModal(id = null) {
    if (!isAdmin()) return showToast("Acesso restrito", "Somente administradores podem gerenciar usuários.", "error");
    const record = id ? users.find(user => user.id === id) : null;
    modalType = "user";
    editingRecord = record || null;
    elements.modalEyebrow.textContent = record ? "Editar acesso" : "Novo acesso";
    elements.modalTitle.textContent = record ? "Editar usuário" : "Cadastrar usuário";
    elements.modalBody.innerHTML = `
        ${field("Nome completo", "name", "text", record?.name || "", true)}
        ${field("Nome de usuário", "username", "text", record?.username || "", true)}
        ${field("E-mail", "email", "email", record?.email || "", true)}
        ${field("Cargo / função", "jobTitle", "text", record?.jobTitle || "", true)}
        ${selectField("Nível de acesso", "role", ["Administrador", "Editor", "Consulta"], record?.role || "Editor", true)}
        ${selectField("Status", "active", ["Ativo", "Inativo"], record?.active === false ? "Inativo" : "Ativo", true)}
        <label class="form-field full-width"><span>${record ? "Nova senha (opcional)" : "Senha inicial"}</span><input name="password" type="password" autocomplete="new-password" minlength="6" ${record ? "" : "required"} placeholder="Mínimo de 6 caracteres"></label>
        <p class="form-hint">Administrador: acesso total. Editor: pode cadastrar e alterar registros. Consulta: acesso somente para visualização.</p>`;
    openModal();
}

function openSecretaryModal() {
    if (!canEdit()) return denyEditing();
    modalType = "secretary";
    editingRecord = null;
    elements.modalEyebrow.textContent = "Novo cadastro";
    elements.modalTitle.textContent = "Adicionar secretaria";
    elements.modalBody.innerHTML = field("Nome da secretaria", "name", "text", "", true, "full-width");
    openModal();
}

async function saveModalRecord(event) {
    event.preventDefault();
    const formData = Object.fromEntries(new FormData(elements.modalForm).entries());
    delete formData.eventAttachments;

    if (modalType === "office") {
        const duplicate = appData.offices.some(item => item.number.toLowerCase() === formData.number.trim().toLowerCase() && item.id !== editingRecord?.id);
        if (duplicate) return showToast("Número duplicado", "Já existe um ofício com esse número.", "error");
        if (editingRecord) Object.assign(editingRecord, formData);
        else appData.offices.push({ ...formData, id: nextId(appData.offices) });
        showToast("Ofício salvo", "O registro foi atualizado com sucesso.", "success");
    }

    if (modalType === "event") {
        const eventId = editingRecord?.id || nextId(appData.events);
        const currentAttachments = getAttachmentMetadata(editingRecord).filter(item => !eventAttachmentsToRemove.has(item.id));
        let newAttachments = [];

        try {
            setModalSaving(true);
            newAttachments = await savePendingEventFiles(eventId);
            await deleteAttachmentsByIds([...eventAttachmentsToRemove]);
        } catch (error) {
            console.error("Falha ao salvar anexos:", error);
            if (newAttachments.length) {
                try { await deleteAttachmentsByIds(newAttachments.map(item => item.id)); }
                catch (cleanupError) { console.warn("Falha ao limpar anexos novos:", cleanupError); }
            }
            setModalSaving(false);
            return showToast("Falha nos anexos", "Não foi possível salvar os arquivos. Verifique o espaço disponível no navegador.", "error");
        }

        const attachments = [...currentAttachments, ...newAttachments];
        if (editingRecord) Object.assign(editingRecord, formData, { attachments });
        else appData.events.push({ ...formData, id: eventId, attachments });
        selectedDate = formData.date;
        const selected = parseIsoDate(selectedDate);
        calendarDate = new Date(selected.getFullYear(), selected.getMonth(), 1);
        showToast("Evento salvo", attachments.length ? `Evento salvo com ${attachments.length} ${attachments.length === 1 ? "anexo" : "anexos"}.` : "O compromisso foi incluído na agenda.", "success");
    }

    if (modalType === "team") {
        appData.team.push({ ...formData, id: nextId(appData.team), initials: initials(formData.name) });
        showToast("Membro adicionado", "O profissional foi incluído na equipe.", "success");
    }


    if (modalType === "user") {
        if (!isAdmin()) return showToast("Acesso restrito", "Você não possui permissão para esta ação.", "error");
        const username = formData.username.trim();
        const email = formData.email.trim();
        const active = formData.active === "Ativo";
        const duplicateUsername = users.some(user => normalizeText(user.username) === normalizeText(username) && user.id !== editingRecord?.id);
        const duplicateEmail = users.some(user => normalizeText(user.email) === normalizeText(email) && user.id !== editingRecord?.id);
        if (!/^[a-zA-Z0-9._-]{3,30}$/.test(username)) return showToast("Usuário inválido", "Use de 3 a 30 caracteres, sem espaços.", "error");
        if (duplicateUsername) return showToast("Login já cadastrado", "Escolha outro nome de usuário.", "error");
        if (duplicateEmail) return showToast("E-mail já cadastrado", "Este e-mail pertence a outro usuário.", "error");
        if (!editingRecord && formData.password.length < 6) return showToast("Senha muito curta", "Use pelo menos 6 caracteres.", "error");
        if (editingRecord && formData.password && formData.password.length < 6) return showToast("Senha muito curta", "Use pelo menos 6 caracteres.", "error");
        if (editingRecord?.id === currentUser.id && (!active || formData.role !== currentUser.role)) return showToast("Alteração bloqueada", "Você não pode desativar ou alterar o nível da própria conta.", "error");
        if (editingRecord && editingRecord.role === "Administrador" && (formData.role !== "Administrador" || !active) && activeAdminCount() <= 1) return showToast("Administrador obrigatório", "O sistema precisa manter ao menos um administrador ativo.", "error");

        if (editingRecord) {
            Object.assign(editingRecord, {
                name: formData.name.trim(), username, email, jobTitle: formData.jobTitle.trim(), role: formData.role, active
            });
            if (formData.password) editingRecord.password = formData.password;
            if (editingRecord.id === currentUser.id) currentUser = editingRecord;
        } else {
            users.push({
                id: nextId(users), name: formData.name.trim(), username, email, jobTitle: formData.jobTitle.trim(),
                role: formData.role, password: formData.password, active, createdAt: todayIso, lastLogin: ""
            });
        }
        persistUsers();
        applyPermissions();
        updateProfileUI();
        showToast("Usuário salvo", "O acesso foi configurado com sucesso.", "success");
    }

    if (modalType === "secretary") {
        const name = formData.name.trim();
        if (appData.secretaries.some(item => item.toLowerCase() === name.toLowerCase())) return showToast("Secretaria já cadastrada", "Informe outro nome.", "error");
        appData.secretaries.push(name);
        showToast("Secretaria adicionada", "O órgão foi incluído no sistema.", "success");
    }

    persistData();
    renderAll();
    closeModal();
}

function deleteRecord(type, id) {
    if (!canEdit()) return denyEditing();
    const messages = {
        office: "Este ofício será removido permanentemente.",
        event: "Este evento será removido da agenda.",
        team: "Este membro será removido da equipe. Os ofícios e eventos que já possuem o nome dele como responsável serão mantidos.",
        secretary: "A secretaria será removida da lista. Registros já vinculados serão mantidos."
    };
    openConfirm(messages[type] || "Deseja excluir este registro?", async () => {
        if (type === "office") appData.offices = appData.offices.filter(item => item.id !== id);
        if (type === "event") {
            const eventRecord = appData.events.find(item => item.id === id);
            try { await deleteAttachmentsByIds(getAttachmentMetadata(eventRecord).map(item => item.id)); }
            catch (error) { console.warn("Não foi possível remover os arquivos físicos do evento:", error); }
            appData.events = appData.events.filter(item => item.id !== id);
        }
        if (type === "team") appData.team = appData.team.filter(item => item.id !== id);
        if (type === "secretary") appData.secretaries.splice(id, 1);
        persistData();
        renderAll();
        closeConfirm();
        showToast("Registro excluído", "A exclusão foi concluída.", "success");
    });
}

function saveProfile(event) {
    event.preventDefault();
    if (!currentUser) return;
    const email = elements.profileEmail.value.trim();
    if (users.some(user => user.id !== currentUser.id && normalizeText(user.email) === normalizeText(email))) {
        return showToast("E-mail já cadastrado", "Este e-mail pertence a outro usuário.", "error");
    }
    currentUser.name = elements.profileName.value.trim();
    currentUser.email = email;
    currentUser.jobTitle = elements.profileRole.value.trim();
    persistUsers();
    updateProfileUI();
    renderUsers();
    showToast("Perfil atualizado", "As alterações foram salvas.", "success");
}

function changePassword(event) {
    event.preventDefault();
    if (!currentUser) return;
    const current = elements.currentPassword.value;
    const next = elements.newPassword.value;
    const confirmation = elements.confirmPassword.value;

    if (current !== currentUser.password) return showToast("Senha incorreta", "A senha atual não confere.", "error");
    if (next.length < 6) return showToast("Senha muito curta", "Use pelo menos 6 caracteres.", "error");
    if (next !== confirmation) return showToast("Confirmação inválida", "As novas senhas precisam ser iguais.", "error");

    currentUser.password = next;
    persistUsers();
    elements.passwordForm.reset();
    showToast("Senha atualizada", "Use a nova senha no próximo acesso.", "success");
}

function confirmResetData() {
    if (!isAdmin()) return showToast("Acesso restrito", "Somente administradores podem restaurar os dados.", "error");
    openConfirm("Todas as alterações feitas neste navegador serão apagadas, inclusive os usuários cadastrados e os anexos dos eventos. Os dados iniciais serão restaurados.", async () => {
        await clearAttachmentDatabase();
        appData = clone(defaultData);
        users = clone(defaultUsers);
        currentUser = users[0];
        sessionStorage.setItem(STORAGE_KEYS.session, String(currentUser.id));
        persistData();
        persistUsers();
        localStorage.removeItem(STORAGE_KEYS.credentials);
        localStorage.removeItem(STORAGE_KEYS.profile);
        applyPermissions();
        updateProfileUI();
        renderAll();
        closeConfirm();
        showToast("Dados restaurados", "O sistema voltou ao estado inicial.", "success");
    });
}


function toggleUserStatus(id) {
    if (!isAdmin()) return showToast("Acesso restrito", "Somente administradores podem alterar acessos.", "error");
    const user = users.find(item => item.id === id);
    if (!user) return;
    if (currentUser && user.id === currentUser.id) return showToast("Alteração bloqueada", "Você não pode desativar a própria conta.", "error");
    if (user.role === "Administrador" && user.active && activeAdminCount() <= 1) return showToast("Administrador obrigatório", "O sistema precisa manter ao menos um administrador ativo.", "error");
    user.active = !user.active;
    persistUsers();
    renderUsers();
    showToast(user.active ? "Usuário ativado" : "Usuário desativado", `${user.name} agora está ${user.active ? "autorizado" : "impedido"} de acessar o sistema.`, "success");
}

function deleteUser(id) {
    if (!isAdmin()) return showToast("Acesso restrito", "Somente administradores podem excluir usuários.", "error");
    const user = users.find(item => item.id === id);
    if (!user) return;
    if (currentUser && user.id === currentUser.id) return showToast("Exclusão bloqueada", "Você não pode excluir a própria conta.", "error");
    if (user.role === "Administrador" && user.active && activeAdminCount() <= 1) return showToast("Administrador obrigatório", "O sistema precisa manter ao menos um administrador ativo.", "error");
    openConfirm(`O acesso de ${user.name} será excluído permanentemente.`, () => {
        users = users.filter(item => item.id !== id);
        persistUsers();
        renderUsers();
        closeConfirm();
        showToast("Usuário excluído", "O acesso foi removido do sistema.", "success");
    });
}

function exportOfficesCsv() {
    if (!appData.offices.length) return showToast("Nada para exportar", "Não há ofícios cadastrados.", "info");
    const header = ["Número", "Data", "Secretaria", "Assunto", "Responsável", "Prazo", "Status"];
    const rows = appData.offices.map(item => [item.number, item.date, item.secretary, item.subject, item.responsible, item.deadline, item.status]);
    const csv = "\uFEFF" + [header, ...rows].map(row => row.map(csvCell).join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sigcom-oficios-${todayIso}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Arquivo exportado", "A planilha CSV foi gerada.", "success");
}

function openModal() {
    elements.modalBackdrop.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    setTimeout(() => elements.modalBody.querySelector("input:not([type='file']), select, textarea, button")?.focus(), 30);
}

function closeModal() {
    elements.modalBackdrop.classList.add("hidden");
    document.body.style.overflow = "";
    elements.modalForm.reset();
    setModalSaving(false);
    setModalFooterMode(true, "Cancelar");
    pendingEventFiles = [];
    eventAttachmentsToRemove = new Set();
    modalType = null;
    editingRecord = null;
}

function openConfirm(message, callback) {
    elements.confirmMessage.textContent = message;
    confirmCallback = callback;
    elements.confirmBackdrop.classList.remove("hidden");
    document.body.style.overflow = "hidden";
}

function closeConfirm() {
    elements.confirmBackdrop.classList.add("hidden");
    document.body.style.overflow = "";
    confirmCallback = null;
}

function acceptConfirm() {
    if (typeof confirmCallback === "function") confirmCallback();
}

function openMobileSidebar() {
    elements.sidebar.classList.add("open");
    elements.mobileOverlay.classList.add("visible");
}

function closeMobileSidebar() {
    elements.sidebar.classList.remove("open");
    elements.mobileOverlay.classList.remove("visible");
}

function changeMonth(direction) {
    calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + direction, 1);
    renderCalendar();
    renderReports();
}

function showToast(title, message, type = "info") {
    const icons = { success: "fa-circle-check", error: "fa-circle-exclamation", info: "fa-circle-info" };
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fa-solid ${icons[type]} toast-icon"></i><div><strong>${escapeHtml(title)}</strong><small>${escapeHtml(message)}</small></div><button type="button" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>`;
    const remove = () => toast.remove();
    toast.querySelector("button").addEventListener("click", remove);
    elements.toastContainer.appendChild(toast);
    setTimeout(remove, 4300);
}

function eventAttachmentField() {
    return `<section class="attachment-field full-width" aria-labelledby="eventAttachmentsTitle">
        <div class="attachment-heading">
            <div><span class="attachment-title" id="eventAttachmentsTitle"><i class="fa-solid fa-paperclip"></i> Fotos e documentos</span><small>Anexe até ${ATTACHMENT_DB.maxFilesPerEvent} arquivos, com no máximo ${formatFileSize(ATTACHMENT_DB.maxFileSize)} cada.</small></div>
            <span class="attachment-storage-label"><i class="fa-solid fa-database"></i> Salvo neste navegador</span>
        </div>
        <label class="attachment-dropzone" id="eventAttachmentDropzone" for="eventAttachments">
            <input id="eventAttachments" name="eventAttachments" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,image/*">
            <i class="fa-solid fa-cloud-arrow-up"></i>
            <strong>Clique para selecionar ou arraste os arquivos aqui</strong>
            <span>Fotos, PDF, Word, Excel, PowerPoint, textos e ZIP.</span>
        </label>
        <div class="attachment-list" id="eventAttachmentList"></div>
    </section>`;
}

function bindEventAttachmentArea(record) {
    const input = document.getElementById("eventAttachments");
    const dropzone = document.getElementById("eventAttachmentDropzone");
    if (!input || !dropzone) return;

    input.addEventListener("change", () => {
        queueEventFiles([...input.files]);
        input.value = "";
    });

    ["dragenter", "dragover"].forEach(type => dropzone.addEventListener(type, event => {
        event.preventDefault();
        dropzone.classList.add("dragging");
    }));
    ["dragleave", "drop"].forEach(type => dropzone.addEventListener(type, event => {
        event.preventDefault();
        dropzone.classList.remove("dragging");
    }));
    dropzone.addEventListener("drop", event => queueEventFiles([...event.dataTransfer.files]));
    renderEventAttachmentEditor(record);
}

function queueEventFiles(files) {
    const existingCount = getAttachmentMetadata(editingRecord).filter(item => !eventAttachmentsToRemove.has(item.id)).length;
    for (const file of files) {
        if (existingCount + pendingEventFiles.length >= ATTACHMENT_DB.maxFilesPerEvent) {
            showToast("Limite de anexos", `Cada evento pode ter até ${ATTACHMENT_DB.maxFilesPerEvent} arquivos.`, "error");
            break;
        }
        if (!isAcceptedAttachment(file)) {
            showToast("Arquivo não permitido", `${file.name} possui um formato não aceito.`, "error");
            continue;
        }
        if (file.size > ATTACHMENT_DB.maxFileSize) {
            showToast("Arquivo muito grande", `${file.name} ultrapassa ${formatFileSize(ATTACHMENT_DB.maxFileSize)}.`, "error");
            continue;
        }
        const duplicate = pendingEventFiles.some(item => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified);
        if (!duplicate) pendingEventFiles.push(file);
    }
    renderEventAttachmentEditor(editingRecord);
}

function renderEventAttachmentEditor(record) {
    const container = document.getElementById("eventAttachmentList");
    if (!container) return;
    const existing = getAttachmentMetadata(record).filter(item => !eventAttachmentsToRemove.has(item.id));
    const items = [
        ...existing.map(item => attachmentListItem(item, "stored")),
        ...pendingEventFiles.map((file, index) => attachmentListItem({ id: index, name: file.name, type: file.type, size: file.size }, "pending"))
    ];
    container.innerHTML = items.length ? items.join("") : `<div class="attachment-empty"><i class="fa-regular fa-folder-open"></i><span>Nenhum arquivo anexado.</span></div>`;
}

function attachmentListItem(item, source = "stored", readOnly = false) {
    const icon = attachmentIcon(item.type, item.name);
    const actions = source === "stored"
        ? `<button class="attachment-action" type="button" title="Abrir" onclick="openEventAttachment('${escapeJsString(item.id)}')"><i class="fa-solid fa-up-right-from-square"></i></button>
           <button class="attachment-action" type="button" title="Baixar" onclick="downloadEventAttachment('${escapeJsString(item.id)}')"><i class="fa-solid fa-download"></i></button>
           ${readOnly ? "" : `<button class="attachment-action delete" type="button" title="Remover" onclick="removeStoredEventAttachment('${escapeJsString(item.id)}')"><i class="fa-solid fa-trash"></i></button>`}`
        : `<span class="attachment-pending-badge">Aguardando salvar</span><button class="attachment-action delete" type="button" title="Remover da fila" onclick="removePendingEventAttachment(${Number(item.id)})"><i class="fa-solid fa-xmark"></i></button>`;
    return `<div class="attachment-item">
        <div class="attachment-file-icon"><i class="fa-solid ${icon}"></i></div>
        <div class="attachment-file-info"><strong title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</strong><small>${formatFileSize(item.size)}${item.type ? ` · ${escapeHtml(item.type)}` : ""}</small></div>
        <div class="attachment-actions">${actions}</div>
    </div>`;
}

function removePendingEventAttachment(index) {
    pendingEventFiles.splice(index, 1);
    renderEventAttachmentEditor(editingRecord);
}

function removeStoredEventAttachment(id) {
    eventAttachmentsToRemove.add(id);
    renderEventAttachmentEditor(editingRecord);
}

function openEventAttachments(id) {
    const record = appData.events.find(item => item.id === id);
    if (!record) return showToast("Evento não encontrado", "O registro pode ter sido removido.", "error");
    modalType = "attachments-view";
    editingRecord = record;
    setModalFooterMode(false, "Fechar");
    elements.modalEyebrow.textContent = "Arquivos do evento";
    elements.modalTitle.textContent = record.title;
    const attachments = getAttachmentMetadata(record);
    elements.modalBody.innerHTML = `<section class="attachment-field attachment-view full-width">
        <div class="attachment-heading"><div><span class="attachment-title"><i class="fa-solid fa-folder-open"></i> Anexos</span><small>${attachments.length} ${attachments.length === 1 ? "arquivo vinculado" : "arquivos vinculados"} a este evento.</small></div></div>
        <div class="attachment-list">${attachments.length ? attachments.map(item => attachmentListItem(item, "stored", true)).join("") : `<div class="attachment-empty"><i class="fa-regular fa-folder-open"></i><span>Nenhum arquivo anexado.</span></div>`}</div>
        <p class="attachment-browser-note"><i class="fa-solid fa-circle-info"></i> Os arquivos ficam armazenados somente neste navegador e neste dispositivo.</p>
    </section>`;
    openModal();
}

async function savePendingEventFiles(eventId) {
    if (!pendingEventFiles.length) return [];
    const metadata = [];
    try {
        for (const file of pendingEventFiles) {
            const id = createAttachmentId();
            const createdAt = new Date().toISOString();
            await putAttachment({ id, eventId, name: file.name, type: file.type || "application/octet-stream", size: file.size, lastModified: file.lastModified, createdAt, blob: file });
            metadata.push({ id, name: file.name, type: file.type || "application/octet-stream", size: file.size, createdAt });
        }
        return metadata;
    } catch (error) {
        try { await deleteAttachmentsByIds(metadata.map(item => item.id)); }
        catch (cleanupError) { console.warn("Falha ao desfazer anexos parciais:", cleanupError); }
        throw error;
    }
}

async function openEventAttachment(id) {
    try {
        const attachment = await getAttachment(id);
        if (!attachment?.blob) return showToast("Arquivo indisponível", "O anexo não foi localizado neste navegador.", "error");
        const url = URL.createObjectURL(attachment.blob);
        const link = document.createElement("a");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
        console.error("Falha ao abrir anexo:", error);
        showToast("Falha ao abrir", "O navegador não conseguiu acessar este anexo.", "error");
    }
}

async function downloadEventAttachment(id) {
    try {
        const attachment = await getAttachment(id);
        if (!attachment?.blob) return showToast("Arquivo indisponível", "O anexo não foi localizado neste navegador.", "error");
        const url = URL.createObjectURL(attachment.blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = attachment.name || "anexo";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
        console.error("Falha ao baixar anexo:", error);
        showToast("Falha no download", "O navegador não conseguiu acessar este anexo.", "error");
    }
}

function getAttachmentMetadata(eventRecord) {
    return Array.isArray(eventRecord?.attachments) ? eventRecord.attachments : [];
}

function isAcceptedAttachment(file) {
    const extension = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
    return ATTACHMENT_DB.acceptedExtensions.includes(extension);
}

function attachmentIcon(type = "", name = "") {
    const extension = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
    if (type.startsWith("image/")) return "fa-file-image";
    if (type === "application/pdf" || extension === "pdf") return "fa-file-pdf";
    if (["doc", "docx"].includes(extension)) return "fa-file-word";
    if (["xls", "xlsx", "csv"].includes(extension)) return "fa-file-excel";
    if (["ppt", "pptx"].includes(extension)) return "fa-file-powerpoint";
    if (extension === "zip") return "fa-file-zipper";
    return "fa-file-lines";
}

function formatFileSize(bytes = 0) {
    if (!Number(bytes)) return "0 KB";
    const units = ["B", "KB", "MB", "GB"];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const value = bytes / (1024 ** index);
    return `${value >= 10 || index === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`;
}

function createAttachmentId() {
    return crypto.randomUUID ? crypto.randomUUID() : `att-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeJsString(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\r?\n/g, " ");
}

function setModalFooterMode(showSave, cancelLabel = "Cancelar") {
    if (elements.modalSaveButton) elements.modalSaveButton.classList.toggle("hidden", !showSave);
    if (elements.cancelModal) elements.cancelModal.textContent = cancelLabel;
}

function setModalSaving(isSaving) {
    if (!elements.modalSaveButton) return;
    elements.modalSaveButton.disabled = isSaving;
    elements.modalSaveButton.innerHTML = isSaving
        ? '<i class="fa-solid fa-spinner fa-spin"></i> Salvando'
        : '<i class="fa-solid fa-floppy-disk"></i> Salvar';
}

function openAttachmentDatabase() {
    return new Promise((resolve, reject) => {
        if (!window.indexedDB) return reject(new Error("IndexedDB não suportado."));
        const request = indexedDB.open(ATTACHMENT_DB.name, ATTACHMENT_DB.version);
        request.onupgradeneeded = () => {
            const database = request.result;
            if (!database.objectStoreNames.contains(ATTACHMENT_DB.store)) {
                const store = database.createObjectStore(ATTACHMENT_DB.store, { keyPath: "id" });
                store.createIndex("eventId", "eventId", { unique: false });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("Falha ao abrir o banco de anexos."));
    });
}

async function withAttachmentStore(mode, operation) {
    const database = await openAttachmentDatabase();
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(ATTACHMENT_DB.store, mode);
        const store = transaction.objectStore(ATTACHMENT_DB.store);
        let result;
        try { result = operation(store); }
        catch (error) { database.close(); reject(error); return; }
        transaction.oncomplete = () => { database.close(); resolve(result?.result); };
        transaction.onerror = () => { database.close(); reject(transaction.error || new Error("Falha no banco de anexos.")); };
        transaction.onabort = () => { database.close(); reject(transaction.error || new Error("Operação de anexos cancelada.")); };
    });
}

function putAttachment(attachment) {
    return withAttachmentStore("readwrite", store => store.put(attachment));
}

async function getAttachment(id) {
    const database = await openAttachmentDatabase();
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(ATTACHMENT_DB.store, "readonly");
        const request = transaction.objectStore(ATTACHMENT_DB.store).get(id);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error("Falha ao localizar o anexo."));
        transaction.oncomplete = () => database.close();
    });
}

async function deleteAttachmentsByIds(ids) {
    if (!ids.length) return;
    await withAttachmentStore("readwrite", store => ids.forEach(id => store.delete(id)));
}

async function clearAttachmentDatabase() {
    try { await withAttachmentStore("readwrite", store => store.clear()); }
    catch (error) { console.warn("Não foi possível limpar os anexos:", error); }
}

function field(label, name, type, value, required = false, extraClass = "") {
    return `<label class="form-field ${extraClass}"><span>${label}</span><input name="${name}" type="${type}" value="${escapeHtml(value)}" ${required ? "required" : ""}></label>`;
}

function selectField(label, name, options, value, required = false, extraClass = "") {
    return `<label class="form-field ${extraClass}"><span>${label}</span><select name="${name}" ${required ? "required" : ""}>${options.map(option => `<option value="${escapeHtml(option)}" ${option === value ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}</select></label>`;
}

function textareaField(label, name, value, required = false, extraClass = "") {
    return `<label class="form-field ${extraClass}"><span>${label}</span><textarea name="${name}" ${required ? "required" : ""}>${escapeHtml(value)}</textarea></label>`;
}

function statusBadge(status) {
    const className = normalizeText(status).replace(/\s+/g, "-");
    return `<span class="status-badge status-${className}">${escapeHtml(status)}</span>`;
}

function emptyState(icon, title, description) {
    return `<div class="empty-state"><i class="fa-solid ${icon}"></i><strong>${escapeHtml(title)}</strong><span>${escapeHtml(description)}</span></div>`;
}

function emptyTableRow(columns, message) {
    return `<tr><td colspan="${columns}"><div class="empty-state"><i class="fa-solid fa-inbox"></i><strong>${escapeHtml(message)}</strong></div></td></tr>`;
}


function applyPermissions() {
    const admin = isAdmin();
    if (elements.usersNavItem) elements.usersNavItem.classList.toggle("hidden", !admin);
    if (elements.resetDataButton) elements.resetDataButton.classList.toggle("hidden", !admin);
    if (elements.navUserCount) elements.navUserCount.textContent = users.length;
}

function isAdmin() { return Boolean(currentUser && currentUser.role === "Administrador"); }
function canEdit() { return Boolean(currentUser && ["Administrador", "Editor"].includes(currentUser.role)); }
function activeAdminCount() { return users.filter(user => user.active && user.role === "Administrador").length; }
function denyEditing() { showToast("Somente leitura", "Seu nível de acesso não permite cadastrar, editar ou excluir registros.", "error"); }

function tableActions(type, id, editFunctionName) {
    if (!canEdit()) return '<span class="view-only-label">Somente leitura</span>';
    return `<button class="table-action" type="button" title="Editar" onclick="${editFunctionName}(${id})"><i class="fa-solid fa-pen"></i></button><button class="table-action delete" type="button" title="Excluir" onclick="deleteRecord('${type}', ${id})"><i class="fa-solid fa-trash"></i></button>`;
}

function roleBadge(role) {
    return `<span class="role-badge role-${normalizeText(role).replace(/\s+/g, "-")}">${escapeHtml(role)}</span>`;
}

function formatDateTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Nunca";
    return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}

function persistData() {
    localStorage.setItem(STORAGE_KEYS.data, JSON.stringify(appData));
}

function persistUsers() {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
}

function loadUsers() {
    const stored = loadJson(STORAGE_KEYS.users, null);
    if (Array.isArray(stored) && stored.length) return stored;

    const legacyCredentials = loadJson(STORAGE_KEYS.credentials, { username: "admin", password: "Sigcom@2026" });
    const legacyProfile = loadJson(STORAGE_KEYS.profile, { name: "Administrador", email: "admin@prefeitura.gov.br", role: "Administrador do Sistema" });
    const migrated = [{
        id: 1,
        name: legacyProfile.name || "Administrador",
        username: legacyCredentials.username || "admin",
        email: legacyProfile.email || "admin@prefeitura.gov.br",
        jobTitle: legacyProfile.role || "Administrador do Sistema",
        role: "Administrador",
        password: legacyCredentials.password || "Sigcom@2026",
        active: true,
        createdAt: todayIso,
        lastLogin: ""
    }];
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(migrated));
    return migrated;
}

function loadJson(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (error) {
        console.warn(`Falha ao ler ${key}:`, error);
        return fallback;
    }
}

function clone(value) { return JSON.parse(JSON.stringify(value)); }
function nextId(items) { return items.length ? Math.max(...items.map(item => Number(item.id) || 0)) + 1 : 1; }
function firstName(name) { return (name || "Administrador").trim().split(/\s+/)[0]; }
function initials(name) { return (name || "AD").trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase(); }
function truncate(value, length) { return value.length > length ? `${value.slice(0, length - 1)}…` : value; }
function capitalize(value) { return value ? value[0].toUpperCase() + value.slice(1) : value; }
function normalizeText(value) { return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
function parseIsoDate(iso) { const [year, month, day] = iso.split("-").map(Number); return new Date(year, month - 1, day); }
function toIsoLocal(date) { const year = date.getFullYear(); const month = String(date.getMonth() + 1).padStart(2, "0"); const day = String(date.getDate()).padStart(2, "0"); return `${year}-${month}-${day}`; }
function offsetDate(days) { const date = new Date(); date.setDate(date.getDate() + days); return toIsoLocal(date); }
function formatShortDate(iso) { return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(parseIsoDate(iso)); }
function formatLongDate(date) { return new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(date); }
function sortEvents(a, b) { return `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`); }
function csvCell(value) { return `"${String(value ?? "").replace(/"/g, '""')}"`; }
function escapeHtml(value) { return String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char])); }

function nextOfficeNumber() {
    const numbers = appData.offices.map(item => {
        const match = item.number.match(/\/(\d+)$/);
        return match ? Number(match[1]) : 0;
    });
    const next = Math.max(0, ...numbers) + 1;
    return `OF-${currentYear}/${String(next).padStart(4, "0")}`;
}

window.openOfficeModal = openOfficeModal;
window.openEventModal = openEventModal;
window.openEventAttachments = openEventAttachments;
window.openEventAttachment = openEventAttachment;
window.downloadEventAttachment = downloadEventAttachment;
window.removePendingEventAttachment = removePendingEventAttachment;
window.removeStoredEventAttachment = removeStoredEventAttachment;
window.openUserModal = openUserModal;
window.toggleUserStatus = toggleUserStatus;
window.deleteUser = deleteUser;
window.deleteRecord = deleteRecord;

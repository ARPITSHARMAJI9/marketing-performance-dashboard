"use strict";

/*
  Paste your deployed Google Apps Script Web App URL below.
  Leave it unchanged to run the interface with local demo data.
*/
const CONFIG = {
  GOOGLE_APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycby8rsSkxOEcKkpuBfrKE3PtHF_9Nq9huPBGh7RVX3EED9nyjpH95yS3D4OxxRrDNE8/exec",
  ADMIN_ID: "admin",
  ADMIN_PASSWORD: "Market@2026",
  REVENUE_TARGET_PER_WON: 50000,
  STORAGE_KEY: "pulsecrm-submissions-v1",
  THEME_KEY: "pulsecrm-theme"
};

const SOURCES = ["PD", "Google", "Meta"];
const TEAMS = ["Team North", "Team East", "Team South", "Team West"];
const COUNSELLORS = [
  ["ananya@pulsecrm.in", "Ananya Sharma", "Team North", "Meera Kapoor"],
  ["rahul@pulsecrm.in", "Rahul Verma", "Team North", "Meera Kapoor"],
  ["ishita@pulsecrm.in", "Ishita Nair", "Team North", "Meera Kapoor"],
  ["arjun@pulsecrm.in", "Arjun Shah", "Team North", "Meera Kapoor"],
  ["diya@pulsecrm.in", "Diya Joshi", "Team North", "Meera Kapoor"],
  ["kabir@pulsecrm.in", "Kabir Malhotra", "Team North", "Meera Kapoor"],
  ["simran@pulsecrm.in", "Simran Gill", "Team North", "Meera Kapoor"],
  ["rohan@pulsecrm.in", "Rohan Sethi", "Team North", "Meera Kapoor"],
  ["aman@pulsecrm.in", "Aman Gupta", "Team East", "Vivek Rao"],
  ["priya@pulsecrm.in", "Priya Roy", "Team East", "Vivek Rao"],
  ["nisha@pulsecrm.in", "Nisha Iyer", "Team East", "Vivek Rao"],
  ["aditya@pulsecrm.in", "Aditya Sen", "Team East", "Vivek Rao"],
  ["mohit@pulsecrm.in", "Mohit Arora", "Team East", "Vivek Rao"],
  ["ria@pulsecrm.in", "Ria Das", "Team East", "Vivek Rao"],
  ["tanya@pulsecrm.in", "Tanya Bansal", "Team East", "Vivek Rao"],
  ["varun@pulsecrm.in", "Varun Jain", "Team East", "Vivek Rao"],
  ["sana@pulsecrm.in", "Sana Khan", "Team South", "Neha Menon"],
  ["karan@pulsecrm.in", "Karan Patel", "Team South", "Neha Menon"],
  ["aisha@pulsecrm.in", "Aisha Ali", "Team South", "Neha Menon"],
  ["dev@pulsecrm.in", "Dev Khanna", "Team South", "Neha Menon"],
  ["lavanya@pulsecrm.in", "Lavanya Bose", "Team South", "Neha Menon"],
  ["manav@pulsecrm.in", "Manav Singh", "Team South", "Neha Menon"],
  ["sakshi@pulsecrm.in", "Sakshi Paul", "Team South", "Neha Menon"],
  ["vikram@pulsecrm.in", "Vikram Kulkarni", "Team South", "Neha Menon"],
  ["pooja@pulsecrm.in", "Pooja Reddy", "Team West", "Rakesh Suri"],
  ["yash@pulsecrm.in", "Yash Mehta", "Team West", "Rakesh Suri"],
  ["shreya@pulsecrm.in", "Shreya Pillai", "Team West", "Rakesh Suri"],
  ["harsh@pulsecrm.in", "Harsh Goel", "Team West", "Rakesh Suri"],
  ["kriti@pulsecrm.in", "Kriti Anand", "Team West", "Rakesh Suri"],
  ["sameer@pulsecrm.in", "Sameer Dutta", "Team West", "Rakesh Suri"],
  ["megha@pulsecrm.in", "Megha Bhat", "Team West", "Rakesh Suri"],
  ["tarun@pulsecrm.in", "Tarun Chopra", "Team West", "Rakesh Suri"]
].map(([email, name, team, tl]) => ({ email, name, team, tl }));

const state = {
  role: null,
  user: null,
  adminToken: "",
  submissions: [],
  filters: { from: "", to: "", team: "all", counsellor: "all" }
};

const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
const isConnected = () => CONFIG.GOOGLE_APPS_SCRIPT_URL.startsWith("https://script.google.com/macros/s/AKfycby8rsSkxOEcKkpuBfrKE3PtHF_9Nq9huPBGh7RVX3EED9nyjpH95yS3D4OxxRrDNE8/exec");
const money = value => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0
}).format(value || 0);
const number = value => new Intl.NumberFormat("en-IN").format(Math.round(value || 0));
const pct = value => `${Number(value || 0).toFixed(1)}%`;
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

document.addEventListener("DOMContentLoaded", init);

function init() {
  const savedTheme = localStorage.getItem(CONFIG.THEME_KEY) || "dark";
  document.body.dataset.theme = savedTheme;
  $("#modePill").textContent = isConnected() ? "Sheets connected" : "Demo mode";
  $("#connectionText").textContent = isConnected() ? "Google Sheets live" : "Demo database";
  $(".demo-hint").classList.toggle("hidden", isConnected());
  $(".demo-credential").classList.toggle("hidden", isConnected());
  bindGlobalEvents();
  seedDemoSubmissions();
}

function bindGlobalEvents() {
  $$("[data-theme-toggle]").forEach(button => button.addEventListener("click", toggleTheme));
  $$("[data-auth-tab]").forEach(button => button.addEventListener("click", () => switchLogin(button.dataset.authTab)));
  $("#useDemoEmail").addEventListener("click", () => {
    $("#emailInput").value = "ananya@pulsecrm.in";
    $("#emailInput").focus();
  });
  $("#useDemoAdmin").addEventListener("click", () => {
    $("#adminIdInput").value = CONFIG.ADMIN_ID;
    $("#adminPasswordInput").value = CONFIG.ADMIN_PASSWORD;
    $("#adminIdInput").focus();
  });
  $("#counsellorLogin").addEventListener("submit", handleCounsellorLogin);
  $("#adminLogin").addEventListener("submit", handleAdminLogin);
  $("#logoutTop").addEventListener("click", logout);
  $("#logoutSidebar").addEventListener("click", logout);
  $("#mobileMenuButton").addEventListener("click", () => $(".sidebar").classList.toggle("open"));
  $$(".side-nav a").forEach(link => link.addEventListener("click", () => $(".sidebar").classList.remove("open")));
}

function toggleTheme() {
  const theme = document.body.dataset.theme === "dark" ? "light" : "dark";
  document.body.dataset.theme = theme;
  localStorage.setItem(CONFIG.THEME_KEY, theme);
}

function switchLogin(type) {
  $$("[data-auth-tab]").forEach(tab => tab.classList.toggle("active", tab.dataset.authTab === type));
  $("#counsellorLogin").classList.toggle("hidden", type !== "counsellor");
  $("#adminLogin").classList.toggle("hidden", type !== "admin");
}

async function handleCounsellorLogin(event) {
  event.preventDefault();
  const email = $("#emailInput").value.trim().toLowerCase();
  try {
    const user = await getCounsellorByEmail(email);
    if (!user) {
      notify("Unauthorized User. Email is not registered in the master sheet.", true);
      return;
    }
    state.role = "counsellor";
    state.user = user;
    openApp();
    renderCounsellorDashboard();
  } catch (error) {
    notify(`Unable to verify email: ${error.message}`, true);
  }
}

async function handleAdminLogin(event) {
  event.preventDefault();
  const id = $("#adminIdInput").value.trim();
  const password = $("#adminPasswordInput").value;
  try {
    const valid = await verifyAdmin(id, password);
    if (!valid) {
      notify("Incorrect Admin ID or Password.", true);
      return;
    }
    state.role = "admin";
    state.user = { name: "Administrator", id };
    openApp();
    await refreshAdminDashboard();
  } catch (error) {
    notify(`Admin login failed: ${error.message}`, true);
  }
}

function openApp() {
  $("#authView").classList.add("hidden");
  $("#appView").classList.remove("hidden");
  const name = state.user.name;
  $(".side-nav").innerHTML = state.role === "admin"
    ? `<a class="active" href="#admin-overview">Overview</a><a href="#admin-performance">Performance</a><a href="#admin-entries">Submissions</a><a href="#admin-comments">Comments</a>`
    : `<a class="active" href="#counsellor-overview">Overview</a><a href="#dailyMetricsForm">Daily Entry</a>`;
  $("#userBadge").innerHTML = `<span class="avatar">${escapeHtml(initials(name))}</span><span>${escapeHtml(name)}</span>`;
  $$(".side-nav a").forEach(link => link.addEventListener("click", () => $(".sidebar").classList.remove("open")));
}

function logout() {
  state.role = null;
  state.user = null;
  state.adminToken = "";
  $("#appView").classList.add("hidden");
  $("#authView").classList.remove("hidden");
  $("#counsellorDashboard").classList.add("hidden");
  $("#adminDashboard").classList.add("hidden");
  $("#adminPasswordInput").value = "";
  $(".sidebar").classList.remove("open");
}

function renderCounsellorDashboard() {
  $("#adminDashboard").classList.add("hidden");
  const panel = $("#counsellorDashboard");
  panel.classList.remove("hidden");
  $("#pageEyebrow").textContent = "Daily Performance Entry";
  $("#pageTitle").textContent = "Counsellor workspace";
  const user = state.user;
  const date = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  panel.innerHTML = `
    <section id="counsellor-overview" class="welcome-panel">
      <div>
        <p class="eyebrow">Welcome back</p>
        <h3>${escapeHtml(user.name)}</h3>
        <p>Log today's lead-source performance accurately for your team.</p>
      </div>
      <div class="profile-chips">
        <span>${escapeHtml(user.team)}</span>
        <span>TL: ${escapeHtml(user.tl)}</span>
        <span>${escapeHtml(date)}</span>
      </div>
    </section>
    <form id="dailyMetricsForm" class="metrics-entry">
      <div class="section-header">
        <div>
          <h3>Daily Metrics Form</h3>
          <p>Enter results separately for each marketing source.</p>
        </div>
        <span class="tag">Today</span>
      </div>
      <div id="sourceForms" class="sources-grid"></div>
      <div class="comment-panel">
        <label>Daily summary, problems or lead-quality feedback
          <textarea id="dailyComment" placeholder="Share insights, challenges, follow-up priorities, and lead feedback..."></textarea>
        </label>
        <div class="submit-side">
          <button class="primary-button" type="submit">Submit Daily Report</button>
          <small>Date and timestamp are saved automatically.</small>
        </div>
      </div>
    </form>
  `;
  SOURCES.forEach(source => {
    const fragment = $("#sourceCardTemplate").content.cloneNode(true);
    const card = $(".source-form-card", fragment);
    card.dataset.source = source;
    $("h4", card).textContent = source;
    $$("input[type='number']", card).forEach(input => {
      input.value = "0";
      input.addEventListener("input", () => updateConversion(card));
    });
    $("#sourceForms", panel).appendChild(fragment);
  });
  $("#dailyMetricsForm").addEventListener("submit", submitDailyMetrics);
}

function updateConversion(card) {
  const leads = numeric($("[name='leads']", card).value);
  const won = numeric($("[name='won']", card).value);
  const conversion = leads ? won / leads * 100 : 0;
  $("[name='conversion']", card).value = pct(conversion);
  $(".conversion-badge", card).textContent = `${pct(conversion)} conversion`;
}

async function submitDailyMetrics(event) {
event.preventDefault();

const form = event.currentTarget;

  const now = new Date();
  const comment = $("#dailyComment").value.trim();
  const rows = $$(".source-form-card", event.currentTarget).map(card => ({
    date: localISODate(now),
    time: now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
    timestamp: now.toISOString(),
    email: state.user.email,
    counsellor: state.user.name,
    team: state.user.team,
    tl: state.user.tl,
    source: card.dataset.source,
    leads: numeric($("[name='leads']", card).value),
    connectivity: numeric($("[name='connectivity']", card).value),
    intent: numeric($("[name='intent']", card).value),
    positive: numeric($("[name='positive']", card).value),
    won: numeric($("[name='won']", card).value),
    revenue: numeric($("[name='revenue']", card).value),
    followups: numeric($("[name='followups']", card).value),
    pending: numeric($("[name='pending']", card).value),
    conversion: numeric($("[name='won']", card).value) / Math.max(numeric($("[name='leads']", card).value), 1) * 100,
    customMetric: $("[name='custom']", card).value.trim(),
    comment
  }));
  const invalid = rows.find(row =>
    row.connectivity > row.leads ||
    row.intent > row.connectivity ||
    row.positive > row.intent ||
    row.won > row.positive
  );
  if (invalid) {
    notify(`${invalid.source}: metrics must follow Leads >= Connectivity >= Intent >= Positive >= Won.`, true);
    return;
  }
  if (rows.every(row => row.leads === 0 && row.revenue === 0) && !comment) {
    notify("Enter at least one metric or a daily comment before submitting.", true);
    return;
  }
  try {
    await saveSubmissions(rows);
    notify("Daily report submitted successfully.");
    form.reset();
    $$(".source-form-card", form).forEach(card => {

      $$("input[type='number']", card).forEach(input => input.value = "0");
      updateConversion(card);
    });
  } catch (error) {
    notify(`Submission failed: ${error.message}`, true);
  }
}

async function refreshAdminDashboard() {
  try {
    state.submissions = await getSubmissions();
    renderAdminDashboard();
  } catch (error) {
    notify(`Unable to load dashboard: ${error.message}`, true);
  }
}

function renderAdminDashboard() {
  $("#counsellorDashboard").classList.add("hidden");
  const panel = $("#adminDashboard");
  panel.classList.remove("hidden");
  $("#pageEyebrow").textContent = "Admin Control Centre";
  $("#pageTitle").textContent = "Marketing Performance Overview";
  panel.innerHTML = `
    <section id="admin-overview" class="filters-panel">
      <label>From date<input id="filterFrom" type="date" value="${escapeHtml(state.filters.from)}"></label>
      <label>To date<input id="filterTo" type="date" value="${escapeHtml(state.filters.to)}"></label>
      <label>Team
        <select id="filterTeam">
          <option value="all">All Teams</option>
          ${TEAMS.map(team => `<option value="${escapeHtml(team)}">${escapeHtml(team)}</option>`).join("")}
        </select>
      </label>
      <label>Counsellor<select id="filterCounsellor"><option value="all">All Counsellors</option></select></label>
      <button id="resetFilters" class="ghost-button" type="button">Reset filters</button>
    </section>
    <section id="adminContent"></section>
  `;
  $("#filterTeam").value = state.filters.team;
  populateCounsellorFilter();
  $("#filterCounsellor").value = state.filters.counsellor;
  ["#filterFrom", "#filterTo", "#filterTeam", "#filterCounsellor"].forEach(selector => {
    $(selector).addEventListener("change", handleFilterChange);
  });
  $("#resetFilters").addEventListener("click", () => {
    state.filters = { from: "", to: "", team: "all", counsellor: "all" };
    renderAdminDashboard();
  });
  renderAdminContent();
}

function populateCounsellorFilter() {
  const filter = $("#filterCounsellor");
  const users = state.filters.team === "all"
    ? COUNSELLORS
    : COUNSELLORS.filter(user => user.team === state.filters.team);
  filter.innerHTML += users.map(user => `<option value="${escapeHtml(user.name)}">${escapeHtml(user.name)}</option>`).join("");
  if (!users.some(user => user.name === state.filters.counsellor)) state.filters.counsellor = "all";
}

function handleFilterChange() {
  state.filters = {
    from: $("#filterFrom").value,
    to: $("#filterTo").value,
    team: $("#filterTeam").value,
    counsellor: $("#filterCounsellor").value
  };
  if (this.id === "filterTeam") {
    state.filters.counsellor = "all";
    renderAdminDashboard();
    return;
  }
  renderAdminContent();
}

function renderAdminContent() {
  const rows = filteredRows();
  const all = aggregateRows(rows);
  const teams = TEAMS.map(team => aggregateTeamRows(rows.filter(row => row.team === team), team));
  const visibleTeams = state.filters.team === "all"
    ? teams
    : teams.filter(team => team.label === state.filters.team);
  const reportingTeams = visibleTeams.filter(team => team.submissions > 0);
  all.score = average(reportingTeams.map(team => team.score));
  const people = aggregateBy(rows, "counsellor");
  const sources = SOURCES.map(source => aggregateRows(rows.filter(row => row.source === source), source));
  const trends = weeklyTrend(rows);
  $("#adminContent").innerHTML = `
    <div id="admin-performance" class="kpi-grid">
      ${kpi("Overall Score", all.score ? all.score.toFixed(0) : "0", "Weighted performance score")}
      ${kpi("Total Leads", number(all.leads), `${number(all.connectivity)} connected`)}
      ${kpi("Total Won", number(all.won), `${pct(all.conversion)} conversion`)}
      ${kpi("Revenue", money(all.revenue), `${number(all.positive)} positive leads`)}
      ${kpi("Submissions", number(uniqueSubmissionCount(rows)), `${number(people.length)} counsellors reporting`)}
    </div>
    <div class="charts-grid">
      <article class="chart-card">
        <h3>Team Comparison Score</h3>
        <div class="bar-chart">${visibleTeams.map(team => bar(team.label, team.score)).join("")}</div>
      </article>
      <article class="chart-card">
        <h3>Conversion Funnel</h3>
        <div class="funnel">
          ${funnel("Leads", all.leads, 100, 92)}
          ${funnel("Connected", all.connectivity, ratio(all.connectivity, all.leads), 73)}
          ${funnel("Positive", all.positive, ratio(all.positive, all.leads), 52)}
          ${funnel("Won", all.won, ratio(all.won, all.leads), 35)}
        </div>
      </article>
      <article class="chart-card">
        <h3>Weekly Revenue Trend</h3>
        ${trendChart(trends)}
      </article>
    </div>
    <div class="charts-grid">
      <article class="chart-card">
        <h3>Source Comparison: Leads</h3>
        <div class="bar-chart">${sources.map(source => bar(source.label, ratio(source.leads, Math.max(...sources.map(item => item.leads), 1)), number(source.leads))).join("")}</div>
      </article>
      <article class="chart-card">
        <h3>Source Conversion</h3>
        <div class="bar-chart">${sources.map(source => bar(source.label, source.conversion, pct(source.conversion))).join("")}</div>
      </article>
      <article class="chart-card">
        <h3>Score Method</h3>
        <div class="bar-chart">
          ${bar("Connect", 40, "40%")}
          ${bar("Positive", 20, "20%")}
          ${bar("Won", 20, "20%")}
          ${bar("Revenue", 20, "20%")}
        </div>
      </article>
    </div>
    <section class="teams-grid">
      ${visibleTeams.map(teamCard).join("")}
    </section>
    <section id="admin-entries" class="data-card">
      <div class="section-header">
        <div><h3>Counsellor Details</h3><p>Aggregated values for the selected period and filters.</p></div>
      </div>
      ${counsellorTable(people)}
    </section>
    <section id="admin-comments" class="data-card">
      <div class="section-header">
        <div><h3>Latest Submission Comments</h3><p>Expand a counsellor entry to review daily feedback.</p></div>
      </div>
      ${commentsTable(rows)}
    </section>
  `;
}

function kpi(label, value, detail) {
  return `<article class="kpi-card"><div class="label"><span>${label}</span><span>+</span></div><div class="value">${value}</div><small>${detail}</small></article>`;
}

function bar(label, value, display = `${Number(value || 0).toFixed(0)}`) {
  const width = Math.min(Math.max(Number(value) || 0, 0), 100);
  return `<div class="bar-row"><span>${escapeHtml(label)}</span><div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div><strong>${escapeHtml(display)}</strong></div>`;
}

function funnel(label, value, width, tone) {
  return `<div class="funnel-step" style="--width:${Math.max(width, 46)}%;--tone:${tone}%"><span>${label}</span><strong>${number(value)}</strong></div>`;
}

function teamCard(team) {
  return `<article class="team-card">
    <div class="team-score-row"><h3>${escapeHtml(team.label)}</h3><div class="score-circle">${team.score.toFixed(0)}</div></div>
    <div class="team-stats">
      <div><span>Leads</span><strong>${number(team.leads)}</strong></div>
      <div><span>Positive</span><strong>${number(team.positive)}</strong></div>
      <div><span>Won</span><strong>${number(team.won)}</strong></div>
      <div><span>Conversion</span><strong>${pct(team.conversion)}</strong></div>
      <div><span>Revenue</span><strong>${money(team.revenue)}</strong></div>
      <div><span>Reports</span><strong>${number(team.submissions)}</strong></div>
    </div>
  </article>`;
}

function counsellorTable(people) {
  if (!people.length) return `<p class="empty">No counsellor data matches these filters.</p>`;
  return `<div class="table-wrap"><table>
    <thead><tr><th>Counsellor</th><th>Team</th><th>Leads</th><th>Positive</th><th>Won</th><th>Conversion</th><th>Revenue</th><th>Score</th></tr></thead>
    <tbody>${people.sort((a, b) => b.score - a.score).map(person => `<tr>
      <td><strong>${escapeHtml(person.label)}</strong></td><td>${escapeHtml(person.team)}</td>
      <td>${number(person.leads)}</td><td>${number(person.positive)}</td><td>${number(person.won)}</td>
      <td>${pct(person.conversion)}</td><td>${money(person.revenue)}</td><td class="table-score">${person.score.toFixed(0)}</td>
    </tr>`).join("")}</tbody>
  </table></div>`;
}

function commentsTable(rows) {
  const grouped = newestComments(rows);
  if (!grouped.length) return `<p class="empty">No comments found for these filters.</p>`;
  return `<div class="table-wrap"><table>
    <thead><tr><th>Date</th><th>Counsellor</th><th>Team</th><th>Comment / Summary</th></tr></thead>
    <tbody>${grouped.map(row => `<tr>
      <td>${escapeHtml(row.date)}</td><td><strong>${escapeHtml(row.counsellor)}</strong></td><td>${escapeHtml(row.team)}</td>
      <td><details class="comment"><summary>View comment</summary><p>${escapeHtml(row.comment || "No comment submitted.")}</p></details></td>
    </tr>`).join("")}</tbody>
  </table></div>`;
}

function trendChart(items) {
  if (!items.length) return `<p class="empty">No trend data available.</p>`;
  const max = Math.max(...items.map(item => item.revenue), 1);
  const step = items.length > 1 ? 250 / (items.length - 1) : 0;
  const points = items.map((item, index) => `${15 + index * step},${108 - item.revenue / max * 88}`).join(" ");
  const circles = items.map((item, index) => `<circle cx="${15 + index * step}" cy="${108 - item.revenue / max * 88}" r="4" fill="#2bd2a2"></circle>`).join("");
  return `<svg class="trend-svg" viewBox="0 0 280 125" aria-label="Revenue trend">
    <polyline fill="none" stroke="#2bd2a2" stroke-width="3" points="${points}"></polyline>${circles}
  </svg><div class="trend-labels">${items.map(item => `<span>${escapeHtml(item.label)}</span>`).join("")}</div>`;
}

function filteredRows() {
  return state.submissions.filter(row =>
    (!state.filters.from || row.date >= state.filters.from) &&
    (!state.filters.to || row.date <= state.filters.to) &&
    (state.filters.team === "all" || row.team === state.filters.team) &&
    (state.filters.counsellor === "all" || row.counsellor === state.filters.counsellor)
  );
}

function aggregateBy(rows, key) {
  const groups = [...new Set(rows.map(row => row[key]))];
  return groups.map(group => {
    const aggregate = aggregateRows(rows.filter(row => row[key] === group), group);
    if (key === "counsellor") aggregate.team = rows.find(row => row.counsellor === group).team;
    return aggregate;
  });
}

function aggregateRows(rows, label = "All") {
  const sum = field => rows.reduce((total, row) => total + numeric(row[field]), 0);
  const leads = sum("leads");
  const connectivity = sum("connectivity");
  const intent = sum("intent");
  const positive = sum("positive");
  const won = sum("won");
  const revenue = sum("revenue");
  const connectionScore = ratio(connectivity, leads);
  const positiveScore = ratio(positive, intent || leads);
  const wonScore = ratio(won, positive || leads);
  const revenueScore = Math.min(ratio(revenue, won * CONFIG.REVENUE_TARGET_PER_WON || leads * 5000), 100);
  return {
    label, leads, connectivity, intent, positive, won, revenue,
    conversion: ratio(won, leads),
    submissions: uniqueSubmissionCount(rows),
    score: connectionScore * 0.4 + positiveScore * 0.2 + wonScore * 0.2 + revenueScore * 0.2
  };
}

function aggregateTeamRows(rows, label) {
  const team = aggregateRows(rows, label);
  const counsellorScores = aggregateBy(rows, "counsellor").map(person => person.score);
  team.score = average(counsellorScores);
  return team;
}

function newestComments(rows) {
  const map = new Map();
  [...rows].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).forEach(row => {
    const key = `${row.timestamp}|${row.counsellor}`;
    if (!map.has(key)) map.set(key, row);
  });
  return Array.from(map.values()).slice(0, 15);
}

function weeklyTrend(rows) {
  const days = [...new Set(rows.map(row => row.date))].sort().slice(-7);
  return days.map(day => ({
    label: new Date(`${day}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    revenue: rows.filter(row => row.date === day).reduce((sum, row) => sum + numeric(row.revenue), 0)
  }));
}

function uniqueSubmissionCount(rows) {
  return new Set(rows.map(row => `${row.timestamp}|${row.counsellor}`)).size;
}

function ratio(numerator, denominator) {
  return denominator ? numerator / denominator * 100 : 0;
}

function average(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function numeric(value) {
  return Number(value) || 0;
}

function initials(name) {
  return name.split(" ").map(part => part[0]).slice(0, 2).join("").toUpperCase();
}

function localISODate(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

async function getCounsellorByEmail(email) {
  if (!isConnected()) return COUNSELLORS.find(person => person.email === email) || null;
  const response = await fetch(`${CONFIG.GOOGLE_APPS_SCRIPT_URL}?action=login&email=${encodeURIComponent(email)}`);
  const result = await response.json();
  return result.authorized ? result.user : null;
}

async function verifyAdmin(id, password) {
  if (!isConnected()) return id === CONFIG.ADMIN_ID && password === CONFIG.ADMIN_PASSWORD;
  const response = await fetch(CONFIG.GOOGLE_APPS_SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify({ action: "adminLogin", id, password })
  });
  const result = await response.json();
  state.adminToken = result.token || "";
  return Boolean(result.authorized);
}

async function saveSubmissions(rows) {
  if (!isConnected()) {
    const saved = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY) || "[]");
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(saved.concat(rows)));
    return;
  }
  const response = await fetch(CONFIG.GOOGLE_APPS_SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify({ action: "submit", rows })
  });
  const result = await response.json();
  if (!result.success) throw new Error(result.message || "Google Sheet did not accept the report.");
}

async function getSubmissions() {
  if (!isConnected()) return JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY) || "[]");
  const response = await fetch(`${CONFIG.GOOGLE_APPS_SCRIPT_URL}?action=submissions&token=${encodeURIComponent(state.adminToken)}`);
  const result = await response.json();
  if (!result.success) throw new Error(result.message || "Admin access expired.");
  return result.rows || [];
}

function seedDemoSubmissions() {
  if (isConnected() || localStorage.getItem(CONFIG.STORAGE_KEY)) return;
  const comments = [
    "Google lead quality improved; two warm prospects requested callback tomorrow.",
    "PD engagement was strong today. Follow-ups planned for interested students.",
    "Meta leads had lower connectivity; testing an earlier calling window.",
    "Parents responded positively to scholarship information during calls."
  ];
  const rows = [];
  for (let dayOffset = 6; dayOffset >= 0; dayOffset -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - dayOffset);
    COUNSELLORS.forEach((person, index) => {
      SOURCES.forEach((source, sourceIndex) => {
        const leads = 11 + (index * 3 + sourceIndex * 5 + dayOffset) % 28;
        const connectivity = Math.round(leads * (0.52 + ((index + sourceIndex) % 4) * 0.07));
        const intent = Math.round(connectivity * 0.63);
        const positive = Math.round(intent * (0.48 + sourceIndex * 0.08));
        const won = Math.max(0, Math.round(positive * (0.21 + index % 3 * 0.04)));
        const timestamp = new Date(`${localISODate(date)}T${10 + sourceIndex}:15:00`).toISOString();
        rows.push({
          date: localISODate(date), time: `${10 + sourceIndex}:15`, timestamp,
          email: person.email, counsellor: person.name, team: person.team, tl: person.tl, source,
          leads, connectivity, intent, positive, won, revenue: won * (43000 + index * 800),
          followups: Math.round(positive * 0.5), pending: Math.max(positive - won, 0),
          conversion: ratio(won, leads), customMetric: "", comment: comments[(index + dayOffset) % comments.length]
        });
      });
    });
  }
  localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(rows));
}

let toastTimer;
function notify(message, error = false) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.toggle("error", error);
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3600);
}

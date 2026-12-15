(() => {
  "use strict";

  const THEME_KEY = "alofoq_theme_v1";

  const VIEW_META = {
    dashboard: { title: "لوحة التحكم", subtitle: "نظرة شاملة على أرصدتك وحركاتك المالية" },
    accounts: { title: "الحسابات البنكية", subtitle: "إدارة الحسابات الجارية والتوفير وأرقام الآيبان" },
    transfers: { title: "تحويل الأموال", subtitle: "تحويل فوري وآمن بين حساباتك أو للمستفيدين" },
    beneficiaries: { title: "المستفيدون", subtitle: "إدارة قائمة المستفيدين للتحويلات السريعة" },
    cards: { title: "البطاقات البنكية", subtitle: "التحكم بحدود البطاقات، التجميد، والأمان" },
    transactions: { title: "سجل العمليات", subtitle: "متابعة جميع الحركات المصرفية وتصدير الكشوفات" },
    savings: { title: "مدخرات السفر", subtitle: "إجمالي اقتطاع 2% من الرواتب خلال آخر شهرين" },
    settings: { title: "الإعدادات والأمان", subtitle: "بيانات الحساب، رمز التحويل، والنسخ الاحتياطي" }
  };

  let db = null;
  let currentUser = null;
  let currentView = "dashboard";
  let transferMode = "beneficiary";
  let pendingTransfer = null;
  let revealedCards = new Set();
  let balancesMasked = false;

  // ==================== أدوات مساعدة ====================
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMoney(amount, currency = "JOD") {
    const sym = db.currencySymbols[currency] || currency;
    const formatted = Number(amount || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return `${formatted} ${sym}`;
  }

  function toJod(amount, currency) {
    const rate = db.fxRates[currency] || 1;
    return Number(amount) * rate;
  }

  function convertCurrency(amount, fromCurr, toCurr) {
    if (fromCurr === toCurr) return Number(amount);
    const inJod = toJod(amount, fromCurr);
    const targetRate = db.fxRates[toCurr] || 1;
    return inJod / targetRate;
  }

  function formatDate(isoStr) {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString("ar-JO-u-nu-latn", {
      year: "numeric",
      month: "short",
      day: "numeric"
    }) + " • " + d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });
  }

  function maskCardNumber(num) {
    const clean = String(num).replace(/\s+/g, "");
    return `•••• •••• •••• ${clean.slice(-4)}`;
  }

  function formatCardNumber(num) {
    return String(num).replace(/(\d{4})(?=\d)/g, "$1 ").trim();
  }

  function showToast(message, type = "info") {
    const container = $("toastContainer");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3400);
  }

  function copyText(text, successMsg = "تم النسخ بنجاح") {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast(successMsg, "success"))
        .catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg, "success");
    } catch {
      showToast("تعذر النسخ التلقائي", "error");
    }
    ta.remove();
  }

  function getUserAccounts(userId = currentUser.id) {
    return db.accounts.filter((a) => a.userId === userId);
  }

  function getUserBeneficiaries(userId = currentUser.id) {
    return db.beneficiaries.filter((b) => b.userId === userId);
  }

  function getUserCards(userId = currentUser.id) {
    return db.cards.filter((c) => c.userId === userId);
  }

  function getUserTransactions(userId = currentUser.id) {
    return db.transactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  function getUserNotifications(userId = currentUser.id) {
    return db.notifications.filter((n) => n.userId === userId);
  }

  // ==================== التهيئة والمصادقة ====================
  function initApp() {
    BankStore.init();
    db = BankStore.getData();

    const savedTheme = localStorage.getItem(THEME_KEY) || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);

    bindGlobalEvents();

    const sessionUserId = BankStore.getSessionUserId();
    if (sessionUserId) {
      const user = db.users.find((u) => u.id === sessionUserId);
      if (user) {
        enterApp(user);
        return;
      }
    }
    showLoginScreen();
  }

  function showLoginScreen() {
    currentUser = null;
    $("loginView").classList.remove("hidden");
    $("appShell").classList.add("hidden");
    $("loginError").classList.add("hidden");
  }

  function enterApp(user) {
    currentUser = user;
    $("loginView").classList.add("hidden");
    $("appShell").classList.remove("hidden");

    $("sidebarAvatar").textContent = user.avatarInitials;
    $("sidebarUserName").textContent = user.fullName;
    $("sidebarUserTier").textContent = user.tier;

    switchView("dashboard");
    renderAll();
  }

  function switchView(viewName) {
    if (!VIEW_META[viewName]) return;
    currentView = viewName;

    document.querySelectorAll(".view-section").forEach((sec) => sec.classList.remove("active"));
    const target = $(`view-${viewName}`);
    if (target) target.classList.add("active");

    document.querySelectorAll(".sidebar-nav .nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });

    $("pageTitle").textContent = VIEW_META[viewName].title;
    $("pageSubtitle").textContent = VIEW_META[viewName].subtitle;

    closeMobileSidebar();
    renderCurrentView();
  }

  function renderAll() {
    renderNotifications();
    renderCurrentView();
  }

  function renderCurrentView() {
    if (!currentUser) return;
    switch (currentView) {
      case "dashboard":
        renderDashboard();
        break;
      case "accounts":
        renderAccounts();
        break;
      case "transfers":
        renderTransfersView();
        break;
      case "beneficiaries":
        renderBeneficiaries();
        break;
      case "cards":
        renderCards();
        break;
      case "transactions":
        renderTransactionsView();
        break;
      case "savings":
        renderSavings();
        break;
      case "settings":
        renderSettings();
        break;
    }
  }

  // ==================== الإشعارات ====================
  function renderNotifications() {
    const list = getUserNotifications();
    const unreadCount = list.filter((n) => n.unread).length;
    const badge = $("notifBadge");
    if (unreadCount > 0) {
      badge.textContent = unreadCount;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }

    const container = $("notifList");
    if (!list.length) {
      container.innerHTML = `<div class="notif-item"><p>لا توجد إشعارات حالياً.</p></div>`;
      return;
    }

    container.innerHTML = list.map((n) => `
      <div class="notif-item ${n.unread ? "unread" : ""} ${n.action ? "clickable" : ""}"
        ${n.action ? `data-action="${escapeHtml(n.action)}" data-id="${escapeHtml(n.id)}" role="button" tabindex="0"` : ""}>
        <strong>${escapeHtml(n.title)}</strong>
        <p>${escapeHtml(n.body)}</p>
        <small>${escapeHtml(n.time)}${n.action ? " • اضغط لعرض مدخراتك" : ""}</small>
      </div>
    `).join("");
  }

  // صفحة مدخرات السفر (تفتح من إشعار الاقتطاع)
  function renderSavings() {
    const savings = db.notifications.filter((n) => n.userId === currentUser.id && n.savings);
    const total = savings.reduce((sum, n) => sum + (n.amount || 0), 0);

    $("savingsTotal").textContent = formatMoney(total, "JOD");

    const months = [...new Set(savings.map((n) => n.month).filter(Boolean))];
    $("savingsNote").textContent = months.length
      ? `خلال ${months.join(" و")} — تم اقتطاع 2% من الراتب شهرياً لغايات ادخار بداعي السفر`
      : "تم اقتطاع 2% من راتبك شهرياً لغايات ادخار بداعي السفر";

    $("savingsMonths").innerHTML = savings.length
      ? savings.map((n) => `
          <div class="savings-month card">
            <div class="savings-month-head">
              <strong>${escapeHtml(n.month || "شهر")}</strong>
              <span class="savings-chip">اقتطاع 2%</span>
            </div>
            <div class="savings-month-amount mono">${formatMoney(n.amount || 0, "JOD")}</div>
            <small>من راتب ${formatMoney(n.salary || 0, "JOD")} • ${escapeHtml(n.time)}</small>
          </div>
        `).join("")
      : `<div class="card">لا توجد إشعارات اقتطاع حتى الآن.</div>`;
  }

  // ==================== 1. لوحة التحكم ====================
  function renderDashboard() {
    const accounts = getUserAccounts();
    const txns = getUserTransactions();
    const cards = getUserCards();
    const beneficiaries = getUserBeneficiaries();

    const totalJod = accounts.reduce((sum, a) => sum + toJod(a.balance, a.currency), 0);
    const totalIncome = txns
      .filter((t) => t.type === "credit")
      .reduce((sum, t) => sum + toJod(t.amount, t.currency), 0);
    const totalExpense = txns
      .filter((t) => t.type === "debit")
      .reduce((sum, t) => sum + toJod(t.amount, t.currency), 0);

    $("dashTotalBalance").textContent = formatMoney(totalJod, "JOD");
    $("dashAccountCount").textContent = accounts.length === 1 ? "حساب جاري واحد نشط" : `${accounts.length} حسابات نشطة`;
    $("dashTotalIncome").textContent = formatMoney(totalIncome, "JOD");
    $("dashTotalExpense").textContent = formatMoney(totalExpense, "JOD");

    // قائمة الحسابات المختصرة
    $("dashAccountsList").innerHTML = accounts.map((acc) => `
      <div class="mini-account-tile">
        <span class="acc-type">${escapeHtml(acc.typeLabel)}</span>
        <div class="acc-name">${escapeHtml(acc.name)}</div>
        <div class="acc-bal mono balance-sensitive">${formatMoney(acc.balance, acc.currency)}</div>
        <small class="mono" style="color:var(--text-muted)">•••• ${escapeHtml(acc.accountNumber.slice(-4))}</small>
      </div>
    `).join("");

    // الرسم البياني للتدفق المالي
    renderCashflowChart(totalIncome, totalExpense);

    // أحدث 5 عمليات
    const recent = txns.slice(0, 5);
    const recentEl = $("dashRecentTxns");
    if (!recent.length) {
      recentEl.innerHTML = `<p style="color:var(--text-muted)">لا توجد عمليات مسجلة.</p>`;
    } else {
      recentEl.innerHTML = recent.map((t) => `
        <div class="txn-row" data-txn-id="${escapeHtml(t.id)}">
          <div class="txn-left">
            <div class="txn-icon ${t.type}">${t.type === "credit" ? "↓" : "↑"}</div>
            <div class="txn-info">
              <strong>${escapeHtml(t.title)}</strong>
              <small>${escapeHtml(t.category)} • ${formatDate(t.date)}</small>
            </div>
          </div>
          <div class="txn-amount mono ${t.type === "credit" ? "text-success" : "text-danger"} balance-sensitive">
            ${t.type === "credit" ? "+" : "-"}${formatMoney(t.amount, t.currency)}
          </div>
        </div>
      `).join("");
    }

    // نموذج التحويل السريع
    const qtFrom = $("qtFromAccount");
    qtFrom.innerHTML = accounts.map((a) => `
      <option value="${escapeHtml(a.id)}">${escapeHtml(a.name)} (${formatMoney(a.balance, a.currency)})</option>
    `).join("");
    updateQuickTransferUnit();

    const qtBen = $("qtBeneficiary");
    if (beneficiaries.length) {
      qtBen.innerHTML = beneficiaries.map((b) => `
        <option value="${escapeHtml(b.id)}">${escapeHtml(b.alias || b.name)} — ${escapeHtml(b.bankName)}</option>
      `).join("");
    } else {
      qtBen.innerHTML = `<option value="">لا يوجد مستفيدون محفوظون</option>`;
    }

    // البطاقة الرئيسية
    const primaryCard = cards[0];
    const cardWrap = $("dashPrimaryCard");
    if (!primaryCard) {
      cardWrap.innerHTML = `<p style="color:var(--text-muted)">لا توجد بطاقات مرتبطة.</p>`;
    } else {
      const pct = Math.min(100, Math.round((primaryCard.spentThisMonth / primaryCard.monthlyLimit) * 100));
      cardWrap.innerHTML = `
        <div class="bank-card-visual ${escapeHtml(primaryCard.theme)} ${primaryCard.frozen ? "is-frozen" : ""}">
          ${primaryCard.frozen ? `<div class="frozen-ribbon">البطاقة مجمدة مؤقتاً</div>` : ""}
          <div class="vc-top">
            <div class="vc-chip"></div>
            <span class="vc-network">${escapeHtml(primaryCard.network)}</span>
          </div>
          <div class="vc-number">${maskCardNumber(primaryCard.number)}</div>
          <div class="vc-bottom">
            <div><small>CARD HOLDER</small><strong>${escapeHtml(primaryCard.holder)}</strong></div>
            <div><small>EXPIRES</small><strong>${escapeHtml(primaryCard.expiry)}</strong></div>
          </div>
        </div>
        <div style="margin-top:14px">
          <div class="control-row" style="font-size:0.84rem; margin-bottom:6px">
            <span>الإنفاق الشهري</span>
            <strong class="mono balance-sensitive">${formatMoney(primaryCard.spentThisMonth, "JOD")} / ${formatMoney(primaryCard.monthlyLimit, "JOD")}</strong>
          </div>
          <div style="height:8px; background:var(--bg-hover); border-radius:99px; overflow:hidden">
            <div style="height:100%; width:${pct}%; background:var(--primary); border-radius:99px"></div>
          </div>
        </div>
      `;
    }
  }

  function renderCashflowChart(currentIncome, currentExpense) {
    const months = [
      { label: "يوليو", income: 2150, expense: 1120 },
      { label: "أغسطس", income: 2400, expense: 1340 },
      { label: "سبتمبر", income: 2280, expense: 980 },
      { label: "أكتوبر", income: 2550, expense: 1490 },
      { label: "نوفمبر", income: 2450, expense: 1210 },
      { label: "ديسمبر", income: Math.max(currentIncome, 500), expense: Math.max(currentExpense, 200) }
    ];
    const maxVal = Math.max(...months.flatMap((m) => [m.income, m.expense]), 1000);

    $("cashflowChart").innerHTML = `
      <div class="bar-chart">
        ${months.map((m) => {
          const incH = Math.max(8, Math.round((m.income / maxVal) * 100));
          const expH = Math.max(8, Math.round((m.expense / maxVal) * 100));
          return `
            <div class="bar-group" title="الوارد: ${formatMoney(m.income)} | الصادر: ${formatMoney(m.expense)}">
              <div class="bars-pair">
                <div class="bar income" style="height:${incH}%"></div>
                <div class="bar expense" style="height:${expH}%"></div>
              </div>
              <span class="bar-label">${m.label}</span>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  // ==================== 2. الحسابات ====================
  function renderAccounts() {
    const accounts = getUserAccounts();
    $("accountsGrid").innerHTML = accounts.map((acc) => `
      <article class="account-card">
        <div class="account-card-top">
          <div>
            <h3>${escapeHtml(acc.name)}</h3>
            <small style="color:var(--text-muted)">${escapeHtml(acc.typeLabel)}</small>
          </div>
          <span class="badge badge-success">نشط</span>
        </div>

        <div class="account-balance mono balance-sensitive">${formatMoney(acc.balance, acc.currency)}</div>

        <div class="iban-box">
          <div>
            <small>رقم الحساب: <span class="mono">${escapeHtml(acc.accountNumber)}</span></small>
            <code class="mono">${escapeHtml(acc.iban)}</code>
          </div>
          <button type="button" class="btn btn-outline btn-sm copy-iban-btn" data-iban="${escapeHtml(acc.iban)}">نسخ</button>
        </div>

        <div class="account-actions">
          <button type="button" class="btn btn-primary btn-sm transfer-from-acc-btn" data-acc-id="${escapeHtml(acc.id)}" style="flex:1">تحويل من الحساب</button>
          <button type="button" class="btn btn-outline btn-sm view-acc-txns-btn" data-acc-id="${escapeHtml(acc.id)}">كشف الحساب</button>
        </div>
      </article>
    `).join("");
  }

  // ==================== 3. التحويلات ====================
  function renderTransfersView() {
    const accounts = getUserAccounts();
    const beneficiaries = getUserBeneficiaries();

    const fromSelect = $("trFromAccount");
    const prevFrom = fromSelect.value;
    fromSelect.innerHTML = accounts.map((a) => `
      <option value="${escapeHtml(a.id)}">${escapeHtml(a.name)} — ${formatMoney(a.balance, a.currency)}</option>
    `).join("");
    if (prevFrom && accounts.some((a) => a.id === prevFrom)) {
      fromSelect.value = prevFrom;
    }

    const toInternal = $("trToInternalAccount");
    toInternal.innerHTML = accounts.map((a) => `
      <option value="${escapeHtml(a.id)}">${escapeHtml(a.name)} (${escapeHtml(a.currency)})</option>
    `).join("");
    if (accounts.length > 1 && toInternal.value === fromSelect.value) {
      toInternal.selectedIndex = 1;
    }

    const benSelect = $("trBeneficiarySelect");
    const prevBen = benSelect.value;
    benSelect.innerHTML = beneficiaries.map((b) => `
      <option value="${escapeHtml(b.id)}">${escapeHtml(b.name)} (${escapeHtml(b.bankName)})</option>
    `).join("") + `<option value="__manual__">+ إدخال رقم آيبان جديد يدوياً</option>`;
    if (prevBen && (prevBen === "__manual__" || beneficiaries.some((b) => b.id === prevBen))) {
      benSelect.value = prevBen;
    }

    // أسعار الصرف
    $("fxRatesTable").innerHTML = `
      <div class="fx-rate-row"><span>1 دولار أمريكي (USD)</span><strong class="mono">${db.fxRates.USD.toFixed(3)} JOD</strong></div>
      <div class="fx-rate-row"><span>1 يورو (EUR)</span><strong class="mono">${db.fxRates.EUR.toFixed(3)} JOD</strong></div>
    `;

    syncTransferFormUI();
  }

  function syncTransferFormUI() {
    const isInternal = transferMode === "internal";
    $("internalDestWrap").classList.toggle("hidden", !isInternal);
    $("externalDestWrap").classList.toggle("hidden", isInternal);

    const isManual = !isInternal && $("trBeneficiarySelect").value === "__manual__";
    $("manualIbanFields").classList.toggle("hidden", !isManual);

    const accounts = getUserAccounts();
    const fromAcc = accounts.find((a) => a.id === $("trFromAccount").value);
    if (fromAcc) {
      $("trCurrencyTag").textContent = db.currencySymbols[fromAcc.currency] || fromAcc.currency;
    }

    updateFxPreview();
  }

  function updateFxPreview() {
    const preview = $("fxPreviewBox");
    const accounts = getUserAccounts();
    const fromAcc = accounts.find((a) => a.id === $("trFromAccount").value);
    const amount = parseFloat($("trAmount").value || "0");

    if (!fromAcc || transferMode !== "internal") {
      preview.classList.add("hidden");
      return;
    }

    if (accounts.length < 2) {
      preview.classList.remove("hidden");
      preview.innerHTML = `لديك حساب واحد فقط حالياً. لإجراء تحويل بين حساباتك، يمكنك <button type="button" class="text-link" data-goto="accounts">فتح حساب فرعي جديد</button> أولاً.`;
      return;
    }

    const toAcc = accounts.find((a) => a.id === $("trToInternalAccount").value);
    if (!toAcc || fromAcc.id === toAcc.id || fromAcc.currency === toAcc.currency) {
      preview.classList.add("hidden");
      return;
    }

    const converted = convertCurrency(amount || 1, fromAcc.currency, toAcc.currency);
    const rateOne = convertCurrency(1, fromAcc.currency, toAcc.currency);
    preview.classList.remove("hidden");
    preview.innerHTML = amount > 0
      ? `سعر الصرف: <strong class="mono">1 ${fromAcc.currency} = ${rateOne.toFixed(4)} ${toAcc.currency}</strong> • سيصل إلى الحساب المستلم: <strong class="mono">${formatMoney(converted, toAcc.currency)}</strong>`
      : `سعر الصرف المباشر: <strong class="mono">1 ${fromAcc.currency} = ${rateOne.toFixed(4)} ${toAcc.currency}</strong>`;
  }

  function prepareTransferConfirmation(payload) {
    pendingTransfer = payload;
    $("verifyPinInput").value = "";
    $("pinVerifyError").classList.add("hidden");

    const feeText = payload.fee > 0 ? formatMoney(payload.fee, payload.sourceAccount.currency) : "مجاني (0.00)";
    const convertedRow = payload.destCurrency && payload.destCurrency !== payload.sourceAccount.currency
      ? `<div class="summary-row"><span>المبلغ المحول بعد الصرف</span><strong class="mono">${formatMoney(payload.destAmount, payload.destCurrency)}</strong></div>`
      : "";

    $("transferSummaryBox").innerHTML = `
      <div class="summary-row"><span>من حساب</span><strong>${escapeHtml(payload.sourceAccount.name)}</strong></div>
      <div class="summary-row"><span>إلى</span><strong>${escapeHtml(payload.recipientName)}</strong></div>
      <div class="summary-row"><span>الجهة / الآيبان</span><strong class="mono" style="font-size:0.8rem">${escapeHtml(payload.recipientDetail)}</strong></div>
      <div class="summary-row"><span>المبلغ</span><strong class="mono">${formatMoney(payload.amount, payload.sourceAccount.currency)}</strong></div>
      ${convertedRow}
      <div class="summary-row"><span>رسوم التحويل</span><strong>${feeText}</strong></div>
      <div class="summary-row"><span>الغرض</span><strong>${escapeHtml(payload.purpose)}</strong></div>
    `;

    openModal("confirmTransferModal");
  }

  function executePendingTransfer() {
    if (!pendingTransfer) return;
    const {
      mode,
      sourceAccount,
      destAccountId,
      recipientName,
      recipientBank,
      recipientDetail,
      recipientIban,
      amount,
      fee,
      purpose,
      note
    } = pendingTransfer;

    const src = db.accounts.find((a) => a.id === sourceAccount.id);
    const totalDebit = amount + fee;
    if (!src || src.balance < totalDebit) {
      showToast("الرصيد غير كافٍ لإتمام العملية", "error");
      closeAllModals();
      return;
    }

    src.balance = Number((src.balance - totalDebit).toFixed(2));
    const nowIso = new Date().toISOString();
    const refId = `CLIQ-${Math.floor(100000 + Math.random() * 900000)}`;
    const txnId = `TXN-${Math.floor(100000 + Math.random() * 900000)}`;

    const senderTxn = {
      id: txnId,
      userId: currentUser.id,
      accountId: src.id,
      type: "debit",
      category: "تحويل",
      title: mode === "internal" ? `تحويل داخلي إلى ${recipientName}` : `حوالة صادرة إلى ${recipientName}`,
      counterparty: recipientName,
      counterpartyBank: recipientBank || (mode === "internal" ? db.bankInfo.name : "بنك محلي أردني"),
      counterpartyIban: recipientIban || "-",
      amount: totalDebit,
      fee,
      currency: src.currency,
      date: nowIso,
      status: "completed",
      reference: refId,
      note: note ? `${purpose} — ${note}` : purpose
    };
    db.transactions.unshift(senderTxn);

    // إذا كان التحويل لحساب داخلي أو لمستخدم آخر داخل البنك
    let targetAccount = null;
    if (mode === "internal") {
      targetAccount = db.accounts.find((a) => a.id === destAccountId);
    } else if (recipientIban) {
      targetAccount = db.accounts.find(
        (a) => a.iban.toUpperCase() === recipientIban.replace(/\s+/g, "").toUpperCase()
      );
    }

    if (targetAccount) {
      const creditedAmount = Number(convertCurrency(amount, src.currency, targetAccount.currency).toFixed(2));
      targetAccount.balance = Number((targetAccount.balance + creditedAmount).toFixed(2));

      const recipientTxn = {
        id: `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
        userId: targetAccount.userId,
        accountId: targetAccount.id,
        type: "credit",
        category: "تحويل",
        title: mode === "internal" ? `تحويل وارد من ${src.name}` : `حوالة واردة من ${currentUser.fullName}`,
        counterparty: currentUser.fullName,
        amount: creditedAmount,
        currency: targetAccount.currency,
        date: nowIso,
        status: "completed",
        reference: refId,
        note: note || purpose
      };
      db.transactions.unshift(recipientTxn);

      if (targetAccount.userId !== currentUser.id) {
        db.notifications.unshift({
          id: `not_${Date.now()}`,
          userId: targetAccount.userId,
          title: "حوالة بنكية واردة",
          body: `تم إيداع ${formatMoney(creditedAmount, targetAccount.currency)} من ${currentUser.fullName}`,
          time: "الآن",
          unread: true
        });
      }
    }

    db.notifications.unshift({
      id: `not_${Date.now() + 1}`,
      userId: currentUser.id,
      title: "تم تنفيذ التحويل بنجاح",
      body: `تم إرسال ${formatMoney(amount, src.currency)} إلى ${recipientName}`,
      time: "الآن",
      unread: true
    });

    BankStore.save(db);
    pendingTransfer = null;
    closeAllModals();

    $("transferForm").reset();
    $("quickTransferForm").reset();
    renderAll();

    showReceiptModal(senderTxn, true);
    showToast("تم تنفيذ الحوالة بنجاح!", "success");
  }

  // ==================== 4. المستفيدون ====================
  function renderBeneficiaries() {
    const list = getUserBeneficiaries();
    const grid = $("beneficiariesGrid");

    if (!list.length) {
      grid.innerHTML = `<div class="card"><p style="color:var(--text-muted)">لا يوجد مستفيدون محفوظون حالياً.</p></div>`;
      return;
    }

    grid.innerHTML = list.map((b) => {
      const initials = b.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
      return `
        <article class="beneficiary-card">
          <div class="ben-header">
            <div class="ben-avatar">${escapeHtml(initials)}</div>
            <div class="ben-meta">
              <strong>${escapeHtml(b.name)}</strong>
              <small>${escapeHtml(b.bankName)}${b.alias ? ` • ${escapeHtml(b.alias)}` : ""}</small>
            </div>
          </div>
          <div class="iban-box">
            <div>
              <small>IBAN</small>
              <code class="mono">${escapeHtml(b.iban)}</code>
            </div>
            ${b.isInternalBank ? `<span class="badge badge-success">${escapeHtml(db.bankInfo.name)}</span>` : ""}
          </div>
          <div class="account-actions">
            <button type="button" class="btn btn-primary btn-sm quick-pay-ben-btn" data-ben-id="${escapeHtml(b.id)}" style="flex:1">تحويل الآن</button>
            <button type="button" class="btn btn-outline btn-sm delete-ben-btn" data-ben-id="${escapeHtml(b.id)}">حذف</button>
          </div>
        </article>
      `;
    }).join("");
  }

  // ==================== 5. البطاقات ====================
  function renderCards() {
    const cards = getUserCards();
    const accounts = getUserAccounts();

    $("cardsGrid").innerHTML = cards.map((card) => {
      const isRevealed = revealedCards.has(card.id);
      const linkedAcc = accounts.find((a) => a.id === card.accountId);
      const currency = linkedAcc ? linkedAcc.currency : "JOD";

      return `
        <article class="card-panel">
          <div class="bank-card-visual ${escapeHtml(card.theme)} ${card.frozen ? "is-frozen" : ""}">
            ${card.frozen ? `<div class="frozen-ribbon">البطاقة مجمدة مؤقتاً</div>` : ""}
            <div class="vc-top">
              <div class="vc-chip"></div>
              <span class="vc-network">${escapeHtml(card.network)} • ${escapeHtml(card.tier)}</span>
            </div>
            <div class="vc-number">${isRevealed ? formatCardNumber(card.number) : maskCardNumber(card.number)}</div>
            <div class="vc-bottom">
              <div><small>CARD HOLDER</small><strong>${escapeHtml(card.holder)}</strong></div>
              <div><small>EXPIRES</small><strong>${escapeHtml(card.expiry)}</strong></div>
              <div><small>CVV</small><strong>${isRevealed ? escapeHtml(card.cvv) : "•••"}</strong></div>
            </div>
          </div>

          <div class="control-row">
            <div>
              <strong>${escapeHtml(card.label)}</strong>
              <small style="display:block; color:var(--text-muted)">مرتبطة بحساب: ${linkedAcc ? escapeHtml(linkedAcc.name) : "-"}</small>
            </div>
            <button type="button" class="btn btn-outline btn-sm toggle-card-reveal-btn" data-card-id="${escapeHtml(card.id)}">
              ${isRevealed ? "إخفاء الأرقام" : "إظهار التفاصيل"}
            </button>
          </div>

          <div class="card-controls">
            <div class="control-row">
              <span>تجميد البطاقة مؤقتاً</span>
              <label class="switch">
                <input type="checkbox" class="card-toggle-input" data-card-id="${escapeHtml(card.id)}" data-prop="frozen" ${card.frozen ? "checked" : ""} />
                <span class="slider"></span>
              </label>
            </div>
            <div class="control-row">
              <span>تفعيل الدفع الإلكتروني</span>
              <label class="switch">
                <input type="checkbox" class="card-toggle-input" data-card-id="${escapeHtml(card.id)}" data-prop="onlinePayments" ${card.onlinePayments ? "checked" : ""} />
                <span class="slider"></span>
              </label>
            </div>
            <div class="control-row">
              <span>الاستخدام الدولي</span>
              <label class="switch">
                <input type="checkbox" class="card-toggle-input" data-card-id="${escapeHtml(card.id)}" data-prop="internationalUse" ${card.internationalUse ? "checked" : ""} />
                <span class="slider"></span>
              </label>
            </div>

            <div class="limit-box">
              <div class="control-row">
                <span>الحد الشهري للشراء</span>
                <strong class="mono">${formatMoney(card.monthlyLimit, currency)}</strong>
              </div>
              <input type="range" class="card-limit-range" data-card-id="${escapeHtml(card.id)}" min="1000" max="50000" step="500" value="${card.monthlyLimit}" />
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  // ==================== 6. سجل العمليات ====================
  function renderTransactionsView() {
    const accounts = getUserAccounts();
    const accFilter = $("txnAccountFilter");
    const prevVal = accFilter.value;

    accFilter.innerHTML = `<option value="all">كل الحسابات</option>` +
      accounts.map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)}</option>`).join("");
    if (prevVal && (prevVal === "all" || accounts.some((a) => a.id === prevVal))) {
      accFilter.value = prevVal;
    }

    renderFilteredTransactionsTable();
  }

  function getFilteredTransactions() {
    const query = $("txnSearchInput").value.trim().toLowerCase();
    const accId = $("txnAccountFilter").value;
    const type = $("txnTypeFilter").value;

    return getUserTransactions().filter((t) => {
      if (accId !== "all" && t.accountId !== accId) return false;
      if (type !== "all" && t.type !== type) return false;
      if (query) {
        const hay = `${t.title} ${t.counterparty} ${t.reference} ${t.category} ${t.id}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  function renderFilteredTransactionsTable() {
    const list = getFilteredTransactions();
    const accountsMap = Object.fromEntries(getUserAccounts().map((a) => [a.id, a.name]));
    const wrap = $("fullTransactionsList");

    if (!list.length) {
      wrap.innerHTML = `<p style="padding:20px 0; color:var(--text-muted); text-align:center">لا توجد عمليات مطابقة لمعايير البحث.</p>`;
      return;
    }

    wrap.innerHTML = `
      <table class="txn-table">
        <thead>
          <tr>
            <th>العملية</th>
            <th>الحساب</th>
            <th>التصنيف</th>
            <th>التاريخ</th>
            <th>المرجع</th>
            <th>المبلغ</th>
          </tr>
        </thead>
        <tbody>
          ${list.map((t) => `
            <tr data-txn-id="${escapeHtml(t.id)}">
              <td>
                <strong>${escapeHtml(t.title)}</strong>
              </td>
              <td>${escapeHtml(accountsMap[t.accountId] || "-")}</td>
              <td><span class="badge badge-neutral">${escapeHtml(t.category)}</span></td>
              <td style="color:var(--text-muted)">${formatDate(t.date)}</td>
              <td class="mono" style="font-size:0.82rem">${escapeHtml(t.reference)}</td>
              <td class="mono ${t.type === "credit" ? "text-success" : "text-danger"} balance-sensitive" style="font-weight:800">
                ${t.type === "credit" ? "+" : "-"}${formatMoney(t.amount, t.currency)}
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  // ==================== 7. الإعدادات ====================
  function renderSettings() {
    $("profileDetailsList").innerHTML = `
      <div class="profile-row"><span>الاسم الكامل</span><strong>${escapeHtml(currentUser.fullName)}</strong></div>
      <div class="profile-row"><span>اسم المستخدم</span><strong class="mono">${escapeHtml(currentUser.username)}</strong></div>
      <div class="profile-row"><span>البريد الإلكتروني</span><strong class="mono">${escapeHtml(currentUser.email)}</strong></div>
      <div class="profile-row"><span>رقم الجوال</span><strong class="mono">${escapeHtml(currentUser.phone)}</strong></div>
      <div class="profile-row"><span>الهوية الوطنية</span><strong class="mono">${escapeHtml(currentUser.nationalId)}</strong></div>
      <div class="profile-row"><span>فئة العميل</span><strong>${escapeHtml(currentUser.tier)}</strong></div>
    `;
  }

  // ==================== النوافذ المنبثقة ====================
  function openModal(id) {
    $(id).classList.remove("hidden");
  }

  function closeAllModals() {
    document.querySelectorAll(".modal").forEach((m) => m.classList.add("hidden"));
  }

  function showReceiptModal(txn, isNewTransfer = false) {
    $("receiptModalBody").innerHTML = `
      <div class="official-receipt">
        <div class="receipt-bank-banner">
          <div class="receipt-bank-brand">
            <span class="brand-logo-mark receipt-logo" role="img" aria-label="${escapeHtml(db.bankInfo.name)}"></span>
            <div>
              <strong>${escapeHtml(db.bankInfo.name)}</strong>
              <small>${escapeHtml(db.bankInfo.englishName)} • SWIFT: ${escapeHtml(db.bankInfo.swiftCode)}</small>
            </div>
          </div>
          <div class="receipt-doc-badge">
            <strong>${isNewTransfer ? "وصل تحويل مالي" : "إشعار عملية بنكية"}</strong>
          </div>
        </div>

        <div class="receipt-amount-banner">
          <div>
            <div class="receipt-amount-label">المبلغ</div>
            <div class="receipt-amount-value mono" style="color:${txn.type === "credit" ? "#047857" : "#0f172a"}">
              ${txn.type === "credit" ? "+" : "-"}${formatMoney(txn.amount, txn.currency)}
            </div>
          </div>
          <div class="receipt-status-pill">✓ مكتملة ومعتمدة</div>
        </div>

        <div class="receipt-lines">
          <div class="receipt-line"><span>من</span><strong>${escapeHtml(txn.type === "credit" ? txn.counterparty : currentUser.fullName)}</strong></div>
          <div class="receipt-line"><span>إلى</span><strong>${escapeHtml(txn.type === "credit" ? currentUser.fullName : txn.counterparty)}</strong></div>
          <div class="receipt-line"><span>التاريخ</span><strong>${escapeHtml(formatDate(txn.date))}</strong></div>
          <div class="receipt-line"><span>المرجع</span><strong class="mono">${escapeHtml(txn.reference)}</strong></div>
          ${txn.note ? `<div class="receipt-line"><span>البيان</span><strong>${escapeHtml(txn.note)}</strong></div>` : ""}
        </div>

        <div class="receipt-foot">
          وصل صادر عن ${escapeHtml(db.bankInfo.name)} — للاستفسار: <span class="mono">${escapeHtml(db.bankInfo.supportPhone)}</span>
        </div>
      </div>
    `;
    openModal("receiptModal");
  }

  function updateQuickTransferUnit() {
    const acc = getUserAccounts().find((a) => a.id === $("qtFromAccount").value);
    if (acc) {
      $("qtCurrencyUnit").textContent = db.currencySymbols[acc.currency] || acc.currency;
    }
  }

  function closeMobileSidebar() {
    $("sidebar").classList.remove("open");
    $("sidebarBackdrop").classList.add("hidden");
  }

  // ==================== ربط الأحداث ====================
  function bindGlobalEvents() {
    // تعبئة حساب تجريبي عند تسجيل الدخول
    document.querySelectorAll(".demo-user-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("loginIdentifier").value = btn.dataset.user;
        $("loginPassword").value = btn.dataset.pass;
        $("loginError").classList.add("hidden");
      });
    });

    $("toggleLoginPass").addEventListener("click", () => {
      const inp = $("loginPassword");
      inp.type = inp.type === "password" ? "text" : "password";
    });

    $("loginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const identifier = $("loginIdentifier").value.trim().toLowerCase();
      const password = $("loginPassword").value;
      const errBox = $("loginError");

      const user = db.users.find(
        (u) => (u.username.toLowerCase() === identifier || u.email.toLowerCase() === identifier) && u.password === password
      );

      if (!user) {
        errBox.textContent = "اسم المستخدم أو كلمة المرور غير صحيحة. جرّب أحد الحسابات التجريبية أدناه.";
        errBox.classList.remove("hidden");
        return;
      }

      errBox.classList.add("hidden");
      BankStore.setSessionUserId(user.id);
      enterApp(user);
      showToast(`أهلاً بك، ${user.fullName}`, "success");
    });

    $("logoutBtn").addEventListener("click", () => {
      BankStore.setSessionUserId(null);
      $("loginForm").reset();
      showLoginScreen();
      showToast("تم تسجيل الخروج بأمان");
    });

    // التنقل الجانبي وروابط data-goto
    document.querySelectorAll(".sidebar-nav .nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    document.addEventListener("click", (e) => {
      const gotoBtn = e.target.closest("[data-goto]");
      if (gotoBtn) {
        switchView(gotoBtn.dataset.goto);
        return;
      }

      const txnRow = e.target.closest("[data-txn-id]");
      if (txnRow) {
        const txn = db.transactions.find((t) => t.id === txnRow.dataset.txnId);
        if (txn) showReceiptModal(txn, false);
        return;
      }

      const copyBtn = e.target.closest(".copy-iban-btn");
      if (copyBtn) {
        copyText(copyBtn.dataset.iban, "تم نسخ رقم الآيبان بنجاح");
        return;
      }

      const trAccBtn = e.target.closest(".transfer-from-acc-btn");
      if (trAccBtn) {
        switchView("transfers");
        $("trFromAccount").value = trAccBtn.dataset.accId;
        syncTransferFormUI();
        return;
      }

      const viewAccTxns = e.target.closest(".view-acc-txns-btn");
      if (viewAccTxns) {
        switchView("transactions");
        $("txnAccountFilter").value = viewAccTxns.dataset.accId;
        renderFilteredTransactionsTable();
        return;
      }

      const quickPayBen = e.target.closest(".quick-pay-ben-btn");
      if (quickPayBen) {
        transferMode = "beneficiary";
        document.querySelectorAll(".tab-btn").forEach((t) => t.classList.toggle("active", t.dataset.transferMode === "beneficiary"));
        switchView("transfers");
        $("trBeneficiarySelect").value = quickPayBen.dataset.benId;
        syncTransferFormUI();
        return;
      }

      const delBen = e.target.closest(".delete-ben-btn");
      if (delBen) {
        db.beneficiaries = db.beneficiaries.filter((b) => b.id !== delBen.dataset.benId);
        BankStore.save(db);
        renderBeneficiaries();
        showToast("تم حذف المستفيد من القائمة");
        return;
      }

      const revealBtn = e.target.closest(".toggle-card-reveal-btn");
      if (revealBtn) {
        const cid = revealBtn.dataset.cardId;
        if (revealedCards.has(cid)) revealedCards.delete(cid);
        else revealedCards.add(cid);
        renderCards();
        return;
      }

      if (e.target.closest(".close-modal") || e.target.classList.contains("modal-backdrop")) {
        closeAllModals();
      }
    });

    // القائمة الجانبية للجوال
    $("openSidebarBtn").addEventListener("click", () => {
      $("sidebar").classList.add("open");
      $("sidebarBackdrop").classList.remove("hidden");
    });
    $("closeSidebarBtn").addEventListener("click", closeMobileSidebar);
    $("sidebarBackdrop").addEventListener("click", closeMobileSidebar);

    // فتح مركز المساعدة (من صفحة الدخول أو أي زر يحمل data-open-help)
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-help]")) {
        $("helpModal").classList.remove("hidden");
      }
    });

    // إخفاء/إظهار الأرصدة
    $("toggleBalanceMaskBtn").addEventListener("click", () => {
      balancesMasked = !balancesMasked;
      document.body.classList.toggle("balances-hidden", balancesMasked);
      showToast(balancesMasked ? "تم إخفاء الأرصدة" : "تم إظهار الأرصدة");
    });

    // تبديل السمة
    $("themeToggleBtn").addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(THEME_KEY, next);
    });

    // الإشعارات
    $("notifBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      $("notifDropdown").classList.toggle("hidden");
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".notif-wrapper")) {
        $("notifDropdown").classList.add("hidden");
      }
    });
    $("markAllReadBtn").addEventListener("click", () => {
      db.notifications.forEach((n) => {
        if (n.userId === currentUser.id) n.unread = false;
      });
      BankStore.save(db);
      renderNotifications();
    });

    // الضغط على إشعار الاقتطاع يفتح صفحة مدخرات السفر
    $("notifList").addEventListener("click", (e) => {
      const item = e.target.closest(".notif-item[data-action='savings']");
      if (!item) return;
      const notif = db.notifications.find((n) => n.id === item.dataset.id);
      if (notif) {
        notif.unread = false;
        BankStore.save(db);
      }
      $("notifDropdown").classList.add("hidden");
      renderNotifications();
      switchView("savings");
    });

    // التحويل السريع من لوحة التحكم
    $("qtFromAccount").addEventListener("change", updateQuickTransferUnit);
    $("quickTransferForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const src = getUserAccounts().find((a) => a.id === $("qtFromAccount").value);
      const ben = getUserBeneficiaries().find((b) => b.id === $("qtBeneficiary").value);
      const amount = parseFloat($("qtAmount").value);

      if (!src || !ben) {
        showToast("يرجى التأكد من الحساب والمستفيد", "error");
        return;
      }
      if (!amount || amount <= 0) {
        showToast("أدخل مبلغاً صحيحاً للتحويل", "error");
        return;
      }
      if (amount > src.balance) {
        showToast("رصيد الحساب غير كافٍ لإتمام هذا التحويل", "error");
        return;
      }

      prepareTransferConfirmation({
        mode: "beneficiary",
        sourceAccount: src,
        recipientName: ben.name,
        recipientBank: ben.bankName,
        recipientDetail: `${ben.bankName} • ${ben.iban}`,
        recipientIban: ben.iban,
        amount,
        fee: 0,
        purpose: "حوالة كليك سريعة",
        note: ""
      });
    });

    // تبويبات التحويل الرئيسي
    document.querySelectorAll(".tab-btn").forEach((tab) => {
      tab.addEventListener("click", () => {
        transferMode = tab.dataset.transferMode;
        document.querySelectorAll(".tab-btn").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        syncTransferFormUI();
      });
    });

    $("trFromAccount").addEventListener("change", syncTransferFormUI);
    $("trToInternalAccount").addEventListener("change", updateFxPreview);
    $("trBeneficiarySelect").addEventListener("change", syncTransferFormUI);
    $("trAmount").addEventListener("input", updateFxPreview);

    $("transferForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const accounts = getUserAccounts();
      const src = accounts.find((a) => a.id === $("trFromAccount").value);
      const amount = parseFloat($("trAmount").value);
      const purpose = $("trPurpose").value;
      const note = $("trNote").value.trim();

      if (!src) return;
      if (!amount || amount <= 0) {
        showToast("يرجى إدخال مبلغ صحيح أكبر من صفر", "error");
        return;
      }
      if (amount > src.balance) {
        showToast("الرصيد المتاح في الحساب غير كافٍ", "error");
        return;
      }

      if (transferMode === "internal") {
        const dest = accounts.find((a) => a.id === $("trToInternalAccount").value);
        if (!dest || dest.id === src.id) {
          showToast("اختر حساباً مختلفاً للتحويل إليه", "error");
          return;
        }
        const destAmount = convertCurrency(amount, src.currency, dest.currency);
        prepareTransferConfirmation({
          mode: "internal",
          sourceAccount: src,
          destAccountId: dest.id,
          recipientName: dest.name,
          recipientBank: db.bankInfo.name,
          recipientDetail: `حساب داخلي (${dest.iban})`,
          recipientIban: dest.iban,
          destCurrency: dest.currency,
          destAmount,
          amount,
          fee: 0,
          purpose,
          note
        });
      } else {
        const benVal = $("trBeneficiarySelect").value;
        if (benVal === "__manual__") {
          const name = $("trManualName").value.trim();
          const iban = $("trManualIban").value.trim().toUpperCase();
          if (name.length < 3 || iban.length < 12) {
            showToast("يرجى إدخال اسم المستفيد ورقم آيبان صحيح", "error");
            return;
          }
          prepareTransferConfirmation({
            mode: "beneficiary",
            sourceAccount: src,
            recipientName: name,
            recipientBank: "بنك محلي / تحويل آيبان",
            recipientDetail: iban,
            recipientIban: iban,
            amount,
            fee: 0,
            purpose,
            note
          });
        } else {
          const ben = getUserBeneficiaries().find((b) => b.id === benVal);
          if (!ben) {
            showToast("يرجى اختيار مستفيد صحيح", "error");
            return;
          }
          prepareTransferConfirmation({
            mode: "beneficiary",
            sourceAccount: src,
            recipientName: ben.name,
            recipientBank: ben.bankName,
            recipientDetail: `${ben.bankName} • ${ben.iban}`,
            recipientIban: ben.iban,
            amount,
            fee: 0,
            purpose,
            note
          });
        }
      }
    });

    // تأكيد PIN وإتمام الحوالة
    $("pinVerifyForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const entered = $("verifyPinInput").value.trim();
      const expectedPin = currentUser.transferPin || db.bankInfo.defaultTransferPin;
      if (entered !== expectedPin) {
        $("pinVerifyError").textContent = "رمز التحويل غير صحيح (الرمز التجريبي: 1234)";
        $("pinVerifyError").classList.remove("hidden");
        return;
      }
      executePendingTransfer();
    });

    // طباعة الإيصال
    $("printReceiptBtn").addEventListener("click", () => window.print());

    // إضافة مستفيد
    $("addBeneficiaryBtn").addEventListener("click", () => {
      $("addBeneficiaryForm").reset();
      openModal("addBeneficiaryModal");
    });

    $("addBeneficiaryForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("benName").value.trim();
      const alias = $("benAlias").value.trim();
      const bankName = $("benBank").value;
      const iban = $("benIban").value.trim().replace(/\s+/g, "").toUpperCase();

      const isInternalBank = bankName === db.bankInfo.name || db.accounts.some((a) => a.iban.toUpperCase() === iban);
      db.beneficiaries.push({
        id: `ben_${Date.now()}`,
        userId: currentUser.id,
        name,
        alias,
        bankName,
        iban,
        isInternalBank
      });
      BankStore.save(db);
      closeAllModals();
      renderBeneficiaries();
      showToast("تمت إضافة المستفيد بنجاح", "success");
    });

    // فتح حساب فرعي جديد
    $("openNewAccountBtn").addEventListener("click", () => {
      $("newAccountForm").reset();
      openModal("newAccountModal");
    });

    $("newAccountForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("newAccName").value.trim();
      const type = $("newAccType").value;
      const currency = $("newAccCurrency").value;
      const typeLabels = {
        savings: "حساب توفير (عائد 4.5%)",
        checking: "حساب جاري",
        foreign: "حساب عملات أجنبية"
      };
      const randomNum = `0101${Math.floor(100000000 + Math.random() * 899999999)}`;
      db.accounts.push({
        id: `acc_${Date.now()}`,
        userId: currentUser.id,
        name,
        type,
        typeLabel: typeLabels[type] || "حساب فرعي",
        accountNumber: randomNum,
        iban: `JO${Math.floor(10 + Math.random() * 89)}UBSI00010000${randomNum}`,
        currency,
        balance: 0,
        status: "active",
        openedAt: new Date().toISOString().slice(0, 10)
      });
      BankStore.save(db);
      closeAllModals();
      renderAccounts();
      showToast("تم فتح الحساب الفرعي الجديد بنجاح", "success");
    });

    // تحكمات البطاقات
    document.addEventListener("change", (e) => {
      const toggle = e.target.closest(".card-toggle-input");
      if (toggle) {
        const card = db.cards.find((c) => c.id === toggle.dataset.cardId);
        if (card) {
          card[toggle.dataset.prop] = toggle.checked;
          BankStore.save(db);
          renderCards();
          showToast("تم تحديث إعدادات البطاقة", "success");
        }
      }
    });

    document.addEventListener("input", (e) => {
      const range = e.target.closest(".card-limit-range");
      if (range) {
        const card = db.cards.find((c) => c.id === range.dataset.cardId);
        if (card) {
          card.monthlyLimit = Number(range.value);
          BankStore.save(db);
          const label = range.closest(".limit-box").querySelector("strong");
          const acc = db.accounts.find((a) => a.id === card.accountId);
          if (label) label.textContent = formatMoney(card.monthlyLimit, acc ? acc.currency : "JOD");
        }
      }
    });

    // فلاتر العمليات وتصدير CSV
    $("txnSearchInput").addEventListener("input", renderFilteredTransactionsTable);
    $("txnAccountFilter").addEventListener("change", renderFilteredTransactionsTable);
    $("txnTypeFilter").addEventListener("change", renderFilteredTransactionsTable);

    $("exportCsvBtn").addEventListener("click", () => {
      const list = getFilteredTransactions();
      const rows = [["الرقم", "النوع", "التصنيف", "الوصف", "الطرف المقابل", "المبلغ", "العملة", "التاريخ", "المرجع"]];
      list.forEach((t) => {
        rows.push([
          t.id,
          t.type === "credit" ? "وارد" : "صادر",
          t.category,
          t.title,
          t.counterparty,
          t.amount,
          t.currency,
          t.date,
          t.reference
        ]);
      });
      const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `union-bank-statement-${currentUser.username}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("تم تصدير كشف الحساب بنجاح", "success");
    });

    // الإعدادات: تغيير رمز PIN، تنزيل JSON، إعادة الضبط
    $("changePinForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const cur = $("currentPinInput").value.trim();
      const next = $("newPinInput").value.trim();
      if (cur !== currentUser.transferPin) {
        showToast("رمز التحويل الحالي غير صحيح", "error");
        return;
      }
      if (!/^\d{4}$/.test(next)) {
        showToast("يجب أن يتكون الرمز الجديد من 4 أرقام", "error");
        return;
      }
      const userRef = db.users.find((u) => u.id === currentUser.id);
      if (userRef) {
        userRef.transferPin = next;
        currentUser.transferPin = next;
        BankStore.save(db);
        $("changePinForm").reset();
        showToast("تم تحديث رمز الأمان بنجاح", "success");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", initApp);
})();

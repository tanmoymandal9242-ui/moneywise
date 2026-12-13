const STORAGE_KEY = "moneywise_transactions_v1";

const DEFAULT_ELEMENTS = {
  form: "transaction-form",
  titleInput: "title-input",
  amountInput: "amount-input",
  typeInput: "type-input",
  filterInput: "filter-type",
  balanceEl: "total-balance",
  incomeEl: "total-income",
  expenseEl: "total-expense",
  listEl: "transaction-list",
  errorEl: "form-error",
  clearAllBtn: "clear-all-btn"
};

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.amount === "number" &&
        Number.isFinite(item.amount) &&
        item.amount > 0 &&
        (item.type === "income" || item.type === "expense")
    );
  } catch (err) {
    console.error("Failed to load transactions:", err);
    return [];
  }
}

function saveTransactions(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch (err) {
    console.error("Failed to save transactions:", err);
    return false;
  }
}

function createMoneyWiseApp(customIds = {}) {
  const ids = { ...DEFAULT_ELEMENTS, ...customIds };
  let transactions = loadTransactions();
  let activeFilter = "all";

  const el = {
    form: document.getElementById(ids.form),
    titleInput: document.getElementById(ids.titleInput),
    amountInput: document.getElementById(ids.amountInput),
    typeInput: document.getElementById(ids.typeInput),
    filterInput: document.getElementById(ids.filterInput),
    balanceEl: document.getElementById(ids.balanceEl),
    incomeEl: document.getElementById(ids.incomeEl),
    expenseEl: document.getElementById(ids.expenseEl),
    listEl: document.getElementById(ids.listEl),
    errorEl: document.getElementById(ids.errorEl),
    clearAllBtn: document.getElementById(ids.clearAllBtn)
  };

  function setError(message = "") {
    if (el.errorEl) {
      el.errorEl.textContent = message;
    }
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("bn-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  }

  function calculateSummary(items) {
    let income = 0;
    let expense = 0;

    for (const item of items) {
      if (item.type === "income") {
        income += item.amount;
      } else if (item.type === "expense") {
        expense += item.amount;
      }
    }

    return {
      income,
      expense,
      balance: income - expense
    };
  }

  function renderSummary() {
    const { income, expense, balance } = calculateSummary(transactions);

    if (el.balanceEl) el.balanceEl.textContent = formatCurrency(balance);
    if (el.incomeEl) el.incomeEl.textContent = formatCurrency(income);
    if (el.expenseEl) el.expenseEl.textContent = formatCurrency(expense);
  }

  function renderList() {
    if (!el.listEl) return;

    const visibleItems =
      activeFilter === "all"
        ? transactions
        : transactions.filter((item) => item.type === activeFilter);

    el.listEl.replaceChildren();

    if (visibleItems.length === 0) {
      const emptyLi = document.createElement("li");
      emptyLi.className = "empty-state";
      emptyLi.textContent = "কোনো লেনদেন পাওয়া যায়নি।";
      el.listEl.appendChild(emptyLi);
      return;
    }

    const fragment = document.createDocumentFragment();

    for (const item of visibleItems) {
      const li = document.createElement("li");
      li.className = `transaction-item ${item.type}`;
      li.dataset.id = item.id;

      const titleSpan = document.createElement("span");
      titleSpan.className = "tx-title";
      titleSpan.textContent = item.title;

      const typeSpan = document.createElement("span");
      typeSpan.className = "tx-type";
      typeSpan.textContent = item.type === "income" ? "আয়" : "ব্যয়";

      const amountSpan = document.createElement("span");
      amountSpan.className = "tx-amount";
      const sign = item.type === "income" ? "+" : "-";
      amountSpan.textContent = `${sign}${formatCurrency(item.amount)}`;

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "delete-btn";
      deleteBtn.dataset.action = "delete";
      deleteBtn.dataset.id = item.id;
      deleteBtn.setAttribute("aria-label", `${item.title} মুছুন`);
      deleteBtn.textContent = "ডিলিট";

      li.append(titleSpan, typeSpan, amountSpan, deleteBtn);
      fragment.appendChild(li);
    }

    el.listEl.appendChild(fragment);
  }

  function render() {
    renderSummary();
    renderList();
  }

  function addTransaction(title, amount, type) {
    const cleanTitle = typeof title === "string" ? title.trim() : "";
    const cleanAmount = Number(amount);
    const isValidType = type === "income" || type === "expense";

    if (!cleanTitle) {
      setError("অনুগ্রহ করে লেনদেনের একটি নাম লিখুন।");
      return false;
    }
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      setError("০-এর চেয়ে বড় সঠিক টাকার পরিমাণ লিখুন।");
      return false;
    }
    if (!isValidType) {
      setError("আয় অথবা ব্যয়—সঠিক ধরন নির্বাচন করুন।");
      return false;
    }

    setError("");

    const newItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: cleanTitle,
      amount: cleanAmount,
      type
    };

    transactions = [newItem, ...transactions];
    saveTransactions(transactions);
    render();
    return true;
  }

  function deleteTransaction(id) {
    const next = transactions.filter((item) => item.id !== id);
    if (next.length === transactions.length) return false;

    transactions = next;
    saveTransactions(transactions);
    render();
    return true;
  }

  function clearAllTransactions() {
    transactions = [];
    saveTransactions(transactions);
    setError("");
    render();
  }

  function setFilter(filterValue) {
    if (filterValue === "all" || filterValue === "income" || filterValue === "expense") {
      activeFilter = filterValue;
      renderList();
    }
  }

  function bindEvents() {
    if (el.form) {
      el.form.addEventListener("submit", (event) => {
        event.preventDefault();
        const title = el.titleInput ? el.titleInput.value : "";
        const amount = el.amountInput ? el.amountInput.value : "";
        const type = el.typeInput ? el.typeInput.value : "expense";

        const added = addTransaction(title, amount, type);
        if (added) {
          el.form.reset();
          if (el.titleInput) el.titleInput.focus();
        }
      });
    }

    if (el.listEl) {
      el.listEl.addEventListener("click", (event) => {
        const btn = event.target.closest('[data-action="delete"]');
        if (!btn) return;
        const targetId = btn.dataset.id;
        if (targetId) {
          deleteTransaction(targetId);
        }
      });
    }

    if (el.filterInput) {
      el.filterInput.addEventListener("change", (event) => {
        setFilter(event.target.value);
      });
    }

    if (el.clearAllBtn) {
      el.clearAllBtn.addEventListener("click", () => {
        clearAllTransactions();
      });
    }
  }

  bindEvents();
  render();

  return {
    addTransaction,
    deleteTransaction,
    clearAllTransactions,
    setFilter,
    getState: () => ({
      transactions: [...transactions],
      summary: calculateSummary(transactions),
      filter: activeFilter
    })
  };
}

document.addEventListener("DOMContentLoaded", () => {
  window.moneyWiseApp = createMoneyWiseApp();
});

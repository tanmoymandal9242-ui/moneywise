// Data store korar array (localStorage thakle sekhan theke nibe)
let transactions = JSON.parse(localStorage.getItem("moneywise_data")) || [];

// Notun income ba expense jog korar function
function addTransaction(title, amount, type) {
  const cleanAmount = Number(amount);
  if (!title.trim() || isNaN(cleanAmount) || cleanAmount <= 0) {
    return;
  }

  const entry = {
    id: Date.now(),
    title: title.trim(),
    amount: cleanAmount,
    type: type // "income" ba "expense"
  };

  transactions.push(entry);
  saveAndRender();
}

// Total balance calculate kora
function getSummary() {
  let income = 0;
  let expense = 0;

  for (const item of transactions) {
    if (item.type === "income") {
      income += item.amount;
    } else {
      expense += item.amount;
    }
  }

  return {
    income,
    expense,
    balance: income - expense
  };
}

// Browser-e save rakha
function saveAndRender() {
  localStorage.setItem("moneywise_data", JSON.stringify(transactions));
  const summary = getSummary();
  console.log("Summary:", summary, "All items:", transactions);
}

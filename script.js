
// ========================================
// 1. SELECT HTML ELEMENTS
// ========================================

const form = document.getElementById("transactionForm");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const editIdInput = document.getElementById("editId");

const balanceElement = document.getElementById("balance");
const incomeElement = document.getElementById("income");
const expenseElement = document.getElementById("expense");

const transactionList = document.getElementById("transactionList");
const emptyMessage = document.getElementById("emptyMessage");

const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");
const filterCategory = document.getElementById("filterCategory");
const filterDate = document.getElementById("filterDate");

const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const formTitle = document.getElementById("formTitle");

const exportBtn = document.getElementById("exportBtn");
const clearAllBtn = document.getElementById("clearAllBtn");
const themeBtn = document.getElementById("themeBtn");

const reportMonth = document.getElementById("reportMonth");
const monthLabel = document.getElementById("monthLabel");
const monthlySavings = document.getElementById("monthlySavings");
const resultCount = document.getElementById("resultCount");


// ========================================
// 2. APPLICATION DATA
// ========================================

let transactions = [];

let monthlyChart = null;
let categoryChart = null;

const STORAGE_KEY = "expenseTrackerProData";


// ========================================
// 3. LOAD DATA FROM LOCAL STORAGE
// ========================================

function loadTransactions() {

    try {
        const savedData = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        if (Array.isArray(savedData)) {
            transactions = savedData.filter(t =>
                t &&
                typeof t.id === "string" &&
                typeof t.description === "string" &&
                Number.isFinite(t.amount) &&
                t.amount > 0 &&
                ["income", "expense"].includes(t.type) &&
                typeof t.category === "string" &&
                typeof t.date === "string" &&
                /^\d{4}-\d{2}-\d{2}$/.test(t.date)
            );
        }

    } catch (error) {
        console.error("Error loading data:", error);
        transactions = [];
    }
}


// ========================================
// 4. SAVE DATA
// ========================================

function saveTransactions() {

    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(transactions)
        );
    } catch (error) {
        alert("Unable to save data. Browser storage may be full.");
        console.error(error);
    }
}


// ========================================
// 5. FORMAT CURRENCY
// ========================================

function formatCurrency(amount) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);

}


// ========================================
// 6. SET DEFAULT DATE
// ========================================

function getToday() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, "0");

    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// ========================================
// 7. UPDATE DASHBOARD SUMMARY
// ========================================

function updateSummary() {

    const totalIncome = transactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions
        .filter(t => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0);

    const balance = totalIncome - totalExpense;

    incomeElement.textContent = formatCurrency(totalIncome);

    expenseElement.textContent = formatCurrency(totalExpense);

    balanceElement.textContent = formatCurrency(balance);

}


// ========================================
// 8. ADD OR UPDATE TRANSACTION
// ========================================

form.addEventListener("submit", function(event) {

    event.preventDefault();

    const description = descriptionInput.value.trim();

    const amount = Number(amountInput.value);

    const type = typeInput.value;

    const category = categoryInput.value;

    const date = dateInput.value;

    if (!description || !Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid description and amount.");
        return;
    }

    if (!["income", "expense"].includes(type)) {
        alert("Invalid transaction type.");
        return;
    }

    if (!category || !date || date > getToday()) {
        alert("Please select a valid date and category. Future dates are not allowed.");
        return;
    }

    const editId = editIdInput.value;

    if (editId) {

        // UPDATE EXISTING TRANSACTION

        const index = transactions.findIndex(t => t.id === editId);

        if (index === -1) {
            alert("Transaction not found.");
            resetForm();
            return;
        }

        transactions[index] = {
            ...transactions[index],
            description,
            amount,
            type,
            category,
            date
        };

        alert("Transaction updated successfully!");

    } else {

        // CREATE NEW TRANSACTION

        const transaction = {

            id: crypto.randomUUID(),

            description,

            amount,

            type,

            category,

            date

        };

        transactions.unshift(transaction);

    }

    saveTransactions();

    resetForm();

    refreshDashboard();

});


// ========================================
// 9. DISPLAY TRANSACTIONS
// ========================================

function displayTransactions() {

    transactionList.innerHTML = "";

    const filteredTransactions = getFilteredTransactions();

    emptyMessage.classList.toggle(
        "hidden",
        filteredTransactions.length !== 0
    );

    resultCount.textContent =
        `${filteredTransactions.length} transactions`;

    filteredTransactions.forEach(transaction => {

        const row = document.createElement("tr");

        const descriptionCell = document.createElement("td");
        descriptionCell.textContent = transaction.description;

        const categoryCell = document.createElement("td");
        categoryCell.textContent = transaction.category;

        const dateCell = document.createElement("td");
        dateCell.textContent = transaction.date;

        const typeCell = document.createElement("td");
        typeCell.textContent = transaction.type;

        const amountCell = document.createElement("td");

        amountCell.textContent =
            (transaction.type === "income" ? "+ " : "- ") +
            formatCurrency(transaction.amount);

        amountCell.className =
            transaction.type === "income"
                ? "income-text"
                : "expense-text";

        const actionCell = document.createElement("td");

        const actions = document.createElement("div");
        actions.className = "action-buttons";

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "edit-btn";

        editButton.addEventListener("click", function() {
            editTransaction(transaction.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", function() {
            deleteTransaction(transaction.id);
        });

        actions.append(editButton, deleteButton);

        actionCell.appendChild(actions);

        row.append(
            descriptionCell,
            categoryCell,
            dateCell,
            typeCell,
            amountCell,
            actionCell
        );

        transactionList.appendChild(row);

    });

}


// ========================================
// 10. SEARCH AND FILTER
// ========================================

function getFilteredTransactions() {

    const searchText = searchInput.value.toLowerCase().trim();

    const selectedType = filterType.value;

    const selectedCategory = filterCategory.value;

    const selectedDate = filterDate.value;

    return transactions.filter(t => {

        const matchesSearch =
            t.description.toLowerCase().includes(searchText) ||
            t.category.toLowerCase().includes(searchText);

        const matchesType =
            selectedType === "all" || t.type === selectedType;

        const matchesCategory =
            selectedCategory === "all" ||
            t.category === selectedCategory;

        const matchesDate =
            !selectedDate || t.date === selectedDate;

        return (
            matchesSearch &&
            matchesType &&
            matchesCategory &&
            matchesDate
        );

    });

}


// Listen for filter changes

searchInput.addEventListener("input", displayTransactions);

filterType.addEventListener("change", displayTransactions);

filterCategory.addEventListener("change", displayTransactions);

filterDate.addEventListener("change", displayTransactions);


// ========================================
// 11. EDIT TRANSACTION
// ========================================

function editTransaction(id) {

    const transaction = transactions.find(t => t.id === id);

    if (!transaction) return;

    descriptionInput.value = transaction.description;

    amountInput.value = transaction.amount;

    typeInput.value = transaction.type;

    categoryInput.value = transaction.category;

    dateInput.value = transaction.date;

    editIdInput.value = transaction.id;

    formTitle.textContent = "Edit Transaction";

    submitBtn.textContent = "Update Transaction";

    cancelBtn.classList.remove("hidden");

    form.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


// ========================================
// 12. RESET FORM
// ========================================

function resetForm() {

    form.reset();

    editIdInput.value = "";

    dateInput.value = getToday();

    formTitle.textContent = "Add New Transaction";

    submitBtn.textContent = "Add Transaction";

    cancelBtn.classList.add("hidden");

}


// Cancel edit

cancelBtn.addEventListener("click", resetForm);


// ========================================
// 13. DELETE TRANSACTION
// ========================================

function deleteTransaction(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    transactions = transactions.filter(t => t.id !== id);

    if (editIdInput.value === id) {
        resetForm();
    }

    saveTransactions();

    refreshDashboard();

}


// ========================================
// 14. CLEAR ALL TRANSACTIONS
// ========================================

clearAllBtn.addEventListener("click", function() {

    if (transactions.length === 0) {
        alert("No transactions to clear.");
        return;
    }

    const confirmed = confirm(
        "Are you sure? This will permanently delete all transactions."
    );

    if (!confirmed) return;

    transactions = [];

    saveTransactions();

    resetForm();

    refreshDashboard();

});


// ========================================
// 15. MONTHLY REPORT
// ========================================

function updateMonthlyReport() {

    const selectedMonth = reportMonth.value;

    const monthlyTransactions = transactions.filter(t =>
        t.date.startsWith(selectedMonth)
    );

    const monthIncome = monthlyTransactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0);

    const monthExpense = monthlyTransactions
        .filter(t => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0);

    monthlySavings.textContent =
        formatCurrency(monthIncome - monthExpense);

    const [year, month] = selectedMonth.split("-");

    monthLabel.textContent = new Date(
        Number(year),
        Number(month) - 1
    ).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
    });

    updateCharts(monthlyTransactions, monthIncome, monthExpense);

}


// ========================================
// 16. CREATE CHARTS
// ========================================

function updateCharts(data, income, expense) {

    if (typeof Chart === "undefined") {
        console.error("Chart.js could not be loaded.");
        return;
    }

    // Destroy old charts before creating new ones

    if (monthlyChart) {
        monthlyChart.destroy();
    }

    if (categoryChart) {
        categoryChart.destroy();
    }

    // Income vs Expense chart

    monthlyChart = new Chart(
        document.getElementById("monthlyChart"),
        {
            type: "bar",

            data: {
                labels: ["Income", "Expense"],

                datasets: [{
                    label: "Amount (₹)",
                    data: [income, expense],
                    backgroundColor: ["#16a34a", "#dc2626"],
                    borderRadius: 7
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    }
                },

                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        }
    );


    // Expense by category chart

    const categoryTotals = {};

    data
        .filter(t => t.type === "expense")
        .forEach(t => {

            categoryTotals[t.category] =
                (categoryTotals[t.category] || 0) + t.amount;

        });

    const labels = Object.keys(categoryTotals);

    const values = Object.values(categoryTotals);

    categoryChart = new Chart(
        document.getElementById("categoryChart"),
        {
            type: "doughnut",

            data: {
                labels: labels.length ? labels : ["No Expenses"],

                datasets: [{
                    data: values.length ? values : [1],
                    backgroundColor: [
                        "#2563eb",
                        "#16a34a",
                        "#f59e0b",
                        "#dc2626",
                        "#9333ea",
                        "#0891b2",
                        "#ea580c",
                        "#64748b",
                        "#db2777",
                        "#65a30d",
                        "#475569"
                    ]
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        }
    );

}


// Update report on month change

reportMonth.addEventListener("change", updateMonthlyReport);


// ========================================
// 17. EXPORT TRANSACTIONS TO CSV
// ========================================

exportBtn.addEventListener("click", function() {

    const data = getFilteredTransactions();

    if (data.length === 0) {
        alert("No transactions available to export.");
        return;
    }

    const headers = [
        "Description",
        "Amount",
        "Type",
        "Category",
        "Date"
    ];

    const rows = data.map(t => [
        t.description,
        t.amount,
        t.type,
        t.category,
        t.date
    ]);

    // Escape special CSV characters

    function escapeCSV(value) {

        let text = String(value);

        // Prevent spreadsheet formula execution
        if (/^[=+\-@\t\r]/.test(text)) {
            text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';

    }

    const csvContent = [
        headers,
        ...rows
    ]
        .map(row => row.map(escapeCSV).join(","))
        .join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "expense-report.csv";

    link.click();

    URL.revokeObjectURL(url);

});


// ========================================
// 18. DARK MODE
// ========================================

function updateThemeButton() {

    themeBtn.textContent = document.body.classList.contains("dark")
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

}

themeBtn.addEventListener("click", function() {

    document.body.classList.toggle("dark");

    const isDark = document.body.classList.contains("dark");

    localStorage.setItem("expenseTheme", isDark ? "dark" : "light");

    updateThemeButton();

});


// ========================================
// 19. REFRESH COMPLETE DASHBOARD
// ========================================

function refreshDashboard() {

    updateSummary();

    displayTransactions();

    updateMonthlyReport();

}


// ========================================
// 20. INITIALIZE APPLICATION
// ========================================

function initializeApp() {

    loadTransactions();

    dateInput.max = getToday();

    dateInput.value = getToday();

    reportMonth.value = getToday().slice(0, 7);

    const savedTheme = localStorage.getItem("expenseTheme");

    if (savedTheme === "dark") {
        document.body.classList.add("dark");
    }

    updateThemeButton();

    refreshDashboard();

}


// Start application

initializeApp();

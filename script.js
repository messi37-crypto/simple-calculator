/* ==========================================================
   NEXUS CALCULATOR — JavaScript Logic (No eval!)
   Clean, organized, and beginner-friendly code.
   ========================================================== */

// ---------- 1. Constants & DOM References ----------
const MAX_DIGITS = 16;
const MAX_HISTORY_ITEMS = 30;
const STORAGE_KEYS = {
    theme: "nexus-calculator-theme",
    history: "nexus-calculator-history",
};

const OPERATOR_SYMBOLS = {
    "+": "+",
    "-": "−",
    "*": "×",
    "/": "÷",
};

// Display & Feedback
const displayEl = document.getElementById("display");
const displayPanelEl = document.getElementById("display-panel");
const expressionEl = document.getElementById("expression-display");
const errorBannerEl = document.getElementById("error-banner");
const errorMessageEl = document.getElementById("error-message");
const toastEl = document.getElementById("toast");

// Buttons & Controls
const keypadEl = document.querySelector(".keypad");
const operatorButtons = document.querySelectorAll("[data-operator]");
const copyBtn = document.getElementById("copy-btn");
const copyLabel = document.getElementById("copy-label");
const themeToggleBtn = document.getElementById("theme-toggle");
const themeLabel = document.getElementById("theme-label");

// History Elements
const historyListEl = document.getElementById("history-list");
const historyEmptyEl = document.getElementById("history-empty");
const historyCountEl = document.getElementById("history-count");
const clearHistoryBtn = document.getElementById("clear-history-btn");

// ---------- 2. Calculator State ----------
const state = {
    currentValue: "0",      // Number currently shown on the display
    firstOperand: null,     // Stored first number for the active operation
    operator: null,         // Active operator: "+", "-", "*", "/"
    waitingForSecond: false,// True right after pressing an operator
    justCalculated: false,  // True right after pressing "="
    lastOperator: null,     // Remembered for repeated "=" presses
    lastOperand: null,      // Remembered for repeated "=" presses
    history: [],            // Array of { expression, result, time }
};

let toastTimer = null;
let copyTimer = null;

// ---------- 3. Safe Math Engine (No eval) ----------
/**
 * Performs basic arithmetic safely without using eval().
 * Returns an object with either { value } or { error }.
 */
function compute(a, b, operator) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
        return { error: "Invalid numbers in calculation. Please clear and try again." };
    }

    let rawResult;

    switch (operator) {
        case "+":
            rawResult = a + b;
            break;
        case "-":
            rawResult = a - b;
            break;
        case "*":
            rawResult = a * b;
            break;
        case "/":
            if (b === 0) {
                return { error: "Oops! You can't divide by zero." };
            }
            rawResult = a / b;
            break;
        default:
            return { error: "Unknown operator selected." };
    }

    if (!Number.isFinite(rawResult)) {
        return { error: "That result is too large to display. Try smaller numbers." };
    }

    // Avoid showing "-0"
    if (Object.is(rawResult, -0)) {
        rawResult = 0;
    }

    return { value: rawResult };
}

/**
 * Formats a JavaScript number cleanly for display.
 * Fixes floating-point issues like 0.1 + 0.2 = 0.30000000000000004.
 */
function formatNumber(value) {
    const absValue = Math.abs(value);

    // Use scientific notation only for extremely large or tiny values
    if (absValue !== 0 && (absValue >= 1e12 || absValue < 1e-7)) {
        return value.toExponential(6).replace(/\.?0+e/, "e");
    }

    // Round to 12 significant digits to eliminate floating-point noise
    const cleaned = Number(value.toPrecision(12));
    return String(cleaned);
}

/**
 * Counts only numeric digits (excluding minus sign and decimal point).
 */
function countDigits(valueStr) {
    return valueStr.replace(/[^0-9]/g, "").length;
}

// ---------- 4. UI Rendering Helpers ----------
function updateDisplay() {
    displayEl.textContent = state.currentValue;

    // Auto-scale font size based on length so text never overflows awkwardly
    const length = state.currentValue.length;
    displayEl.classList.remove("is-medium", "is-small", "is-xs");

    if (length > 15) {
        displayEl.classList.add("is-xs");
    } else if (length > 12) {
        displayEl.classList.add("is-small");
    } else if (length > 9) {
        displayEl.classList.add("is-medium");
    }
}

function updateExpression(text) {
    expressionEl.textContent = text || "\u00A0";
}

function updateActiveOperatorUI() {
    operatorButtons.forEach((btn) => {
        const isActive = state.waitingForSecond && btn.dataset.operator === state.operator;
        btn.classList.toggle("is-active", isActive);
    });
}

function showError(message) {
    errorMessageEl.textContent = message;
    errorBannerEl.classList.add("is-visible");

    // Re-trigger shake animation cleanly
    displayPanelEl.classList.remove("has-error");
    void displayPanelEl.offsetWidth; // Force reflow so animation replays
    displayPanelEl.classList.add("has-error");
}

function clearError() {
    errorBannerEl.classList.remove("is-visible");
    displayPanelEl.classList.remove("has-error");
}

function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    toastEl.setAttribute("aria-hidden", "false");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toastEl.classList.remove("is-visible");
        toastEl.setAttribute("aria-hidden", "true");
    }, 2200);
}

/**
 * Briefly animates an on-screen button when triggered by keyboard input.
 */
function flashKey(selector) {
    const btn = document.querySelector(selector);
    if (!btn) return;

    btn.classList.add("is-pressed");
    setTimeout(() => {
        btn.classList.remove("is-pressed");
    }, 130);
}

// ---------- 5. Core Calculator Actions ----------
function appendNumber(input) {
    clearError();

    // Starting a new number right after pressing "=" or choosing an operator
    if (state.waitingForSecond || state.justCalculated) {
        state.currentValue = input === "." ? "0." : input;
        state.waitingForSecond = false;

        if (state.justCalculated) {
            state.firstOperand = null;
            state.operator = null;
            state.justCalculated = false;
            updateExpression("");
        }

        updateDisplay();
        updateActiveOperatorUI();
        return;
    }

    // Prevent more than one decimal point in the same number
    if (input === "." && state.currentValue.includes(".")) {
        return;
    }

    // Keep display within a comfortable digit limit
    if (input !== "." && countDigits(state.currentValue) >= MAX_DIGITS) {
        showError(`Maximum of ${MAX_DIGITS} digits reached.`);
        return;
    }

    // Replace leading "0" when typing a non-decimal digit
    if (state.currentValue === "0" && input !== ".") {
        state.currentValue = input;
    } else {
        state.currentValue += input;
    }

    updateDisplay();
}

function chooseOperator(nextOperator) {
    clearError();

    const inputNumber = parseFloat(state.currentValue);
    if (Number.isNaN(inputNumber)) {
        showError("Please enter a valid number first.");
        return;
    }

    // If user changes their mind on the operator before entering the 2nd number
    if (state.operator && state.waitingForSecond) {
        state.operator = nextOperator;
        updateExpression(`${formatNumber(state.firstOperand)} ${OPERATOR_SYMBOLS[nextOperator]}`);
        updateActiveOperatorUI();
        return;
    }

    // Chain operations cleanly (e.g., 5 + 3 × 2 computes 5 + 3 = 8 first)
    if (state.firstOperand !== null && state.operator && !state.justCalculated) {
        const resultObj = compute(state.firstOperand, inputNumber, state.operator);

        if (resultObj.error) {
            showError(resultObj.error);
            return;
        }

        const formattedFirst = formatNumber(state.firstOperand);
        const formattedSecond = formatNumber(inputNumber);
        const formattedResult = formatNumber(resultObj.value);
        const expressionText = `${formattedFirst} ${OPERATOR_SYMBOLS[state.operator]} ${formattedSecond}`;

        addHistoryItem(expressionText, formattedResult);

        state.firstOperand = resultObj.value;
        state.currentValue = formattedResult;
        updateDisplay();
    } else {
        state.firstOperand = inputNumber;
    }

    state.operator = nextOperator;
    state.waitingForSecond = true;
    state.justCalculated = false;
    state.lastOperator = null;
    state.lastOperand = null;

    updateExpression(`${formatNumber(state.firstOperand)} ${OPERATOR_SYMBOLS[nextOperator]}`);
    updateActiveOperatorUI();
}

function calculate() {
    clearError();

    const currentNumber = parseFloat(state.currentValue);
    if (Number.isNaN(currentNumber)) {
        showError("Please enter a valid number.");
        return;
    }

    let left;
    let right;
    let op;

    // Normal calculation: e.g., 12 + 8 =
    if (state.operator && state.firstOperand !== null) {
        if (state.waitingForSecond) {
            showError("Please enter a second number first.");
            return;
        }

        left = state.firstOperand;
        right = currentNumber;
        op = state.operator;

        // Remember for repeated "=" presses
        state.lastOperator = op;
        state.lastOperand = right;
    }
    // Repeated "=" press: e.g., pressing "=" again repeats "+ 8"
    else if (state.justCalculated && state.lastOperator && state.lastOperand !== null) {
        left = currentNumber;
        right = state.lastOperand;
        op = state.lastOperator;
    }
    // No pending operation yet
    else {
        return;
    }

    const resultObj = compute(left, right, op);

    if (resultObj.error) {
        showError(resultObj.error);
        return;
    }

    const formattedLeft = formatNumber(left);
    const formattedRight = formatNumber(right);
    const formattedResult = formatNumber(resultObj.value);
    const expressionText = `${formattedLeft} ${OPERATOR_SYMBOLS[op]} ${formattedRight}`;

    updateExpression(`${expressionText} =`);
    addHistoryItem(expressionText, formattedResult);

    state.currentValue = formattedResult;
    state.firstOperand = resultObj.value;
    state.operator = null;
    state.waitingForSecond = false;
    state.justCalculated = true;

    updateDisplay();
    updateActiveOperatorUI();
}

function clearAll() {
    state.currentValue = "0";
    state.firstOperand = null;
    state.operator = null;
    state.waitingForSecond = false;
    state.justCalculated = false;
    state.lastOperator = null;
    state.lastOperand = null;

    clearError();
    updateExpression("");
    updateDisplay();
    updateActiveOperatorUI();
}

function deleteLast() {
    clearError();

    // Do not erase digits when waiting for the next operand or right after "="
    if (state.waitingForSecond || state.justCalculated) {
        return;
    }

    const trimmed = state.currentValue.slice(0, -1);
    state.currentValue = trimmed === "" || trimmed === "-" ? "0" : trimmed;

    updateDisplay();
}

// ---------- 6. Calculation History (with localStorage) ----------
function loadHistory() {
    try {
        const saved = localStorage.getItem(STORAGE_KEYS.history);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) {
                state.history = parsed.slice(0, MAX_HISTORY_ITEMS);
            }
        }
    } catch {
        state.history = [];
    }

    renderHistory();
}

function saveHistory() {
    try {
        localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(state.history));
    } catch {
        // Ignore storage errors (e.g., restricted browsing mode)
    }
}

function addHistoryItem(expression, result) {
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    // Newest calculation appears at the top
    state.history.unshift({ expression, result, time });

    if (state.history.length > MAX_HISTORY_ITEMS) {
        state.history.pop();
    }

    saveHistory();
    renderHistory();
}

function clearHistory() {
    if (state.history.length === 0) return;

    state.history = [];
    saveHistory();
    renderHistory();
    showToast("Calculation history cleared");
}

function recallHistoryItem(item) {
    clearError();

    state.currentValue = item.result;
    state.firstOperand = parseFloat(item.result);
    state.operator = null;
    state.waitingForSecond = false;
    state.justCalculated = true;
    state.lastOperator = null;
    state.lastOperand = null;

    updateExpression(`${item.expression} =`);
    updateDisplay();
    updateActiveOperatorUI();
    showToast(`Loaded ${item.result}`);
}

function renderHistory() {
    historyListEl.innerHTML = "";
    const count = state.history.length;

    historyCountEl.textContent = String(count);
    clearHistoryBtn.disabled = count === 0;
    historyEmptyEl.classList.toggle("is-hidden", count > 0);

    state.history.forEach((item) => {
        const li = document.createElement("li");

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "history-item";
        btn.setAttribute("aria-label", `Use result ${item.result} from ${item.expression}`);

        const topRow = document.createElement("div");
        topRow.className = "history-item-top";

        const timeSpan = document.createElement("span");
        timeSpan.className = "history-time";
        timeSpan.textContent = item.time || "";

        const exprSpan = document.createElement("span");
        exprSpan.className = "history-expression";
        exprSpan.textContent = `${item.expression} =`;

        topRow.append(timeSpan, exprSpan);

        const bottomRow = document.createElement("div");
        bottomRow.className = "history-item-bottom";

        const hintSpan = document.createElement("span");
        hintSpan.className = "history-reuse-hint";
        hintSpan.textContent = "Click to reuse";

        const resultSpan = document.createElement("span");
        resultSpan.className = "history-result";
        resultSpan.textContent = item.result;

        bottomRow.append(hintSpan, resultSpan);
        btn.append(topRow, bottomRow);

        btn.addEventListener("click", () => recallHistoryItem(item));
        li.appendChild(btn);
        historyListEl.appendChild(li);
    });
}

// ---------- 7. Copy Result to Clipboard ----------
async function copyResult() {
    const textToCopy = state.currentValue;

    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(textToCopy);
        } else {
            // Fallback for file:// URLs or older browsers
            const tempInput = document.createElement("textarea");
            tempInput.value = textToCopy;
            tempInput.setAttribute("readonly", "");
            tempInput.style.position = "fixed";
            tempInput.style.opacity = "0";
            document.body.appendChild(tempInput);
            tempInput.select();
            document.execCommand("copy");
            document.body.removeChild(tempInput);
        }

        copyBtn.classList.add("is-copied");
        copyLabel.textContent = "Copied";
        showToast(`Copied "${textToCopy}" to clipboard`);

        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
            copyBtn.classList.remove("is-copied");
            copyLabel.textContent = "Copy";
        }, 1600);
    } catch {
        showToast("Could not copy automatically. Select the display to copy.");
    }
}

// ---------- 8. Light / Dark Theme Toggle ----------
function applyTheme(theme) {
    const isLight = theme === "light";
    document.documentElement.setAttribute("data-theme", theme);
    themeLabel.textContent = isLight ? "Light" : "Dark";
    themeToggleBtn.setAttribute("aria-pressed", String(isLight));
    themeToggleBtn.setAttribute(
        "aria-label",
        isLight ? "Switch to dark mode" : "Switch to light mode"
    );
}

function loadTheme() {
    let savedTheme = "dark";
    try {
        const stored = localStorage.getItem(STORAGE_KEYS.theme);
        if (stored === "light" || stored === "dark") {
            savedTheme = stored;
        }
    } catch {
        savedTheme = "dark";
    }
    applyTheme(savedTheme);
}

function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "light" ? "dark" : "light";
    applyTheme(next);

    try {
        localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch {
        // Ignore storage errors
    }
}

// ---------- 9. Event Listeners ----------
// Keypad button clicks (using event delegation)
keypadEl.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;

    if (button.dataset.number !== undefined) {
        appendNumber(button.dataset.number);
    } else if (button.dataset.operator !== undefined) {
        chooseOperator(button.dataset.operator);
    } else if (button.dataset.action === "equals") {
        calculate();
    } else if (button.dataset.action === "clear") {
        clearAll();
    } else if (button.dataset.action === "delete") {
        deleteLast();
    }
});

// Keyboard support
document.addEventListener("keydown", (event) => {
    // Allow standard browser shortcuts like Ctrl+C / Ctrl+R / Cmd+C
    if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
    }

    const key = event.key;

    if (/^[0-9]$/.test(key)) {
        event.preventDefault();
        appendNumber(key);
        flashKey(`[data-number="${key}"]`);
    } else if (key === ".") {
        event.preventDefault();
        appendNumber(".");
        flashKey('[data-number="."]');
    } else if (["+", "-", "*", "/"].includes(key)) {
        event.preventDefault();
        chooseOperator(key);
        flashKey(`[data-operator="${key}"]`);
    } else if (key === "Enter" || key === "=") {
        event.preventDefault();
        calculate();
        flashKey('[data-action="equals"]');
    } else if (key === "Backspace") {
        event.preventDefault();
        deleteLast();
        flashKey('[data-action="delete"]');
    } else if (key === "Escape" || key === "Delete" || key.toLowerCase() === "c") {
        event.preventDefault();
        clearAll();
        flashKey('[data-action="clear"]');
    }
});

// Action buttons
copyBtn.addEventListener("click", copyResult);
clearHistoryBtn.addEventListener("click", clearHistory);
themeToggleBtn.addEventListener("click", toggleTheme);

// Subtle cursor-tracking spotlight on glass cards
document.querySelectorAll(".glass-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        card.style.setProperty("--mouse-x", `${x}px`);
        card.style.setProperty("--mouse-y", `${y}px`);
    });
});

// ---------- 10. Initialize App ----------
loadTheme();
loadHistory();
updateDisplay();

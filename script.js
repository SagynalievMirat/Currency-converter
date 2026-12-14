// API: ExchangeRate-API (открытый endpoint, ключ не нужен)
const API_URL = "https://open.er-api.com/v6/latest/";

const amountEl = document.getElementById("amount");
const convertedEl = document.getElementById("converted");
const fromEl = document.getElementById("from");
const toEl = document.getElementById("to");
const swapBtn = document.getElementById("swap");
const resultValueEl = document.getElementById("resultValue");
const resultSubEl = document.getElementById("resultSub");
const rateEl = document.getElementById("rate");
const updatedEl = document.getElementById("updated");
const errorEl = document.getElementById("error");

const cache = {}; // курсы по базовой валюте: { USD: { rates, updatedAt } }
let lastEdited = "amount";

async function getRates(base) {
  if (cache[base]) return cache[base];
  const res = await fetch(API_URL + base);
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();
  if (data.result !== "success") throw new Error("API error");
  cache[base] = { rates: data.rates, updatedAt: new Date() };
  return cache[base];
}

function fmt(n) {
  return n.toLocaleString("ru-RU", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
}

function fmtDate(d) {
  return d.toLocaleString("ru-RU");
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = !msg;
}

async function convert() {
  const from = fromEl.value;
  const to = toEl.value;
  try {
    showError("");
    const { rates, updatedAt } = await getRates(from);
    const rate = rates[to];
    if (!rate) throw new Error("no rate");

    if (lastEdited === "amount") {
      const amount = parseFloat(amountEl.value);
      if (isNaN(amount)) { convertedEl.value = ""; resultValueEl.textContent = "—"; }
      else {
        const value = amount * rate;
        convertedEl.value = +value.toFixed(2);
        resultValueEl.textContent = fmt(value);
        resultSubEl.textContent = `${fmt(amount)} ${from} = ${fmt(value)} ${to}`;
      }
    } else {
      const value = parseFloat(convertedEl.value);
      if (isNaN(value)) { amountEl.value = ""; resultValueEl.textContent = "—"; }
      else {
        const amount = value / rate;
        amountEl.value = +amount.toFixed(2);
        resultValueEl.textContent = fmt(value);
        resultSubEl.textContent = `${fmt(amount)} ${from} = ${fmt(value)} ${to}`;
      }
    }

    rateEl.textContent = `Курс: 1 ${from} = ${rate.toFixed(4)} ${to}`;
    updatedEl.textContent = `Последнее обновление ${fmtDate(updatedAt)}`;
  } catch (e) {
    showError("Не удалось получить курсы валют. Проверьте интернет и попробуйте снова.");
  }
}

function fillSelects(codes) {
  const options = codes.map(c => `<option value="${c}">${c}</option>`).join("");
  fromEl.innerHTML = options;
  toEl.innerHTML = options;
  fromEl.value = "USD";
  toEl.value = "EUR";
}

amountEl.addEventListener("input", () => { lastEdited = "amount"; convert(); });
convertedEl.addEventListener("input", () => { lastEdited = "converted"; convert(); });
fromEl.addEventListener("change", () => { lastEdited = "amount"; convert(); });
toEl.addEventListener("change", () => { lastEdited = "amount"; convert(); });

swapBtn.addEventListener("click", () => {
  [fromEl.value, toEl.value] = [toEl.value, fromEl.value];
  lastEdited = "amount";
  convert();
});

(async function init() {
  try {
    const { rates } = await getRates("USD");
    fillSelects(Object.keys(rates).sort());
    convert();
  } catch (e) {
    fillSelects(["USD", "EUR", "RUB", "KGS", "KZT", "GBP", "CNY", "JPY"]);
    showError("Не удалось получить курсы валют. Проверьте интернет и попробуйте снова.");
  }
})();

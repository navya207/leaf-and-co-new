var PRODUCTS = [
  { id: "monstera", name: "Monstera", emoji: "🌿", category: "Indoor", price: 24.0, inStock: true },
  { id: "snake-plant", name: "Snake Plant", emoji: "🪴", category: "Indoor", price: 18.5, inStock: true },
  { id: "lavender", name: "Lavender", emoji: "💐", category: "Outdoor", price: 12.0, inStock: true },
  { id: "rosemary", name: "Rosemary", emoji: "🌱", category: "Outdoor", price: 9.5, inStock: true },
  { id: "aloe-vera", name: "Aloe Vera", emoji: "🌵", category: "Succulents", price: 11.0, inStock: true },
  { id: "jade-plant", name: "Jade Plant", emoji: "🍀", category: "Succulents", price: 15.0, inStock: false }
];
var CART_KEY = "leafco_cart";
var ORDER_KEY = "leafco_order";

function load(key, fallback) {
  try {
    var value = JSON.parse(localStorage.getItem(key));
    return value === null ? fallback : value;
  } catch (e) {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function money(n) {
  return "$" + n.toFixed(2);
}

function findProduct(id) {
  return PRODUCTS.filter(function (p) { return p.id === id; })[0];
}

function getCart() {
  var cart = load(CART_KEY, []);
  return Array.isArray(cart) ? cart : [];
}

// Cart lines joined with product data, ignoring unknown ids.
function getCartItems() {
  var items = [];
  getCart().forEach(function (line) {
    var product = findProduct(line.id);
    if (product && line.qty > 0) {
      items.push({ id: product.id, name: product.name, price: product.price, qty: line.qty });
    }
  });
  return items;
}

function cartTotal(items) {
  return items.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);
}

function updateBadge() {
  var count = getCartItems().reduce(function (sum, item) { return sum + item.qty; }, 0);
  var badge = document.getElementById("cart-count");
  if (badge) badge.textContent = "(" + count + ")";
}

function changeQty(id, delta) {
  var cart = getCart();
  var line = cart.filter(function (l) { return l.id === id; })[0];
  if (!line) {
    if (delta > 0) cart.push({ id: id, qty: delta });
  } else {
    line.qty += delta;
  }
  save(CART_KEY, cart.filter(function (l) { return l.qty > 0; }));
  updateBadge();
}

function removeItem(id) {
  save(CART_KEY, getCart().filter(function (l) { return l.id !== id; }));
  updateBadge();
}

/* Shop page */
function renderShop() {
  var grid = document.getElementById("product-grid");
  var filter = document.getElementById("category-filter").value;
  grid.innerHTML = "";
  PRODUCTS.forEach(function (p) {
    if (filter !== "All" && p.category !== filter) return;
    var card = document.createElement("article");
    card.className = "card product";
    card.innerHTML =
      '<div class="emoji" aria-hidden="true">' + p.emoji + "</div>" +
      "<h2>" + p.name + "</h2>" +
      '<p class="category">' + p.category + "</p>" +
      '<p class="price">' + money(p.price) + "</p>" +
      (p.inStock ? "" : '<p class="stock-note" id="stock-' + p.id + '">Out of stock</p>') +
      '<button class="button" id="add-' + p.id + '" data-id="' + p.id + '"' +
      (p.inStock ? "" : " disabled") + ">Add to cart</button>";
    grid.appendChild(card);
  });
}

function initShop() {
  renderShop();
  document.getElementById("category-filter").addEventListener("change", renderShop);
  document.getElementById("product-grid").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-id]");
    if (btn && !btn.disabled) changeQty(btn.getAttribute("data-id"), 1);
  });
}

/* Cart page */
function renderCart() {
  var items = getCartItems();
  var list = document.getElementById("cart-items");
  document.getElementById("cart-empty").hidden = items.length > 0;
  document.getElementById("cart-summary").hidden = items.length === 0;
  document.getElementById("cart-subtotal").textContent = money(cartTotal(items));
  list.innerHTML = "";
  items.forEach(function (item) {
    var row = document.createElement("div");
    row.className = "card cart-row";
    row.innerHTML =
      '<div class="cart-info"><h2>' + item.name + "</h2>" +
      '<p class="price" id="price-' + item.id + '">' + money(item.price) + "</p></div>" +
      '<div class="qty">' +
      '<button class="button secondary" id="minus-' + item.id + '" data-action="minus" data-id="' + item.id + '">-</button>' +
      '<span class="qty-value" id="qty-' + item.id + '">' + item.qty + "</span>" +
      '<button class="button secondary" id="plus-' + item.id + '" data-action="plus" data-id="' + item.id + '">+</button>' +
      "</div>" +
      '<p class="line-total" id="line-total-' + item.id + '">' + money(item.price * item.qty) + "</p>" +
      '<button class="button secondary" id="remove-' + item.id + '" data-action="remove" data-id="' + item.id + '">Remove</button>';
    list.appendChild(row);
  });
}

function initCart() {
  renderCart();
  document.getElementById("cart-items").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-action]");
    if (!btn) return;
    var id = btn.getAttribute("data-id");
    var action = btn.getAttribute("data-action");
    if (action === "plus") changeQty(id, 1);
    if (action === "minus") changeQty(id, -1);
    if (action === "remove") removeItem(id);
    renderCart();
  });
}

/* Checkout page */
function setError(id, message) {
  document.getElementById(id).textContent = message;
}

function initCheckout() {
  if (getCartItems().length === 0) {
    window.location.href = "cart.html";
    return;
  }
  document.getElementById("checkout-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = document.getElementById("full-name").value.trim();
    var email = document.getElementById("email").value.trim();
    var address = document.getElementById("address").value.trim();
    var ok = true;

    setError("full-name-error", name ? "" : "Enter your full name");
    if (!name) ok = false;

    if (!email) {
      setError("email-error", "Enter your email");
      ok = false;
    } else if (email.indexOf("@") === -1 || email.indexOf(".") === -1) {
      setError("email-error", "Enter a valid email");
      ok = false;
    } else {
      setError("email-error", "");
    }

    setError("address-error", address ? "" : "Enter your address");
    if (!address) ok = false;

    if (!ok) return;

    var items = getCartItems();
    var number = String(Math.floor(100000 + Math.random() * 900000));
    save(ORDER_KEY, { number: number, items: items, total: cartTotal(items) });
    save(CART_KEY, []);
    window.location.href = "confirmation.html";
  });
}

/* Confirmation page */
function initConfirmation() {
  var order = load(ORDER_KEY, null);
  if (!order || !Array.isArray(order.items)) {
    window.location.href = "index.html";
    return;
  }
  document.getElementById("order-number").textContent = order.number;
  document.getElementById("order-total").textContent = money(order.total);
  var list = document.getElementById("order-items");
  list.innerHTML = "";
  order.items.forEach(function (item) {
    var li = document.createElement("li");
    li.textContent = item.name + " x " + item.qty + " (" + money(item.price * item.qty) + ")";
    list.appendChild(li);
  });
  document.getElementById("order-details").hidden = false;
}

updateBadge();
if (document.getElementById("product-grid")) initShop();
if (document.getElementById("cart-items")) initCart();
if (document.getElementById("checkout-form")) initCheckout();
if (document.getElementById("order-details")) initConfirmation();

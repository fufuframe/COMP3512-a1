// COMP 3512 Assignment 2 — Product SPA
// Author: fouad
//
// json retrieval  replaced with fetch() + localStorage caching:
//   https://dummyjson.com/products?limit=100   (all products)
//   https://dummyjson.com/products/<id>         (single product)

/* =========================================================
   1. DATA
   WHERE products come from.
   ========================================================= */
   const Data = {
    products: [],
  
    // Load products  once
    // otherwise fetch from the API and save a copy
    async load() {
      const cached = localStorage.getItem("products");
      if (cached !== null) {
        this.products = JSON.parse(cached);
        return;
      }
  
      const response = await fetch("https://dummyjson.com/products?limit=100");
      const data = await response.json();
      this.products = data.products;
      localStorage.setItem("products", JSON.stringify(this.products));
    },
  
    all() {
      return this.products;
    },
  
    // ids from data-attributes are strings ("14"), product ids are numbers (14)
    byId(id) {
      return this.products.find(product => product.id === Number(id));
    },
  
    // A Set removes duplicates for us
    categories() {
      const names = this.products.map(product => product.category);
      const unique = new Set(names);
      return Array.from(unique).sort();
    }
};
  /* =========================================================
   3. CART
   Stores a small list like [{ id: 3, qty: 2 }] in localStorage.
   Product details are looked up from Data when we draw the cart.
   ========================================================= */
const Cart = {
  KEY: "cart",

  // get the saved list (or an empty list if nothing is saved yet)
  read() {
    const saved = localStorage.getItem(this.KEY);
    if (saved === null) {
      return [];
    }
    return JSON.parse(saved);
  },

  // save the list and update the number in the header
  write(items) {
    localStorage.setItem(this.KEY, JSON.stringify(items));
    updateCartCount();
  },

  add(id, qty) {
    const items = this.read();
    const existing = items.find(item => item.id === id);
    if (existing) {
      existing.qty = existing.qty + qty; // already in cart: add to its quantity
    } else {
      items.push({ id: id, qty: qty });  // new item
    }
    this.write(items);
  },

  remove(id) {
    const items = this.read().filter(item => item.id !== id);
    this.write(items);
  },

  clear() {
    this.write([]);
  },

  // total number of items (adds up all the quantities)
  count() {
    let total = 0;
    for (const item of this.read()) {
      total = total + item.qty;
    }
    return total;
  }
};

// Shows the cart total in the header (HTML line 26: #cart-count)
function updateCartCount() {
  document.getElementById("cart-count").textContent = Cart.count();
}
  /* =========================================================
   4. UI HELPERS
   Small functions used by many views. Written once.
   ========================================================= */

// Creates an element with and class and text.
function makeElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  if (text !== undefined) {
    el.textContent = text;
  }
  return el;
}

// turns 9.5 to "$9.50"
function formatPrice(amount) {
  return "$" + amount.toFixed(2);
}

// 4.6 -> "★★★★★ (4.6)"   (rounded to the nearest whole star)
function stars(rating) {
  const filled = Math.round(rating);
  return "★".repeat(filled) + "☆".repeat(5 - filled) + " (" + rating.toFixed(1) + ")";
}

// "home-decoration" -> "home decoration"
function categoryLabel(category) {
  return category.replaceAll("-", " ");
}

// Small message in the corner that disappears after 3 seconds
function showToast(message) {
  const host = document.getElementById("toast-host");
  const toast = makeElement("div", "toast", message);
  host.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// One product card. Used by Home AND Browse.
function productCard(product) {
  const card = makeElement("div", "card");
  card.dataset.product = product.id; // the click listener will read this

  const img = document.createElement("img");
  img.src = product.thumbnail;
  img.alt = product.title;

  const button = makeElement("button", "btn add-btn", "+ Add to Cart");
  button.dataset.add = product.id;   // the click listener will read this too

  card.append(
    img,
    makeElement("h3", "", product.title),
    makeElement("p", "stars", stars(product.rating)),
    makeElement("p", "price", formatPrice(product.price)),
    button
  );
  return card;
}
// Adds to the cart and tells the user with a toast
function addToCart(id, qty) {
  Cart.add(id, qty);
  const product = Data.byId(id);
  showToast("Added " + qty + " × " + product.title + " to your cart");
}

/* =========================================================
   5. VIEWS
   Each view has a render function that builds its content.
   ========================================================= */

   // Single Product
function renderSingle(id) {
  const view = document.getElementById("singleproduct");
  view.innerHTML = ""; // clear the last product we showed

  const product = Data.byId(id);
  if (!product) {
    view.appendChild(makeElement("p", "empty-msg", "Sorry, that product could not be found."));
    return;
  }

  const image = document.createElement("img");
  image.className = "single-image";
  image.src = product.images[0]; // first image in the list
  image.alt = product.title;

  const info = makeElement("div", "single-info");
  info.append(
    makeElement("h1", "", product.title),
    makeElement("p", "price big", formatPrice(product.price)),
    makeElement("p", "stars", stars(product.rating)),
    makeElement("p", "sku", "SKU: " + product.sku),
    buildTags(product.tags),
    buildStockStatus(product),
    makeElement("p", "description", product.description),
    buildBuyRow(product)
  );

  const layout = makeElement("div", "single-layout");
  layout.append(image, info);

  view.append(buildBreadcrumb(product), layout, buildTabs(product));
}

// Home > Category > Title   (only Home needs to work)
function buildBreadcrumb(product) {
  const crumb = makeElement("nav", "breadcrumb");

  const homeLink = makeElement("a", "", "Home");
  homeLink.href = "#";
  homeLink.dataset.view = "home"; // the click listener already handles data-view

  crumb.append(
    homeLink,
    " > ",
    makeElement("span", "", categoryLabel(product.category)),
    " > ",
    makeElement("span", "", product.title)
  );
  return crumb;
}

// Each tag becomes a little "pill"
function buildTags(tags) {
  const box = makeElement("div", "tags");
  for (const tag of tags) {
    box.appendChild(makeElement("span", "pill", tag));
  }
  return box;
}

function buildStockStatus(product) {
  if (product.stock > 0) {
    return makeElement("p", "in-stock", "✔ In stock (" + product.stock + " available)");
  }
  return makeElement("p", "out-of-stock", "✖ Out of stock");
}

// Quantity box + Add to Cart button
function buildBuyRow(product) {
  const row = makeElement("div", "buy-row");

  const label = makeElement("label", "", "Quantity ");
  label.htmlFor = "qty";

  const input = document.createElement("input");
  input.type = "number";
  input.id = "qty";
  input.min = "1";
  input.value = "1"; // spec: quantity starts at 1

  const button = makeElement("button", "btn btn-accent", "Add to Cart");
  button.id = "single-add";
  button.dataset.add = product.id;
  if (product.stock === 0) {
    button.disabled = true; // can't buy something out of stock
  }

  row.append(label, input, button);
  return row;
}

// Quantity must be a whole number, at least 1
function readQuantity() {
  const qty = parseInt(document.getElementById("qty").value);
  if (isNaN(qty) || qty < 1) {
    return 1;
  }
  return qty;
}

// Two tab buttons + two panels (only one panel shows at a time)
function buildTabs(product) {
  const tabs = makeElement("section", "tabs");

  const buttons = makeElement("div", "tab-buttons");
  const specsButton = makeElement("button", "tab-button active", "Specifications");
  specsButton.dataset.tab = "specs";
  const reviewsButton = makeElement("button", "tab-button", "Reviews (" + product.reviews.length + ")");
  reviewsButton.dataset.tab = "reviews";
  buttons.append(specsButton, reviewsButton);

  const specs = buildSpecs(product);
  specs.id = "tab-specs";

  const reviews = buildReviews(product.reviews);
  reviews.id = "tab-reviews";
  reviews.hidden = true; // Specifications shows first

  tabs.append(buttons, specs, reviews);
  return tabs;
}

// Show one tab panel, hide the other
function showTab(name) {
  for (const button of document.querySelectorAll(".tab-button")) {
    if (button.dataset.tab === name) {
      button.classList.add("active");
    } else {
      button.classList.remove("active");
    }
  }
  for (const panel of document.querySelectorAll(".tab-panel")) {
    panel.hidden = (panel.id !== "tab-" + name);
  }
}

// One row of the specs table:  Label | Value
function specRow(label, value) {
  const row = makeElement("tr");
  row.append(makeElement("th", "", label), makeElement("td", "", value));
  return row;
}

function buildSpecs(product) {
  const panel = makeElement("div", "tab-panel");
  const table = makeElement("table", "specs-table");
  const d = product.dimensions;

  table.append(
    specRow("Weight", product.weight + " kg"),
    specRow("Dimensions", d.width + " × " + d.height + " × " + d.depth + " cm (W × H × D)"),
    specRow("Warranty", product.warrantyInformation),
    specRow("Shipping", product.shippingInformation),
    specRow("Return Policy", product.returnPolicy)
  );

  panel.appendChild(table);
  return panel;
}

function buildReviews(reviews) {
  const panel = makeElement("div", "tab-panel");

  if (reviews.length === 0) {
    panel.appendChild(makeElement("p", "", "No reviews yet."));
    return panel;
  }

  for (const review of reviews) {
    // turn "2024-05-23T08:56:21.618Z" into "May 23, 2024"
    const date = new Date(review.date).toLocaleDateString("en-CA", {
      year: "numeric", month: "long", day: "numeric"
    });

    const box = makeElement("div", "review");
    box.append(
      makeElement("p", "stars", stars(review.rating)),
      makeElement("p", "", review.comment),
      makeElement("p", "review-meta", review.reviewerName + " · " + date)
    );
    panel.appendChild(box);
  }
  return panel;
}

// Cart 
function renderCart() {
  const view = document.getElementById("cart");
  view.innerHTML = ""; // start fresh every time

  const items = Cart.read();
  const list = makeElement("div", "cart-items");
  let merchandise = 0; // running total of all line subtotals

  if (items.length === 0) {
    list.appendChild(makeElement("p", "empty-msg", "Your cart is empty. Head to Browse to find something you like!"));
  }

  for (const item of items) {
    const product = Data.byId(item.id);
    if (product) {
      const subtotal = product.price * item.qty;
      merchandise = merchandise + subtotal;
      list.appendChild(cartRow(product, item.qty, subtotal));
    }
  }

  const layout = makeElement("div", "cart-layout");
  layout.append(list, buildCartSummary(merchandise, items.length === 0));

  view.append(makeElement("h1", "view-title", "Your Cart"), layout);
}

// One row in the cart: image, title, price, qty, subtotal, remove button
function cartRow(product, qty, subtotal) {
  const row = makeElement("div", "cart-row");

  const img = document.createElement("img");
  img.src = product.thumbnail;
  img.alt = product.title;

  const removeButton = makeElement("button", "remove-btn", "✕");
  removeButton.dataset.remove = product.id;
  removeButton.title = "Remove item";

  row.append(
    img,
    makeElement("span", "cart-title", product.title),
    makeElement("span", "", formatPrice(product.price)),
    makeElement("span", "", "Qty: " + qty),
    makeElement("span", "cart-subtotal", formatPrice(subtotal)),
    removeButton
  );
  return row;
}

// Shipping prices: method -> destination -> cost
const SHIPPING_RATES = {
  standard: { canada: 10, us: 15, international: 20 },
  express:  { canada: 25, us: 25, international: 30 },
  priority: { canada: 35, us: 50, international: 50 }
};

// What the user picked in the two dropdowns.
// Kept here so the choice stays the same when the cart redraws.
const cartOptions = {
  method: "standard",
  destination: "canada"
};

function calculateShipping(merchandise) {
  if (merchandise === 0) {
    return 0; // nothing in the cart
  }
  if (merchandise > 500) {
    return 0; // free shipping over $500
  }
  return SHIPPING_RATES[cartOptions.method][cartOptions.destination];
}

// 5% tax, Canada only
function calculateTax(merchandise) {
  if (cartOptions.destination === "canada") {
    return merchandise * 0.05;
  }
  return 0;
}

// A labelled dropdown. choices = [{ value: "...", label: "..." }, ...]
function buildSelect(labelText, id, choices, selectedValue, isDisabled) {
  const label = makeElement("label", "cart-option", labelText);
  const select = document.createElement("select");
  select.id = id;
  select.disabled = isDisabled;

  for (const choice of choices) {
    const option = makeElement("option", "", choice.label);
    option.value = choice.value;
    if (choice.value === selectedValue) {
      option.selected = true;
    }
    select.appendChild(option);
  }

  label.appendChild(select);
  return label;
}

// One line of the summary:  Label ........ $00.00
function summaryLine(labelText, valueText, className) {
  const line = makeElement("div", "summary-line " + className);
  line.append(makeElement("span", "", labelText), makeElement("span", "", valueText));
  return line;
}

// The right-hand box: dropdowns, totals and the Checkout button
function buildCartSummary(merchandise, isEmpty) {
  const box = makeElement("aside", "summary-box");

  const methodSelect = buildSelect("Shipping method", "shipping-method", [
    { value: "standard", label: "Standard" },
    { value: "express", label: "Express" },
    { value: "priority", label: "Priority" }
  ], cartOptions.method, isEmpty);

  const destinationSelect = buildSelect("Destination", "destination", [
    { value: "canada", label: "Canada" },
    { value: "us", label: "United States" },
    { value: "international", label: "International" }
  ], cartOptions.destination, isEmpty);

  // do the math with numbers, only format when showing it
  const shipping = calculateShipping(merchandise);
  const tax = calculateTax(merchandise);
  const total = merchandise + shipping + tax;

  let shippingText = formatPrice(shipping);
  if (merchandise > 500) {
    shippingText = "FREE";
  }

  const checkoutButton = makeElement("button", "btn btn-accent", "Checkout");
  checkoutButton.id = "checkout";
  checkoutButton.disabled = isEmpty; // can't check out an empty cart

  box.append(
    methodSelect,
    destinationSelect,
    makeElement("p", "hint", "Free shipping on orders over $500."),
    summaryLine("Merchandise", formatPrice(merchandise), ""),
    summaryLine("Shipping", shippingText, ""),
    summaryLine("Tax", formatPrice(tax), ""),
    summaryLine("Total", formatPrice(total), "summary-total"),
    checkoutButton
  );
  return box;
}

function checkout() {
  showToast("Order placed! Thank you for shopping with Nimbus.");
  Cart.clear();
  navigate("home");
}
// ---------- Browse ----------
// All the active filters live in this one object
const filters = {
  name: "",
  categories: new Set(), // checked categories
  ratings: new Set(),    // checked star levels (1-5)
  under: null,           // price must be LESS than this
  over: null             // price must be MORE than this
};

// One checkbox with a label, e.g.  [ ] beauty
function buildCheckbox(className, value, labelText) {
  const label = makeElement("label", "check");
  const input = document.createElement("input");
  input.type = "checkbox";
  input.className = className;
  input.value = value;
  label.append(input, " " + labelText);
  return label;
}

// Build the category and rating checkboxes ONCE (called from start)
function buildFilterControls() {
  const categoryBox = document.getElementById("filter-categories");
  for (const category of Data.categories()) { // categories() uses a Set
    categoryBox.appendChild(buildCheckbox("category-box", category, categoryLabel(category)));
  }

  const ratingBox = document.getElementById("filter-rating");
  for (let n = 5; n >= 1; n--) {
    ratingBox.appendChild(buildCheckbox("rating-box", n, "★".repeat(n) + "☆".repeat(5 - n)));
  }
}

// A product must pass EVERY active filter (AND)
function matchesFilters(product) {
  if (!product.title.toLowerCase().includes(filters.name.toLowerCase())) {
    return false;
  }
  if (filters.categories.size > 0 && !filters.categories.has(product.category)) {
    return false;
  }
  if (filters.ratings.size > 0 && !filters.ratings.has(Math.round(product.rating))) {
    return false;
  }
  if (filters.under !== null && product.price >= filters.under) {
    return false;
  }
  if (filters.over !== null && product.price <= filters.over) {
    return false;
  }
  return true;
}

function sortProducts(list, sortBy) {
  if (sortBy === "name") {
    list.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sortBy === "price") {
    list.sort((a, b) => a.price - b.price);
  } else if (sortBy === "category") {
    list.sort(function (a, b) {
      if (a.category === b.category) {
        return a.title.localeCompare(b.title); // same category: A-Z by name
      }
      return a.category.localeCompare(b.category);
    });
  }
}

// The one pipeline: filter -> sort -> draw. Every control calls this.
function applyFilters() {
  const results = Data.all().filter(matchesFilters);
  sortProducts(results, document.getElementById("sort-select").value);

  const grid = document.getElementById("results-grid");
  grid.innerHTML = "";
  for (const product of results) {
    grid.appendChild(productCard(product));
  }

  let countText = results.length + " results";
  if (results.length === 1) {
    countText = "1 result";
  }
  document.getElementById("result-count").textContent = countText;
  document.getElementById("no-matches").hidden = (results.length > 0);
  updateActiveGroups(); // show which filter groups are in use

}

function renderBrowse() {
  applyFilters();
}
// Empty box = no limit
function readPrice(value) {
  if (value === "") {
    return null;
  }
  return Number(value);
}

// Update the filters object from whichever input changed, then redraw
function handleFilterChange(input) {
  if (input.id === "filter-name") {
    filters.name = input.value.trim();
  } else if (input.id === "filter-under") {
    filters.under = readPrice(input.value);
  } else if (input.id === "filter-over") {
    filters.over = readPrice(input.value);
  } else if (input.classList.contains("category-box")) {
    if (input.checked) {
      filters.categories.add(input.value);
    } else {
      filters.categories.delete(input.value);
    }
  } else if (input.classList.contains("rating-box")) {
    if (input.checked) {
      filters.ratings.add(Number(input.value));
    } else {
      filters.ratings.delete(Number(input.value));
    }
  }

  applyFilters();
}

// Highlight an accordion group when it has something selected
function markGroup(groupName, isActive) {
  const group = document.querySelector('.accordion[data-group="' + groupName + '"]');
  if (isActive) {
    group.classList.add("has-selection");
  } else {
    group.classList.remove("has-selection");
  }
}

function updateActiveGroups() {
  markGroup("name", filters.name !== "");
  markGroup("category", filters.categories.size > 0);
  markGroup("rating", filters.ratings.size > 0);
  markGroup("price", filters.under !== null || filters.over !== null);
}

// Reset every filter (the object AND the inputs on screen)
function clearFilters() {
  filters.name = "";
  filters.categories.clear();
  filters.ratings.clear();
  filters.under = null;
  filters.over = null;

  document.getElementById("filter-name").value = "";
  document.getElementById("filter-under").value = "";
  document.getElementById("filter-over").value = "";
  for (const box of document.querySelectorAll("#filter input[type=checkbox]")) {
    box.checked = false;
  }

  applyFilters();
}
// ---------- Home ----------
function renderHome() {
  const view = document.getElementById("home");
  view.innerHTML = "";

  // Big banner at the top
  const hero = makeElement("section", "hero");
  const browseButton = makeElement("button", "btn btn-accent", "Start Browsing");
  browseButton.dataset.view = "browse"; // the click listener already handles data-view
  hero.append(
    makeElement("h1", "", "Everything you need, one click away."),
    makeElement("p", "", "Beauty, furniture, groceries, tech and more. Browse the full catalogue and find something you'll love."),
    browseButton
  );

  // Top 8 highest-rated products
  // slice() makes a copy so sorting doesn't change the original order
  const topRated = Data.all().slice().sort((a, b) => b.rating - a.rating).slice(0, 8);
  const grid = makeElement("div", "grid featured-grid");
  for (const product of topRated) {
    grid.appendChild(productCard(product));
  }

  view.append(hero, makeElement("h2", "section-title", "Top Rated Picks"), grid);
}
/* =========================================================
   6. ROUTER
   Shows one view at a time and hides the rest.
   ========================================================= */
   const VIEWS = ["home", "browse", "singleproduct", "cart"];

   function navigate(view, id) {
     // show the one we want, hide the others
     for (const name of VIEWS) {
       document.getElementById(name).hidden = (name !== view);
     }
   
     if (view === "home") {
      renderHome();
     } else if (view === "singleproduct") {
      renderSingle(id);
     } else if (view === "cart") {
      renderCart();
     } else if (view === "browse") {
      renderBrowse();
     }
    
   
     window.scrollTo(0, 0); // start each view at the top
   }
   
   // ONE click listener for the whole page (event delegation).
   document.addEventListener("click", function (e) {
     const closeButton = e.target.closest("[data-close-about]");
     if (closeButton) {
       document.getElementById("about").close();
       return;
     }
   
     const navLink = e.target.closest("[data-view]");
     if (navLink) {
       e.preventDefault(); // stop href="#" from jumping the page
   
       // About is a dialog, not a view, so it opens differently
       if (navLink.dataset.view === "about") {
         document.getElementById("about").showModal();
       } else {
         navigate(navLink.dataset.view);
       }
       return;
     }
       // Add to Cart buttons (check BEFORE cards, because the card button is inside a card)
    const addButton = e.target.closest("[data-add]");
    if (addButton) {
      let qty = 1;
      if (addButton.id === "single-add") {
        qty = readQuantity(); // Single Product page uses the quantity box
      }
      addToCart(Number(addButton.dataset.add), qty);
      return;
    }
     // Clicking anywhere on a product card opens that product
    const card = e.target.closest("[data-product]");
    if (card) {
      navigate("singleproduct", card.dataset.product);
    return;
    }

  // Clicking a tab button switches the panel
  const tabButton = e.target.closest("[data-tab]");
  if (tabButton) {
    showTab(tabButton.dataset.tab);
    return;
  }

  // Remove button on a cart row
  const removeButton = e.target.closest("[data-remove]");
  if (removeButton) {
    Cart.remove(Number(removeButton.dataset.remove));
    renderCart(); // redraw the cart (totals update too)
    return;
    
    }

  // Checkout button in the cart
  const checkoutButton = e.target.closest("#checkout");
  if (checkoutButton) {
    checkout();
    return;
  } 

  // Clear All button on Browse
  const clearButton = e.target.closest("#clear-all");
  if (clearButton) {
    clearFilters();
    return;
  } 
  // Accordion header: open/close its panel
  const accHeader = e.target.closest(".acc-header");
  if (accHeader) {
    accHeader.parentElement.classList.toggle("open");
    return;
  }
  });

  // Dropdowns use the "change" event (not click)
  document.addEventListener("change", function (e) {
    if (e.target.id === "shipping-method") {
      cartOptions.method = e.target.value;
      renderCart();
    } else if (e.target.id === "destination") {
      cartOptions.destination = e.target.value;
      renderCart();
    } else if (e.target.id === "sort-select") {
      applyFilters(); // re-sort, filters stay the same
    }
  });

    // Typing or ticking anything inside the Browse filter sidebar
    document.addEventListener("input", function (e) {
      if (e.target.closest("#filter")) {
        handleFilterChange(e.target);
      }
    });

   /* =========================================================
   7. STARTUP
   Wait for the data, then show Home.
   ========================================================= */
  async function start() {
    try {
      await Data.load();
      console.log("Loaded", Data.all().length, "products");
    } catch (error) {
      document.querySelector("main").textContent = "Sorry, the products could not be loaded. Please refresh the page.";
      console.error(error);
      return;
    }

    buildFilterControls(); // category + rating checkboxes
    updateCartCount(); // show the saved cart count on page load
    navigate("home");
  }

start();










// 1. Imports        (the JSON data) for now is from json
// 2. DATA           ← Data object goes here
// 3. CART
// 4. UI HELPERS     (stars, productCard, showToast, formatPrice)
// 5. VIEWS          (renderHome, renderBrowse, renderSingle, renderCart)
// 6. ROUTER         (navigate + the one click listener)
// 7. STARTUP        (await Data.load(), then show Home)






// TODO:
//  - view routing (show/hide #home, #browse, #singleproduct, #cart, #about)
//  - render home / browse / single product / cart
//  - filtering (name, category via Set, rating, price) + sort + clear
//  - add-to-cart + localStorage persistence + cart count badge
//  - about dialog
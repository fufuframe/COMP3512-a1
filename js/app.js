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
   
     if (view === "singleproduct") {
      renderSingle(id);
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

  // Later steps add more checks here (add to cart...)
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

    // TEMPORARY TEST — delete after works
    const grid = document.getElementById("results-grid");
    for (const product of Data.all().slice(0, 8)) {
      grid.appendChild(productCard(product));
    }
    showToast("Helpers are working!");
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
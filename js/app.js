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
   6. ROUTER
   Shows one view at a time and hides the rest.
   ========================================================= */
   const VIEWS = ["home", "browse", "singleproduct", "cart"];

   function navigate(view, id) {
     // show the one we want, hide the others
     for (const name of VIEWS) {
       document.getElementById(name).hidden = (name !== view);
     }
   
     // Later steps will add the render calls here
   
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
   
     // Later steps add more checks here (add to cart, product cards...)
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


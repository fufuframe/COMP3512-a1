// COMP 3512 Assignment 2 — Product SPA
// Author: fouad
//
// For now the data is imported directly from the bundled JSON file.
// Later this will be replaced with fetch() + localStorage caching:
//   https://dummyjson.com/products?limit=100   (all products)
//   https://dummyjson.com/products/<id>         (single product)
import config from '../data-minifed.json' with { type: 'json' };// imports data 

const products = config.products; // attatched products to variabel products 
console.log(`Loaded ${products.length} products`, products); // informs / prints to console that the this amount of products were loaded

const resultsContainer = document.getElementById('results'); // reaches result section in html and sets it to resultsConstainer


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



function createCard(product) { // create a card function basically creates and element div, that has a classname card
    // the card container
    const card = document.createElement('div');
    card.className = 'card';
  
    // the image
    const imgEl = document.createElement('img'); // which then has other elments like this one, an image that has thumbnail, and a title that has an event that once clicked it shows the id
    imgEl.src = product.thumbnail;
    imgEl.alt = product.title;
    imgEl.addEventListener('click', () => {
      alert(product.id);
    });
    card.appendChild(imgEl); // and then it is attached to the div card class 
  
    // the title
    const titleEl = document.createElement('p'); // the same thing here, create another element for txt, that has a class name, 
    titleEl.className = 'title';
    titleEl.textContent = product.title;// here we are adding the actuall displat txt
    card.appendChild(titleEl); // then we are appending it to the class card
  
    // the price
    const priceEl = document.createElement('p'); // same thing here, but for the pricce, 
    priceEl.className = 'price';
    priceEl.textContent = '$' + product.price.toFixed(2);
    card.appendChild(priceEl);
  
    // the button
    const btn = document.createElement('button'); // here we are creating a button, this button is for in the future adding a to cart, but for now we are just having it notify/alert the user of the id and title
    btn.textContent = '+';
    btn.addEventListener('click', () => {
      alert(`${product.id} - ${product.title}`);
    });
    card.appendChild(btn); // and append
  
    return card; // return card to caller
  }

  for (const product of products.slice(0, 20)) {  // from the variable that was assigned in the begining, choose the first 20 items, and loop through them 
    resultsContainer.appendChild(createCard(product)); // during the loop, append / attach them to results/ the vairaible resultsContiner, after they have been returned fromm create card function
  }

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

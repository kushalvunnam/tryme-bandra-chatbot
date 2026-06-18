// catalog.js - Tryme Bandra Grocery Catalog Generator (10,000+ SKUs)

(function(global) {
    'use strict';

    const CATEGORIES = [
        "Fruits & Vegetables",
        "Dairy & Eggs",
        "Bakery & Bread",
        "Pantry Staples",
        "Snacks & Sweets",
        "Beverages",
        "Household & Personal Care"
    ];

    const BRANDS = {
        "Fruits & Vegetables": ["Tryme Farms", "Bandra Fresh", "Local Harvest", "Mahabaleshwar Organic", "Nashik Greens", "Tropic Fresh"],
        "Dairy & Eggs": ["Bandra Dairy", "Amul", "Mother Dairy", "Epigamia", "Country Delight", "Govind Farms"],
        "Bakery & Bread": ["Tryme Bakery", "The Daily Sourdough", "Britannia", "Modern Bread", "English Oven", "La Folie"],
        "Pantry Staples": ["Tata", "Ashirvaad", "Fortune", "India Gate", "Catch Spices", "Organic Tattva"],
        "Snacks & Sweets": ["Haldiram's", "Cadbury", "Lay's", "Kurkure", "Sunfeast", "Bikaji"],
        "Beverages": ["Nescafe", "Taj Mahal Tea", "Coca-Cola", "Pepsi", "Paper Boat", "Raw Pressery"],
        "Household & Personal Care": ["Dettol", "Vim", "Surf Excel", "Himalaya", "Colgate", "Dove"]
    };

    const PRODUCTS_DATA = {
        "Fruits & Vegetables": {
            items: ["Tomato", "Potato", "Onion", "Garlic", "Ginger", "Spinach", "Lettuce", "Broccoli", "Cauliflower", "Carrot", "Cucumber", "Bell Pepper", "Zucchini", "Eggplant", "Cabbage", "Mushroom", "Chili", "Okra", "Pumpkin", "Apple", "Banana", "Orange", "Strawberry", "Blueberry", "Mango", "Pineapple", "Grape", "Watermelon", "Peach", "Plum", "Kiwi", "Avocado", "Lemon", "Lime", "Pomegranate", "Papaya", "Guava", "Coconut"],
            prefixes: ["Organic", "Fresh", "Local", "Premium", "Hydroponic", "Farm-Fresh", "Sweet", "Sun-Ripened", "Natural", "Exotic"],
            units: ["500g", "1kg", "250g", "1 pack", "1 pc", "3 pcs", "500ml (juice)"]
        },
        "Dairy & Eggs": {
            items: ["Full Cream Milk", "Toned Milk", "Paneer (Cottage Cheese)", "Salted Butter", "Unsalted Butter", "Mozzarella Cheese", "Cheddar Cheese Slice", "Greek Yogurt (Blueberry)", "Greek Yogurt (Strawberry)", "Fresh Curd", "Buttermilk", "Whipped Cream", "Condensed Milk", "Brown Eggs (Pack of 6)", "White Eggs (Pack of 12)", "Organic Eggs (Pack of 6)", "Soy Milk", "Almond Milk", "Ghee (Clarified Butter)", "Cheese Spread"],
            prefixes: ["Organic", "Low Fat", "Double Toned", "Probiotic", "Premium", "A2 Cow", "Traditional", "Creamy", "Freshly Packed"],
            units: ["500ml", "1L", "200g", "500g", "100g", "1 pack"]
        },
        "Bakery & Bread": {
            items: ["Whole Wheat Bread", "White Sandwich Bread", "Multigrain Sourdough", "French Baguette", "Butter Croissant", "Chocolate Muffin", "Blueberry Cake", "Chocolate Chip Cookies", "Oatmeal Raisin Biscuits", "Burger Buns (Pack of 4)", "Pizza Base (Pack of 2)", "Garlic Bread Sticks", "Pita Bread", "Tortilla Wraps", "Rusk Toast", "Pav Bun (Pack of 6)"],
            prefixes: ["Freshly Baked", "Gluten-Free", "Artisanal", "Sugar-Free", "Whole Wheat", "Premium", "Classic", "Soft", "Traditional"],
            units: ["400g", "1 pack", "250g", "6 pcs", "2 pcs", "500g"]
        },
        "Pantry Staples": {
            items: ["Basmati Rice", "Whole Wheat Atta", "Refined Sunflower Oil", "Extra Virgin Olive Oil", "Mustard Oil", "Toor Dal", "Chana Dal", "Moong Dal", "Iodized Salt", "Refined Sugar", "Brown Sugar", "Turmeric Powder", "Red Chili Powder", "Coriander Powder", "Garam Masala", "Wheat Flour", "Semolina (Suji)", "Gram Flour (Besan)", "Poha (Flattened Rice)", "Rolled Oats", "Pasta Penne", "Macaroni"],
            prefixes: ["Premium", "Organic", "Unpolished", "Cold-Pressed", "Double Refined", "Classic", "Pure", "Stone-Ground"],
            units: ["1kg", "5kg", "1L", "5L", "500g", "200g", "100g"]
        },
        "Snacks & Sweets": {
            items: ["Potato Chips (Salted)", "Potato Chips (Masala)", "Roasted Almonds", "Salted Cashews", "Milk Chocolate", "Dark Chocolate (70%)", "Chocolate Wafers", "Instant Noodles (Masala)", "Instant Noodles (Tomato)", "Corn Flakes", "Chocola Chip Granola Bars", "Roasted Makhana", "Bhujia Sev", "Aloo Bhujia", "Soan Papdi", "Gulab Jamun (Tin)"],
            prefixes: ["Crunchy", "Spicy", "Roasted", "Baked", "Premium", "Sugar-Free", "Classic", "Sweet & Tangy"],
            units: ["150g", "200g", "100g", "1 pack", "500g", "1kg", "80g"]
        },
        "Beverages": {
            items: ["Instant Coffee", "Filter Coffee Powder", "Assam Tea Leaves", "Green Tea Bags", "Orange Juice", "Apple Juice", "Mixed Fruit Juice", "Coconut Water", "Carbonated Cola", "Lemon Soda", "Energy Drink", "Mineral Water", "Tonic Water", "Ginger Ale", "Hot Chocolate Mix", "Tomato Juice"],
            prefixes: ["Sugar-Free", "100% Pure", "Cold-Pressed", "Premium", "Classic", "Refreshing", "Roasted", "Rich"],
            units: ["100g", "250g", "25 bags", "1L", "200ml", "500ml", "1.5L"]
        },
        "Household & Personal Care": {
            items: ["Dishwashing Gel", "Laundry Detergent Liquid", "Detergent Powder", "Floor Cleaner", "Toilet Cleaner", "Liquid Handwash", "Antiseptic Disinfectant", "Toilet Paper (Roll of 4)", "Kitchen Tissues", "Garbage Bags (Medium)", "Moisturizing Soap Bar", "Shower Gel", "Gentle Shampoo", "Conditioner", "Fluoride Toothpaste", "Herbal Face Wash"],
            prefixes: ["Antibacterial", "Herbal", "Eco-Friendly", "Premium", "Scented", "Ultra-Clean", "Gentle", "Natural"],
            units: ["500ml", "1L", "1kg", "250ml", "1 pack", "150g", "4 rolls"]
        }
    };

    const CATEGORY_IMAGES = {
        "Fruits & Vegetables": "https://images.unsplash.com/photo-1542838132-92c53300491e?w=150&auto=format&fit=crop&q=60",
        "Dairy & Eggs": "https://images.unsplash.com/photo-1528750951167-a568b3711d9f?w=150&auto=format&fit=crop&q=60",
        "Bakery & Bread": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=150&auto=format&fit=crop&q=60",
        "Pantry Staples": "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=150&auto=format&fit=crop&q=60",
        "Snacks & Sweets": "https://images.unsplash.com/photo-1599490659213-e2b9527bc087?w=150&auto=format&fit=crop&q=60",
        "Beverages": "https://images.unsplash.com/photo-1534080391025-09795d197a5b?w=150&auto=format&fit=crop&q=60",
        "Household & Personal Care": "https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=150&auto=format&fit=crop&q=60"
    };

    // Generates a seed-based pseudo-random number generator to ensure stability
    function createRandom(seed) {
        let x = Math.sin(seed++) * 10000;
        return x - Math.floor(x);
    }

    function generateCatalog() {
        console.time("catalog_generation");
        const catalog = [];
        let globalId = 10001;

        // We want to generate ~10,220 items in total (about 1460 per category)
        CATEGORIES.forEach((category, catIdx) => {
            const data = PRODUCTS_DATA[category];
            const brands = BRANDS[category];
            
            const numItems = data.items.length;
            const numPrefixes = data.prefixes.length;
            const numUnits = data.units.length;
            const numBrands = brands.length;

            let seed = catIdx * 1000;

            const itemsToGenerate = 1460;
            
            for (let i = 0; i < itemsToGenerate; i++) {
                const rand1 = createRandom(seed++);
                const rand2 = createRandom(seed++);
                const rand3 = createRandom(seed++);
                const rand4 = createRandom(seed++);

                const item = data.items[Math.floor(rand1 * numItems)];
                const prefix = data.prefixes[Math.floor(rand2 * numPrefixes)];
                const unit = data.units[Math.floor(rand3 * numUnits)];
                const brand = brands[Math.floor(rand4 * numBrands)];

                const name = `${prefix} ${item} (${unit}) - ${brand}`;

                let basePrice = 20;
                if (category === "Fruits & Vegetables") basePrice = 30 + Math.floor(rand1 * 80);
                else if (category === "Dairy & Eggs") basePrice = 40 + Math.floor(rand1 * 150);
                else if (category === "Bakery & Bread") basePrice = 35 + Math.floor(rand1 * 120);
                else if (category === "Pantry Staples") basePrice = 50 + Math.floor(rand1 * 400);
                else if (category === "Snacks & Sweets") basePrice = 10 + Math.floor(rand1 * 180);
                else if (category === "Beverages") basePrice = 20 + Math.floor(rand1 * 250);
                else if (category === "Household & Personal Care") basePrice = 60 + Math.floor(rand1 * 600);

                const stock = 20 + Math.floor(rand2 * 280);

                catalog.push({
                    sku: `TM-${globalId++}`,
                    name: name,
                    category: category,
                    price: basePrice,
                    stock: stock,
                    unit: unit,
                    brand: brand,
                    image: CATEGORY_IMAGES[category]
                });
            }
        });

        console.timeEnd("catalog_generation");
        console.log(`Successfully generated ${catalog.length} products in catalog.`);
        return catalog;
    }

    class CatalogManager {
        constructor() {
            this.products = generateCatalog();
            this.index = new Map();
            this.buildIndex();
        }

        buildIndex() {
            console.time("catalog_indexing");
            this.products.forEach(p => {
                const words = p.name.toLowerCase().split(/[\s()\-]+/);
                words.forEach(word => {
                    if (word.length > 1) {
                        if (!this.index.has(word)) {
                            this.index.set(word, []);
                        }
                        this.index.get(word).push(p);
                    }
                });
            });
            console.timeEnd("catalog_indexing");
        }

        search(query, maxResults = 10) {
            if (!query || query.trim() === "") {
                return this.products.slice(0, maxResults);
            }

            console.time("catalog_search");
            const cleanQuery = query.toLowerCase().trim();
            const queryWords = cleanQuery.split(/[\s()\-]+/);

            if (queryWords.length === 1) {
                const word = queryWords[0];
                let matches = [];
                if (this.index.has(word)) {
                    matches = this.index.get(word);
                } else {
                    matches = this.products.filter(p => p.name.toLowerCase().includes(word));
                }
                console.timeEnd("catalog_search");
                return matches.slice(0, maxResults);
            }

            let candidates = this.products;
            for (let i = 0; i < queryWords.length; i++) {
                const qWord = queryWords[i];
                if (qWord.length <= 1) continue;

                if (this.index.has(qWord)) {
                    const indexedMatches = this.index.get(qWord);
                    if (indexedMatches.length < candidates.length) {
                        candidates = indexedMatches;
                    }
                }
            }

            const results = candidates.filter(p => {
                const pNameLower = p.name.toLowerCase();
                return queryWords.every(word => pNameLower.includes(word));
            });

            console.timeEnd("catalog_search");
            return results.slice(0, maxResults);
        }

        getByCategory(category, maxResults = 10) {
            return this.products.filter(p => p.category === category).slice(0, maxResults);
        }

        getProductBySku(sku) {
            return this.products.find(p => p.sku === sku);
        }

        updateStock(sku, quantitySold) {
            const product = this.getProductBySku(sku);
            if (product) {
                product.stock = Math.max(0, product.stock - quantitySold);
                return product.stock;
            }
            return 0;
        }
    }

    global.TrymeCatalog = new CatalogManager();

})(window);

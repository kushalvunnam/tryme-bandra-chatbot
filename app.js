// app.js - Tryme Bandra Grocery Chatbot & Automation Controller (Interactive Version with Payments & Logs)

(function() {
    'use strict';

    // Global App State
    const state = {
        // Chatbot session
        chat: {
            user: {
                name: "",
                phone: "",
                email: "",
                id: "CUST-" + Math.floor(1000 + Math.random() * 9000)
            },
            flowState: "WELCOME", // WELCOME, CAPTURE_NAME, CAPTURE_PHONE, CAPTURE_EMAIL, MAIN_MENU, SEARCHING, CATEGORIES, CHECKOUT, AGENT_WAITING, AGENT_CONNECTED
            cart: [],
            orders: [],
            recentSearch: "",
            activeDiscount: 0,
            activePromoCode: ""
        },
        // Dashboard Stats
        dashboard: {
            totalSales: 48620, // Starting seed metrics
            totalOrders: 142,
            leadsCount: 89,
            botResolutionRate: 94.2,
            ordersList: [
                { id: "ORD-9281", customer: "Aarav Mehta", items: "Organic Banana (1kg) x 2, Fresh Milk (1L) x 1", total: 195, date: "10 mins ago", status: "Pending" },
                { id: "ORD-9280", customer: "Pooja Sharma", items: "Basmati Rice (5kg) x 1, Salt (1kg) x 1", total: 620, date: "1 hour ago", status: "Packing" },
                { id: "ORD-9279", customer: "Karan Johar", items: "Dishwashing Gel (500ml) x 2", total: 180, date: "3 hours ago", status: "Shipped" },
                { id: "ORD-9278", customer: "Rhea Sen", items: "Dark Chocolate x 5, Filter Coffee x 2", total: 1100, date: "Yesterday", status: "Delivered" }
            ],
            leadsList: [
                { name: "Aarav Mehta", phone: "9820088776", email: "aarav.mehta@gmail.com", date: "10 mins ago" },
                { name: "Amit Patel", phone: "9820012345", email: "amit.patel@gmail.com", date: "30 mins ago" },
                { name: "Neha Gupta", phone: "9819987654", email: "neha.g@yahoo.com", date: "2 hours ago" },
                { name: "Vikram Malhotra", phone: "9833055443", email: "vikram@outlook.com", date: "Yesterday" }
            ],
            notificationLogs: [
                { time: "10 mins ago", recipient: "+91 9820088776", type: "Order Confirmed", body: "✅ Order ORD-9281 confirmed! Grand Total: ₹195. Delivery Slot: Morning. Thank you!", status: "Delivered" },
                { time: "1 hour ago", recipient: "+91 9819987654", type: "Order Update (Packing)", body: "📦 Your order ORD-9280 is currently being packed. We will update you once it is dispatched!", status: "Delivered" },
                { time: "3 hours ago", recipient: "+91 9833055443", type: "Order Update (Shipped)", body: "🚚 Out for Delivery! Your order ORD-9279 has been dispatched. Executive is on the way.", status: "Delivered" }
            ],
            botSettings: {
                welcomeMsg: "Hello! Welcome to Tryme Bandra Grocery Service. 🛒\n\nI am your automated grocery shopping assistant. How can I help you today?",
                faqs: [
                    { q: "What are the delivery charges?", a: "We offer free delivery for orders above ₹500. For orders below ₹500, a flat delivery fee of ₹40 is applicable." },
                    { q: "What is your return policy?", a: "We have a no-questions-asked return policy. If you are unsatisfied with any product, return it at the door during delivery or initiate a refund within 24 hours of delivery." },
                    { q: "What are your delivery hours?", a: "We deliver from 7:00 AM to 9:00 PM every day. You can select your preferred delivery slot during checkout." }
                ]
            },
            gateway: {
                provider: localStorage.getItem("gateway_provider") || "disabled",
                testPhone: localStorage.getItem("gateway_test_phone") || "",
                callmebotApikey: localStorage.getItem("gateway_callmebot_apikey") || "",
                twilioSid: localStorage.getItem("gateway_twilio_sid") || "",
                twilioToken: localStorage.getItem("gateway_twilio_token") || "",
                twilioSender: localStorage.getItem("gateway_twilio_sender") || ""
            }
        },
        // Interactive Checklist
        scenarios: {
            register: false,
            order: false,
            status: false,
            takeover: false,
            sync: false,
            edit: false
        },
        modalMode: "EDIT", // EDIT or ADD
        charts: {},
        simulatedRepliesCount: 0
    };

    // DOM Elements
    const elements = {
        chatWindow: document.getElementById("chat-window"),
        chatInput: document.getElementById("chat-input"),
        chatSendBtn: document.getElementById("chat-send-btn"),
        quickReplies: document.getElementById("quick-replies"),
        whatsappSubtitle: document.getElementById("whatsapp-subtitle"),
        whatsappAvatar: document.getElementById("whatsapp-avatar"),
        whatsappNotification: document.getElementById("whatsapp-notification"),
        
        // Cart Drawer elements
        whatsappCartDrawer: document.getElementById("whatsapp-cart-drawer"),
        cartDrawerItemsList: document.getElementById("cart-drawer-items-list"),
        cartDrawerTotalVal: document.getElementById("cart-drawer-total-val"),
        phoneCartBadge: document.getElementById("phone-cart-badge"),

        // Navigation
        navItems: document.querySelectorAll(".nav-item"),
        tabPanes: document.querySelectorAll(".tab-pane"),
        
        // Admin Metrics
        valSales: document.getElementById("stat-sales"),
        valOrders: document.getElementById("stat-orders"),
        valLeads: document.getElementById("stat-leads"),
        valAccuracy: document.getElementById("stat-accuracy"),
        
        // Live Chat Admin View
        adminChatList: document.getElementById("admin-chat-list"),
        adminConvoHeaderName: document.getElementById("admin-convo-header-name"),
        adminConvoHeaderMeta: document.getElementById("admin-convo-header-meta"),
        adminConvoHistory: document.getElementById("admin-convo-history"),
        adminConvoInput: document.getElementById("admin-convo-input"),
        adminConvoSendBtn: document.getElementById("admin-convo-send-btn"),
        takeoverBtn: document.getElementById("takeover-btn"),
        
        // Catalog Management Table
        catalogTableBody: document.getElementById("catalog-table-body"),
        catalogSearch: document.getElementById("catalog-search"),
        catalogPrevBtn: document.getElementById("catalog-prev-btn"),
        catalogNextBtn: document.getElementById("catalog-next-btn"),
        catalogPageNum: document.getElementById("catalog-page-num"),
        catalogTotalItems: document.getElementById("catalog-total-items"),
        syncInventoryBtn: document.getElementById("sync-inventory-btn"),
        
        // Edit Product Modal
        editProductModal: document.getElementById("edit-product-modal"),
        modalProductTitle: document.getElementById("modal-product-title"),
        modalClose: document.querySelector(".modal-close"),
        modalCancel: document.getElementById("modal-cancel-btn"),
        modalSave: document.getElementById("modal-save-btn"),
        editSku: document.getElementById("edit-sku"),
        editSkuDisplay: document.getElementById("edit-sku-display"),
        editName: document.getElementById("edit-name"),
        editPrice: document.getElementById("edit-price"),
        editStock: document.getElementById("edit-stock"),
        editCategoryGroup: document.getElementById("edit-category-group"),
        editCategory: document.getElementById("edit-category"),
        editUnitGroup: document.getElementById("edit-unit-group"),
        editUnit: document.getElementById("edit-unit"),
        
        // CRM Leads Table
        leadsTableBody: document.getElementById("leads-table-body"),
        crmProfileModal: document.getElementById("crm-profile-modal"),
        crmProfileModalBody: document.getElementById("crm-profile-modal-body"),

        // Orders Management Table
        ordersTableBody: document.getElementById("orders-table-body"),
        
        // Notification Logs
        notificationsTableBody: document.getElementById("notifications-table-body"),

        // Settings Inputs
        settingsWelcomeMsg: document.getElementById("settings-welcome-msg"),
        settingsSaveBtn: document.getElementById("settings-save-btn"),
        settingsFaqsContainer: document.getElementById("settings-faqs-container")
    };

    // Pagination for catalog
    let catalogCurrentPage = 1;
    const catalogPageSize = 10;
    let catalogFilteredProducts = [];

    // ==========================================
    // AUDIO SYNTHESIZER (SOUND CHIMES)
    // ==========================================
    function playSound(type) {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();
            
            if (type === 'incoming') {
                // WhatsApp double beep chime
                const osc1 = ctx.createOscillator();
                const gain1 = ctx.createGain();
                osc1.type = 'sine';
                osc1.frequency.setValueAtTime(750, ctx.currentTime);
                osc1.connect(gain1);
                gain1.connect(ctx.destination);
                gain1.gain.setValueAtTime(0.06, ctx.currentTime);
                gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
                osc1.start();
                osc1.stop(ctx.currentTime + 0.12);
                
                setTimeout(() => {
                    const osc2 = ctx.createOscillator();
                    const gain2 = ctx.createGain();
                    osc2.type = 'sine';
                    osc2.frequency.setValueAtTime(750, ctx.currentTime);
                    osc2.connect(gain2);
                    gain2.connect(ctx.destination);
                    gain2.gain.setValueAtTime(0.06, ctx.currentTime);
                    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
                    osc2.start();
                    osc2.stop(ctx.currentTime + 0.12);
                }, 75);
            } else if (type === 'outgoing') {
                // Short click sound
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(140, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.05);
                osc.connect(gain);
                gain.connect(ctx.destination);
                gain.gain.setValueAtTime(0.08, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
                osc.start();
                osc.stop(ctx.currentTime + 0.05);
            } else if (type === 'alert') {
                // High chime sound
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(440, ctx.currentTime);
                osc.frequency.setValueAtTime(554, ctx.currentTime + 0.1);
                osc.frequency.setValueAtTime(659, ctx.currentTime + 0.2);
                osc.connect(gain);
                gain.connect(ctx.destination);
                gain.gain.setValueAtTime(0.05, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
                osc.start();
                osc.stop(ctx.currentTime + 0.35);
            } else if (type === 'success') {
                // Triumphant double chime
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
                osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1); // E5
                osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2); // G5
                osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.3); // C6
                osc.connect(gain);
                gain.connect(ctx.destination);
                gain.gain.setValueAtTime(0.06, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
                osc.start();
                osc.stop(ctx.currentTime + 0.5);
            }
        } catch (e) {
            console.warn("Web AudioContext blocked by browser policy: initialize user gesture.");
        }
    }

    // ==========================================
    // INTERACTIVE CHECKLIST MODULE
    // ==========================================
    function completeScenario(name) {
        if (state.scenarios[name] === false) {
            state.scenarios[name] = true;
            
            // UI Update
            const item = document.getElementById("scen-" + name);
            if (item) {
                item.classList.add("completed");
                const icon = item.querySelector("i");
                if (icon) {
                    icon.className = "fas fa-check-circle text-success";
                }
            }
            
            // Count progress
            let completedCount = 0;
            Object.keys(state.scenarios).forEach(key => {
                if (state.scenarios[key] === true) completedCount++;
            });
            
            document.getElementById("scenarios-progress").textContent = `${completedCount}/6 Completed`;
            
            // Play success chime
            playSound('success');
            showToastNotification(`Scenario Completed: ${name.toUpperCase()}! 🏆`);
        }
    }

    // ==========================================
    // AUDIT NOTIFICATION LOGGER
    // ==========================================
    function logNotification(type, recipient, body, status = "Delivered") {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const newLog = {
            time: timeStr,
            recipient: recipient,
            type: type,
            body: body,
            status: status
        };

        state.dashboard.notificationLogs.unshift(newLog);
        renderNotificationLogsTable();
    }

    function renderNotificationLogsTable() {
        if (!elements.notificationsTableBody) return;
        
        elements.notificationsTableBody.innerHTML = "";
        
        if (state.dashboard.notificationLogs.length === 0) {
            elements.notificationsTableBody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align:center; color:var(--text-muted); padding:24px;">No notifications sent yet. Change order statuses in "Order Orders" or place orders in checkout to generate logs.</td>
                </tr>
            `;
            return;
        }

        state.dashboard.notificationLogs.forEach(log => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${log.time}</td>
                <td><strong>${log.recipient}</strong></td>
                <td><span class="badge-category" style="background:rgba(255,255,255,0.04);">${log.type}</span></td>
                <td>
                    <div style="max-width:320px; font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${log.body}">
                        ${log.body}
                    </div>
                </td>
                <td><span class="lead-status-badge" style="background:rgba(37,211,102,0.15); color:var(--brand-secondary); border-color:rgba(37,211,102,0.3);"><i class="fas fa-check"></i> ${log.status}</span></td>
            `;
            elements.notificationsTableBody.appendChild(row);
        });
    }

    // ==========================================
    // WHATSAPP CHAT SIMULATOR ENGINE (CUSTOMER)
    // ==========================================
    
    function addChatMessage(sender, text, isInfo = false, customHtml = "") {
        const bubble = document.createElement("div");
        
        if (isInfo) {
            bubble.className = "msg-bubble msg-info";
            bubble.textContent = text;
        } else {
            const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            bubble.className = `msg-bubble msg-${sender === "user" ? "outgoing" : "incoming"}`;
            
            if (customHtml) {
                bubble.innerHTML = customHtml;
            } else {
                bubble.textContent = text;
            }
            
            const timeSpan = document.createElement("span");
            timeSpan.className = "msg-time";
            timeSpan.innerHTML = timeStr + (sender === "user" ? ' <i class="fas fa-check-double"></i>' : '');
            bubble.appendChild(timeSpan);
        }

        elements.chatWindow.appendChild(bubble);
        elements.chatWindow.scrollTop = elements.chatWindow.scrollHeight;
        
        // Sync message into Admin Live Chat Window in real time
        syncToAdminConvo(sender, text, isInfo, customHtml);

        // Sound Feedback
        if (sender === "bot" || sender === "agent") {
            playSound('incoming');
        } else if (sender === "user") {
            playSound('outgoing');
        }
    }

    function showTypingIndicator() {
        const indicator = document.createElement("div");
        indicator.className = "typing-indicator";
        indicator.id = "whatsapp-typing-indicator";
        
        for (let i = 0; i < 3; i++) {
            const dot = document.createElement("div");
            dot.className = "typing-dot";
            indicator.appendChild(dot);
        }
        
        elements.chatWindow.appendChild(indicator);
        elements.chatWindow.scrollTop = elements.chatWindow.scrollHeight;
    }

    function removeTypingIndicator() {
        const indicator = document.getElementById("whatsapp-typing-indicator");
        if (indicator) {
            indicator.remove();
        }
    }

    function triggerBotResponse(text) {
        showTypingIndicator();
        elements.whatsappSubtitle.textContent = "typing...";
        
        // Dynamic reply delay depending on message length
        const delay = Math.min(2000, 500 + text.length * 15);
        
        setTimeout(() => {
            removeTypingIndicator();
            elements.whatsappSubtitle.textContent = "online";
            addChatMessage("bot", text);
            renderQuickReplies();
        }, delay);
    }

    function triggerBotGreeting() {
        showTypingIndicator();
        setTimeout(() => {
            removeTypingIndicator();
            addChatMessage("bot", state.dashboard.botSettings.welcomeMsg);
            
            setTimeout(() => {
                showTypingIndicator();
                setTimeout(() => {
                    removeTypingIndicator();
                    addChatMessage("bot", "Before we get started, could you please tell me your Name? 😊");
                    state.chat.flowState = "CAPTURE_NAME";
                }, 800);
            }, 600);
        }, 1000);
    }

    function handleCustomerMessage(message) {
        if (!message || message.trim() === "") return;
        
        // Add user bubble
        addChatMessage("user", message);
        elements.chatInput.value = "";

        // If Agent is connected, forward to admin live chat. Bot is idle.
        if (state.chat.flowState === "AGENT_CONNECTED") {
            const activeChat = document.querySelector(".chat-list-item.active");
            if (activeChat) {
                const sub = activeChat.querySelector(".chat-item-msg");
                sub.textContent = message;
            }
            return;
        }

        const inputClean = message.toLowerCase().trim();

        // 1. LEAD CAPTURE FLOW
        if (state.chat.flowState === "CAPTURE_NAME") {
            state.chat.user.name = message.trim();
            state.chat.flowState = "CAPTURE_PHONE";
            triggerBotResponse(`Thanks ${state.chat.user.name}! Can you please provide your 10-digit Phone Number so we can update your order status?`);
            return;
        }

        if (state.chat.flowState === "CAPTURE_PHONE") {
            const cleanPhone = message.replace(/\D/g,'');
            if (cleanPhone.length < 10) {
                triggerBotResponse("That doesn't look like a valid phone number. Please enter a 10-digit number.");
                return;
            }
            state.chat.user.phone = cleanPhone;
            state.chat.flowState = "CAPTURE_EMAIL";
            triggerBotResponse(`Got it! Lastly, what is your Email address? (Or type 'skip' to proceed)`);
            return;
        }

        if (state.chat.flowState === "CAPTURE_EMAIL") {
            if (inputClean !== "skip" && !inputClean.includes("@")) {
                triggerBotResponse("Please enter a valid email address, or type 'skip' to continue.");
                return;
            }
            state.chat.user.email = (inputClean === "skip") ? "Not provided" : message.trim();
            
            // Register lead in Dashboard CRM
            registerLeadInCRM();
            completeScenario("register"); // Checklist 1 Complete!
            
            if (state.chat.user.phone) {
                sendRealWhatsAppSMS(state.chat.user.phone, `Hello ${state.chat.user.name}! Welcome to Tryme Bandra Grocery Service. 🛒\n\nYour registration is complete. You can now search products, add items to your cart, and place orders directly in this chat.`);
            }
            
            state.chat.flowState = "MAIN_MENU";
            
            let menuText = `Thank you! Registration complete. Welcome to Tryme Bandra Grocery! 🎉\n\n`;
            menuText += `Here is what you can do:\n`;
            menuText += `1️⃣ Browse Categories\n`;
            menuText += `2️⃣ Search Products (e.g. type 'search Apple')\n`;
            menuText += `3️⃣ View Cart / Checkout\n`;
            menuText += `4️⃣ Track Orders\n`;
            menuText += `5️⃣ Read FAQs\n`;
            menuText += `6️⃣ Speak to a Live Agent\n\n`;
            menuText += `Please type the number or use the quick buttons below.`;
            
            triggerBotResponse(menuText);
            return;
        }

        // 2. MAIN CONVERSATION DISPATCHER
        
        // Agent escalation keyword check
        if (inputClean === "6" || inputClean.includes("agent") || inputClean.includes("human") || inputClean.includes("support")) {
            requestHumanHandoff();
            return;
        }

        // Help / Menu keyword check
        if (inputClean === "menu" || inputClean === "help" || inputClean === "options") {
            state.chat.flowState = "MAIN_MENU";
            sendMainMenu();
            return;
        }

        // FAQ options check
        if (inputClean === "5" || inputClean === "faq" || inputClean.includes("faqs")) {
            sendFaqList();
            return;
        }

        // Browse Categories check
        if (inputClean === "1" || inputClean.includes("browse") || inputClean.includes("category")) {
            sendCategoriesList();
            return;
        }

        // View Cart check
        if (inputClean === "3" || inputClean.includes("cart") || inputClean === "checkout") {
            sendCartDetails();
            return;
        }

        // Track order check
        if (inputClean === "4" || inputClean.includes("track") || inputClean.includes("status")) {
            sendOrderStatus();
            return;
        }

        // Check if user is searching product: "search [product]" or is in SEARCHING state
        if (inputClean.startsWith("search ") || state.chat.flowState === "SEARCHING" || inputClean === "2") {
            let query = "";
            if (inputClean.startsWith("search ")) {
                query = message.substring(7);
            } else if (inputClean === "2") {
                state.chat.flowState = "SEARCHING";
                triggerBotResponse("Sure! What grocery item are you looking for? (e.g. type 'Tomato', 'Milk')");
                return;
            } else {
                query = message;
            }
            executeProductSearch(query);
            return;
        }

        // Handle category selection via number
        if (state.chat.flowState === "CATEGORIES") {
            const catNum = parseInt(inputClean);
            const categories = [
                "Fruits & Vegetables",
                "Dairy & Eggs",
                "Bakery & Bread",
                "Pantry Staples",
                "Snacks & Sweets",
                "Beverages",
                "Household & Personal Care"
            ];
            if (catNum >= 1 && catNum <= 7) {
                sendCategoryProducts(categories[catNum - 1]);
                return;
            }
        }

        // Handle FAQ selection via number
        if (state.chat.flowState === "FAQ_SELECT") {
            const faqNum = parseInt(inputClean);
            if (faqNum >= 1 && faqNum <= state.dashboard.botSettings.faqs.length) {
                triggerBotResponse(state.dashboard.botSettings.faqs[faqNum - 1].a + "\n\nType 'menu' to go back.");
                state.chat.flowState = "MAIN_MENU";
                return;
            }
        }

        // Fallback: Try a direct search in case they typed a product name directly
        const searchMatches = window.TrymeCatalog.search(message, 1);
        if (searchMatches.length > 0) {
            executeProductSearch(message);
        } else {
            // General FAQ check via question similarity
            let matchedFaq = false;
            state.dashboard.botSettings.faqs.forEach(faq => {
                const qClean = faq.q.toLowerCase();
                const qWords = qClean.split(/\s+/);
                let matchesCount = 0;
                qWords.forEach(w => {
                    if (w.length > 3 && inputClean.includes(w)) matchesCount++;
                });
                if (matchesCount >= 2) {
                    triggerBotResponse(faq.a + "\n\nType 'menu' to go back.");
                    matchedFaq = true;
                }
            });

            if (!matchedFaq) {
                triggerBotResponse("I'm not sure I understood that. 🧐\n\nType 'menu' to view options, or search for a product (e.g. type 'search Butter').");
            }
        }
    }

    function sendMainMenu() {
        let menuText = `How can I help you today? 🛒\n\n`;
        menuText += `1️⃣ Browse Categories\n`;
        menuText += `2️⃣ Search Products (type 'search Apple')\n`;
        menuText += `3️⃣ View Cart / Checkout\n`;
        menuText += `4️⃣ Track Orders\n`;
        menuText += `5️⃣ Read FAQs\n`;
        menuText += `6️⃣ Speak to a Live Agent\n\n`;
        menuText += `Type a number or select below.`;
        triggerBotResponse(menuText);
    }

    function sendFaqList() {
        state.chat.flowState = "FAQ_SELECT";
        let faqText = `Frequently Asked Questions: ❓\n\n`;
        state.dashboard.botSettings.faqs.forEach((faq, idx) => {
            faqText += `${idx + 1}️⃣ ${faq.q}\n`;
        });
        faqText += `\nType the number of the FAQ to read the answer.`;
        triggerBotResponse(faqText);
    }

    function sendCategoriesList() {
        state.chat.flowState = "CATEGORIES";
        let catText = `Select a Category to browse products: 📦\n\n`;
        catText += `1️⃣ Fruits & Vegetables\n`;
        catText += `2️⃣ Dairy & Eggs\n`;
        catText += `3️⃣ Bakery & Bread\n`;
        catText += `4️⃣ Pantry Staples\n`;
        catText += `5️⃣ Snacks & Sweets\n`;
        catText += `6️⃣ Beverages\n`;
        catText += `7️⃣ Household & Personal Care\n\n`;
        catText += `Please reply with the category number.`;
        triggerBotResponse(catText);
    }

    function sendCategoryProducts(categoryName) {
        state.chat.flowState = "MAIN_MENU";
        const products = window.TrymeCatalog.getByCategory(categoryName, 4);
        
        showTypingIndicator();
        elements.whatsappSubtitle.textContent = "typing...";
        
        setTimeout(() => {
            removeTypingIndicator();
            elements.whatsappSubtitle.textContent = "online";
            
            addChatMessage("bot", `Here are some popular products in *${categoryName}*:`);
            
            products.forEach(p => {
                const productCardHtml = `
                    <div class="chat-card">
                        <div style="height: 100px; background-image: url('${p.image}'); background-size: cover; background-position: center; border-radius: 8px 8px 0 0;"></div>
                        <div class="chat-card-header">${p.category}</div>
                        <div class="chat-card-body">
                            <div class="chat-card-title">${p.name}</div>
                            <div class="chat-card-desc">SKU: ${p.sku} | Stock: ${p.stock} available</div>
                            <div class="chat-card-price">₹${p.price} / ${p.unit}</div>
                        </div>
                        <a href="#" class="chat-card-action-btn" data-sku="${p.sku}">
                            <i class="fas fa-shopping-cart"></i> Add to Cart
                        </a>
                    </div>
                `;
                addChatMessage("bot", "", false, productCardHtml);
            });
            
            renderQuickReplies();
        }, 1000);
    }

    function executeProductSearch(query) {
        state.chat.flowState = "MAIN_MENU";
        const results = window.TrymeCatalog.search(query, 3);
        
        if (results.length === 0) {
            triggerBotResponse(`Sorry, I couldn't find any products matching "${query}". Try searching with simple keywords like 'Milk', 'Tomato' or 'Basmati'.`);
            return;
        }

        showTypingIndicator();
        elements.whatsappSubtitle.textContent = "typing...";
        
        setTimeout(() => {
            removeTypingIndicator();
            elements.whatsappSubtitle.textContent = "online";
            
            addChatMessage("bot", `Search results for "${query}":`);
            
            results.forEach(p => {
                const productCardHtml = `
                    <div class="chat-card">
                        <div style="height: 100px; background-image: url('${p.image}'); background-size: cover; background-position: center; border-radius: 8px 8px 0 0;"></div>
                        <div class="chat-card-header">${p.category}</div>
                        <div class="chat-card-body">
                            <div class="chat-card-title">${p.name}</div>
                            <div class="chat-card-desc">SKU: ${p.sku} | Stock: ${p.stock} units</div>
                            <div class="chat-card-price">₹${p.price} / ${p.unit}</div>
                        </div>
                        <a href="#" class="chat-card-action-btn" data-sku="${p.sku}">
                            <i class="fas fa-shopping-cart"></i> Add to Cart
                        </a>
                    </div>
                `;
                addChatMessage("bot", "", false, productCardHtml);
            });
            
            renderQuickReplies();
        }, 800);
    }

    function addItemToCart(sku) {
        const product = window.TrymeCatalog.getProductBySku(sku);
        if (!product) return;

        if (product.stock <= 0) {
            addChatMessage("bot", `Sorry, ${product.name} is currently out of stock.`);
            return;
        }

        // Add to state cart
        const cartItem = state.chat.cart.find(item => item.product.sku === sku);
        if (cartItem) {
            cartItem.qty++;
        } else {
            state.chat.cart.push({ product: product, qty: 1 });
        }

        // Deduct catalog stock locally
        window.TrymeCatalog.updateStock(sku, 1);
        renderCatalogTable(); // Refresh admin product list

        // Customer message
        addChatMessage("info", `${product.name} added to cart!`);
        
        // Update Cart Badge
        updateCartBadgeCount();

        // Bot response updates total
        let cartTotal = 0;
        state.chat.cart.forEach(item => {
            cartTotal += item.product.price * item.qty;
        });

        triggerBotResponse(`Added to cart! Current Cart total: ₹${cartTotal}.\n\nType 'checkout' or click the cart icon 🛒 at the top to check out.`);
    }

    function sendCartDetails() {
        if (state.chat.cart.length === 0) {
            triggerBotResponse("Your shopping cart is currently empty! 🛒\n\nSearch for items like 'Apple' or browse categories to add items.");
            return;
        }

        // Reset discount on checkout entry
        state.chat.activeDiscount = 0;
        state.chat.activePromoCode = "";

        let cartText = `🛒 *Your Shopping Cart:*\n\n`;
        let total = 0;
        
        state.chat.cart.forEach((item, idx) => {
            const cost = item.product.price * item.qty;
            total += cost;
            cartText += `${idx + 1}. ${item.product.name}\nQty: ${item.qty} | Price: ₹${item.product.price} = *₹${cost}*\n\n`;
        });
        
        cartText += `💰 *Grand Total: ₹${total}*\n`;
        addChatMessage("bot", cartText);

        // Render interactive Checkout Card with Payments Selector
        showTypingIndicator();
        setTimeout(() => {
            removeTypingIndicator();
            
            const checkoutHtml = `
                <div class="chat-checkout-card">
                    <div class="chat-checkout-title"><i class="fas fa-truck"></i> Enter Delivery Details</div>
                    <div class="chat-checkout-field">
                        <label class="chat-checkout-label">Delivery Slot</label>
                        <select id="checkout-slot" class="chat-checkout-select">
                            <option value="Morning (7:00 AM - 10:00 AM)">Morning (7:00 AM - 10:00 AM)</option>
                            <option value="Noon (12:00 PM - 3:00 PM)">Noon (12:00 PM - 3:00 PM)</option>
                            <option value="Evening (5:00 PM - 8:00 PM)">Evening (5:00 PM - 8:00 PM)</option>
                        </select>
                    </div>
                    <div class="chat-checkout-field">
                        <label class="chat-checkout-label">Delivery Address in Bandra</label>
                        <input type="text" id="checkout-address" class="chat-checkout-input" placeholder="Flat No, Building, Road name" value="Hill Road, Bandra West">
                    </div>
                    <div class="chat-checkout-field">
                        <label class="chat-checkout-label">Promo Code (Optional)</label>
                        <div style="display:flex; gap:8px;">
                            <input type="text" id="checkout-promo" class="chat-checkout-input" style="text-transform:uppercase;" placeholder="e.g. TRYME10">
                            <button class="admin-btn" id="promo-apply-btn" style="padding:0 10px; font-size:11px; font-weight:600; color:var(--brand-primary-light); border-color:var(--brand-primary-light);">Apply</button>
                        </div>
                        <div id="promo-status-msg" style="font-size:10px; margin-top:4px; font-weight:600; display:none;"></div>
                    </div>
                    <div class="chat-checkout-field">
                        <label class="chat-checkout-label">Payment Method</label>
                        <select id="checkout-payment-mode" class="chat-checkout-select">
                            <option value="COD">Cash on Delivery (COD)</option>
                            <option value="UPI">UPI QR Code Scan</option>
                            <option value="CARD">Debit / Credit Card</option>
                        </select>
                    </div>
                    
                    <!-- Simulated UPI Panel -->
                    <div id="checkout-upi-panel" style="display:none; text-align:center; padding:10px; background:#f7f9fa; border:1px solid #e1e9eb; border-radius:8px; margin-bottom:12px;">
                        <div style="font-size:11px; font-weight:700; color:#666; margin-bottom:6px;">SCAN TO PAY VIA UPI</div>
                        <svg width="100" height="100" viewBox="0 0 100 100" style="margin: 4px auto; display:block;">
                            <rect width="100" height="100" fill="#fff" stroke="#ccc"/>
                            <rect x="10" y="10" width="25" height="25" fill="#000"/>
                            <rect x="65" y="10" width="25" height="25" fill="#000"/>
                            <rect x="10" y="65" width="25" height="25" fill="#000"/>
                            <rect x="40" y="40" width="20" height="20" fill="#000"/>
                            <rect x="17" y="17" width="11" height="11" fill="#fff"/>
                            <rect x="72" y="17" width="11" height="11" fill="#fff"/>
                            <rect x="17" y="72" width="11" height="11" fill="#fff"/>
                            <rect x="75" y="75" width="15" height="15" fill="#000"/>
                            <rect x="45" y="15" width="10" height="15" fill="#000"/>
                            <rect x="15" y="45" width="15" height="10" fill="#000"/>
                        </svg>
                        <div style="font-size:11px; color:#555; margin-top:6px;">UPI ID: <strong>trymebandra@okaxis</strong></div>
                    </div>

                    <!-- Simulated Credit Card Panel -->
                    <div id="checkout-card-panel" style="display:none; padding:10px; background:#f7f9fa; border:1px solid #e1e9eb; border-radius:8px; margin-bottom:12px;">
                        <div class="chat-checkout-field" style="margin-bottom:6px;">
                            <label class="chat-checkout-label" style="font-size:10px;">Card Number</label>
                            <input type="text" id="card-number" class="chat-checkout-input" style="padding:6px 8px;" placeholder="1234 5678 9012 3456" maxlength="19" value="4321 8765 9012 4432">
                        </div>
                        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;">
                            <div class="chat-checkout-field" style="margin-bottom:0;">
                                <label class="chat-checkout-label" style="font-size:10px;">Expiry (MM/YY)</label>
                                <input type="text" id="card-expiry" class="chat-checkout-input" style="padding:6px 8px;" placeholder="12/28" value="09/30">
                            </div>
                            <div class="chat-checkout-field" style="margin-bottom:0;">
                                <label class="chat-checkout-label" style="font-size:10px;">CVV</label>
                                <input type="password" id="card-cvv" class="chat-checkout-input" style="padding:6px 8px;" placeholder="***" value="123">
                            </div>
                        </div>
                    </div>

                    <button class="chat-checkout-submit" id="checkout-submit-btn">Confirm Order (₹${total + (total >= 500 ? 0 : 40)} via COD)</button>
                </div>
            `;
            addChatMessage("bot", "", false, checkoutHtml);
        }, 500);
    }

    // Toggle Payment Forms in Chat Card
    function toggleCheckoutPaymentDetails(val) {
        const upiPanel = document.getElementById("checkout-upi-panel");
        const cardPanel = document.getElementById("checkout-card-panel");
        const submitBtn = document.getElementById("checkout-submit-btn");

        if (!upiPanel || !cardPanel || !submitBtn) return;

        const subtotal = state.chat.cart.reduce((a, b) => a + (b.product.price * b.qty), 0);
        const discount = Math.round(subtotal * (state.chat.activeDiscount / 100));
        const finalTotal = subtotal - discount + (subtotal - discount >= 500 ? 0 : 40);

        if (val === "COD") {
            upiPanel.style.display = "none";
            cardPanel.style.display = "none";
            submitBtn.innerHTML = `Confirm Order (₹${finalTotal} COD)`;
        } else if (val === "UPI") {
            upiPanel.style.display = "block";
            cardPanel.style.display = "none";
            submitBtn.innerHTML = `<i class='fas fa-qrcode'></i> Pay ₹${finalTotal} via UPI`;
        } else if (val === "CARD") {
            upiPanel.style.display = "none";
            cardPanel.style.display = "block";
            submitBtn.innerHTML = `<i class='fas fa-credit-card'></i> Pay ₹${finalTotal} & Confirm`;
        }
    }

    function processSimulatedUPIPayment() {
        const submitBtn = document.getElementById("checkout-submit-btn");
        if (!submitBtn) return;

        submitBtn.disabled = true;
        submitBtn.innerHTML = "<i class='fas fa-spinner fa-spin'></i> Verifying UPI Transfer...";
        playSound('outgoing');

        setTimeout(() => {
            submitBtn.disabled = false;
            placeOrderWithDetails("UPI Payment");
        }, 1800);
    }

    function processSimulatedCardPayment() {
        const cardNum = document.getElementById("card-number").value.trim();
        const cardExpiry = document.getElementById("card-expiry").value.trim();
        const cardCvv = document.getElementById("card-cvv").value.trim();

        if (cardNum.length < 15 || cardExpiry.length < 5 || cardCvv.length < 3) {
            alert("Please enter a valid Card Number, Expiry (MM/YY), and CVV.");
            return;
        }

        const submitBtn = document.getElementById("checkout-submit-btn");
        if (!submitBtn) return;

        submitBtn.disabled = true;
        submitBtn.innerHTML = "<i class='fas fa-spinner fa-spin'></i> Authorizing Card...";
        playSound('outgoing');

        setTimeout(() => {
            submitBtn.disabled = false;
            placeOrderWithDetails("Credit Card Online");
        }, 1800);
    }

    function placeOrder() {
        placeOrderWithDetails("Cash on Delivery");
    }

    function placeOrderWithDetails(paymentMethod) {
        const slotSelect = document.getElementById("checkout-slot");
        const addressInput = document.getElementById("checkout-address");
        
        const slot = slotSelect ? slotSelect.value : "Morning (7:00 AM - 10:00 AM)";
        const address = addressInput ? addressInput.value.trim() : "Bandra West, Mumbai";

        if (address === "") {
            alert("Please provide a delivery address.");
            return;
        }

        // Calculate subtotal, discount, shipping fee, and grand total
        const subtotal = state.chat.cart.reduce((a, b) => a + (b.product.price * b.qty), 0);
        const discountAmount = Math.round(subtotal * (state.chat.activeDiscount / 100));
        const shippingFee = (subtotal - discountAmount >= 500) ? 0 : 40;
        const total = subtotal - discountAmount + shippingFee;

        let itemsSummary = [];
        state.chat.cart.forEach(item => {
            itemsSummary.push(`${item.product.name} x ${item.qty}`);
        });

        const orderId = "ORD-" + Math.floor(10000 + Math.random() * 90000);
        const newOrder = {
            id: orderId,
            customer: state.chat.user.name || "Walk-in Customer",
            items: itemsSummary.join(", "),
            total: total,
            date: "Just Now",
            status: "Pending"
        };
        
        state.chat.orders.push(newOrder);
        state.dashboard.ordersList.unshift(newOrder);
        state.dashboard.totalSales += total;
        state.dashboard.totalOrders++;
        
        // Clear Cart
        state.chat.cart = [];
        updateCartBadgeCount();

        // UI notifications
        addChatMessage("info", `Order confirmed successfully! Paid via ${paymentMethod}`);

        let confirmationText = `✅ *Order Placed! Thank you for shopping with Tryme Bandra!* 🥳\n\n`;
        confirmationText += `🔖 *Order ID:* ${orderId}\n`;
        if (state.chat.activeDiscount > 0) {
            confirmationText += `💵 *Subtotal:* ₹${subtotal}\n`;
            confirmationText += `🏷️ *Promo Discount:* -₹${discountAmount} (${state.chat.activePromoCode})\n`;
        }
        if (shippingFee > 0) {
            confirmationText += `🚚 *Delivery Charges:* ₹${shippingFee}\n`;
        } else {
            confirmationText += `🚚 *Delivery Charges:* FREE\n`;
        }
        confirmationText += `💰 *Total Amount:* ₹${total} (${paymentMethod})\n`;
        confirmationText += `🕒 *Delivery Slot:* ${slot}\n`;
        confirmationText += `📍 *Delivery Address:* ${address}\n\n`;
        confirmationText += `We will send you WhatsApp updates when your order status changes.`;
        
        triggerBotResponse(confirmationText);
        
        if (state.chat.user.phone) {
            sendRealWhatsAppSMS(state.chat.user.phone, confirmationText.replace(/\*/g, ''));
        }

        // Update Dashboard Metrics and Lists
        updateDashboardCounters();
        renderOrdersTable();
        
        // Log Notification into audit trail
        logNotification("Order Placed", state.chat.user.phone ? `+91 ${state.chat.user.phone}` : "Customer", `✅ Order ${orderId} confirmed! Paid: ₹${total} via ${paymentMethod}.`);

        // Update Chart Data in real time
        updateChartsRealTime(total);

        // Complete scenario order
        completeScenario("order");

        // Trigger Toast in Dashboard
        playSound('alert');
        showToastNotification(`New order placed! ID: ${orderId} (₹${total})`);
    }

    function sendOrderStatus() {
        if (state.chat.orders.length === 0) {
            triggerBotResponse(`You don't have any active orders placed in this session.\n\nType 'menu' to go back.`);
            return;
        }

        let statusText = `📦 *Your Active Orders:* \n\n`;
        state.chat.orders.forEach(order => {
            statusText += `ID: *${order.id}*\nStatus: 🟡 *${order.status}*\nItems: ${order.items}\nTotal: ₹${order.total}\n\n`;
        });
        statusText += `You will get push notifications here when the status changes.`;
        triggerBotResponse(statusText);
    }

    function requestHumanHandoff() {
        state.chat.flowState = "AGENT_WAITING";
        elements.whatsappSubtitle.textContent = "Waiting for agent...";
        
        addChatMessage("info", "Connecting to human agent...");
        triggerBotResponse("A representative from Tryme Bandra support has been notified. They will take over the chat shortly. Please stand by. 🧑‍💼");
        
        // Notify admin panel in real time
        const adminStatusDot = document.getElementById("admin-agent-alert");
        if (adminStatusDot) {
            adminStatusDot.classList.remove("hide");
        }
        
        // Re-render chat list in dashboard to show "Waiting" status
        renderAdminChatList();
        
        // Toast in Dashboard
        playSound('alert');
        showToastNotification(`Support escalation requested by ${state.chat.user.name || "Customer"}`);
    }

    function renderQuickReplies() {
        elements.quickReplies.innerHTML = "";
        
        let replies = [];
        
        if (state.chat.flowState === "WELCOME") {
            return;
        } else if (state.chat.flowState === "CAPTURE_NAME" || state.chat.flowState === "CAPTURE_PHONE" || state.chat.flowState === "CAPTURE_EMAIL") {
            if (state.chat.flowState === "CAPTURE_EMAIL") {
                replies = ["Skip"];
            }
        } else if (state.chat.flowState === "AGENT_CONNECTED") {
            replies = ["End Support Session"];
        } else {
            replies = [
                "Browse Categories",
                "Search Products",
                "View Cart 🛒",
                "Track Order 📦",
                "Talk to Agent 🧑‍💼",
                "Help Menu"
            ];
        }

        replies.forEach(reply => {
            const chip = document.createElement("button");
            chip.className = "quick-reply-chip";
            chip.textContent = reply;
            chip.addEventListener("click", () => {
                if (reply === "End Support Session") {
                    endAgentSession();
                    return;
                }
                
                let val = reply;
                if (reply === "View Cart 🛒") val = "cart";
                else if (reply === "Track Order 📦") val = "track";
                else if (reply === "Talk to Agent 🧑‍💼") val = "agent";
                else if (reply === "Help Menu") val = "menu";
                else if (reply === "Browse Categories") val = "1";
                else if (reply === "Search Products") val = "2";
                else if (reply === "Skip") val = "skip";

                handleCustomerMessage(val);
            });
            elements.quickReplies.appendChild(chip);
        });
    }

    // ==========================================
    // SIMULATED CART DRAWER CONTROLS
    // ==========================================
    function toggleCartDrawer() {
        const drawer = elements.whatsappCartDrawer;
        if (drawer.style.display === "none") {
            drawer.style.display = "flex";
            renderCartDrawerList();
        } else {
            drawer.style.display = "none";
        }
    }

    function renderCartDrawerList() {
        elements.cartDrawerItemsList.innerHTML = "";
        
        if (state.chat.cart.length === 0) {
            elements.cartDrawerItemsList.innerHTML = `
                <div style="text-align:center; padding: 40px 10px; color:#777; font-size:12px;">
                    <i class="fas fa-shopping-basket" style="font-size:32px; color:#ccc; margin-bottom:12px;"></i>
                    <div>Your cart is empty!</div>
                </div>
            `;
            elements.cartDrawerTotalVal.textContent = "0";
            return;
        }

        let total = 0;
        state.chat.cart.forEach(item => {
            const cost = item.product.price * item.qty;
            total += cost;

            const row = document.createElement("div");
            row.className = "cart-drawer-item";
            row.innerHTML = `
                <div class="cart-item-details">
                    <div class="cart-item-title">${item.product.name}</div>
                    <div class="cart-item-price">₹${item.product.price} / ${item.product.unit}</div>
                </div>
                <div class="cart-item-qty-controls">
                    <button class="cart-qty-btn" data-sku="${item.product.sku}" data-delta="-1">-</button>
                    <span class="cart-qty-val">${item.qty}</span>
                    <button class="cart-qty-btn" data-sku="${item.product.sku}" data-delta="1">+</button>
                    <i class="far fa-trash-alt cart-item-delete" data-sku="${item.product.sku}"></i>
                </div>
            `;
            elements.cartDrawerItemsList.appendChild(row);
        });

        elements.cartDrawerTotalVal.textContent = total;
    }

    function changeCartQty(sku, delta) {
        const item = state.chat.cart.find(c => c.product.sku === sku);
        if (item) {
            item.qty += delta;
            
            if (delta > 0) {
                window.TrymeCatalog.updateStock(sku, 1);
            } else {
                window.TrymeCatalog.updateStock(sku, -1);
            }
            
            if (item.qty <= 0) {
                state.chat.cart = state.chat.cart.filter(c => c.product.sku !== sku);
            }

            playSound('outgoing');
            renderCartDrawerList();
            renderCatalogTable();
            updateCartBadgeCount();
        }
    }

    function deleteCartItem(sku) {
        const item = state.chat.cart.find(c => c.product.sku === sku);
        if (item) {
            window.TrymeCatalog.updateStock(sku, -item.qty);
            state.chat.cart = state.chat.cart.filter(c => c.product.sku !== sku);
            
            playSound('outgoing');
            renderCartDrawerList();
            renderCatalogTable();
            updateCartBadgeCount();
        }
    }

    function updateCartBadgeCount() {
        let count = 0;
        state.chat.cart.forEach(item => {
            count += item.qty;
        });

        if (count > 0) {
            elements.phoneCartBadge.style.display = "block";
            elements.phoneCartBadge.textContent = count;
        } else {
            elements.phoneCartBadge.style.display = "none";
        }
    }

    function checkoutFromCartDrawer() {
        if (state.chat.cart.length === 0) {
            alert("Your cart is empty!");
            return;
        }
        elements.whatsappCartDrawer.style.display = "none";
        sendCartDetails();
    }


    // ==========================================
    // ADMIN DASHBOARD MODULES
    // ==========================================

    function registerLeadInCRM() {
        const newLead = {
            name: state.chat.user.name,
            phone: state.chat.user.phone,
            email: state.chat.user.email,
            date: "Just Now"
        };
        state.dashboard.leadsList.unshift(newLead);
        state.dashboard.leadsCount++;
        
        renderLeadsTable();
        updateDashboardCounters();
        
        playSound('alert');
        showToastNotification(`New lead captured: ${newLead.name}`);
    }

    function updateDashboardCounters() {
        elements.valSales.textContent = "₹" + state.dashboard.totalSales.toLocaleString();
        elements.valOrders.textContent = state.dashboard.totalOrders;
        elements.valLeads.textContent = state.dashboard.leadsCount;
        elements.valAccuracy.textContent = state.dashboard.botResolutionRate + "%";
    }

    function showToastNotification(text) {
        const toast = document.createElement("div");
        toast.className = "toast-msg";
        toast.innerHTML = `<i class="fas fa-bell text-warning"></i> <span>${text}</span>`;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(20px)';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 3500);
    }

    // 1. LIVE CHAT TAKE OVER FUNCTIONALITY
    
    function renderAdminChatList() {
        elements.adminChatList.innerHTML = "";
        
        const activeItem = document.createElement("div");
        activeItem.className = "chat-list-item active";
        
        let statusBadge = `<span class="badge-status badge-status-bot">Bot Active</span>`;
        if (state.chat.flowState === "AGENT_WAITING") {
            statusBadge = `<span class="badge-status badge-status-agent animate-pulse" style="background-color: rgba(255,152,0,0.3); color:#ff9800;">Waiting...</span>`;
        } else if (state.chat.flowState === "AGENT_CONNECTED") {
            statusBadge = `<span class="badge-status badge-status-agent" style="background-color: var(--color-warning); color: #000;">Agent Live</span>`;
        }

        const lastMsg = state.chat.cart.length > 0 ? "Browsing items..." : "Online";

        activeItem.innerHTML = `
            <div class="chat-item-avatar">C</div>
            <div class="chat-item-details">
                <div class="chat-item-row1">
                    <span class="chat-item-name" id="admin-sidebar-cust-name">${state.chat.user.name || "Incoming Customer"}</span>
                    <span class="chat-item-time">Active</span>
                </div>
                <div class="chat-item-row1" style="align-items: center; margin-top: 4px;">
                    <span class="chat-item-msg" id="admin-sidebar-cust-msg">${lastMsg}</span>
                    <span id="admin-sidebar-cust-status">${statusBadge}</span>
                </div>
            </div>
        `;
        
        activeItem.addEventListener("click", () => {
            selectActiveAdminChat();
        });
        
        elements.adminChatList.appendChild(activeItem);

        const mockOffline = [
            { name: "Vijay Shah", initial: "V", status: "Bot Active", last: "Order ORD-8921 shipped", time: "1 hour ago", badgeClass: "badge-status-bot" },
            { name: "Priya Das", initial: "P", status: "Resolved", last: "Thank you for the help!", time: "4 hours ago", badgeClass: "badge-status-bot" }
        ];

        mockOffline.forEach(ch => {
            const item = document.createElement("div");
            item.className = "chat-list-item";
            item.innerHTML = `
                <div class="chat-item-avatar">${ch.initial}</div>
                <div class="chat-item-details">
                    <div class="chat-item-row1">
                        <span class="chat-item-name">${ch.name}</span>
                        <span class="chat-item-time">${ch.time}</span>
                    </div>
                    <div class="chat-item-row1" style="align-items: center; margin-top: 4px;">
                        <span class="chat-item-msg">${ch.last}</span>
                        <span class="badge-status ${ch.badgeClass}">${ch.status}</span>
                    </div>
                </div>
            `;
            elements.adminChatList.appendChild(item);
        });
    }

    function selectActiveAdminChat() {
        elements.adminConvoHeaderName.textContent = state.chat.user.name || "Customer Session";
        elements.adminConvoHeaderMeta.textContent = state.chat.user.phone ? `Phone: +91 ${state.chat.user.phone}` : "Awaiting Registration details...";
        
        elements.adminConvoHistory.innerHTML = "";
        
        const chatBubbles = elements.chatWindow.querySelectorAll(".msg-bubble");
        chatBubbles.forEach(cb => {
            const convoMsg = document.createElement("div");
            
            if (cb.classList.contains("msg-info")) {
                convoMsg.className = "convo-msg convo-msg-system";
                convoMsg.textContent = cb.textContent;
            } else {
                const isUser = cb.classList.contains("msg-outgoing");
                
                let isAgent = false;
                if (!isUser) {
                    const text = cb.innerText || cb.textContent;
                    if (text.includes("[Support Agent]")) isAgent = true;
                }

                if (isUser) {
                    convoMsg.className = "convo-msg convo-msg-incoming";
                } else if (isAgent) {
                    convoMsg.className = "convo-msg convo-msg-agent";
                } else {
                    convoMsg.className = "convo-msg convo-msg-outgoing";
                }

                convoMsg.innerHTML = cb.innerHTML;
                
                const timeNode = convoMsg.querySelector(".msg-time");
                if (timeNode) timeNode.remove();
            }
            elements.adminConvoHistory.appendChild(convoMsg);
        });
        
        elements.adminConvoHistory.scrollTop = elements.adminConvoHistory.scrollHeight;
        updateTakeoverButtonState();
    }

    function updateTakeoverButtonState() {
        if (state.chat.flowState === "AGENT_CONNECTED") {
            elements.takeoverBtn.className = "takeover-btn takeover-active";
            elements.takeoverBtn.innerHTML = `<i class="fas fa-robot"></i> Relinquish to Bot`;
            elements.adminConvoInput.disabled = false;
            elements.adminConvoSendBtn.disabled = false;
            elements.adminConvoInput.placeholder = "Type manual response as Agent...";
        } else {
            elements.takeoverBtn.className = "takeover-btn takeover-inactive";
            elements.takeoverBtn.innerHTML = `<i class="fas fa-user-shield"></i> Take Over Chat`;
            elements.adminConvoInput.disabled = true;
            elements.adminConvoSendBtn.disabled = true;
            elements.adminConvoInput.placeholder = "Click 'Take Over Chat' to type responses...";
        }
    }

    function toggleTakeOverChat() {
        if (state.chat.flowState === "AGENT_CONNECTED") {
            state.chat.flowState = "MAIN_MENU";
            addChatMessage("info", "Agent handed conversation back to Chatbot.");
            elements.whatsappSubtitle.textContent = "online";
            elements.whatsappAvatar.innerHTML = `<i class="fas fa-robot"></i>`;
            
            triggerBotResponse("Agent session ended. Chatbot is now back online. How can I help you? 😊");
        } else {
            state.chat.flowState = "AGENT_CONNECTED";
            addChatMessage("info", "Support Agent joined the chat.");
            elements.whatsappSubtitle.textContent = "support agent connected";
            elements.whatsappAvatar.innerHTML = `<i class="fas fa-headset"></i>`;
            
            const adminGreeting = "👋 Hello, this is Rohan from Tryme Bandra Support team. How can I assist you today?";
            addChatMessage("agent", `[Support Agent] Rohan: ${adminGreeting}`);
            
            const adminStatusDot = document.getElementById("admin-agent-alert");
            if (adminStatusDot) {
                adminStatusDot.classList.add("hide");
            }
            completeScenario("takeover");
        }
        
        renderAdminChatList();
        selectActiveAdminChat();
        renderQuickReplies();
    }

    function handleAgentSendMessage() {
        const text = elements.adminConvoInput.value.trim();
        if (text === "") return;
        
        addChatMessage("agent", `[Support Agent] Rohan: ${text}`);
        elements.adminConvoInput.value = "";
        
        if (state.chat.user.phone) {
            sendRealWhatsAppSMS(state.chat.user.phone, `[Support Agent] Rohan: ${text}`);
        }
        
        selectActiveAdminChat();
        simulateCustomerConversationReply();
    }

    function simulateCustomerConversationReply() {
        const customerReplies = [
            "Thank you Rohan! How long will delivery take for my address?",
            "Awesome! Can I pay via GPay or only COD?",
            "Perfect. Please make sure the bananas are ripe. Thanks a lot!",
            "Great, that works. Have a good day!"
        ];

        const replyIndex = state.simulatedRepliesCount % customerReplies.length;
        state.simulatedRepliesCount++;
        const customerMessage = customerReplies[replyIndex];

        const typingLabel = document.getElementById("admin-sidebar-cust-status");
        if (typingLabel) {
            typingLabel.innerHTML = `<span class="badge-status badge-status-agent animate-pulse" style="background: rgba(33, 150, 243, 0.2); color:#2196f3;">typing...</span>`;
        }

        setTimeout(() => {
            if (typingLabel) {
                typingLabel.innerHTML = `<span class="badge-status badge-status-agent" style="background-color: var(--color-warning); color: #000;">Agent Live</span>`;
            }
            
            addChatMessage("user", customerMessage);
            selectActiveAdminChat();
        }, 2000);
    }

    function endAgentSession() {
        state.chat.flowState = "MAIN_MENU";
        addChatMessage("info", "Support session closed by customer.");
        elements.whatsappSubtitle.textContent = "online";
        elements.whatsappAvatar.innerHTML = `<i class="fas fa-robot"></i>`;
        triggerBotResponse("Support session ended. Chatbot is active again. Let me know if you need to browse products or place orders! 🛒");
        
        renderAdminChatList();
        selectActiveAdminChat();
        renderQuickReplies();
    }

    function syncToAdminConvo(sender, text, isInfo = false, customHtml = "") {
        if (!elements.adminConvoHistory) return;
        
        const convoMsg = document.createElement("div");
        if (isInfo) {
            convoMsg.className = "convo-msg convo-msg-system";
            convoMsg.textContent = text;
        } else {
            const isUser = (sender === "user");
            const isAgent = (sender === "agent");
            
            if (isUser) {
                convoMsg.className = "convo-msg convo-msg-incoming";
            } else if (isAgent) {
                convoMsg.className = "convo-msg convo-msg-agent";
            } else {
                convoMsg.className = "convo-msg convo-msg-outgoing";
            }

            if (customHtml) {
                convoMsg.innerHTML = customHtml;
            } else {
                convoMsg.textContent = text;
            }
        }
        
        elements.adminConvoHistory.appendChild(convoMsg);
        elements.adminConvoHistory.scrollTop = elements.adminConvoHistory.scrollHeight;
        
        const activeMsgText = document.getElementById("admin-sidebar-cust-msg");
        if (activeMsgText) {
            if (isInfo) activeMsgText.textContent = text;
            else if (customHtml) activeMsgText.textContent = "Sent product card";
            else activeMsgText.textContent = text;
        }
    }

    // 2. CATALOG MANAGEMENT (CRUD)
    
    function renderCatalogTable() {
        elements.catalogTableBody.innerHTML = "";
        
        const start = (catalogCurrentPage - 1) * catalogPageSize;
        const end = start + catalogPageSize;
        const pageData = catalogFilteredProducts.slice(start, end);

        pageData.forEach(p => {
            const row = document.createElement("tr");
            
            let stockClass = "instock";
            let stockLabel = "In Stock";
            if (p.stock === 0) {
                stockClass = "outofstock";
                stockLabel = "Out of Stock";
            } else if (p.stock < 50) {
                stockClass = "lowstock";
                stockLabel = "Low Stock";
            }

            row.innerHTML = `
                <td>${p.sku}</td>
                <td>
                    <div class="product-cell-name" title="${p.name}">${p.name}</div>
                </td>
                <td><span class="badge-category">${p.category}</span></td>
                <td>₹${p.price}</td>
                <td>
                    <span class="stock-indicator">
                        <span class="stock-dot ${stockClass}"></span>
                        <span>${p.stock} (${stockLabel})</span>
                    </span>
                </td>
                <td>
                    <div style="display:flex; gap:6px;">
                        <button class="admin-btn catalog-edit-btn" style="padding:4px 8px; font-size:11px;" data-sku="${p.sku}">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="admin-btn catalog-delete-btn" style="padding:4px 8px; font-size:11px; color:var(--color-danger); border-color:rgba(244,67,54,0.2);" data-sku="${p.sku}">
                            <i class="fas fa-trash-alt"></i> Delete
                        </button>
                    </div>
                </td>
            `;
            elements.catalogTableBody.appendChild(row);
        });

        elements.catalogPageNum.textContent = catalogCurrentPage;
        elements.catalogTotalItems.textContent = catalogFilteredProducts.length;
        
        elements.catalogPrevBtn.disabled = (catalogCurrentPage === 1);
        elements.catalogNextBtn.disabled = (end >= catalogFilteredProducts.length);
    }

    function filterCatalog() {
        const query = elements.catalogSearch.value.trim();
        catalogFilteredProducts = window.TrymeCatalog.search(query, 10000); // search all matches
        catalogCurrentPage = 1;
        renderCatalogTable();
    }

    function openEditModal(sku) {
        state.modalMode = "EDIT";
        const product = window.TrymeCatalog.getProductBySku(sku);
        if (!product) return;

        elements.modalProductTitle.textContent = "Edit Catalog Product";
        elements.editSku.value = product.sku;
        elements.editSkuDisplay.value = product.sku;
        elements.editSkuDisplay.disabled = true; // SKU is key
        elements.editSkuDisplay.style.opacity = "0.6";

        elements.editName.value = product.name;
        elements.editName.disabled = true; // Name disabled
        elements.editName.style.opacity = "0.6";

        elements.editPrice.value = product.price;
        elements.editStock.value = product.stock;

        elements.editCategoryGroup.style.display = "none";
        elements.editUnitGroup.style.display = "none";

        elements.editProductModal.classList.add("active");
    }

    function openAddProductModal() {
        state.modalMode = "ADD";
        
        elements.modalProductTitle.textContent = "Add New Catalog Product";
        
        const nextId = window.TrymeCatalog.products.length + 10001;
        const newSku = `TM-${nextId}`;

        elements.editSku.value = newSku;
        elements.editSkuDisplay.value = newSku;
        elements.editSkuDisplay.disabled = false;
        elements.editSkuDisplay.style.opacity = "1";

        elements.editName.value = "";
        elements.editName.disabled = false;
        elements.editName.style.opacity = "1";
        elements.editName.placeholder = "e.g. Fresh Mango Juice";

        elements.editPrice.value = 100;
        elements.editStock.value = 150;

        elements.editCategoryGroup.style.display = "block";
        elements.editUnitGroup.style.display = "block";

        elements.editProductModal.classList.add("active");
    }

    function closeEditModal() {
        elements.editProductModal.classList.remove("active");
    }

    function saveProductChanges() {
        const sku = elements.editSku.value.trim();
        const skuDisplay = elements.editSkuDisplay.value.trim();
        const name = elements.editName.value.trim();
        const price = parseInt(elements.editPrice.value);
        const stock = parseInt(elements.editStock.value);

        if (name === "" || isNaN(price) || isNaN(stock)) {
            alert("Please provide valid product inputs.");
            return;
        }

        if (state.modalMode === "ADD") {
            const category = elements.editCategory.value;
            const unit = elements.editUnit.value.trim() || "1 pack";

            const existing = window.TrymeCatalog.getProductBySku(skuDisplay);
            if (existing) {
                alert("A product with this SKU already exists!");
                return;
            }

            const newProduct = {
                sku: skuDisplay,
                name: `${name} (${unit}) - Tryme Brand`,
                category: category,
                price: price,
                stock: stock,
                unit: unit,
                brand: "Tryme Brand",
                image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=150"
            };

            window.TrymeCatalog.products.unshift(newProduct);
            window.TrymeCatalog.buildIndex(); // Re-index
            
            catalogFilteredProducts = window.TrymeCatalog.products;
            catalogCurrentPage = 1;
            
            renderCatalogTable();
            closeEditModal();
            
            completeScenario("edit");

            playSound('success');
            showToastNotification(`New product added: ${skuDisplay}`);
        } else {
            const product = window.TrymeCatalog.getProductBySku(sku);
            if (product) {
                product.price = price;
                product.stock = stock;
                
                renderCatalogTable();
                closeEditModal();
                
                completeScenario("edit");

                playSound('alert');
                showToastNotification(`Product ${sku} updated.`);
            }
        }
    }

    function deleteCatalogProduct(sku) {
        if (confirm(`Are you sure you want to delete SKU ${sku}?`)) {
            const initialLength = window.TrymeCatalog.products.length;
            window.TrymeCatalog.products = window.TrymeCatalog.products.filter(p => p.sku !== sku);
            
            if (window.TrymeCatalog.products.length < initialLength) {
                window.TrymeCatalog.buildIndex();
                catalogFilteredProducts = window.TrymeCatalog.products;
                
                const maxPages = Math.ceil(catalogFilteredProducts.length / catalogPageSize);
                if (catalogCurrentPage > maxPages) catalogCurrentPage = Math.max(1, maxPages);
                
                renderCatalogTable();
                
                playSound('alert');
                showToastNotification(`Product ${sku} deleted.`);
            }
        }
    }

    function triggerInventorySync() {
        const icon = elements.syncInventoryBtn.querySelector("i");
        icon.classList.add("spin-animation");
        elements.syncInventoryBtn.disabled = true;
        
        playSound('alert');
        showToastNotification("Synchronizing inventory with central ERP...");

        setTimeout(() => {
            window.TrymeCatalog.products.forEach(p => {
                if (p.stock < 10) {
                    p.stock = 50 + Math.floor(Math.random() * 200);
                }
            });

            icon.classList.remove("spin-animation");
            elements.syncInventoryBtn.disabled = false;
            
            renderCatalogTable();
            completeScenario("sync");
            
            playSound('success');
            showToastNotification("Inventory sync complete.");
        }, 2000);
    }

    // 3. ORDER MANAGEMENT
    
    function renderOrdersTable() {
        elements.ordersTableBody.innerHTML = "";

        state.dashboard.ordersList.forEach(order => {
            const row = document.createElement("tr");

            const statuses = ["Pending", "Packing", "Shipped", "Delivered", "Cancelled"];
            let optionsHtml = "";
            statuses.forEach(s => {
                optionsHtml += `<option value="${s}" ${order.status === s ? "selected" : ""}>${s}</option>`;
            });

            row.innerHTML = `
                <td><strong>${order.id}</strong></td>
                <td>${order.customer}</td>
                <td>
                    <div style="max-width:300px; font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${order.items}">
                        ${order.items}
                    </div>
                </td>
                <td><strong>₹${order.total}</strong></td>
                <td>${order.date}</td>
                <td>
                    <select class="chat-checkout-select order-status-select" style="padding:4px 8px; font-weight:600; width:130px;" data-order-id="${order.id}">
                        ${optionsHtml}
                    </select>
                </td>
                <td style="text-align:center;">
                    <button class="admin-btn invoice-btn" style="padding:4px 8px; font-size:11px;" data-order-id="${order.id}">
                        <i class="fas fa-file-invoice"></i> PDF
                    </button>
                </td>
            `;
            elements.ordersTableBody.appendChild(row);
        });
    }

    function updateOrderStatus(orderId, newStatus) {
        const order = state.dashboard.ordersList.find(o => o.id === orderId);
        if (order) {
            order.status = newStatus;
            
            const customerOrder = state.chat.orders.find(o => o.id === orderId);
            if (customerOrder) {
                customerOrder.status = newStatus;
                triggerWhatsAppPushNotification(orderId, newStatus);
            }
            
            completeScenario("status");

            playSound('alert');
            showToastNotification(`Order ${orderId} marked as ${newStatus}`);
            renderOrdersTable();
        }
    }

    function triggerWhatsAppPushNotification(orderId, status) {
        let msg = "";
        if (status === "Packing") {
            msg = `📦 Your order *${orderId}* is currently being packed. We will update you once it is dispatched!`;
        } else if (status === "Shipped") {
            msg = `🚚 Out for Delivery! Your order *${orderId}* has been dispatched. Our delivery executive is on the way.`;
        } else if (status === "Delivered") {
            msg = `✅ Delivered! Your order *${orderId}* has been delivered. Thank you for shopping with Tryme Bandra! 🛒`;
        } else if (status === "Cancelled") {
            msg = `❌ Order Update: Your order *${orderId}* has been cancelled. Please contact support if you did not request this.`;
        } else {
            return;
        }

        const titleNode = elements.whatsappNotification.querySelector(".whatsapp-notification-title");
        const bodyNode = elements.whatsappNotification.querySelector("#notification-body-text");
        
        titleNode.textContent = "Tryme Bandra Order Update";
        bodyNode.textContent = msg.replace(/\*/g, '');
        
        elements.whatsappNotification.style.display = "flex";
        
        addChatMessage("bot", msg);
        
        // Append live tracking map on Shipped status
        if (status === "Shipped") {
            setTimeout(() => {
                const mapHtml = `
                    <div class="chat-card tracking-map-card">
                        <div class="chat-card-header" style="background:var(--brand-primary); font-size:11px; padding:6px 10px; font-weight:700;"><i class="fas fa-route"></i> Live Order ${orderId} Tracking</div>
                        <div class="chat-card-body" style="padding:10px; background:#1b2838; position:relative; overflow:hidden;">
                            <div class="tracking-map-container" style="height:120px; border-radius:6px; background:#16222f; position:relative; overflow:hidden; border:1px solid rgba(255,255,255,0.05);">
                                <svg width="100%" height="100%" style="opacity:0.3; position:absolute; top:0; left:0;">
                                    <line x1="10" y1="60" x2="290" y2="60" stroke="#fff" stroke-dasharray="4" stroke-width="4"/>
                                    <line x1="80" y1="10" x2="80" y2="110" stroke="#fff" stroke-dasharray="4" stroke-width="3"/>
                                    <line x1="220" y1="10" x2="220" y2="110" stroke="#fff" stroke-dasharray="4" stroke-width="3"/>
                                </svg>
                                <div style="position:absolute; top:45px; left:12px; font-size:8px; color:rgba(255,255,255,0.4); font-weight:600;">HILL ROAD</div>
                                <div style="position:absolute; top:12px; left:88px; font-size:8px; color:rgba(255,255,255,0.4); font-weight:600;">TURNER RD</div>
                                <div style="position:absolute; top:12px; left:228px; font-size:8px; color:rgba(255,255,255,0.4); font-weight:600;">CARTER RD</div>
                                
                                <div style="position:absolute; top:54px; left:15px; background:var(--brand-primary); border-radius:50%; width:12px; height:12px; display:flex; align-items:center; justify-content:center; box-shadow:0 0 8px var(--brand-primary);"><i class="fas fa-store" style="font-size:6px; color:#fff;"></i></div>
                                <div style="position:absolute; top:54px; left:250px; background:var(--color-warning); border-radius:50%; width:12px; height:12px; display:flex; align-items:center; justify-content:center; box-shadow:0 0 8px var(--color-warning);"><i class="fas fa-home" style="font-size:6px; color:#000;"></i></div>
                                
                                <div class="delivery-bike-marker" style="position:absolute; top:48px; left:15px; color:var(--brand-primary-light); animation: driveBike 10s linear infinite; filter:drop-shadow(0 0 4px var(--brand-primary-light));">
                                    <i class="fas fa-motorcycle" style="font-size:14px;"></i>
                                </div>
                            </div>
                            <div style="font-size:11.5px; margin-top:8px; display:flex; justify-content:space-between; align-items:center; color:var(--text-primary);">
                                <span>Status: <strong style="color:var(--brand-primary-light);">Out for Delivery</strong></span>
                                <span style="font-size:10px; background:rgba(255,255,255,0.06); padding:2px 6px; border-radius:10px;"><i class="far fa-clock"></i> ~10 mins</span>
                            </div>
                        </div>
                    </div>
                `;
                addChatMessage("bot", "", false, mapHtml);
            }, 800);
        }
        
        if (state.chat.user.phone) {
            sendRealWhatsAppSMS(state.chat.user.phone, msg.replace(/\*/g, ''));
        }

        // Audit Trail Log Notification
        logNotification(`Order Update (${status})`, state.chat.user.phone ? `+91 ${state.chat.user.phone}` : "Customer", msg.replace(/\*/g, ''));
    }

    // 4. CRM LEADS LIST & DRILL PROFILE POPUP
    
    function renderLeadsTable() {
        elements.leadsTableBody.innerHTML = "";
        
        state.dashboard.leadsList.forEach(lead => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td><strong>${lead.name}</strong></td>
                <td>+91 ${lead.phone}</td>
                <td>${lead.email}</td>
                <td>${lead.date}</td>
                <td><span class="lead-status-badge"><i class="fas fa-check"></i> Qualified</span></td>
            `;
            
            row.addEventListener("click", () => {
                openCrmProfileModal(lead);
            });

            elements.leadsTableBody.appendChild(row);
        });
    }

    function openCrmProfileModal(lead) {
        const orders = state.dashboard.ordersList.filter(o => o.customer === lead.name);
        
        let ordersHtml = "";
        if (orders.length === 0) {
            ordersHtml = `<div style="color:var(--text-muted); font-size:12px; margin-top:4px;">No orders recorded in this session.</div>`;
        } else {
            orders.forEach(o => {
                ordersHtml += `
                    <div style="background:rgba(255,255,255,0.03); padding:8px 12px; border-radius:6px; border:1px solid var(--glass-border); margin-top:8px;">
                        <div style="display:flex; justify-content:space-between; font-weight:700;">
                            <span>Order ${o.id}</span>
                            <span style="color:var(--brand-primary-light);">${o.status}</span>
                        </div>
                        <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">${o.items}</div>
                        <div style="font-weight:600; margin-top:4px; text-align:right;">Total: ₹${o.total}</div>
                    </div>
                `;
            });
        }

        elements.crmProfileModalBody.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:16px;">
                <div style="display:flex; align-items:center; gap:16px; border-bottom:1px solid var(--glass-border); padding-bottom:14px;">
                    <div style="width:60px; height:60px; border-radius:50%; background:var(--brand-primary); display:flex; align-items:center; justify-content:center; font-size:24px; font-weight:700; color:#fff;">
                        ${lead.name.charAt(0)}
                    </div>
                    <div>
                        <h2 style="margin:0; font-family:'Outfit', sans-serif; font-size:20px; color:#fff;">${lead.name}</h2>
                        <span style="font-size:12px; color:var(--text-muted);">Lead Registered: ${lead.date}</span>
                    </div>
                </div>
                <div>
                    <h4 style="margin:0 0 6px 0; color:var(--text-muted); text-transform:uppercase; font-size:11px; letter-spacing:0.5px;">Contact Info</h4>
                    <div style="display:grid; grid-template-columns:100px 1fr; gap:6px;">
                        <span><strong>Phone:</strong></span> <span>+91 ${lead.phone}</span>
                        <span><strong>Email:</strong></span> <span>${lead.email}</span>
                        <span><strong>Region:</strong></span> <span>Bandra West, Mumbai</span>
                    </div>
                </div>
                <div style="border-top:1px solid var(--glass-border); padding-top:14px;">
                    <h4 style="margin:0 0 8px 0; color:var(--text-muted); text-transform:uppercase; font-size:11px; letter-spacing:0.5px;">Order History</h4>
                    ${ordersHtml}
                </div>
                <div style="margin-top:10px;">
                    <button class="admin-btn admin-btn-primary crm-message-btn" style="width:100%; justify-content:center;" data-name="${lead.name}" data-phone="${lead.phone}">
                        <i class="fas fa-comment-dots"></i> Open Chat Session & Message
                    </button>
                </div>
            </div>
        `;

        playSound('alert');
        elements.crmProfileModal.classList.add("active");
    }

    function routeToChatSession(custName, custPhone) {
        elements.crmProfileModal.classList.remove("active");
        
        elements.navItems.forEach(item => {
            const targetTab = item.getAttribute("data-tab");
            if (targetTab === "tab-chat") {
                elements.navItems.forEach(nav => nav.classList.remove("active"));
                elements.tabPanes.forEach(pane => pane.classList.remove("active"));
                
                item.classList.add("active");
                document.getElementById(targetTab).classList.add("active");
            }
        });

        state.chat.user.name = custName;
        state.chat.user.phone = custPhone;
        
        renderAdminChatList();
        selectActiveAdminChat();
        
        showToastNotification(`Direct messaging opened for ${custName}`);
    }

    function printInvoice(orderId) {
        const order = state.dashboard.ordersList.find(o => o.id === orderId);
        if (!order) return;
        
        const invoiceWindow = window.open("", "_blank", "width=800,height=600");
        const itemsList = order.items.split(', ').map(item => {
            const match = item.match(/(.+)\sx\s(\d+)/);
            if (match) {
                return { name: match[1], qty: parseInt(match[2]) };
            }
            return { name: item, qty: 1 };
        });
        
        let itemsHtml = "";
        itemsList.forEach((item, idx) => {
            itemsHtml += `
                <tr>
                    <td>${idx + 1}</td>
                    <td>${item.name}</td>
                    <td style="text-align: center;">${item.qty}</td>
                </tr>
            `;
        });
        
        const invoiceHtml = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Invoice - ${order.id}</title>
                <style>
                    body { font-family: 'Segoe UI', Arial, sans-serif; color: #333; margin: 40px; line-height: 1.5; }
                    .invoice-header { display: flex; justify-content: space-between; border-bottom: 2px solid #2e7d32; padding-bottom: 20px; margin-bottom: 30px; }
                    .logo { font-size: 24px; font-weight: bold; color: #2e7d32; }
                    .invoice-details { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                    th { background-color: #f7f9fa; color: #2e7d32; }
                    .totals { text-align: right; font-size: 16px; font-weight: bold; }
                    .footer { border-top: 1px solid #eee; margin-top: 50px; padding-top: 20px; text-align: center; font-size: 12px; color: #777; }
                </style>
            </head>
            <body>
                <div class="invoice-header">
                    <div>
                        <div class="logo">TRYME BANDRA GROCERY</div>
                        <div style="font-size:12px; color:#555;">Hill Road, Bandra West, Mumbai</div>
                    </div>
                    <div style="text-align:right;">
                        <h2 style="margin:0; color:#2e7d32;">INVOICE</h2>
                        <div>Order ID: <strong>${order.id}</strong></div>
                        <div>Date: ${order.date === 'Just Now' ? 'Today' : order.date}</div>
                    </div>
                </div>
                
                <div class="invoice-details">
                    <div>
                        <strong>Billed To:</strong><br>
                        ${order.customer}<br>
                        Phone: ${state.chat.user.phone ? '+91 ' + state.chat.user.phone : 'N/A'}<br>
                        Email: ${state.chat.user.email || 'N/A'}
                    </div>
                    <div style="text-align:right;">
                        <strong>Delivery Address:</strong><br>
                        Bandra West, Mumbai<br>
                        Status: <strong>${order.status}</strong>
                    </div>
                </div>
                
                <table>
                    <thead>
                        <tr>
                            <th style="width: 50px;">#</th>
                            <th>Item Description</th>
                            <th style="text-align: center; width: 80px;">Qty</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHtml}
                    </tbody>
                </table>
                
                <div class="totals">
                    Grand Total: ₹${order.total}
                </div>
                
                <div class="footer">
                    Thank you for shopping with Tryme Bandra! 🛒<br>
                    For any support queries, contact us via WhatsApp or speak to our live agent.
                </div>
                
                <script>
                    window.onload = function() { window.print(); }
                </script>
            </body>
            </html>
        `;
        
        invoiceWindow.document.open();
        invoiceWindow.document.write(invoiceHtml);
        invoiceWindow.document.close();
    }

    // 5. AUTOMATION SETTINGS
    
    function setupSettings() {
        elements.settingsWelcomeMsg.value = state.dashboard.botSettings.welcomeMsg;
        renderFaqSettingsList();

        elements.settingsSaveBtn.addEventListener("click", () => {
            state.dashboard.botSettings.welcomeMsg = elements.settingsWelcomeMsg.value;
            playSound('alert');
            showToastNotification("Chatbot welcome greeting updated.");
        });

        // WhatsApp Gateway UI setup
        const providerSelect = document.getElementById("settings-gateway-provider");
        const callmebotPanel = document.getElementById("gateway-callmebot-panel");
        const twilioPanel = document.getElementById("gateway-twilio-panel");
        
        const testPhoneInput = document.getElementById("settings-gateway-test-phone");
        const callmebotApikeyInput = document.getElementById("settings-callmebot-apikey");
        const twilioSidInput = document.getElementById("settings-twilio-sid");
        const twilioTokenInput = document.getElementById("settings-twilio-token");
        const twilioSenderInput = document.getElementById("settings-twilio-sender");
        
        const saveGatewayBtn = document.getElementById("gateway-save-btn");
        const testGatewayBtn = document.getElementById("gateway-test-btn");
        
        if (providerSelect) providerSelect.value = state.dashboard.gateway.provider;
        if (testPhoneInput) testPhoneInput.value = state.dashboard.gateway.testPhone;
        if (callmebotApikeyInput) callmebotApikeyInput.value = state.dashboard.gateway.callmebotApikey;
        if (twilioSidInput) twilioSidInput.value = state.dashboard.gateway.twilioSid;
        if (twilioTokenInput) twilioTokenInput.value = state.dashboard.gateway.twilioToken;
        if (twilioSenderInput) twilioSenderInput.value = state.dashboard.gateway.twilioSender;
        
        function toggleGatewayPanels() {
            if (!providerSelect || !callmebotPanel || !twilioPanel) return;
            const provider = providerSelect.value;
            if (provider === "callmebot") {
                callmebotPanel.style.display = "block";
                twilioPanel.style.display = "none";
            } else if (provider === "twilio") {
                callmebotPanel.style.display = "none";
                twilioPanel.style.display = "block";
            } else {
                callmebotPanel.style.display = "none";
                callmebotPanel.style.display = "none"; // Hide both
                twilioPanel.style.display = "none";
            }
        }
        
        if (providerSelect) {
            providerSelect.addEventListener("change", toggleGatewayPanels);
            toggleGatewayPanels();
        }
        
        if (saveGatewayBtn) {
            saveGatewayBtn.addEventListener("click", () => {
                state.dashboard.gateway.provider = providerSelect.value;
                state.dashboard.gateway.testPhone = testPhoneInput.value.trim();
                state.dashboard.gateway.callmebotApikey = callmebotApikeyInput.value.trim();
                state.dashboard.gateway.twilioSid = twilioSidInput.value.trim();
                state.dashboard.gateway.twilioToken = twilioTokenInput.value.trim();
                state.dashboard.gateway.twilioSender = twilioSenderInput.value.trim();
                
                localStorage.setItem("gateway_provider", state.dashboard.gateway.provider);
                localStorage.setItem("gateway_test_phone", state.dashboard.gateway.testPhone);
                localStorage.setItem("gateway_callmebot_apikey", state.dashboard.gateway.callmebotApikey);
                localStorage.setItem("gateway_twilio_sid", state.dashboard.gateway.twilioSid);
                localStorage.setItem("gateway_twilio_token", state.dashboard.gateway.twilioToken);
                localStorage.setItem("gateway_twilio_sender", state.dashboard.gateway.twilioSender);
                
                playSound('success');
                showToastNotification("WhatsApp SMS Gateway settings saved.");
            });
        }
        
        if (testGatewayBtn) {
            testGatewayBtn.addEventListener("click", () => {
                const phone = testPhoneInput.value.trim() || state.chat.user.phone;
                if (!phone) {
                    alert("Please specify a test phone number first.");
                    return;
                }
                const msgText = "Hello from Tryme Bandra Grocery! 🛒 Your WhatsApp API SMS gateway integration is active and verified.";
                sendRealWhatsAppSMS(phone, msgText);
            });
        }
    }

    function sendRealWhatsAppSMS(phone, text) {
        let cleanedPhone = phone.replace(/[+\s\(\)-]/g, '');
        if (cleanedPhone === "") return;
        
        const provider = state.dashboard.gateway.provider;
        
        if (provider === "wa-chat") {
            const encodedText = encodeURIComponent(text);
            const waUrl = `https://wa.me/${cleanedPhone}?text=${encodedText}`;
            window.open(waUrl, '_blank');
            showToastNotification("Opening WhatsApp Web chat...");
            logNotification("WhatsApp Redirect", `+${cleanedPhone}`, text, "Dispatched");
        } else if (provider === "callmebot") {
            const apikey = state.dashboard.gateway.callmebotApikey;
            if (!apikey) {
                alert("Please configure your CallMeBot API Key in settings.");
                return;
            }
            const encodedText = encodeURIComponent(text);
            const url = `https://api.callmebot.com/whatsapp.php?phone=${cleanedPhone}&text=${encodedText}&apikey=${apikey}`;
            
            fetch(url, { mode: 'no-cors' })
                .then(() => {
                    showToastNotification(`WhatsApp alert sent via CallMeBot gateway to +${cleanedPhone}`);
                    logNotification("WhatsApp CallMeBot", `+${cleanedPhone}`, text, "Sent");
                })
                .catch(err => {
                    console.error("CallMeBot error:", err);
                    showToastNotification("CallMeBot HTTP request initiated.");
                    logNotification("WhatsApp CallMeBot", `+${cleanedPhone}`, text, "Dispatched");
                });
        } else if (provider === "twilio") {
            const sid = state.dashboard.gateway.twilioSid;
            const token = state.dashboard.gateway.twilioToken;
            const sender = state.dashboard.gateway.twilioSender;
            
            if (!sid || !token || !sender) {
                alert("Please configure Twilio credentials in settings.");
                return;
            }
            
            const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
            const authHeader = 'Basic ' + btoa(sid + ':' + token);
            const formattedSender = sender.startsWith('whatsapp:') ? sender : `whatsapp:${sender}`;
            const formattedReceiver = `whatsapp:+${cleanedPhone}`;
            
            fetch(url, {
                method: 'POST',
                headers: {
                    'Authorization': authHeader,
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: new URLSearchParams({
                    'From': formattedSender,
                    'To': formattedReceiver,
                    'Body': text
                })
            })
            .then(res => {
                if (res.ok) {
                    showToastNotification(`WhatsApp alert sent via Twilio to +${cleanedPhone}`);
                    logNotification("WhatsApp Twilio", `+${cleanedPhone}`, text, "Sent");
                } else {
                    res.json().then(data => {
                        alert(`Twilio error: ${data.message}`);
                        logNotification("WhatsApp Twilio", `+${cleanedPhone}`, text, "Failed");
                    });
                }
            })
            .catch(err => {
                console.error("Twilio request failed:", err);
                alert("Twilio API request failed.");
            });
        } else {
            console.log(`[WhatsApp Simulation Mode] Target: +${cleanedPhone} | Message: ${text}`);
        }
    }

    function renderFaqSettingsList() {
        elements.settingsFaqsContainer.innerHTML = "";
        state.dashboard.botSettings.faqs.forEach((faq, idx) => {
            const row = document.createElement("div");
            row.className = "faq-config-row";
            row.innerHTML = `
                <div class="faq-config-q">Q: ${faq.q}</div>
                <div class="form-group" style="margin: 8px 0 0 0;">
                    <textarea class="form-input faq-answer-textarea" style="height:60px; font-size:12px; resize:none;" data-index="${idx}">${faq.a}</textarea>
                </div>
            `;
            elements.settingsFaqsContainer.appendChild(row);
        });
    }

    function updateFaqAnswer(idx, newAnswer) {
        if (state.dashboard.botSettings.faqs[idx]) {
            state.dashboard.botSettings.faqs[idx].a = newAnswer;
            playSound('alert');
            showToastNotification(`FAQ #${idx + 1} answer updated.`);
        }
    }

    // ==========================================
    // CHARTJS CONFIGURATION
    // ==========================================
    
    function initCharts() {
        // Line Chart: Sales Trend
        const ctxSales = document.getElementById("chart-sales").getContext("2d");
        state.charts.sales = new Chart(ctxSales, {
            type: 'line',
            data: {
                labels: ['Jun 12', 'Jun 13', 'Jun 14', 'Jun 15', 'Jun 16', 'Jun 17', 'Today'],
                datasets: [{
                    label: 'Sales (₹)',
                    data: [12400, 14200, 11800, 15600, 18900, 20400, state.chat.orders.reduce((a, b) => a + b.total, 0)],
                    borderColor: '#2e7d32',
                    backgroundColor: 'rgba(46, 125, 50, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        grid: { color: 'rgba(255,255,255,0.05)' },
                        ticks: { color: '#8c8c8c' }
                    },
                    x: {
                        grid: { color: 'transparent' },
                        ticks: { color: '#8c8c8c' }
                    }
                }
            }
        });

        // Doughnut Chart: Bot vs Agent Handoffs
        const ctxResolution = document.getElementById("chart-resolutions").getContext("2d");
        state.charts.resolution = new Chart(ctxResolution, {
            type: 'doughnut',
            data: {
                labels: ['Handled by Bot', 'Escalated to Agent'],
                datasets: [{
                    data: [92.4, 7.6],
                    backgroundColor: ['#2e7d32', '#ff9800'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#8c8c8c', boxWidth: 12, font: { size: 11 } }
                    }
                },
                cutout: '70%'
            }
        });

        // Populate initial notification logs table
        renderNotificationLogsTable();
    }

    function updateChartsRealTime(newOrderTotal) {
        if (!state.charts.sales) return;
        
        const dataset = state.charts.sales.data.datasets[0];
        const lastIdx = dataset.data.length - 1;
        dataset.data[lastIdx] += newOrderTotal;
        
        state.charts.sales.update();
    }

    // ==========================================
    // LISTENERS & EVENT REGISTRATION
    // ==========================================
    
    function setupEventListeners() {
        // Tab switching
        elements.navItems.forEach(item => {
            item.addEventListener("click", (e) => {
                e.preventDefault();
                const targetTab = item.getAttribute("data-tab");
                elements.navItems.forEach(nav => nav.classList.remove("active"));
                elements.tabPanes.forEach(pane => pane.classList.remove("active"));
                
                item.classList.add("active");
                const targetPane = document.getElementById(targetTab);
                if (targetPane) {
                    targetPane.classList.add("active");
                }
            });
        });

        // Customer Chat Input Send
        elements.chatSendBtn.addEventListener("click", () => {
            const val = elements.chatInput.value;
            handleCustomerMessage(val);
        });

        elements.chatInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") {
                const val = elements.chatInput.value;
                handleCustomerMessage(val);
            }
        });

        // Bi-directional Typing Indicator (Customer is Typing...)
        let typingTimer;
        elements.chatInput.addEventListener("input", () => {
            if (state.chat.flowState === "AGENT_CONNECTED") {
                const typingLabel = document.getElementById("admin-sidebar-cust-status");
                if (typingLabel) {
                    typingLabel.innerHTML = `<span class="badge-status badge-status-agent animate-pulse" style="background: rgba(33, 150, 243, 0.2); color:#2196f3;">typing...</span>`;
                }

                clearTimeout(typingTimer);
                typingTimer = setTimeout(() => {
                    if (typingLabel) {
                        typingLabel.innerHTML = `<span class="badge-status badge-status-agent" style="background-color: var(--color-warning); color: #000;">Agent Live</span>`;
                    }
                }, 1500);
            }
        });

        // Bi-directional Typing Indicator (Agent is Typing...)
        let agentTypingTimer;
        elements.adminConvoInput.addEventListener("input", () => {
            if (state.chat.flowState === "AGENT_CONNECTED") {
                elements.whatsappSubtitle.textContent = "typing...";

                clearTimeout(agentTypingTimer);
                agentTypingTimer = setTimeout(() => {
                    elements.whatsappSubtitle.textContent = "support agent connected";
                }, 1500);
            }
        });

        // Agent Send
        elements.adminConvoSendBtn.addEventListener("click", handleAgentSendMessage);
        elements.adminConvoInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") {
                handleAgentSendMessage();
            }
        });

        // Takeover Button toggle
        elements.takeoverBtn.addEventListener("click", toggleTakeOverChat);

        // Notification Close
        const notifClose = elements.whatsappNotification.querySelector(".whatsapp-notification-close");
        notifClose.addEventListener("click", () => {
            elements.whatsappNotification.style.display = "none";
        });

        // Catalog search listener
        elements.catalogSearch.addEventListener("input", filterCatalog);

        // Catalog Pagination
        elements.catalogPrevBtn.addEventListener("click", () => {
            if (catalogCurrentPage > 1) {
                catalogCurrentPage--;
                renderCatalogTable();
            }
        });
        elements.catalogNextBtn.addEventListener("click", () => {
            const totalPages = Math.ceil(catalogFilteredProducts.length / catalogPageSize);
            if (catalogCurrentPage < totalPages) {
                catalogCurrentPage++;
                renderCatalogTable();
            }
        });

        // Inventory sync
        elements.syncInventoryBtn.addEventListener("click", triggerInventorySync);

        // Modals listeners
        elements.modalClose.addEventListener("click", closeEditModal);
        elements.modalCancel.addEventListener("click", closeEditModal);
        elements.modalSave.addEventListener("click", saveProductChanges);
        
        window.addEventListener("click", (e) => {
            if (e.target === elements.editProductModal) {
                closeEditModal();
            }
        });

        // Dynamic Cart drawer toggle & buttons
        const phoneCartBtn = document.getElementById("phone-cart-btn");
        if (phoneCartBtn) {
            phoneCartBtn.addEventListener("click", toggleCartDrawer);
        }

        const cartDrawerClose = document.getElementById("cart-drawer-close");
        if (cartDrawerClose) {
            cartDrawerClose.addEventListener("click", toggleCartDrawer);
        }

        const cartDrawerCheckoutBtn = document.getElementById("cart-drawer-checkout-btn");
        if (cartDrawerCheckoutBtn) {
            cartDrawerCheckoutBtn.addEventListener("click", checkoutFromCartDrawer);
        }

        // Cart Drawer delegation
        const cartDrawer = document.getElementById("whatsapp-cart-drawer");
        if (cartDrawer) {
            cartDrawer.addEventListener("click", (e) => {
                const qtyBtn = e.target.closest(".cart-qty-btn");
                if (qtyBtn) {
                    const sku = qtyBtn.getAttribute("data-sku");
                    const delta = parseInt(qtyBtn.getAttribute("data-delta"));
                    changeCartQty(sku, delta);
                    return;
                }
                
                const deleteBtn = e.target.closest(".cart-item-delete");
                if (deleteBtn) {
                    const sku = deleteBtn.getAttribute("data-sku");
                    deleteCartItem(sku);
                    return;
                }
            });
        }

        // Chat window event delegations
        elements.chatWindow.addEventListener("click", (e) => {
            // Add product from chat card
            const btn = e.target.closest(".chat-card-action-btn");
            if (btn) {
                e.preventDefault();
                const sku = btn.getAttribute("data-sku");
                if (sku) addItemToCart(sku);
                return;
            }

            // Promo code Apply button
            const promoApplyBtn = e.target.closest("#promo-apply-btn");
            if (promoApplyBtn) {
                e.preventDefault();
                const promoInput = document.getElementById("checkout-promo");
                const promoMsg = document.getElementById("promo-status-msg");
                const submitBtn = document.getElementById("checkout-submit-btn");
                if (promoInput && promoMsg) {
                    const code = promoInput.value.trim().toUpperCase();
                    const subtotal = state.chat.cart.reduce((a, b) => a + (b.product.price * b.qty), 0);
                    
                    if (code === "TRYME10") {
                        state.chat.activeDiscount = 10;
                        state.chat.activePromoCode = "TRYME10";
                        const discount = Math.round(subtotal * 0.1);
                        const finalTotal = subtotal - discount + (subtotal - discount >= 500 ? 0 : 40);
                        
                        promoMsg.style.display = "block";
                        promoMsg.style.color = "var(--color-success)";
                        promoMsg.textContent = `Promo code TRYME10 applied! 10% discount (-₹${discount}) added.`;
                        
                        if (submitBtn) {
                            const payMode = document.getElementById("checkout-payment-mode");
                            const modeText = payMode ? payMode.value : "COD";
                            if (modeText === "COD") submitBtn.innerHTML = `Confirm Order (₹${finalTotal} COD)`;
                            else if (modeText === "UPI") submitBtn.innerHTML = `<i class='fas fa-qrcode'></i> Pay ₹${finalTotal} via UPI`;
                            else if (modeText === "CARD") submitBtn.innerHTML = `<i class='fas fa-credit-card'></i> Pay ₹${finalTotal} & Confirm`;
                        }
                        playSound('success');
                    } else if (code === "TRYME20") {
                        state.chat.activeDiscount = 20;
                        state.chat.activePromoCode = "TRYME20";
                        const discount = Math.round(subtotal * 0.2);
                        const finalTotal = subtotal - discount + (subtotal - discount >= 500 ? 0 : 40);
                        
                        promoMsg.style.display = "block";
                        promoMsg.style.color = "var(--color-success)";
                        promoMsg.textContent = `Promo code TRYME20 applied! 20% discount (-₹${discount}) added.`;
                        
                        if (submitBtn) {
                            const payMode = document.getElementById("checkout-payment-mode");
                            const modeText = payMode ? payMode.value : "COD";
                            if (modeText === "COD") submitBtn.innerHTML = `Confirm Order (₹${finalTotal} COD)`;
                            else if (modeText === "UPI") submitBtn.innerHTML = `<i class='fas fa-qrcode'></i> Pay ₹${finalTotal} via UPI`;
                            else if (modeText === "CARD") submitBtn.innerHTML = `<i class='fas fa-credit-card'></i> Pay ₹${finalTotal} & Confirm`;
                        }
                        playSound('success');
                    } else {
                        promoMsg.style.display = "block";
                        promoMsg.style.color = "var(--color-danger)";
                        promoMsg.textContent = "Invalid promo code! Try TRYME10 or TRYME20.";
                        playSound('alert');
                    }
                }
                return;
            }

            // Checkout submit button inside chat window
            const submitBtn = e.target.closest("#checkout-submit-btn");
            if (submitBtn) {
                e.preventDefault();
                const payMode = document.getElementById("checkout-payment-mode");
                const val = payMode ? payMode.value : "COD";
                if (val === "COD") {
                    placeOrder();
                } else if (val === "UPI") {
                    processSimulatedUPIPayment();
                } else if (val === "CARD") {
                    processSimulatedCardPayment();
                }
            }
        });

        // Payment mode selection change delegation in chat window
        elements.chatWindow.addEventListener("change", (e) => {
            if (e.target && e.target.id === "checkout-payment-mode") {
                toggleCheckoutPaymentDetails(e.target.value);
            }
        });

        // Catalog management event delegations
        elements.catalogTableBody.addEventListener("click", (e) => {
            const editBtn = e.target.closest(".catalog-edit-btn");
            if (editBtn) {
                const sku = editBtn.getAttribute("data-sku");
                openEditModal(sku);
                return;
            }
            
            const deleteBtn = e.target.closest(".catalog-delete-btn");
            if (deleteBtn) {
                const sku = deleteBtn.getAttribute("data-sku");
                deleteCatalogProduct(sku);
                return;
            }
        });

        // Add Product Button
        const addProductBtn = document.getElementById("add-product-btn");
        if (addProductBtn) {
            addProductBtn.addEventListener("click", openAddProductModal);
        }

        // Order Status changes delegation
        elements.ordersTableBody.addEventListener("change", (e) => {
            const select = e.target.closest(".order-status-select");
            if (select) {
                const orderId = select.getAttribute("data-order-id");
                updateOrderStatus(orderId, select.value);
            }
        });

        // Order Table click delegation for Invoice printing
        elements.ordersTableBody.addEventListener("click", (e) => {
            const invoiceBtn = e.target.closest(".invoice-btn");
            if (invoiceBtn) {
                const orderId = invoiceBtn.getAttribute("data-order-id");
                printInvoice(orderId);
            }
        });

        // CRM Leads Profile Modal Close
        const crmCloseSpan = document.getElementById("crm-profile-close-span");
        if (crmCloseSpan) {
            crmCloseSpan.addEventListener("click", () => {
                elements.crmProfileModal.classList.remove("active");
            });
        }

        const crmCloseBtn = document.getElementById("crm-profile-close-btn");
        if (crmCloseBtn) {
            crmCloseBtn.addEventListener("click", () => {
                elements.crmProfileModal.classList.remove("active");
            });
        }

        window.addEventListener("click", (e) => {
            if (e.target === elements.crmProfileModal) {
                elements.crmProfileModal.classList.remove("active");
            }
        });

        // CRM Profile Dynamic open chat button delegation
        elements.crmProfileModalBody.addEventListener("click", (e) => {
            const messageBtn = e.target.closest(".crm-message-btn");
            if (messageBtn) {
                const name = messageBtn.getAttribute("data-name");
                const phone = messageBtn.getAttribute("data-phone");
                routeToChatSession(name, phone);
            }
        });

        // FAQ settings change delegation
        elements.settingsFaqsContainer.addEventListener("change", (e) => {
            const textarea = e.target.closest(".faq-answer-textarea");
            if (textarea) {
                const idx = parseInt(textarea.getAttribute("data-index"));
                updateFaqAnswer(idx, textarea.value);
            }
        });
    }

    function init() {
        catalogFilteredProducts = window.TrymeCatalog.products || [];
        renderCatalogTable();
        renderOrdersTable();
        renderLeadsTable();
        renderAdminChatList();
        updateDashboardCounters();
        setupSettings();
        initCharts();
        setupEventListeners();
        triggerBotGreeting();
    }

    // Global exports for inline HTML actions
    window.TrymeApp = {
        init: init,
        addItemToCart: addItemToCart,
        placeOrder: placeOrder,
        openEditModal: openEditModal,
        openAddProductModal: openAddProductModal,
        deleteCatalogProduct: deleteCatalogProduct,
        updateOrderStatus: updateOrderStatus,
        updateFaqAnswer: updateFaqAnswer,
        
        // Cart Drawer
        toggleCartDrawer: toggleCartDrawer,
        changeCartQty: changeCartQty,
        deleteCartItem: deleteCartItem,
        checkoutFromCartDrawer: checkoutFromCartDrawer,
        
        // Payments toggling
        toggleCheckoutPaymentDetails: toggleCheckoutPaymentDetails,
        processSimulatedUPIPayment: processSimulatedUPIPayment,
        processSimulatedCardPayment: processSimulatedCardPayment,

        // CRM Profiles
        openCrmProfileModal: openCrmProfileModal,
        routeToChatSession: routeToChatSession
    };

    // Auto-init on page load
    document.addEventListener("DOMContentLoaded", () => {
        window.TrymeApp.init();
    });

})();

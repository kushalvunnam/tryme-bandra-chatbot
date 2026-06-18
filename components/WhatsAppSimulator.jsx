"use client";

import React, { useState, useEffect, useRef } from "react";
import { playSound } from "../lib/helpers";
import { TrymeCatalog } from "../lib/catalog";
import GPSRouteMap from "./GPSRouteMap";

export default function WhatsAppSimulator({
    chatMessages,
    addChatMessage,
    flowState,
    setFlowState,
    user,
    setUser,
    cart,
    setCart,
    placeOrder,
    activeDiscount,
    setActiveDiscount,
    activePromoCode,
    setActivePromoCode,
    isAgentTakeover,
    endAgentSession,
    registerLeadInCRM,
    completeScenario,
    sendRealWhatsAppSMS,
    logNotification,
    faqs
}) {
    const [inputValue, setInputValue] = useState("");
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [checkoutPaymentMode, setCheckoutPaymentMode] = useState("COD");
    const [cardNumber, setCardNumber] = useState("4321 8765 9012 4432");
    const [cardExpiry, setCardExpiry] = useState("09/30");
    const [cardCvv, setCardCvv] = useState("123");
    const [checkoutAddress, setCheckoutAddress] = useState("Hill Road, Bandra West");
    const [checkoutSlot, setCheckoutSlot] = useState("Morning (7:00 AM - 10:00 AM)");
    
    const [promoInput, setPromoInput] = useState("");
    const [promoMsg, setPromoMsg] = useState({ text: "", color: "" });
    const [isPaymentProcessing, setIsPaymentProcessing] = useState(false);
    const [paymentBtnText, setPaymentBtnText] = useState("");

    const chatWindowRef = useRef(null);

    // Auto-scroll to bottom of chat
    useEffect(() => {
        if (chatWindowRef.current) {
            chatWindowRef.current.scrollTop = chatWindowRef.current.scrollHeight;
        }
    }, [chatMessages]);

    // Handle user sending message
    const handleSend = (e) => {
        if (e) e.preventDefault();
        const text = inputValue.trim();
        if (!text) return;

        setInputValue("");
        addChatMessage("user", text);

        // Forward to Live Agent if Takeover is active
        if (isAgentTakeover || flowState === "AGENT_CONNECTED") {
            // Forward user input to admin live chat via parent callbacks
            return;
        }

        const inputClean = text.toLowerCase().trim();

        // 1. LEAD CAPTURE SEQUENCE
        if (flowState === "CAPTURE_NAME") {
            const updatedUser = { ...user, name: text };
            setUser(updatedUser);
            setFlowState("CAPTURE_PHONE");
            triggerBotResponse(`Thanks ${text}! Can you please provide your 10-digit Phone Number so we can update your order status?`);
            return;
        }

        if (flowState === "CAPTURE_PHONE") {
            const cleanPhone = text.replace(/\D/g, "");
            if (cleanPhone.length < 10) {
                triggerBotResponse("That doesn't look like a valid phone number. Please enter a 10-digit number.");
                return;
            }
            const updatedUser = { ...user, phone: cleanPhone };
            setUser(updatedUser);
            setFlowState("CAPTURE_EMAIL");
            triggerBotResponse(`Got it! Lastly, what is your Email address? (Or type 'skip' to proceed)`);
            return;
        }

        if (flowState === "CAPTURE_EMAIL") {
            if (inputClean !== "skip" && !inputClean.includes("@")) {
                triggerBotResponse("Please enter a valid email address, or type 'skip' to continue.");
                return;
            }
            const email = inputClean === "skip" ? "Not provided" : text;
            const updatedUser = { ...user, email };
            setUser(updatedUser);
            
            // CRM lead registration & greeting
            setTimeout(() => {
                registerLeadInCRM(updatedUser);
                completeScenario("register");
                
                if (updatedUser.phone) {
                    sendRealWhatsAppSMS(updatedUser.phone, `Hello ${updatedUser.name}! Welcome to Tryme Bandra Grocery Service. 🛒\n\nYour registration is complete. You can now search products, add items to your cart, and place orders directly in this chat.`);
                }
            }, 500);

            setFlowState("MAIN_MENU");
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

        // 2. SUPPORT/AGENT HANDOFF ESCALATION
        if (inputClean === "6" || inputClean.includes("agent") || inputClean.includes("human") || inputClean.includes("support")) {
            requestHumanHandoff();
            return;
        }

        // Help / Menu check
        if (inputClean === "menu" || inputClean === "help" || inputClean === "options") {
            setFlowState("MAIN_MENU");
            sendMainMenu();
            return;
        }

        // FAQs check
        if (inputClean === "5" || inputClean === "faq" || inputClean.includes("faqs")) {
            setFlowState("FAQ_SELECT");
            let faqText = `Frequently Asked Questions: ❓\n\n`;
            faqs.forEach((faq, idx) => {
                faqText += `${idx + 1}️⃣ ${faq.q}\n`;
            });
            faqText += `\nType the number of the FAQ to read the answer.`;
            triggerBotResponse(faqText);
            return;
        }

        // Browse Categories check
        if (inputClean === "1" || inputClean.includes("browse") || inputClean.includes("category")) {
            setFlowState("CATEGORIES");
            let catText = `Select a Category to browse products: 📦\n\n`;
            catText += `1️⃣ Fruits & Vegetables\n`;
            catText += `2️⃣ Dairy & Eggs\n`;
            catText += `3️⃣ Bakery & Bread\n`;
            catText += `4️⃣ Pantry Staples\n`;
            catText += `5️⃣ Snacks & Sweets\n`;
            catText += `6️⃣ Beverages\n`;
            catText += `7️⃣ Household & Personal Care\n\n`;
            catText += `Type a category number to view items.`;
            triggerBotResponse(catText);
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

        // Search check
        if (inputClean.startsWith("search ") || flowState === "SEARCHING" || inputClean === "2") {
            let query = "";
            if (inputClean.startsWith("search ")) {
                query = text.substring(7);
            } else if (inputClean === "2") {
                setFlowState("SEARCHING");
                triggerBotResponse("Sure! What grocery item are you looking for? (e.g. type 'Tomato', 'Milk')");
                return;
            } else {
                query = text;
            }
            executeProductSearch(query);
            return;
        }

        // Handle category selection by number
        if (flowState === "CATEGORIES") {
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

        // Handle FAQ selection by number
        if (flowState === "FAQ_SELECT") {
            const faqNum = parseInt(inputClean);
            if (faqNum >= 1 && faqNum <= faqs.length) {
                triggerBotResponse(faqs[faqNum - 1].a + "\n\nType 'menu' to go back.");
                setFlowState("MAIN_MENU");
                return;
            }
        }

        // Fallback: Direct keyword match search or question matching
        const searchMatches = TrymeCatalog.search(text, 1);
        if (searchMatches.length > 0) {
            executeProductSearch(text);
        } else {
            let matchedFaq = false;
            faqs.forEach(faq => {
                const qClean = faq.q.toLowerCase();
                const qWords = qClean.split(/\s+/);
                let matchesCount = 0;
                qWords.forEach(w => {
                    if (w.length > 3 && inputClean.includes(w)) matchesCount++;
                });
                if (matchesCount >= 2) {
                    triggerBotResponse(faq.a + "\n\nType 'menu' to go back.");
                    matchedFaq = true;
                    setFlowState("MAIN_MENU");
                }
            });

            if (!matchedFaq) {
                triggerBotResponse("I'm not sure I understood that. 🧐\n\nType 'menu' to view options, or search for a product (e.g. type 'search Butter').");
            }
        }
    };

    // Chatbot response wrappers
    const triggerBotResponse = (msg, delay = 600) => {
        setTimeout(() => {
            playSound("incoming");
            addChatMessage("bot", msg);
        }, delay);
    };

    const sendMainMenu = () => {
        let menuText = `How can I help you today? 🛒\n\n`;
        menuText += `1️⃣ Browse Categories\n`;
        menuText += `2️⃣ Search Products (type 'search Apple')\n`;
        menuText += `3️⃣ View Cart / Checkout\n`;
        menuText += `4️⃣ Track Orders\n`;
        menuText += `5️⃣ Read FAQs\n`;
        menuText += `6️⃣ Speak to a Live Agent\n\n`;
        menuText += `Type a number or select below.`;
        triggerBotResponse(menuText);
    };

    const sendCategoryProducts = (category) => {
        setFlowState("MAIN_MENU");
        const items = TrymeCatalog.getByCategory(category, 3);
        triggerBotResponse(`Showing products in *${category}*:`);
        setTimeout(() => {
            addChatMessage("bot", "", false, "products", items);
        }, 800);
    };

    const executeProductSearch = (query) => {
        setFlowState("MAIN_MENU");
        const results = TrymeCatalog.search(query, 3);
        if (results.length === 0) {
            triggerBotResponse(`Sorry, I couldn't find any products matching "${query}". Try searching with simple keywords like 'Milk', 'Tomato' or 'Basmati'.`);
            return;
        }
        triggerBotResponse(`Search results for "${query}":`);
        setTimeout(() => {
            addChatMessage("bot", "", false, "products", results);
        }, 800);
    };

    const sendCartDetails = () => {
        if (cart.length === 0) {
            triggerBotResponse("Your shopping cart is currently empty! 🛒\n\nSearch for items like 'Apple' or browse categories to add items.");
            return;
        }

        // Reset discount/promo
        setActiveDiscount(0);
        setActivePromoCode("");
        setPromoInput("");
        setPromoMsg({ text: "", color: "" });
        setCheckoutPaymentMode("COD");

        let cartText = `🛍️ *Your Shopping Cart:*\n\n`;
        let total = 0;
        cart.forEach((item, idx) => {
            const cost = item.product.price * item.qty;
            total += cost;
            cartText += `${idx + 1}. ${item.product.name}\nQty: ${item.qty} | Price: ₹${item.product.price} = *₹${cost}*\n\n`;
        });
        cartText += `💰 *Grand Total: ₹${total}*\n`;
        addChatMessage("bot", cartText);

        setTimeout(() => {
            addChatMessage("bot", "", false, "checkout");
        }, 800);
    };

    const sendOrderStatus = () => {
        if (user.phone) {
            // Find active orders
            const userOrders = chatMessages
                .filter(m => m.text && m.text.includes("Order ID:"))
                .map(m => {
                    const matchId = m.text.match(/Order ID:\s*([^\s\n]+)/);
                    return matchId ? matchId[1] : null;
                })
                .filter(id => id !== null);

            if (userOrders.length === 0) {
                triggerBotResponse("You haven't placed any orders in this session yet! 📦\n\nPlace an order by adding items to your cart and completing the checkout.");
            } else {
                let statusText = `📦 *Your Active Orders:*\n\n`;
                userOrders.forEach(orderId => {
                    statusText += `🔖 Order *${orderId}* is currently under process. You will receive dispatch updates here in real-time.\n\n`;
                });
                triggerBotResponse(statusText);
            }
        } else {
            triggerBotResponse("You need to register first before tracking orders!");
        }
    };

    const requestHumanHandoff = () => {
        setFlowState("AGENT_CONNECTED");
        triggerBotResponse("Searching for an available support agent... 🧑‍💻 Please wait.");
        setTimeout(() => {
            addChatMessage("info", "Support agent has joined the chat. Bot is paused.");
            completeScenario("takeover");
        }, 1200);
    };

    // Card Apply promo code
    const handleApplyPromo = (e) => {
        e.preventDefault();
        const code = promoInput.trim().toUpperCase();
        if (code === "TRYME10") {
            setActiveDiscount(10);
            setActivePromoCode("TRYME10");
            setPromoMsg({ text: "Promo code TRYME10 applied! 10% discount added.", color: "var(--color-success)" });
            playSound("success");
        } else if (code === "TRYME20") {
            setActiveDiscount(20);
            setActivePromoCode("TRYME20");
            setPromoMsg({ text: "Promo code TRYME20 applied! 20% discount added.", color: "var(--color-success)" });
            playSound("success");
        } else {
            setPromoMsg({ text: "Invalid promo code! Try TRYME10 or TRYME20.", color: "var(--color-danger)" });
            playSound("alert");
        }
    };

    // Cart actions
    const handleAddSku = (sku) => {
        const product = TrymeCatalog.getProductBySku(sku);
        if (!product) return;

        const existing = cart.find(item => item.product.sku === sku);
        if (existing) {
            setCart(cart.map(item => item.product.sku === sku ? { ...item, qty: item.qty + 1 } : item));
        } else {
            setCart([...cart, { product, qty: 1 }]);
        }
        playSound("outgoing");
    };

    const handleCartQty = (sku, delta) => {
        const item = cart.find(i => i.product.sku === sku);
        if (!item) return;

        const newQty = item.qty + delta;
        if (newQty <= 0) {
            setCart(cart.filter(i => i.product.sku !== sku));
        } else {
            setCart(cart.map(i => i.product.sku === sku ? { ...i, qty: newQty } : i));
        }
        playSound("outgoing");
    };

    const handleCartDelete = (sku) => {
        setCart(cart.filter(i => i.product.sku !== sku));
        playSound("outgoing");
    };

    // Confirm Checkout
    const handleCheckoutSubmit = (e) => {
        e.preventDefault();
        if (checkoutAddress.trim() === "") {
            alert("Please provide a delivery address.");
            return;
        }

        if (checkoutPaymentMode === "COD") {
            completeCheckoutOrder("Cash on Delivery");
        } else if (checkoutPaymentMode === "UPI") {
            setIsPaymentProcessing(true);
            setPaymentBtnText("Awaiting UPI Authorization...");
            playSound("outgoing");
            setTimeout(() => {
                setIsPaymentProcessing(false);
                completeCheckoutOrder("UPI Payment");
            }, 2000);
        } else if (checkoutPaymentMode === "CARD") {
            if (cardNumber.length < 15 || cardExpiry.length < 5 || cardCvv.length < 3) {
                alert("Please enter a valid Card Number, Expiry (MM/YY), and CVV.");
                return;
            }
            setIsPaymentProcessing(true);
            setPaymentBtnText("Authorizing Card...");
            playSound("outgoing");
            setTimeout(() => {
                setIsPaymentProcessing(false);
                completeCheckoutOrder("Credit Card Online");
            }, 2000);
        }
    };

    const completeCheckoutOrder = (method) => {
        const subtotal = cart.reduce((a, b) => a + (b.product.price * b.qty), 0);
        const discountAmount = Math.round(subtotal * (activeDiscount / 100));
        const shippingFee = (subtotal - discountAmount >= 500) ? 0 : 40;
        const total = subtotal - discountAmount + shippingFee;

        const itemsSummary = cart.map(item => `${item.product.name} x ${item.qty}`).join(", ");
        const orderId = "ORD-" + Math.floor(10000 + Math.random() * 90000);

        placeOrder({
            id: orderId,
            customer: user.name || "Walk-in Customer",
            items: itemsSummary,
            total: total,
            date: "Just Now",
            status: "Pending",
            phone: user.phone,
            email: user.email
        });

        // Clear local cart
        setCart([]);

        addChatMessage("info", `Order confirmed successfully! Paid via ${method}`);
        
        let confirmationText = `✅ *Order Placed! Thank you for shopping with Tryme Bandra!* 🥳\n\n`;
        confirmationText += `🔖 *Order ID:* ${orderId}\n`;
        if (activeDiscount > 0) {
            confirmationText += `💵 *Subtotal:* ₹${subtotal}\n`;
            confirmationText += `🏷️ *Promo Discount:* -₹${discountAmount} (${activePromoCode})\n`;
        }
        if (shippingFee > 0) {
            confirmationText += `🚚 *Delivery Charges:* ₹${shippingFee}\n`;
        }
        confirmationText += `💰 *Grand Total:* ₹${total}\n`;
        confirmationText += `⏰ *Delivery Slot:* ${checkoutSlot}\n`;
        confirmationText += `📍 *Delivery Address:* ${checkoutAddress}\n\n`;
        confirmationText += `We will send you real-time updates when your items are packed and shipped!`;
        
        triggerBotResponse(confirmationText, 800);
        completeScenario("order");
        setIsCartOpen(false);
    };

    // Calculate totals
    const cartSubtotal = cart.reduce((a, b) => a + (b.product.price * b.qty), 0);
    const cartDiscount = Math.round(cartSubtotal * (activeDiscount / 100));
    const cartShipping = (cartSubtotal - cartDiscount >= 500 || cartSubtotal === 0) ? 0 : 40;
    const cartGrandTotal = cartSubtotal - cartDiscount + cartShipping;

    return (
        <div className="phone-container">
            <div className="phone-notch"></div>
            
            {/* Phone Screen Header */}
            <div className="phone-header">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 16px 2px", fontSize: "11px", color: "#fff", opacity: 0.8 }}>
                    <span id="phone-time" style={{ fontWeight: 600 }}>22:50</span>
                    <div style={{ display: "flex", gap: "6px" }}>
                        <i className="fas fa-wifi"></i>
                        <i className="fas fa-signal"></i>
                        <i className="fas fa-battery-three-quarters"></i>
                    </div>
                </div>
                
                <div className="whatsapp-bar">
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div className="whatsapp-back"><i className="fas fa-arrow-left"></i></div>
                        <div className="whatsapp-avatar" style={{ background: "var(--brand-primary-light)" }}>T</div>
                        <div>
                            <div className="whatsapp-title">Tryme Bandra</div>
                            <div className="whatsapp-subtitle">
                                {isAgentTakeover ? "support agent connected" : "online"}
                            </div>
                        </div>
                    </div>
                    <div style={{ display: "flex", gap: "16px", color: "#fff", fontSize: "16px" }}>
                        <div style={{ position: "relative", cursor: "pointer" }} onClick={() => setIsCartOpen(!isCartOpen)}>
                            <i className="fas fa-shopping-cart"></i>
                            {cart.length > 0 && (
                                <span className="cart-badge-count">{cart.reduce((a, b) => a + b.qty, 0)}</span>
                            )}
                        </div>
                        <i className="fas fa-ellipsis-v"></i>
                    </div>
                </div>
            </div>

            {/* Phone Screen Chat Message list */}
            <div className="chat-window" ref={chatWindowRef}>
                {chatMessages.map((msg) => {
                    if (msg.sender === "info") {
                        return (
                            <div key={msg.id} className="chat-system-msg">
                                {msg.text}
                            </div>
                        );
                    }

                    const isBotOrAgent = msg.sender === "bot" || msg.sender === "agent";
                    const isSystemLayout = msg.layoutType && msg.layoutType !== "text";

                    return (
                        <div key={msg.id} className={`chat-bubble-container ${isBotOrAgent ? "chat-left" : "chat-right"}`}>
                            {!isSystemLayout ? (
                                <div className={`chat-bubble ${isBotOrAgent ? "chat-bubble-bot" : "chat-bubble-user"}`}>
                                    {msg.text.split("\n").map((line, lIdx) => (
                                        <div key={lIdx} style={{ minHeight: "15px" }}>
                                            {line.startsWith("✅") || line.startsWith("🔖") || line.startsWith("💵") || line.startsWith("🏷️") || line.startsWith("🚚") || line.startsWith("💰") || line.startsWith("⏰") || line.startsWith("📍") || line.startsWith("1️⃣") || line.startsWith("2️⃣") || line.startsWith("3️⃣") || line.startsWith("4️⃣") || line.startsWith("5️⃣") || line.startsWith("6️⃣") || line.startsWith("7️⃣") ? (
                                                <strong>{line}</strong>
                                            ) : (
                                                line
                                            )}
                                        </div>
                                    ))}
                                    <div className="msg-time-ticks">
                                        <span>22:50</span>
                                        {!isBotOrAgent && <i className="fas fa-check-double text-info"></i>}
                                    </div>
                                </div>
                            ) : (
                                <div style={{ width: "260px" }}>
                                    {msg.layoutType === "products" && (
                                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                            {msg.layoutData.map(p => (
                                                <div key={p.sku} className="chat-card" style={{ background: "var(--bg-dark-800)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "8px", overflow: "hidden" }}>
                                                    <div style={{ height: "100px", backgroundImage: `url('${p.image}')`, backgroundSize: "cover", backgroundPosition: "center" }}></div>
                                                    <div className="chat-card-header" style={{ fontSize: "10px", color: "var(--brand-primary-light)", padding: "4px 8px", background: "rgba(255,255,255,0.02)" }}>{p.category}</div>
                                                    <div className="chat-card-body" style={{ padding: "8px" }}>
                                                        <div className="chat-card-title" style={{ fontSize: "12px", fontWeight: "600" }}>{p.name}</div>
                                                        <div className="chat-card-desc" style={{ fontSize: "10px", color: "var(--text-muted)", marginTop: "2px" }}>SKU: {p.sku} | Stock: {p.stock} units</div>
                                                        <div className="chat-card-price" style={{ fontSize: "12px", fontWeight: "700", color: "var(--brand-primary-light)", marginTop: "4px" }}>₹{p.price} / {p.unit}</div>
                                                    </div>
                                                    <button className="chat-card-action-btn" onClick={() => handleAddSku(p.sku)} style={{ display: "block", width: "100%", border: "none", background: "rgba(46, 125, 50, 0.15)", color: "#fff", padding: "6px", fontSize: "11px", fontWeight: "600", cursor: "pointer", textAlign: "center" }}>
                                                        <i className="fas fa-shopping-cart" style={{ marginRight: "4px" }}></i> Add to Cart
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    
                                    {msg.layoutType === "checkout" && (
                                        <div className="chat-checkout-card" style={{ background: "var(--bg-dark-800)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "8px", padding: "12px" }}>
                                            <div className="chat-checkout-title" style={{ fontSize: "12px", fontWeight: "700", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "6px", marginBottom: "8px" }}><i className="fas fa-truck"></i> Enter Delivery Details</div>
                                            <form onSubmit={handleCheckoutSubmit}>
                                                <div className="chat-checkout-field" style={{ marginBottom: "8px" }}>
                                                    <label className="chat-checkout-label" style={{ fontSize: "10px", color: "var(--text-muted)" }}>Delivery Slot</label>
                                                    <select value={checkoutSlot} onChange={(e) => setCheckoutSlot(e.target.value)} className="chat-checkout-select" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", fontSize: "11px", padding: "4px" }}>
                                                        <option value="Morning (7:00 AM - 10:00 AM)">Morning (7:00 AM - 10:00 AM)</option>
                                                        <option value="Noon (12:00 PM - 3:00 PM)">Noon (12:00 PM - 3:00 PM)</option>
                                                        <option value="Evening (5:00 PM - 8:00 PM)">Evening (5:00 PM - 8:00 PM)</option>
                                                    </select>
                                                </div>
                                                
                                                <div className="chat-checkout-field" style={{ marginBottom: "8px" }}>
                                                    <label className="chat-checkout-label" style={{ fontSize: "10px", color: "var(--text-muted)" }}>Delivery Address in Bandra</label>
                                                    <input type="text" value={checkoutAddress} onChange={(e) => setCheckoutAddress(e.target.value)} className="chat-checkout-input" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", fontSize: "11px", padding: "4px" }} placeholder="Flat No, Building, Road name" />
                                                </div>

                                                <div className="chat-checkout-field" style={{ marginBottom: "8px" }}>
                                                    <label className="chat-checkout-label" style={{ fontSize: "10px", color: "var(--text-muted)" }}>Promo Code (Optional)</label>
                                                    <div style={{ display: "flex", gap: "8px" }}>
                                                        <input type="text" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} className="chat-checkout-input" style={{ flex: 1, textTransform: "uppercase", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", fontSize: "11px", padding: "4px" }} placeholder="e.g. TRYME10" />
                                                        <button onClick={handleApplyPromo} className="admin-btn" style={{ padding: "0 10px", fontSize: "11px", border: "1px solid var(--brand-primary-light)", color: "var(--brand-primary-light)" }}>Apply</button>
                                                    </div>
                                                    {promoMsg.text && (
                                                        <div style={{ fontSize: "10px", marginTop: "4px", fontWeight: "600", color: promoMsg.color }}>{promoMsg.text}</div>
                                                    )}
                                                </div>

                                                <div className="chat-checkout-field" style={{ marginBottom: "12px" }}>
                                                    <label className="chat-checkout-label" style={{ fontSize: "10px", color: "var(--text-muted)" }}>Payment Method</label>
                                                    <select value={checkoutPaymentMode} onChange={(e) => setCheckoutPaymentMode(e.target.value)} className="chat-checkout-select" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", fontSize: "11px", padding: "4px" }}>
                                                        <option value="COD">Cash on Delivery (COD)</option>
                                                        <option value="UPI">UPI QR Code Scan</option>
                                                        <option value="CARD">Debit / Credit Card</option>
                                                    </select>
                                                </div>

                                                {/* Simulated UPI Panel */}
                                                {checkoutPaymentMode === "UPI" && (
                                                    <div style={{ textAlign: "center", padding: "10px", background: "#f7f9fa", border: "1px solid #e1e9eb", borderRadius: "8px", marginBottom: "12px", color: "#333" }}>
                                                        <div style={{ fontSize: "11px", fontWeight: "700", color: "#666", marginBottom: "6px" }}>SCAN TO PAY VIA UPI</div>
                                                        <svg width="100" height="100" viewBox="0 0 100 100" style={{ margin: "4px auto", display: "block" }}>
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
                                                        <div style={{ fontSize: "10px", color: "#555", marginTop: "6px" }}>UPI ID: <strong>trymebandra@okaxis</strong></div>
                                                    </div>
                                                )}

                                                {/* Simulated Credit Card Panel */}
                                                {checkoutPaymentMode === "CARD" && (
                                                    <div style={{ padding: "10px", background: "#f7f9fa", border: "1px solid #e1e9eb", borderRadius: "8px", marginBottom: "12px", color: "#333" }}>
                                                        <div style={{ marginBottom: "6px" }}>
                                                            <label style={{ fontSize: "9px", fontWeight: "600", color: "#666" }}>Card Number</label>
                                                            <input type="text" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} style={{ width: "100%", background: "#fff", border: "1px solid #ccc", color: "#333", fontSize: "10px", padding: "4px" }} placeholder="1234 5678 9012 3456" maxLength="19" />
                                                        </div>
                                                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                                                            <div>
                                                                <label style={{ fontSize: "9px", fontWeight: "600", color: "#666" }}>Expiry (MM/YY)</label>
                                                                <input type="text" value={cardExpiry} onChange={(e) => setCardExpiry(e.target.value)} style={{ width: "100%", background: "#fff", border: "1px solid #ccc", color: "#333", fontSize: "10px", padding: "4px" }} placeholder="12/28" />
                                                            </div>
                                                            <div>
                                                                <label style={{ fontSize: "9px", fontWeight: "600", color: "#666" }}>CVV</label>
                                                                <input type="password" value={cardCvv} onChange={(e) => setCardCvv(e.target.value)} style={{ width: "100%", background: "#fff", border: "1px solid #ccc", color: "#333", fontSize: "10px", padding: "4px" }} placeholder="***" maxLength="3" />
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}

                                                <button type="submit" disabled={isPaymentProcessing} className="admin-btn" style={{ width: "100%", padding: "10px", fontSize: "12px", background: "var(--brand-primary)", border: "none", color: "#fff", borderRadius: "6px", fontWeight: "700", cursor: "pointer" }}>
                                                    {isPaymentProcessing ? (
                                                        <span><i className="fas fa-spinner fa-spin"></i> {paymentBtnText}</span>
                                                    ) : (
                                                        <span>
                                                            {checkoutPaymentMode === "COD" && `Confirm Order (₹${cartGrandTotal} COD)`}
                                                            {checkoutPaymentMode === "UPI" && `Pay ₹${cartGrandTotal} & Confirm`}
                                                            {checkoutPaymentMode === "CARD" && `Pay ₹${cartGrandTotal} via Card`}
                                                        </span>
                                                    )}
                                                </button>
                                            </form>
                                        </div>
                                    )}

                                    {msg.layoutType === "map" && <GPSRouteMap />}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Quick reply choices at bottom */}
            <div id="quick-replies">
                {flowState === "CAPTURE_EMAIL" && (
                    <button className="quick-reply-chip" onClick={() => handleSend({ preventDefault: () => {} }, "skip")}>Skip</button>
                )}
                {flowState === "AGENT_CONNECTED" && (
                    <button className="quick-reply-chip" onClick={endAgentSession}>End Support Session</button>
                )}
                {flowState !== "WELCOME" && flowState !== "CAPTURE_NAME" && flowState !== "CAPTURE_PHONE" && flowState !== "CAPTURE_EMAIL" && flowState !== "AGENT_CONNECTED" && (
                    <>
                        <button className="quick-reply-chip" onClick={() => handleSend({ preventDefault: () => {} }, "1")}>Browse Categories</button>
                        <button className="quick-reply-chip" onClick={() => handleSend({ preventDefault: () => {} }, "2")}>Search Products</button>
                        <button className="quick-reply-chip" onClick={() => handleSend({ preventDefault: () => {} }, "3")}>View Cart 🛒</button>
                        <button className="quick-reply-chip" onClick={() => handleSend({ preventDefault: () => {} }, "4")}>Track Order 🚚</button>
                        <button className="quick-reply-chip" onClick={() => handleSend({ preventDefault: () => {} }, "6")}>Talk to Agent 🧑‍💻</button>
                        <button className="quick-reply-chip" onClick={() => handleSend({ preventDefault: () => {} }, "menu")}>Help Menu</button>
                    </>
                )}
            </div>

            {/* Message input field */}
            <form onSubmit={handleSend} className="phone-input-bar">
                <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} placeholder="Type a message..." style={{ flex: 1, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", color: "#fff", borderRadius: "20px", padding: "10px 16px", fontSize: "13px" }} />
                <button type="submit" style={{ width: "36px", height: "36px", borderRadius: "50%", background: "var(--brand-primary)", border: "none", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                    <i className="fas fa-paper-plane" style={{ fontSize: "12px" }}></i>
                </button>
            </form>

            {/* Shopping Cart Drawer Slide Panel */}
            {isCartOpen && (
                <div id="whatsapp-cart-drawer" className="active">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "10px", marginBottom: "12px" }}>
                        <div style={{ fontWeight: "700", fontSize: "14px", color: "var(--brand-primary-light)" }}><i className="fas fa-shopping-basket"></i> Your Basket</div>
                        <button onClick={() => setIsCartOpen(false)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "16px" }}><i className="fas fa-times"></i></button>
                    </div>

                    <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px", paddingRight: "4px" }}>
                        {cart.length === 0 ? (
                            <div style={{ textItems: "center", color: "var(--text-muted)", fontSize: "12px", marginTop: "20px" }}>Cart is empty</div>
                        ) : (
                            cart.map(item => (
                                <div key={item.product.sku} className="cart-item-row" style={{ display: "flex", justifyItems: "center", justifyContent: "space-between", padding: "8px", background: "rgba(255,255,255,0.02)", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.05)" }}>
                                    <div style={{ flex: 1, marginRight: "8px" }}>
                                        <div style={{ fontSize: "11px", fontWeight: "600" }}>{item.product.name}</div>
                                        <div style={{ fontSize: "10px", color: "var(--brand-primary-light)", marginTop: "2px" }}>₹{item.product.price} x {item.qty}</div>
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                        <button onClick={() => handleCartQty(item.product.sku, -1)} className="cart-qty-btn" style={{ width: "20px", height: "20px", background: "rgba(255,255,255,0.05)", border: "none", color: "#fff", cursor: "pointer", borderRadius: "3px" }}>-</button>
                                        <span style={{ fontSize: "11px", fontWeight: "600", width: "16px", textAlign: "center" }}>{item.qty}</span>
                                        <button onClick={() => handleCartQty(item.product.sku, 1)} className="cart-qty-btn" style={{ width: "20px", height: "20px", background: "rgba(255,255,255,0.05)", border: "none", color: "#fff", cursor: "pointer", borderRadius: "3px" }}>+</button>
                                        <button onClick={() => handleCartDelete(item.product.sku)} className="cart-item-delete" style={{ marginLeft: "4px", background: "none", border: "none", color: "var(--color-danger)", cursor: "pointer" }}><i className="fas fa-trash-alt"></i></button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {cart.length > 0 && (
                        <div style={{ borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "12px", marginTop: "12px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: "700", marginBottom: "12px" }}>
                                <span>Total:</span>
                                <span style={{ color: "var(--brand-primary-light)" }}>₹{cartSubtotal}</span>
                            </div>
                            <button onClick={() => { sendCartDetails(); setIsCartOpen(false); }} style={{ display: "block", width: "100%", padding: "10px", background: "var(--brand-primary)", border: "none", color: "#fff", borderRadius: "6px", fontWeight: "700", cursor: "pointer", textAlign: "center", fontSize: "12px" }}>
                                <i className="fas fa-share-square"></i> Send Basket to Checkout
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

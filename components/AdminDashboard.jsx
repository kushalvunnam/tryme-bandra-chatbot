"use client";

import React, { useState, useEffect } from "react";
import { TrymeCatalog } from "../lib/catalog";
import { SalesChart, ResolutionChart } from "./DashboardChart";
import { printInvoice } from "../lib/helpers";

export default function AdminDashboard({
    orders,
    setOrders,
    leads,
    setLeads,
    notificationLogs,
    logNotification,
    faqs,
    setFaqs,
    gatewayConfig,
    setGatewayConfig,
    chatMessages,
    addChatMessage,
    flowState,
    setFlowState,
    isAgentTakeover,
    setAgentTakeover,
    scenarios,
    completeScenario,
    sendRealWhatsAppSMS,
    activeTab,
    setActiveTab,
    user
}) {
    // Local catalog state
    const [catalogProducts, setCatalogProducts] = useState([]);
    const [catalogSearch, setCatalogSearch] = useState("");
    const [catalogPage, setCatalogPage] = useState(1);
    const [isSyncing, setIsSyncing] = useState(false);
    
    // CRUD Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState("EDIT"); // EDIT or ADD
    const [modalSku, setModalSku] = useState("");
    const [modalName, setModalName] = useState("");
    const [modalPrice, setModalPrice] = useState(0);
    const [modalStock, setModalStock] = useState(0);
    const [modalCategory, setModalCategory] = useState("Fruits & Vegetables");
    const [modalUnit, setModalUnit] = useState("500g");

    // CRM Lead detail modal state
    const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
    const [selectedLead, setSelectedLead] = useState(null);

    // Bot settings welcome msg state
    const [welcomeMsg, setWelcomeMsg] = useState("Hello! Welcome to Tryme Bandra Grocery Service. 🛒\n\nI am your automated grocery shopping assistant. How can I help you today?");

    // Agent live chat typing input state
    const [agentInput, setAgentInput] = useState("");

    // Initialize catalog list
    useEffect(() => {
        setCatalogProducts([...TrymeCatalog.products]);
    }, []);

    // Filter and paginate catalog products
    const filteredProducts = catalogProducts.filter(p => {
        const query = catalogSearch.toLowerCase().trim();
        return p.name.toLowerCase().includes(query) || p.sku.toLowerCase().includes(query) || p.brand?.toLowerCase().includes(query);
    });

    const itemsPerPage = 8;
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage) || 1;
    const paginatedProducts = filteredProducts.slice(
        (catalogPage - 1) * itemsPerPage,
        catalogPage * itemsPerPage
    );

    // Dynamic stats
    const totalSales = orders.reduce((acc, curr) => acc + curr.total, 48620);
    const totalOrdersCount = orders.length + 142;
    const totalLeadsCount = leads.length + 89;
    const botResolutionRate = isAgentTakeover ? 91.8 : 94.2;

    // Trigger stock sync simulation
    const handleSyncInventory = () => {
        setIsSyncing(true);
        completeScenario("sync");
        setTimeout(() => {
            setIsSyncing(false);
            setCatalogProducts(prev => prev.map(p => ({
                ...p,
                stock: Math.floor(25 + Math.random() * 200)
            })));
            alert("Inventory synchronization completed! 10,220 SKUs updated from primary ERP storage.");
        }, 1500);
    };

    // Update order status
    const handleOrderStatusChange = (orderId, newStatus) => {
        const updatedOrders = orders.map(o => {
            if (o.id === orderId) {
                const updated = { ...o, status: newStatus };
                
                // If marked as Shipped, trigger WhatsApp notification and map
                if (newStatus === "Shipped") {
                    completeScenario("status");
                    
                    const msg = `🚚 *Out for Delivery!* Your order *${orderId}* has been dispatched. Our delivery executive is on the way to your address.`;
                    
                    setTimeout(() => {
                        // Insert map layout bubble in customer chat
                        addChatMessage("bot", msg);
                        setTimeout(() => {
                            addChatMessage("bot", "", false, "map");
                        }, 500);
                    }, 800);

                    // Send actual SMS
                    if (o.phone) {
                        sendRealWhatsAppSMS(o.phone, msg.replace(/\*/g, ""));
                    }

                    // Log audit notification
                    logNotification(`Order Update (Shipped)`, o.phone ? `+91 ${o.phone}` : "Customer", msg.replace(/\*/g, ""));
                }
                
                return updated;
            }
            return o;
        });
        setOrders(updatedOrders);
    };

    // Human agent takeover toggle
    const handleTakeoverToggle = () => {
        if (isAgentTakeover) {
            setAgentTakeover(false);
            setFlowState("MAIN_MENU");
            addChatMessage("info", "Human agent has left the session. Bot is active.");
        } else {
            setAgentTakeover(true);
            setFlowState("AGENT_CONNECTED");
            addChatMessage("info", "Live takeover active. Typing forwards directly to user chat.");
            completeScenario("takeover");
        }
    };

    // Send agent message
    const handleAgentSend = (e) => {
        e.preventDefault();
        const text = agentInput.trim();
        if (!text) return;

        setAgentInput("");
        addChatMessage("agent", text);

        // Send SMS to customer phone if configured
        if (user.phone) {
            sendRealWhatsAppSMS(user.phone, `[Support Agent]: ${text}`);
        }

        // Log audit trail
        logNotification("Agent Message", user.phone ? `+91 ${user.phone}` : "Customer", text);
    };

    // Edit catalog modal functions
    const handleOpenEdit = (product) => {
        setModalMode("EDIT");
        setModalSku(product.sku);
        setModalName(product.name);
        setModalPrice(product.price);
        setModalStock(product.stock);
        setModalCategory(product.category);
        setModalUnit(product.unit);
        setIsModalOpen(true);
    };

    const handleOpenAdd = () => {
        setModalMode("ADD");
        setModalSku("TM-" + Math.floor(20000 + Math.random() * 80000));
        setModalName("");
        setModalPrice(100);
        setModalStock(50);
        setModalCategory("Fruits & Vegetables");
        setModalUnit("1kg");
        setIsModalOpen(true);
    };

    const handleSaveModal = (e) => {
        e.preventDefault();
        if (modalName.trim() === "") {
            alert("Please provide a product name.");
            return;
        }

        if (modalMode === "EDIT") {
            const updated = catalogProducts.map(p => {
                if (p.sku === modalSku) {
                    return {
                        ...p,
                        name: modalName,
                        price: parseInt(modalPrice) || 0,
                        stock: parseInt(modalStock) || 0,
                        category: modalCategory,
                        unit: modalUnit
                    };
                }
                return p;
            });
            setCatalogProducts(updated);
            completeScenario("edit");
            alert(`Product ${modalSku} saved successfully!`);
        } else {
            const newProduct = {
                sku: modalSku,
                name: modalName,
                price: parseInt(modalPrice) || 0,
                stock: parseInt(modalStock) || 0,
                category: modalCategory,
                unit: modalUnit,
                brand: "Local Brand",
                image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=150&auto=format&fit=crop&q=60"
            };
            setCatalogProducts([newProduct, ...catalogProducts]);
            completeScenario("edit");
            alert(`Product ${modalSku} added successfully!`);
        }
        setIsModalOpen(false);
    };

    const handleDeleteProduct = (sku) => {
        if (confirm(`Are you sure you want to delete SKU ${sku}?`)) {
            setCatalogProducts(catalogProducts.filter(p => p.sku !== sku));
            alert(`Product ${sku} deleted.`);
        }
    };

    // CRM Lead profiles
    const handleOpenLead = (lead) => {
        setSelectedLead(lead);
        setIsLeadModalOpen(true);
    };

    // SMS Settings save
    const handleSaveGateway = (e) => {
        e.preventDefault();
        alert("Gateway configuration saved to browser localstorage!");
    };

    const handleSendTestGatewayMsg = () => {
        if (!gatewayConfig.testPhone) {
            alert("Please enter a test phone number!");
            return;
        }
        sendRealWhatsAppSMS(gatewayConfig.testPhone, "Test notification from Tryme Bandra Grocery Platform! 🚀");
        alert(`Test message dispatched to +91 ${gatewayConfig.testPhone}! Check your phone.`);
    };

    // FAQ config changes
    const handleFaqChange = (index, val) => {
        const updated = faqs.map((f, i) => i === index ? { ...f, a: val } : f);
        setFaqs(updated);
    };

    return (
        <div className="admin-container">
            {/* Header panel */}
            <div className="admin-header">
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ fontSize: "20px", color: "var(--brand-primary-light)" }}><i className="fas fa-cubes"></i></div>
                    <div>
                        <h1 style={{ fontSize: "16px", fontWeight: "800", color: "#fff", letterSpacing: "0.5px" }}>TRYME BANDRA</h1>
                        <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>Grocery Delivery Chatbot & CRM Panel</p>
                    </div>
                </div>
                
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "12px", color: "#fff", fontWeight: "600" }}>Kushal Vunnam</div>
                        <div style={{ fontSize: "10px", color: "var(--brand-primary-light)" }}><i className="fas fa-shield-alt"></i> System Administrator</div>
                    </div>
                    <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", fontWeight: "700" }}>K</div>
                </div>
            </div>

            {/* Layout viewports split */}
            <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
                
                {/* Admin Panel left sidebar navigation */}
                <div className="admin-sidebar">
                    <button className={`nav-item ${activeTab === "dashboard" ? "active" : ""}`} onClick={() => setActiveTab("dashboard")}>
                        <i className="fas fa-chart-line"></i> Dashboard
                    </button>
                    <button className={`nav-item ${activeTab === "livechat" ? "active" : ""}`} onClick={() => setActiveTab("livechat")}>
                        <i className="fas fa-comments"></i> Live Chat Takeover
                    </button>
                    <button className={`nav-item ${activeTab === "catalog" ? "active" : ""}`} onClick={() => setActiveTab("catalog")}>
                        <i className="fas fa-th-list"></i> Catalog Manager
                    </button>
                    <button className={`nav-item ${activeTab === "orders" ? "active" : ""}`} onClick={() => setActiveTab("orders")}>
                        <i className="fas fa-truck-moving"></i> Order Orders
                    </button>
                    <button className={`nav-item ${activeTab === "crm" ? "active" : ""}`} onClick={() => setActiveTab("crm")}>
                        <i className="fas fa-users-cog"></i> CRM Leads
                    </button>
                    <button className={`nav-item ${activeTab === "logs" ? "active" : ""}`} onClick={() => setActiveTab("logs")}>
                        <i className="fas fa-file-invoice"></i> Notification Logs
                    </button>
                    <button className={`nav-item ${activeTab === "settings" ? "active" : ""}`} onClick={() => setActiveTab("settings")}>
                        <i className="fas fa-cog"></i> Bot Automation
                    </button>
                </div>

                {/* Right Slate panels */}
                <div className="admin-content">
                    
                    {/* Tab 1: Dashboard overview */}
                    {activeTab === "dashboard" && (
                        <div className="tab-pane active">
                            <div className="metrics-grid">
                                <div className="metric-card">
                                    <div className="metric-header">
                                        <span className="metric-title">TOTAL SALES</span>
                                        <i className="fas fa-wallet" style={{ color: "var(--brand-primary-light)" }}></i>
                                    </div>
                                    <div className="metric-value">₹{totalSales.toLocaleString()}</div>
                                    <div className="metric-sub text-success"><i className="fas fa-arrow-up"></i> +14.5% from yesterday</div>
                                </div>
                                <div className="metric-card">
                                    <div className="metric-header">
                                        <span className="metric-title">ORDERS Dispatched</span>
                                        <i className="fas fa-shopping-basket" style={{ color: "var(--color-info)" }}></i>
                                    </div>
                                    <div className="metric-value">{totalOrdersCount}</div>
                                    <div className="metric-sub text-success"><i className="fas fa-arrow-up"></i> +8.2% from yesterday</div>
                                </div>
                                <div className="metric-card">
                                    <div className="metric-header">
                                        <span className="metric-title">QUALIFIED LEADS</span>
                                        <i className="fas fa-users" style={{ color: "var(--color-warning)" }}></i>
                                    </div>
                                    <div className="metric-value">{totalLeadsCount}</div>
                                    <div className="metric-sub text-success"><i className="fas fa-arrow-up"></i> +12.1% from yesterday</div>
                                </div>
                                <div className="metric-card">
                                    <div className="metric-header">
                                        <span className="metric-title">ACCURACY RATIO</span>
                                        <i className="fas fa-robot" style={{ color: "var(--brand-secondary)" }}></i>
                                    </div>
                                    <div className="metric-value">{botResolutionRate}%</div>
                                    <div className="metric-sub text-muted">Bot Handled Sessions</div>
                                </div>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "2.2fr 1fr", gap: "24px", marginTop: "24px" }}>
                                {/* Left chart column */}
                                <div className="metric-card">
                                    <h3 style={{ fontSize: "14px", fontWeight: "700", marginBottom: "16px", color: "#fff" }}><i className="fas fa-chart-area"></i> Sales Trend (Daily Peak)</h3>
                                    <SalesChart salesData={[12400, 14200, 11800, 15600, 18900, 20400, orders.reduce((a, b) => a + b.total, 0)]} />
                                </div>
                                {/* Right checklist/scenarios status column */}
                                <div className="metric-card">
                                    <h3 style={{ fontSize: "14px", fontWeight: "700", marginBottom: "12px", color: "#fff" }}><i className="fas fa-tasks"></i> Interactive Scenarios</h3>
                                    <div className="checklist-container">
                                        <div className={`checklist-item ${scenarios.register ? "completed" : ""}`}>
                                            <div className="checklist-checkbox"><i className="fas fa-check"></i></div>
                                            <span>Capture Qualified Lead (CRM)</span>
                                        </div>
                                        <div className={`checklist-item ${scenarios.order ? "completed" : ""}`}>
                                            <div className="checklist-checkbox"><i className="fas fa-check"></i></div>
                                            <span>Simulate Order Checkout (Total)</span>
                                        </div>
                                        <div className={`checklist-item ${scenarios.takeover ? "completed" : ""}`}>
                                            <div className="checklist-checkbox"><i className="fas fa-check"></i></div>
                                            <span>Live Agent Takeover (Session)</span>
                                        </div>
                                        <div className={`checklist-item ${scenarios.sync ? "completed" : ""}`}>
                                            <div className="checklist-checkbox"><i className="fas fa-check"></i></div>
                                            <span>Trigger Catalog Inventory Sync</span>
                                        </div>
                                        <div className={`checklist-item ${scenarios.edit ? "completed" : ""}`}>
                                            <div className="checklist-checkbox"><i className="fas fa-check"></i></div>
                                            <span>Edit Catalog Product Price (CRUD)</span>
                                        </div>
                                        <div className={`checklist-item ${scenarios.status ? "completed" : ""}`}>
                                            <div className="checklist-checkbox"><i className="fas fa-check"></i></div>
                                            <span>Mark Shipped & Send Map Notice</span>
                                        </div>
                                    </div>
                                    <div style={{ marginTop: "16px", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "12px" }}>
                                        <h4 style={{ fontSize: "11px", fontWeight: "700", color: "#fff", marginBottom: "8px" }}>CHAT BOT RATIO</h4>
                                        <ResolutionChart resolutionData={[botResolutionRate, 100 - botResolutionRate]} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Tab 2: Live Chat takeover console */}
                    {activeTab === "livechat" && (
                        <div className="tab-pane active" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
                            <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
                                {/* Left active session list */}
                                <div style={{ width: "240px", borderRight: "1px solid rgba(255,255,255,0.05)", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px", paddingRight: "12px" }}>
                                    <div style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "700", marginBottom: "4px" }}>ACTIVE SESSIONS</div>
                                    <div className="chat-list-item active" style={{ display: "flex", flexDirection: "column", gap: "4px", padding: "10px", background: "rgba(255,255,255,0.03)", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <span style={{ fontSize: "12px", fontWeight: "700", color: "#fff" }}>{user.name || "Walk-in Customer"}</span>
                                            <span style={{ fontSize: "9px", color: "var(--text-muted)" }}>Just Now</span>
                                        </div>
                                        <div style={{ fontSize: "11px", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                            {chatMessages[chatMessages.length - 1]?.text || "No messages"}
                                        </div>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px" }}>
                                            <span style={{ fontSize: "9px", background: "rgba(46, 125, 50, 0.2)", color: "var(--brand-primary-light)", padding: "1px 4px", borderRadius: "3px" }}>
                                                {isAgentTakeover ? "Agent Live" : "Bot Active"}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Right takeover dialogue thread */}
                                <div style={{ flex: 1, display: "flex", flexDirection: "column", paddingLeft: "16px", overflow: "hidden" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "10px", marginBottom: "12px" }}>
                                        <div>
                                            <div style={{ fontSize: "14px", fontWeight: "700", color: "#fff" }}>{user.name || "Customer Session"}</div>
                                            <div style={{ fontSize: "10px", color: "var(--text-muted)" }}>
                                                Phone: {user.phone ? "+91 " + user.phone : "Not registered"} | ID: {user.id || "CUST-901"}
                                            </div>
                                        </div>
                                        <button onClick={handleTakeoverToggle} className="admin-btn" style={{
                                            padding: "6px 12px",
                                            fontSize: "11px",
                                            fontWeight: "700",
                                            background: isAgentTakeover ? "var(--color-danger)" : "var(--brand-primary)",
                                            color: "#fff",
                                            border: "none",
                                            borderRadius: "4px",
                                            cursor: "pointer"
                                        }}>
                                            {isAgentTakeover ? "Release to Bot 🤖" : "Take Over Chat 🧑‍💻"}
                                        </button>
                                    </div>

                                    {/* Scrollable convo feed */}
                                    <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px", marginBottom: "16px", paddingRight: "4px" }}>
                                        {chatMessages.map(msg => {
                                            if (msg.sender === "info") return null;
                                            const isAgentOrBot = msg.sender === "bot" || msg.sender === "agent";
                                            return (
                                                <div key={msg.id} style={{ display: "flex", flexDirection: "column", alignItems: isAgentOrBot ? "flex-start" : "flex-end" }}>
                                                    <div style={{
                                                        maxWidth: "80%",
                                                        padding: "8px 12px",
                                                        borderRadius: "8px",
                                                        background: isAgentOrBot ? "rgba(255,255,255,0.04)" : "rgba(46,125,50,0.15)",
                                                        border: "1px solid rgba(255,255,255,0.05)",
                                                        color: "#fff",
                                                        fontSize: "12.5px"
                                                    }}>
                                                        {msg.text || "[System card object]"}
                                                    </div>
                                                    <span style={{ fontSize: "9px", color: "var(--text-muted)", marginTop: "2px" }}>
                                                        {msg.sender.toUpperCase()} | 22:50
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Input form */}
                                    <form onSubmit={handleAgentSend} style={{ display: "flex", gap: "8px" }}>
                                        <input type="text" disabled={!isAgentTakeover} value={agentInput} onChange={(e) => setAgentInput(e.target.value)} placeholder={isAgentTakeover ? "Type message as agent..." : "Click 'Take Over Chat' above to type messages..."} style={{
                                            flex: 1,
                                            background: "rgba(255,255,255,0.04)",
                                            border: "1px solid rgba(255,255,255,0.08)",
                                            color: "#fff",
                                            padding: "10px",
                                            borderRadius: "6px",
                                            fontSize: "13px"
                                        }} />
                                        <button type="submit" disabled={!isAgentTakeover} className="admin-btn" style={{
                                            padding: "0 16px",
                                            background: "var(--brand-primary)",
                                            border: "none",
                                            color: "#fff",
                                            borderRadius: "6px",
                                            fontWeight: "700",
                                            cursor: "pointer"
                                        }}>
                                            Send
                                        </button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Tab 3: Catalog Manager */}
                    {activeTab === "catalog" && (
                        <div className="tab-pane active">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                                <div style={{ display: "flex", gap: "8px", width: "350px" }}>
                                    <input type="text" value={catalogSearch} onChange={(e) => { setCatalogSearch(e.target.value); setCatalogPage(1); }} placeholder="Search SKU, name, or category..." style={{
                                        flex: 1,
                                        background: "rgba(255,255,255,0.04)",
                                        border: "1px solid rgba(255,255,255,0.08)",
                                        color: "#fff",
                                        padding: "8px 12px",
                                        borderRadius: "6px",
                                        fontSize: "12.5px"
                                    }} />
                                </div>
                                <div style={{ display: "flex", gap: "10px" }}>
                                    <button onClick={handleSyncInventory} disabled={isSyncing} className="admin-btn" style={{ fontSize: "12px", fontWeight: "600", borderColor: "var(--color-info)", color: "var(--color-info)" }}>
                                        {isSyncing ? <span><i className="fas fa-spinner fa-spin"></i> Syncing...</span> : <span><i className="fas fa-sync"></i> Sync Inventory</span>}
                                    </button>
                                    <button onClick={handleOpenAdd} className="admin-btn" style={{ fontSize: "12px", fontWeight: "600", background: "var(--brand-primary)", border: "none", color: "#fff" }}>
                                        <i className="fas fa-plus"></i> Add Product
                                    </button>
                                </div>
                            </div>

                            <div style={{ overflowX: "auto" }}>
                                <table className="admin-table">
                                    <thead>
                                        <tr>
                                            <th>SKU</th>
                                            <th>Product Name</th>
                                            <th>Category</th>
                                            <th>Price</th>
                                            <th>Stock</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {paginatedProducts.map(p => (
                                            <tr key={p.sku}>
                                                <td style={{ fontFamily: "monospace", fontSize: "12px", fontWeight: "700" }}>{p.sku}</td>
                                                <td>{p.name}</td>
                                                <td style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>{p.category}</td>
                                                <td style={{ fontWeight: "700", color: "var(--brand-primary-light)" }}>₹{p.price}</td>
                                                <td>
                                                    <span className={`badge-status ${p.stock < 30 ? "badge-status-agent" : "badge-status-bot"}`} style={{
                                                        background: p.stock < 30 ? "rgba(244,67,54,0.15)" : "rgba(46,125,50,0.15)",
                                                        color: p.stock < 30 ? "#f44336" : "#4caf50"
                                                    }}>
                                                        {p.stock} units
                                                    </span>
                                                </td>
                                                <td>
                                                    <div style={{ display: "flex", gap: "8px" }}>
                                                        <button onClick={() => handleOpenEdit(p)} className="catalog-edit-btn" style={{ background: "none", border: "none", color: "var(--color-info)", cursor: "pointer", fontSize: "12px" }}><i className="fas fa-edit"></i> Edit</button>
                                                        <button onClick={() => handleDeleteProduct(p.sku)} className="catalog-delete-btn" style={{ background: "none", border: "none", color: "var(--color-danger)", cursor: "pointer", fontSize: "12px" }}><i className="fas fa-trash-alt"></i> Delete</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination controls */}
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "16px", fontSize: "12px", color: "var(--text-muted)" }}>
                                <span>Showing {filteredProducts.length > 0 ? (catalogPage - 1) * itemsPerPage + 1 : 0} to {Math.min(catalogPage * itemsPerPage, filteredProducts.length)} of {filteredProducts.length} items</span>
                                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                    <button disabled={catalogPage === 1} onClick={() => setCatalogPage(catalogPage - 1)} className="admin-btn" style={{ padding: "4px 8px" }}><i className="fas fa-chevron-left"></i> Prev</button>
                                    <span>Page {catalogPage} of {totalPages}</span>
                                    <button disabled={catalogPage === totalPages} onClick={() => setCatalogPage(catalogPage + 1)} className="admin-btn" style={{ padding: "4px 8px" }}>Next <i className="fas fa-chevron-right"></i></button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Tab 4: Order Tracker */}
                    {activeTab === "orders" && (
                        <div className="tab-pane active">
                            <div style={{ overflowX: "auto" }}>
                                <table className="admin-table">
                                    <thead>
                                        <tr>
                                            <th>Order ID</th>
                                            <th>Customer</th>
                                            <th>Items Summary</th>
                                            <th>Amount</th>
                                            <th>Status</th>
                                            <th>Invoice</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {orders.map(o => (
                                            <tr key={o.id}>
                                                <td style={{ fontFamily: "monospace", fontWeight: "700" }}>{o.id}</td>
                                                <td>{o.customer}</td>
                                                <td style={{ fontSize: "12px", color: "var(--text-muted)", maxWidth: "250px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{o.items}</td>
                                                <td style={{ fontWeight: "700", color: "var(--brand-primary-light)" }}>₹{o.total}</td>
                                                <td>
                                                    <select value={o.status} onChange={(e) => handleOrderStatusChange(o.id, e.target.value)} className="order-status-select" style={{
                                                        background: "var(--bg-dark-900)",
                                                        border: "1px solid rgba(255,255,255,0.1)",
                                                        color: "#fff",
                                                        padding: "4px",
                                                        borderRadius: "4px",
                                                        fontSize: "11px"
                                                    }}>
                                                        <option value="Pending">Pending</option>
                                                        <option value="Packing">Packing</option>
                                                        <option value="Shipped">Shipped (Out for Delivery)</option>
                                                        <option value="Delivered">Delivered</option>
                                                        <option value="Cancelled">Cancelled</option>
                                                    </select>
                                                </td>
                                                <td style={{ textAlign: "center" }}>
                                                    <button onClick={() => printInvoice(o, o.phone, o.email)} className="invoice-btn" style={{
                                                        background: "rgba(46,125,50,0.15)",
                                                        border: "1px solid var(--brand-primary-light)",
                                                        color: "var(--brand-primary-light)",
                                                        padding: "4px 8px",
                                                        borderRadius: "4px",
                                                        cursor: "pointer",
                                                        fontSize: "11px",
                                                        fontWeight: "600"
                                                    }}>
                                                        <i className="fas fa-file-pdf"></i> PDF
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Tab 5: CRM Leads */}
                    {activeTab === "crm" && (
                        <div className="tab-pane active">
                            <div style={{ overflowX: "auto" }}>
                                <table className="admin-table">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Phone Number</th>
                                            <th>Email Address</th>
                                            <th>Registered At</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {leads.map((lead, idx) => (
                                            <tr key={idx}>
                                                <td style={{ fontWeight: "700" }}>{lead.name}</td>
                                                <td>+91 {lead.phone}</td>
                                                <td>{lead.email}</td>
                                                <td style={{ fontSize: "12px", color: "var(--text-muted)" }}>{lead.date}</td>
                                                <td>
                                                    <div style={{ display: "flex", gap: "8px" }}>
                                                        <button onClick={() => handleOpenLead(lead)} className="admin-btn" style={{ padding: "2px 8px", fontSize: "11px" }}><i className="fas fa-user"></i> Profile</button>
                                                        <button onClick={() => { setActiveTab("livechat"); }} className="admin-btn" style={{ padding: "2px 8px", fontSize: "11px", borderColor: "var(--brand-primary-light)", color: "var(--brand-primary-light)" }}><i className="fas fa-comment"></i> Chat</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Tab 6: Notification Logs */}
                    {activeTab === "logs" && (
                        <div className="tab-pane active">
                            <div style={{ overflowX: "auto" }}>
                                <table className="admin-table">
                                    <thead>
                                        <tr>
                                            <th>Time</th>
                                            <th>Recipient</th>
                                            <th>Notification Type</th>
                                            <th>Message Content</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {notificationLogs.map((log, idx) => (
                                            <tr key={idx}>
                                                <td style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>{log.time}</td>
                                                <td style={{ fontFamily: "monospace" }}>{log.recipient}</td>
                                                <td style={{ fontSize: "12px" }}><strong>{log.type}</strong></td>
                                                <td style={{ fontSize: "12px", color: "var(--text-muted)", maxWidth: "300px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{log.body}</td>
                                                <td>
                                                    <span className="badge-status badge-status-bot" style={{ background: "rgba(76,175,80,0.15)", color: "#4caf50" }}>
                                                        <i className="fas fa-check-circle" style={{ marginRight: "3px" }}></i> {log.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Tab 7: Bot Settings */}
                    {activeTab === "settings" && (
                        <div className="tab-pane active" style={{ overflowY: "auto", maxHeight: "100%" }}>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
                                {/* Left column settings */}
                                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                                    <div className="metric-card">
                                        <h3 style={{ fontSize: "13px", fontWeight: "700", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "6px", marginBottom: "12px", color: "#fff" }}>Welcome Message</h3>
                                        <div className="form-group">
                                            <textarea value={welcomeMsg} onChange={(e) => setWelcomeMsg(e.target.value)} className="chat-checkout-input" style={{ width: "100%", height: "100px", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", fontSize: "12px", padding: "8px" }} />
                                        </div>
                                        <button onClick={() => alert("Welcome message configuration saved!")} className="admin-btn" style={{ fontSize: "11px", padding: "6px 12px", background: "var(--brand-primary)", border: "none", color: "#fff", float: "right" }}>Save Greeting</button>
                                    </div>

                                    <div className="metric-card">
                                        <h3 style={{ fontSize: "13px", fontWeight: "700", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "6px", marginBottom: "12px", color: "#fff" }}>FAQ Settings</h3>
                                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                            {faqs.map((faq, idx) => (
                                                <div key={idx} className="form-group" style={{ marginBottom: "0" }}>
                                                    <label style={{ fontSize: "11px", fontWeight: "600", display: "block", marginBottom: "4px" }}>Q: {faq.q}</label>
                                                    <textarea value={faq.a} onChange={(e) => handleFaqChange(idx, e.target.value)} className="chat-checkout-input" style={{ width: "100%", height: "60px", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", fontSize: "11px", padding: "6px" }} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Right column settings */}
                                <div className="metric-card">
                                    <h3 style={{ fontSize: "13px", fontWeight: "700", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "6px", marginBottom: "12px", color: "#fff" }}>WhatsApp SMS Gateway</h3>
                                    <form onSubmit={handleSaveGateway} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                        <div className="form-group" style={{ marginBottom: "0" }}>
                                            <label style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Gateway Provider</label>
                                            <select value={gatewayConfig.provider} onChange={(e) => setGatewayConfig({ ...gatewayConfig, provider: e.target.value })} className="chat-checkout-select" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "6px", fontSize: "12px" }}>
                                                <option value="disabled">Simulated / Offline Mode</option>
                                                <option value="web">WhatsApp Web Redirect (Free Click-to-Chat)</option>
                                                <option value="callmebot">CallMeBot Free API (Actual SMS)</option>
                                                <option value="twilio">Twilio Business API (Official Gateway)</option>
                                            </select>
                                        </div>

                                        <div className="form-group" style={{ marginBottom: "0" }}>
                                            <label style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Test Phone Number (eg. 98330xxxxx)</label>
                                            <input type="text" value={gatewayConfig.testPhone} onChange={(e) => setGatewayConfig({ ...gatewayConfig, testPhone: e.target.value })} className="chat-checkout-input" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "6px", fontSize: "12px" }} placeholder="Receiver mobile number" />
                                        </div>

                                        {gatewayConfig.provider === "callmebot" && (
                                            <div className="form-group" style={{ marginBottom: "0" }}>
                                                <label style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>CallMeBot API Key</label>
                                                <input type="text" value={gatewayConfig.callmebotApikey} onChange={(e) => setGatewayConfig({ ...gatewayConfig, callmebotApikey: e.target.value })} className="chat-checkout-input" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "6px", fontSize: "12px" }} placeholder="Enter CallMeBot API Key" />
                                            </div>
                                        )}

                                        {gatewayConfig.provider === "twilio" && (
                                            <>
                                                <div className="form-group" style={{ marginBottom: "0" }}>
                                                    <label style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Twilio Account SID</label>
                                                    <input type="text" value={gatewayConfig.twilioSid} onChange={(e) => setGatewayConfig({ ...gatewayConfig, twilioSid: e.target.value })} className="chat-checkout-input" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "6px", fontSize: "12px" }} placeholder="ACxxxxxxxxxxxxxx" />
                                                </div>
                                                <div className="form-group" style={{ marginBottom: "0" }}>
                                                    <label style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Twilio Auth Token</label>
                                                    <input type="password" value={gatewayConfig.twilioToken} onChange={(e) => setGatewayConfig({ ...gatewayConfig, twilioToken: e.target.value })} className="chat-checkout-input" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "6px", fontSize: "12px" }} placeholder="••••••••••••" />
                                                </div>
                                                <div className="form-group" style={{ marginBottom: "0" }}>
                                                    <label style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Twilio Sender Number (eg. +14155238886)</label>
                                                    <input type="text" value={gatewayConfig.twilioSender} onChange={(e) => setGatewayConfig({ ...gatewayConfig, twilioSender: e.target.value })} className="chat-checkout-input" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "6px", fontSize: "12px" }} placeholder="Twilio Sandbox number" />
                                                </div>
                                            </>
                                        )}

                                        <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
                                            <button type="submit" className="admin-btn" style={{ flex: 1, padding: "8px", fontSize: "12px", background: "var(--brand-primary)", border: "none", color: "#fff", fontWeight: "700" }}>Save Gateway Config</button>
                                            <button type="button" onClick={handleSendTestGatewayMsg} className="admin-btn" style={{ padding: "8px", fontSize: "12px", borderColor: "var(--color-info)", color: "var(--color-info)" }}>Send Test Message</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Catalog CRUD Modal */}
            {isModalOpen && (
                <div className="modal active" style={{ display: "flex", alignItems: "center", justifyContent: "center", position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", zIndex: 100 }}>
                    <div className="modal-content" style={{ width: "400px", background: "var(--bg-dark-800)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", padding: "20px", boxShadow: "0 10px 30px rgba(0,0,0,0.5)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "10px", marginBottom: "16px" }}>
                            <h3 style={{ fontSize: "14px", fontWeight: "700", color: "#fff" }}>
                                {modalMode === "EDIT" ? `Edit Product SKU: ${modalSku}` : "Add New Catalog Product"}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "16px" }}><i className="fas fa-times"></i></button>
                        </div>
                        <form onSubmit={handleSaveModal} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                            <div className="form-group" style={{ marginBottom: "0" }}>
                                <label style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Product Title</label>
                                <input type="text" value={modalName} onChange={(e) => setModalName(e.target.value)} className="chat-checkout-input" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "6px", fontSize: "12px" }} placeholder="eg. Organic Tomato (500g) - Tryme Farms" />
                            </div>
                            
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                                <div className="form-group" style={{ marginBottom: "0" }}>
                                    <label style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Price (₹)</label>
                                    <input type="number" value={modalPrice} onChange={(e) => setModalPrice(e.target.value)} className="chat-checkout-input" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "6px", fontSize: "12px" }} />
                                </div>
                                <div className="form-group" style={{ marginBottom: "0" }}>
                                    <label style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Stock (units)</label>
                                    <input type="number" value={modalStock} onChange={(e) => setModalStock(e.target.value)} className="chat-checkout-input" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "6px", fontSize: "12px" }} />
                                </div>
                            </div>

                            <div className="form-group" style={{ marginBottom: "0" }}>
                                <label style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Category</label>
                                <select value={modalCategory} onChange={(e) => setModalCategory(e.target.value)} className="chat-checkout-select" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "6px", fontSize: "12px" }}>
                                    <option value="Fruits & Vegetables">Fruits & Vegetables</option>
                                    <option value="Dairy & Eggs">Dairy & Eggs</option>
                                    <option value="Bakery & Bread">Bakery & Bread</option>
                                    <option value="Pantry Staples">Pantry Staples</option>
                                    <option value="Snacks & Sweets">Snacks & Sweets</option>
                                    <option value="Beverages">Beverages</option>
                                    <option value="Household & Personal Care">Household & Personal Care</option>
                                </select>
                            </div>

                            <div className="form-group" style={{ marginBottom: "12px" }}>
                                <label style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Unit Size</label>
                                <input type="text" value={modalUnit} onChange={(e) => setModalUnit(e.target.value)} className="chat-checkout-input" style={{ width: "100%", background: "var(--bg-dark-900)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "6px", fontSize: "12px" }} placeholder="eg. 500g, 1kg, 1L" />
                            </div>

                            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                                <button type="button" onClick={() => setIsModalOpen(false)} className="admin-btn" style={{ padding: "6px 12px" }}>Cancel</button>
                                <button type="submit" className="admin-btn" style={{ padding: "6px 12px", background: "var(--brand-primary)", border: "none", color: "#fff" }}>Save Changes</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* CRM Profile Detail Modal */}
            {isLeadModalOpen && selectedLead && (
                <div className="modal active" style={{ display: "flex", alignItems: "center", justifyContent: "center", position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", zIndex: 100 }}>
                    <div className="modal-content" style={{ width: "400px", background: "var(--bg-dark-800)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", padding: "24px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "10px", marginBottom: "16px" }}>
                            <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#fff" }}><i className="fas fa-id-card"></i> Lead Profile Details</h3>
                            <button onClick={() => setIsLeadModalOpen(false)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "16px" }}><i className="fas fa-times"></i></button>
                        </div>
                        <div style={{ fontSize: "13px", color: "var(--text-primary)", display: "flex", flexDirection: "column", gap: "12px" }}>
                            <div>
                                <span style={{ color: "var(--text-muted)" }}>Name: </span>
                                <strong>{selectedLead.name}</strong>
                            </div>
                            <div>
                                <span style={{ color: "var(--text-muted)" }}>Phone Number: </span>
                                <strong>+91 {selectedLead.phone}</strong>
                            </div>
                            <div>
                                <span style={{ color: "var(--text-muted)" }}>Email Address: </span>
                                <strong>{selectedLead.email}</strong>
                            </div>
                            <div>
                                <span style={{ color: "var(--text-muted)" }}>Registration Date: </span>
                                <span>{selectedLead.date}</span>
                            </div>
                            <div style={{ background: "rgba(255,255,255,0.02)", padding: "10px", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.05)", marginTop: "8px" }}>
                                <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--brand-primary-light)", marginBottom: "4px" }}>VALUATION TARGET</div>
                                <div>Qualifying: <strong>High Intent Grocery Buyer</strong></div>
                                <div>Location: <strong>Bandra West Area</strong></div>
                            </div>
                        </div>
                        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "20px", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "12px" }}>
                            <button onClick={() => setIsLeadModalOpen(false)} className="admin-btn" style={{ padding: "6px 12px" }}>Close Profile</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

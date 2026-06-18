"use client";

import React, { useState, useEffect } from "react";
import WhatsAppSimulator from "../components/WhatsAppSimulator";
import AdminDashboard from "../components/AdminDashboard";
import { playSound } from "../lib/helpers";

export default function Home() {
    // ----------------------------------------------------
    // Shared Application State
    // ----------------------------------------------------
    const [user, setUser] = useState({
        name: "",
        phone: "",
        email: "",
        id: "CUST-9021"
    });

    const [flowState, setFlowState] = useState("WELCOME"); // WELCOME, CAPTURE_NAME, CAPTURE_PHONE, CAPTURE_EMAIL, MAIN_MENU, SEARCHING, CATEGORIES, CHECKOUT, AGENT_CONNECTED
    const [cart, setCart] = useState([]);
    
    // Seed data representing orders list in admin panel
    const [orders, setOrders] = useState([
        { id: "ORD-9281", customer: "Aarav Mehta", items: "Organic Banana (1kg) x 2, Fresh Milk (1L) x 1", total: 195, date: "10 mins ago", status: "Pending", phone: "9820088776", email: "aarav.mehta@gmail.com" },
        { id: "ORD-9280", customer: "Pooja Sharma", items: "Basmati Rice (5kg) x 1, Salt (1kg) x 1", total: 620, date: "1 hour ago", status: "Packing", phone: "9819987654", email: "neha.g@yahoo.com" },
        { id: "ORD-9279", customer: "Karan Johar", items: "Dishwashing Gel (500ml) x 2", total: 180, date: "3 hours ago", status: "Shipped", phone: "9833055443", email: "vikram@outlook.com" },
        { id: "ORD-9278", customer: "Rhea Sen", items: "Dark Chocolate x 5, Filter Coffee x 2", total: 1100, date: "Yesterday", status: "Delivered", phone: "9820012345", email: "amit.patel@gmail.com" }
    ]);

    // Seed data representing qualifications leads list
    const [leads, setLeads] = useState([
        { name: "Aarav Mehta", phone: "9820088776", email: "aarav.mehta@gmail.com", date: "10 mins ago" },
        { name: "Amit Patel", phone: "9820012345", email: "amit.patel@gmail.com", date: "30 mins ago" },
        { name: "Neha Gupta", phone: "9819987654", email: "neha.g@yahoo.com", date: "2 hours ago" },
        { name: "Vikram Malhotra", phone: "9833055443", email: "vikram@outlook.com", date: "Yesterday" }
    ]);

    // Seed data representing notification dispatch logs
    const [notificationLogs, setNotificationLogs] = useState([
        { time: "10 mins ago", recipient: "+91 9820088776", type: "Order Confirmed", body: "✅ Order ORD-9281 confirmed! Grand Total: ₹195. Delivery Slot: Morning. Thank you!", status: "Delivered" },
        { time: "1 hour ago", recipient: "+91 9819987654", type: "Order Update (Packing)", body: "📦 Your order ORD-9280 is currently being packed. We will update you once it is dispatched!", status: "Delivered" },
        { time: "3 hours ago", recipient: "+91 9833055443", type: "Order Update (Shipped)", body: "🚚 Out for Delivery! Your order ORD-9279 has been dispatched. Executive is on the way.", status: "Delivered" }
    ]);

    const [faqs, setFaqs] = useState([
        { q: "What are the delivery charges?", a: "We offer free delivery for orders above ₹500. For orders below ₹500, a flat delivery fee of ₹40 is applicable." },
        { q: "What is your return policy?", a: "We have a no-questions-asked return policy. If you are unsatisfied with any product, return it at the door during delivery or initiate a refund within 24 hours of delivery." },
        { q: "What are your delivery hours?", a: "We deliver from 7:00 AM to 9:00 PM every day. You can select your preferred delivery slot during checkout." }
    ]);

    const [gatewayConfig, setGatewayConfig] = useState({
        provider: "disabled",
        testPhone: "",
        callmebotApikey: "",
        twilioSid: "",
        twilioToken: "",
        twilioSender: ""
    });

    const [chatMessages, setChatMessages] = useState([]);
    
    // Promo/coupons state
    const [activeDiscount, setActiveDiscount] = useState(0);
    const [activePromoCode, setActivePromoCode] = useState("");

    // Live agent takeover state
    const [isAgentTakeover, setAgentTakeover] = useState(false);

    // Dynamic Scenario checklist completion tracker
    const [scenarios, setScenarios] = useState({
        register: false,
        order: false,
        status: false,
        takeover: false,
        sync: false,
        edit: false
    });

    // Active pane tab
    const [activeTab, setActiveTab] = useState("dashboard");

    // Dynamic notifications toast state
    const [toastMessage, setToastMessage] = useState("");

    // Initialize state from localstorage if present (gateway configuration)
    useEffect(() => {
        if (typeof window !== "undefined") {
            setGatewayConfig({
                provider: localStorage.getItem("gateway_provider") || "disabled",
                testPhone: localStorage.getItem("gateway_test_phone") || "",
                callmebotApikey: localStorage.getItem("gateway_callmebot_apikey") || "",
                twilioSid: localStorage.getItem("gateway_twilio_sid") || "",
                twilioToken: localStorage.getItem("gateway_twilio_token") || "",
                twilioSender: localStorage.getItem("gateway_twilio_sender") || ""
            });
        }

        // Trigger welcome greetings sequence on page load
        const welcomeId = "msg-" + Math.random();
        setChatMessages([
            {
                id: welcomeId,
                sender: "bot",
                layoutType: "text",
                text: "Hello! Welcome to Tryme Bandra Grocery Service. 🛒\n\nI am your automated grocery shopping assistant. How can I help you today?",
                timestamp: "22:50"
            }
        ]);
        
        setTimeout(() => {
            setChatMessages(prev => [
                ...prev,
                {
                    id: "msg-" + Math.random(),
                    sender: "bot",
                    layoutType: "text",
                    text: "Before we get started, could you please tell me your Name? 😊",
                    timestamp: "22:50"
                }
            ]);
            setFlowState("CAPTURE_NAME");
        }, 1200);
    }, []);

    // Sync gateway settings to local storage when changed
    useEffect(() => {
        if (typeof window !== "undefined") {
            localStorage.setItem("gateway_provider", gatewayConfig.provider);
            localStorage.setItem("gateway_test_phone", gatewayConfig.testPhone);
            localStorage.setItem("gateway_callmebot_apikey", gatewayConfig.callmebotApikey);
            localStorage.setItem("gateway_twilio_sid", gatewayConfig.twilioSid);
            localStorage.setItem("gateway_twilio_token", gatewayConfig.twilioToken);
            localStorage.setItem("gateway_twilio_sender", gatewayConfig.twilioSender);
        }
    }, [gatewayConfig]);

    // Scenario completion
    const completeScenario = (name) => {
        setScenarios(prev => {
            const updated = { ...prev, [name]: true };
            if (!prev[name]) {
                showToastNotification(`Checklist Scenario Complete: ${name.toUpperCase()}! 🎯`);
                playSound("success");
            }
            return updated;
        });
    };

    // Toast Alert
    const showToastNotification = (msg) => {
        setToastMessage(msg);
        setTimeout(() => {
            setToastMessage("");
        }, 3000);
    };

    // Chat appenders
    const addChatMessage = (sender, text, isHtml = false, layoutType = "text", layoutData = null) => {
        const newMsg = {
            id: "msg-" + Math.random(),
            sender,
            text,
            isHtml,
            layoutType,
            layoutData,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
        };
        setChatMessages(prev => [...prev, newMsg]);
        
        if (sender === "user") {
            playSound("outgoing");
        } else if (sender === "bot" || sender === "agent") {
            playSound("incoming");
        }
    };

    // CRM Lead registration
    const registerLeadInCRM = (userData) => {
        const newLead = {
            name: userData.name,
            phone: userData.phone,
            email: userData.email,
            date: "Just Now"
        };
        setLeads(prev => [newLead, ...prev]);
        logNotification("Lead Registered", `+91 ${userData.phone}`, `Welcome greeting sent! Qualified customer lead registered: ${userData.name}`, "Delivered");
        showToastNotification(`Qualified Lead Captured: ${userData.name}!`);
    };

    // Log dispatcher notification
    const logNotification = (type, recipient, body, status = "Delivered") => {
        const log = {
            time: "Just Now",
            recipient,
            type,
            body,
            status
        };
        setNotificationLogs(prev => [log, ...prev]);
    };

    // Place Order Callback
    const placeOrder = (order) => {
        setOrders(prev => [order, ...prev]);
        showToastNotification(`New Order Received: ${order.id}! 🛍️`);
        
        // Log notification
        const msg = `✅ Order ${order.id} confirmed! Grand Total: ₹${order.total}. Thank you for shopping with Tryme Bandra!`;
        logNotification("Order Placed", order.phone ? `+91 ${order.phone}` : "Customer", msg, "Delivered");
        
        // Send real SMS
        if (order.phone) {
            sendRealWhatsAppSMS(order.phone, msg);
        }
    };

    // Send Actual SMS Gateway dispatcher
    const sendRealWhatsAppSMS = (phone, text) => {
        let cleanedPhone = phone.replace(/[+\s\(\)-]/g, "");
        if (cleanedPhone === "") return;

        const provider = gatewayConfig.provider;

        if (provider === "web") {
            const encodedText = encodeURIComponent(text);
            const waUrl = `https://wa.me/91${cleanedPhone}?text=${encodedText}`;
            window.open(waUrl, "_blank");
            showToastNotification("Opening WhatsApp Click-to-Chat redirect...");
            logNotification("WhatsApp Redirect", `+91 ${cleanedPhone}`, text, "Dispatched");
        } else if (provider === "callmebot") {
            const apikey = gatewayConfig.callmebotApikey;
            if (!apikey) {
                alert("Please configure your CallMeBot API Key in settings.");
                return;
            }
            const encodedText = encodeURIComponent(text);
            // CallMeBot requires international country code, so we prefix 91 for India
            const url = `https://api.callmebot.com/whatsapp.php?phone=91${cleanedPhone}&text=${encodedText}&apikey=${apikey}`;

            fetch(url, { mode: "no-cors" })
                .then(() => {
                    showToastNotification(`WhatsApp alert sent via CallMeBot gateway to +91 ${cleanedPhone}`);
                    logNotification("WhatsApp CallMeBot", `+91 ${cleanedPhone}`, text, "Sent");
                })
                .catch(err => {
                    console.error("CallMeBot error:", err);
                    showToastNotification("CallMeBot request initiated.");
                    logNotification("WhatsApp CallMeBot", `+91 ${cleanedPhone}`, text, "Dispatched");
                });
        } else if (provider === "twilio") {
            const sid = gatewayConfig.twilioSid;
            const token = gatewayConfig.twilioToken;
            const sender = gatewayConfig.twilioSender;

            if (!sid || !token || !sender) {
                alert("Please configure Twilio credentials in settings.");
                return;
            }
            const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
            const authHeader = "Basic " + btoa(sid + ":" + token);
            const formattedSender = sender.startsWith("whatsapp:") ? sender : `whatsapp:${sender}`;
            const formattedReceiver = `whatsapp:+91${cleanedPhone}`;

            fetch(url, {
                method: "POST",
                headers: {
                    "Authorization": authHeader,
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams({
                    From: formattedSender,
                    To: formattedReceiver,
                    Body: text
                })
            })
                .then(res => {
                    if (res.ok) {
                        showToastNotification(`WhatsApp alert sent via Twilio to +91 ${cleanedPhone}`);
                        logNotification("WhatsApp Twilio", `+91 ${cleanedPhone}`, text, "Sent");
                    } else {
                        res.json().then(data => {
                            alert(`Twilio error: ${data.message}`);
                            logNotification("WhatsApp Twilio", `+91 ${cleanedPhone}`, text, "Failed");
                        });
                    }
                })
                .catch(err => {
                    console.error("Twilio request failed:", err);
                    alert("Twilio API request failed.");
                });
        }
    };

    // End agent live chat session
    const endAgentSession = () => {
        setAgentTakeover(false);
        setFlowState("MAIN_MENU");
        addChatMessage("info", "Live session ended. Automated assistant is active.");
    };

    return (
        <div className="main-viewport" style={{ display: "flex", width: "100%", height: "100vh", overflow: "hidden", padding: "24px", gap: "24px" }}>
            {/* WhatsApp Simulator column on the left */}
            <WhatsAppSimulator
                chatMessages={chatMessages}
                addChatMessage={addChatMessage}
                flowState={flowState}
                setFlowState={setFlowState}
                user={user}
                setUser={setUser}
                cart={cart}
                setCart={setCart}
                placeOrder={placeOrder}
                activeDiscount={activeDiscount}
                setActiveDiscount={setActiveDiscount}
                activePromoCode={activePromoCode}
                setActivePromoCode={setActivePromoCode}
                isAgentTakeover={isAgentTakeover}
                endAgentSession={endAgentSession}
                registerLeadInCRM={registerLeadInCRM}
                completeScenario={completeScenario}
                sendRealWhatsAppSMS={sendRealWhatsAppSMS}
                logNotification={logNotification}
                faqs={faqs}
            />

            {/* Admin Console column on the right */}
            <AdminDashboard
                orders={orders}
                setOrders={setOrders}
                leads={leads}
                setLeads={setLeads}
                notificationLogs={notificationLogs}
                logNotification={logNotification}
                faqs={faqs}
                setFaqs={setFaqs}
                gatewayConfig={gatewayConfig}
                setGatewayConfig={setGatewayConfig}
                chatMessages={chatMessages}
                addChatMessage={addChatMessage}
                flowState={flowState}
                setFlowState={setFlowState}
                isAgentTakeover={isAgentTakeover}
                setAgentTakeover={setAgentTakeover}
                scenarios={scenarios}
                completeScenario={completeScenario}
                sendRealWhatsAppSMS={sendRealWhatsAppSMS}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                user={user}
            />

            {/* Premium ambient toast notification alert */}
            {toastMessage && (
                <div className="toast-notification" style={{
                    position: "fixed",
                    top: "32px",
                    right: "32px",
                    background: "rgba(33, 33, 33, 0.8)",
                    border: "1px solid var(--brand-primary-light)",
                    borderRadius: "8px",
                    boxShadow: "0 4px 24px rgba(0,0,0,0.5)",
                    color: "#fff",
                    padding: "12px 20px",
                    fontSize: "12.5px",
                    fontWeight: "600",
                    zIndex: 1000,
                    backdropFilter: "blur(8px)",
                    animation: "fadeIn 0.3s ease-out"
                }}>
                    <i className="fas fa-bell" style={{ color: "var(--brand-primary-light)", marginRight: "8px" }}></i>
                    {toastMessage}
                </div>
            )}
        </div>
    );
}

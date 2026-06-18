"use client";

import React from "react";

export default function GPSRouteMap() {
    return (
        <div className="gps-map-card" style={{ marginTop: "8px", padding: "8px", background: "rgba(255,255,255,0.03)", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
            <div className="tracking-map-container" style={{
                height: "120px",
                borderRadius: "6px",
                background: "#16222f",
                position: "relative",
                overflow: "hidden",
                border: "1px solid rgba(255,255,255,0.05)"
            }}>
                <svg width="100%" height="100%" style={{ opacity: 0.3, position: "absolute", top: 0, left: 0 }}>
                    {/* Hill Road */}
                    <line x1="10" y1="60" x2="290" y2="60" stroke="#fff" strokeDasharray="4" strokeWidth="4" />
                    {/* Turner Road */}
                    <line x1="80" y1="10" x2="80" y2="110" stroke="#fff" strokeDasharray="4" strokeWidth="3" />
                    {/* Carter Road */}
                    <line x1="220" y1="10" x2="220" y2="110" stroke="#fff" strokeDasharray="4" strokeWidth="3" />
                </svg>
                
                <div style={{ position: "absolute", top: "45px", left: "12px", fontSize: "8px", color: "rgba(255,255,255,0.4)", fontWeight: 600 }}>HILL ROAD</div>
                <div style={{ position: "absolute", top: "12px", left: "88px", fontSize: "8px", color: "rgba(255,255,255,0.4)", fontWeight: 600 }}>TURNER RD</div>
                <div style={{ position: "absolute", top: "12px", left: "228px", fontSize: "8px", color: "rgba(255,255,255,0.4)", fontWeight: 600 }}>CARTER RD</div>
                
                {/* Store Icon */}
                <div style={{
                    position: "absolute",
                    top: "54px",
                    left: "15px",
                    background: "var(--brand-primary)",
                    borderRadius: "50%",
                    width: "12px",
                    height: "12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 0 8px var(--brand-primary)"
                }}>
                    <i className="fas fa-store" style={{ fontSize: "6px", color: "#fff" }}></i>
                </div>
                
                {/* Customer House Icon */}
                <div style={{
                    position: "absolute",
                    top: "54px",
                    left: "250px",
                    background: "var(--color-warning)",
                    borderRadius: "50%",
                    width: "12px",
                    height: "12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 0 8px var(--color-warning)"
                }}>
                    <i className="fas fa-home" style={{ fontSize: "6px", color: "#000" }}></i>
                </div>
                
                {/* Delivery Bike Marker */}
                <div className="delivery-bike-marker" style={{
                    position: "absolute",
                    top: "48px",
                    left: "15px",
                    color: "var(--brand-primary-light)",
                    animation: "driveBike 10s linear infinite",
                    filter: "drop-shadow(0 0 4px var(--brand-primary-light))"
                }}>
                    <i className="fas fa-motorcycle" style={{ fontSize: "14px" }}></i>
                </div>
            </div>
            
            <div style={{ fontSize: "11px", marginTop: "8px", display: "flex", justifyContent: "space-between", alignItems: "center", color: "var(--text-primary)" }}>
                <span>Status: <strong style={{ color: "var(--brand-primary-light)" }}>Out for Delivery</strong></span>
                <span style={{ fontSize: "10px", background: "rgba(255,255,255,0.06)", padding: "2px 6px", borderRadius: "10px" }}>
                    <i className="far fa-clock"></i> ~10 mins
                </span>
            </div>
        </div>
    );
}

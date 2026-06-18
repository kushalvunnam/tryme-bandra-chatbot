"use client";

import React, { useEffect, useRef } from "react";
import { Chart, registerables } from "chart.js";

Chart.register(...registerables);

export function SalesChart({ salesData }) {
    const canvasRef = useRef(null);
    const chartRef = useRef(null);

    useEffect(() => {
        if (!canvasRef.current) return;

        if (chartRef.current) {
            chartRef.current.destroy();
        }

        const ctx = canvasRef.current.getContext("2d");
        chartRef.current = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Jun 12', 'Jun 13', 'Jun 14', 'Jun 15', 'Jun 16', 'Jun 17', 'Today'],
                datasets: [{
                    label: 'Sales (₹)',
                    data: salesData || [12400, 14200, 11800, 15600, 18900, 20400, 0],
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

        return () => {
            if (chartRef.current) {
                chartRef.current.destroy();
            }
        };
    }, [salesData]);

    return (
        <div style={{ height: "180px", position: "relative", width: "100%" }}>
            <canvas ref={canvasRef} />
        </div>
    );
}

export function ResolutionChart({ resolutionData }) {
    const canvasRef = useRef(null);
    const chartRef = useRef(null);

    useEffect(() => {
        if (!canvasRef.current) return;

        if (chartRef.current) {
            chartRef.current.destroy();
        }

        const ctx = canvasRef.current.getContext("2d");
        chartRef.current = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Handled by Bot', 'Escalated to Agent'],
                datasets: [{
                    data: resolutionData || [92.4, 7.6],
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

        return () => {
            if (chartRef.current) {
                chartRef.current.destroy();
            }
        };
    }, [resolutionData]);

    return (
        <div style={{ height: "180px", position: "relative", width: "100%" }}>
            <canvas ref={canvasRef} />
        </div>
    );
}

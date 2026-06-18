// lib/helpers.js - Helper utilities for audio feedback and invoice printing

export function playSound(type) {
    if (typeof window === 'undefined') return;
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

export function printInvoice(order, userPhone = "", userEmail = "") {
    if (typeof window === 'undefined') return;
    if (!order) return;
    
    const invoiceWindow = window.open("", "_blank", "width=800,height=600");
    if (!invoiceWindow) {
        alert("Pop-up blocker is preventing opening the invoice print window. Please allow popups for this site.");
        return;
    }
    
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
                    Phone: ${userPhone ? '+91 ' + userPhone : 'N/A'}<br>
                    Email: ${userEmail || 'N/A'}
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
    
    invoiceWindow.document.write(invoiceHtml);
    invoiceWindow.document.close();
}

window.generateInvitation = async () => {
    const element = document.getElementById('print-area');
    const canvas = await html2canvas(element, { backgroundColor: '#111827' });
    const img = canvas.toDataURL('image/png');
    
    const msg = ` participe da rifa *${state.config.prizeName}*!%0A📍 Link: ${window.location.href.split('#')[0]}%0A%0AConfira a situação atual:`;
    const wa = `https://wa.me/?text=${msg}`;
    
    const win = window.open('', '_blank', 'width=600,height=800,scrollbars=yes,resizable=yes');
    win.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>Convite da Rifa</title>
        <meta charset="utf-8">
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
                background: #111827;
                color: #fff;
                margin: 0;
                padding: 20px;
                text-align: center;
            }
            .container {
                max-width: 500px;
                margin: 0 auto;
            }
            h3 {
                font-size: 1.5rem;
                margin-bottom: 20px;
                color: #f3f4f6;
            }
            .prize-image {
                max-width: 100%;
                border: 2px solid #333;
                border-radius: 15px;
                margin-bottom: 20px;
            }
            .whatsapp-btn {
                background: #25d366;
                color: #fff;
                padding: 15px 30px;
                border-radius: 10px;
                text-decoration: none;
                font-weight: bold;
                font-size: 1.2rem;
                display: inline-block;
                margin: 20px 0;
                transition: background 0.3s;
            }
            .whatsapp-btn:hover {
                background: #128c7e;
            }
            .link-container {
                background: #1f2937;
                padding: 15px;
                border-radius: 10px;
                margin: 20px 0;
            }
            .link-text {
                color: #25d366;
                word-break: break-all;
                font-size: 0.9rem;
            }
            .instructions {
                color: #9ca3af;
                font-size: 0.9rem;
                margin-top: 20px;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <h3>🎉 Compartilhe esta rifa com seus amigos!</h3>
            <p>Participe da rifa <strong>${state.config.prizeName}</strong></p>
            
            <img src="${state.config.prizeImage}" alt="Prêmio" class="prize-image" style="width: 100%; max-width: 300px; height: auto;">
            
            <h4>Situação atual da rifa:</h4>
            <img src="${img}" style="width: 100%; max-height: 300px; border: 2px solid #333; border-radius: 15px; margin: 15px 0;">
            
            <a href="${wa}" class="whatsapp-btn">📤 COMPARTILHAR VIA WHATSAPP</a>
            
            <div class="link-container">
                <p>Ou copie este link para compartilhar:</p>
                <p class="link-text">${window.location.href.split('#')[0]}</p>
            </div>
            
            <p class="instructions">
                Clique no botão acima para enviar via WhatsApp<br>
                ou copie o link e compartilhe onde desejar
            </p>
        </div>
    </body>
    </html>`);
    win.document.close();
};
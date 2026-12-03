function copiarTexto(txt) {
    if (!txt) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(function () { fallbackCopiar(txt); });
    } else fallbackCopiar(txt);
}
function fallbackCopiar(txt) {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { }
    document.body.removeChild(ta);
}
function pegarTexto(cb) {
    if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then(cb).catch(function () { modalPegarManual(cb); });
    } else modalPegarManual(cb);
}
function modalPegarManual(cb) {
    var overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;';
    overlay.innerHTML = '<div style="background:#fff;padding:20px;border-radius:8px;width:420px;">' +
        '<p style="margin-top:0;">Pega aquí el texto y pulsa Enviar:</p>' +
        '<textarea id="txtPegarManual" rows="4" style="width:100%;box-sizing:border-box;"></textarea>' +
        '<div style="margin-top:10px;">' +
        '<button id="btnEnviarPegar" class="btn-add" style="margin-right:8px;">Enviar al terminal</button>' +
        '<button id="btnCancelPegar" class="btn-del" style="background:#555;">Cancelar</button></div></div>';
    document.body.appendChild(overlay);
    document.getElementById('btnEnviarPegar').addEventListener('click', function () {
        var t = document.getElementById('txtPegarManual').value;
        document.body.removeChild(overlay); cb(t);
    });
    document.getElementById('btnCancelPegar').addEventListener('click', function () { document.body.removeChild(overlay); });
    document.getElementById('txtPegarManual').focus();
}

function abrirAccesoRemoto(tipo, ip, nombreSwitch, equipoId) {
    if (!ip) return;
    if (tipo === 'web') {
        var htmlW = '<p style="margin-bottom:12px;">¿Por qué protocolo responde <strong>' + esc(nombreSwitch || ip) + '</strong>?</p>';
        htmlW += '<label>Puerto (opcional, ej: 8080)</label>';
        htmlW += '<input type="text" id="webPort" placeholder="vacío = puerto estándar">';
        htmlW += '<div style="margin-top:14px;">';
        htmlW += '<button class="btn-add" id="btnWebHttps" style="background:#27ae60;margin-right:8px;">🔒 Abrir HTTPS</button>';
        htmlW += '<button class="btn-add" id="btnWebHttp" style="background:#2980b9;">🌐 Abrir HTTP</button>';
        htmlW += '</div>';
        htmlW += '<button class="btn-del" id="btnCerrarWeb" style="margin-top:10px;background:#555;">Cerrar</button>';
        abrirModal('🌐 Admin Web de ' + esc(nombreSwitch || ip), htmlW);
        document.getElementById('btnWebHttps').addEventListener('click', function () {
            var p = val('webPort'); window.open('https://' + ip + (p ? ':' + p : ''), '_blank');
        });
        document.getElementById('btnWebHttp').addEventListener('click', function () {
            var p = val('webPort'); window.open('http://' + ip + (p ? ':' + p : ''), '_blank');
        });
        document.getElementById('btnCerrarWeb').addEventListener('click', cerrarModal);
        return;
    }
    if (tipo === 'ssh') { abrirConsolaSSH(ip, nombreSwitch || '', equipoId || ''); return; }
    if (tipo === 'telnet') {
        var cmdT = 'telnet ' + ip;
        var modalHtmlT = '<p>Copia este comando:</p>';
        modalHtmlT += '<div style="background:#1e1e1e;color:#0f0;padding:12px;font-family:monospace;border-radius:4px;">' + esc(cmdT) + '</div>';
        modalHtmlT += '<button class="btn-add" id="btnCopiarCmdT" style="margin-top:12px;">📋 Copiar</button>';
        modalHtmlT += '<button class="btn-del" id="btnCerrarCmdT" style="margin-top:8px;background:#555;">Cerrar</button>';
        abrirModal('📟 Telnet a ' + esc(nombreSwitch || ip), modalHtmlT);
        document.getElementById('btnCopiarCmdT').addEventListener('click', function () { copiarTexto(cmdT); this.textContent = '✔ Copiado'; });
        document.getElementById('btnCerrarCmdT').addEventListener('click', cerrarModal);
    }
}

function abrirConsolaSSH(ip, nombreSwitch, equipoId) {
    var loginHtml = '<div class="login-ssh">';
    loginHtml += '<h3 style="margin-top:0;">🔐 Acceso SSH a ' + esc(nombreSwitch) + '</h3>';
    loginHtml += '<p style="color:#555;font-size:12px;">IP: ' + esc(ip) + '</p>';
    loginHtml += '<label>Usuario:</label>';
    loginHtml += '<input type="text" id="sshUser" placeholder="admin" autocomplete="off">';
    loginHtml += '<label>Contraseña:</label>';
    loginHtml += '<input type="password" id="sshPass" autocomplete="off">';
    loginHtml += '<p id="sshMsgErr" style="color:red;font-size:12px;margin-top:10px;"></p>';
    loginHtml += '<div style="margin-top:18px;">';
    loginHtml += '<button class="btn-add" id="btnConectarSSH" style="margin-right:8px;">Conectar</button>';
    loginHtml += '<button class="btn-del" id="btnCancelarSSH" style="background:#555;">Cancelar</button>';
    loginHtml += '</div></div>';
    abrirModal('SSH — ' + esc(nombreSwitch), loginHtml);
    document.getElementById('btnCancelarSSH').addEventListener('click', cerrarModal);
    var btnConectar = document.getElementById('btnConectarSSH');
    btnConectar.addEventListener('click', function () {
        var user = document.getElementById('sshUser').value.trim();
        var pass = document.getElementById('sshPass').value;
        var err = document.getElementById('sshMsgErr');
        if (!user || !pass) { err.textContent = 'Usuario y contraseña obligatorios.'; return; }
        iniciarTerminalSSH(ip, user, pass, nombreSwitch, equipoId);
    });
    document.getElementById('sshPass').addEventListener('keydown', function (e) { if (e.key === 'Enter') btnConectar.click(); });
    document.getElementById('sshUser').focus();
}

function iniciarTerminalSSH(ip, user, pass, nombreSwitch, equipoId) {
    var caja = document.getElementById('modalCuerpo').parentElement;
    caja.style.width = '95vw'; caja.style.maxWidth = '1400px'; caja.style.height = '92vh'; caja.style.maxHeight = '95vh';
    var cuerpo = document.getElementById('modalCuerpo');
    cuerpo.style.padding = '0'; cuerpo.style.overflow = 'hidden';
    cuerpo.innerHTML =
        '<div class="modal-terminal">' +
        '<div class="barra-superior">' +
        '<span class="titulo">🔐 ' + esc(nombreSwitch) + ' — ' + esc(ip) + '</span>' +
        '<span class="hint-ssh">Selecciona + Ctrl+C copia · Ctrl+V pega</span>' +
        '<button id="btnCerrarTerm">✕ Cerrar</button>' +
        '</div>' +
        '<div id="xterm-container"></div>' +
        '</div>';
    var term = new Terminal({
        cursorBlink: true, fontSize: 15, fontFamily: 'Consolas, "Courier New", monospace',
        theme: { background: '#1e1e1e', foreground: '#0f0', cursor: '#0f0' }, scrollback: 5000
    });
    var fitAddon = new FitAddon.FitAddon();
    term.loadAddon(fitAddon);
    term.open(document.getElementById('xterm-container'));
    setTimeout(function () { fitAddon.fit(); term.focus(); }, 120);
    term.writeln('\x1b[36mConectando a ' + esc(ip) + '...\x1b[0m');
    var socket = io({ path: '/ssh-proxy', transports: ['websocket', 'polling'] });
    socket.on('connect', function () {
        socket.emit('ssh-connect', { host: ip, port: 22, user: user, pass: pass, equipoId: equipoId || '', usuarioSistema: nombreUsuario || 'desconocido' });
    });
    socket.on('ssh-ready', function () { term.writeln('\x1b[32m✔ Conexión establecida.\x1b[0m\r\n'); term.focus(); });
    socket.on('ssh-data', function (data) { term.write(data); });
    socket.on('ssh-error', function (msg) {
        term.writeln('\r\n\x1b[31m❌ ' + esc(msg) + '\x1b[0m');
        setTimeout(function () { cerrarModal(); socket.disconnect(); }, 3000);
    });
    socket.on('ssh-close', function (msg) {
        term.writeln('\r\n\x1b[33m' + esc(msg) + '\x1b[0m');
        setTimeout(function () {
            if (document.getElementById('modal').style.display === 'flex') { socket.disconnect(); term.dispose(); cerrarModal(); }
        }, 2500);
    });
    term.onData(function (data) { socket.emit('ssh-input', data); });
    term.attachCustomKeyEventHandler(function (ev) {
        if (ev.type !== 'keydown') return true;
        var k = (ev.key || '').toLowerCase();
        if (ev.ctrlKey && (k === 'c') && !ev.shiftKey) {
            if (term.hasSelection()) { copiarTexto(term.getSelection()); ev.preventDefault(); return false; }
            return true;
        }
        if (ev.ctrlKey && (k === 'v') && !ev.shiftKey) { pegarTexto(function (txt) { if (txt) socket.emit('ssh-input', txt); }); ev.preventDefault(); return false; }
        if (ev.ctrlKey && ev.shiftKey && k === 'c') { copiarTexto(term.getSelection()); ev.preventDefault(); return false; }
        if (ev.ctrlKey && ev.shiftKey && k === 'v') { pegarTexto(function (txt) { if (txt) socket.emit('ssh-input', txt); }); ev.preventDefault(); return false; }
        return true;
    });
    var onResize = function () { try { fitAddon.fit(); socket.emit('ssh-resize', { cols: term.cols, rows: term.rows }); } catch (e) { } };
    window.addEventListener('resize', onResize);
    document.getElementById('btnCerrarTerm').addEventListener('click', function () {
        window.removeEventListener('resize', onResize);
        socket.disconnect(); try { term.dispose(); } catch (e) { } cerrarModal();
    });
}
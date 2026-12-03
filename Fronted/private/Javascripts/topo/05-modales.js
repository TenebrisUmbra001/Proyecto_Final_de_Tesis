function abrirModal(titulo, contenido) {
    var modal = document.getElementById('modal');
    var caja = document.getElementById('modalCuerpo').parentElement;
    var cuerpo = document.getElementById('modalCuerpo');
    caja.style.width = '500px'; caja.style.maxWidth = '90%'; caja.style.maxHeight = '90vh'; caja.style.height = '';
    cuerpo.style.padding = '20px'; cuerpo.style.overflowY = 'auto';
    document.getElementById('modalTitulo').textContent = titulo;
    cuerpo.innerHTML = contenido;
    modal.style.display = 'flex';
}
function cerrarModal() {
    document.getElementById('modal').style.display = 'none';
    var caja = document.getElementById('modalCuerpo').parentElement;
    caja.style.width = '500px'; caja.style.maxWidth = '90%'; caja.style.maxHeight = '90vh'; caja.style.height = '';
    var cuerpo = document.getElementById('modalCuerpo');
    cuerpo.style.padding = '20px'; cuerpo.style.overflowY = 'auto';
}

function mostrarFormulario(tipo, padre) {
    var nombres = { 'unidad': 'UNIDAD', 'edificio': 'EDIFICIO', 'local': 'LOCAL', 'equipo': 'EQUIPO DE RED', 'servicio': 'SERVICIO', 'pc': 'PC' };
    var html = '<p id="msgError" style="color:red;font-size:12px;"></p>';
    if (tipo === 'equipo') {
        html += '<h4 style="border-bottom:2px solid #0f3460;padding-bottom:5px;margin-bottom:10px;">— Datos generales del equipo —</h4>';
        html += '<label>PR / Código *</label><input type="text" id="fPR" placeholder="Ej: SW-001">';
        html += '<label>Sello</label><input type="text" id="fSello">';
        html += '<label>Marca *</label><input type="text" id="fMarca" placeholder="Ej: Cisco, Huawei">';
        html += '<label>Modelo *</label><input type="text" id="fModelo" placeholder="Ej: Catalyst 2960">';
        html += '<label>Descripción *</label><input type="text" id="fDescripcion" placeholder="Nombre visible en el mapa">';
        html += '<label>Ubicación</label><input type="text" id="fUbic" value="' + ubicacionActual() + '" readonly>';
        html += '<h4 style="border-bottom:2px solid #0f3460;padding-bottom:5px;margin:15px 0 10px 0;">— Tipo de equipo —</h4>';
        html += '<label>Tipo</label><select id="fTipo"><option value="switch">Switch</option><option value="modem">Modem</option><option value="transceiver">Transceiver</option></select>';
        html += '<div id="secSwitch" style="margin-top:10px;padding:10px;background:#f0f4f8;border-radius:6px;">';
        html += '<h4 style="margin-bottom:8px;color:#0f3460;">Datos del switch</h4>';
        html += '<label>IP *</label><input type="text" id="fIP" value="192.168.1.">';
        html += '<label>Tipo de gestión</label><select id="fTipoGestion"><option>SSH</option><option>Telnet</option><option>Web</option><option>No gestionable</option></select>';
        html += '<label>Velocidad de enlace</label><select id="fVelEnlace">' + opcionesVel('1 Gbps') + '</select>';
        html += '<label>Puertos de fibra</label><input type="number" id="fPuertosFibra" value="0" min="0">';
        html += '<label>Puertos ethernet</label><input type="number" id="fPuertosEth" value="24" min="0">';
        html += '</div>';
        html += '<div id="secModem" style="display:none;margin-top:10px;padding:10px;background:#f0f4f8;border-radius:6px;">';
        html += '<h4 style="margin-bottom:8px;color:#0f3460;">Datos del modem</h4>';
        html += '<label>Puertos ethernet</label><input type="number" id="fPuertosEthModem" value="1" min="0">';
        html += '<label style="margin-top:8px;"><input type="checkbox" id="fAdsl"> Usa ADSL</label>';
        html += '</div>';
        html += '<div id="secTrans" style="display:none;margin-top:10px;padding:10px;background:#f0f4f8;border-radius:6px;">';
        html += '<p style="color:#555;">Los transceiver no requieren datos adicionales.</p></div>';
        html += '<label>Prioridad de alertas</label><select id="fPrioridad">' + opcionesPrioridad('baja') + '</select>';
        html += '<label>Modo de monitoreo</label><select id="fMonitoreo"><option value="ping">Ping / SSH (normal)</option><option value="inferido">Inferido (switch cascada / sin gestión)</option><option value="ninguno">No monitorear (almacén / inactivo)</option></select>';
    }
    else if (tipo === 'servicio') {
        html += '<label>Tipo de servicio</label><select id="fTipoServ"><option value="bd">Base de datos</option><option value="dns">DNS</option><option value="firewall">Firewall</option><option value="servidor">Servidor</option></select>';
        html += '<label>Descripción *</label><input type="text" id="fDescripcion">';
        html += '<label>IP *</label><input type="text" id="fIP" value="192.168.1.">';
        html += '<label>Prioridad de alertas</label><select id="fPrioridad">' + opcionesPrioridad('baja') + '</select>';
    }
    else if (tipo === 'pc') {
        html += '<h4 style="border-bottom:2px solid #0f3460;padding-bottom:5px;margin-bottom:10px;">— Datos de la PC —</h4>';
        html += '<label>PR / Código *</label><input type="text" id="fPR" placeholder="Ej: PC-001">';
        html += '<label>Descripción *</label><input type="text" id="fDescripcion" placeholder="Ej: PC Contabilidad">';
        html += '<label>IP *</label><input type="text" id="fIP" placeholder="Ej: 192.168.1.100">';
        html += '<label>Sistemas que atiende</label><textarea id="fSistemas" rows="3" placeholder="Ej: Sistema Contable, ERP"></textarea>';
        html += '<label>Prioridad de alertas</label><select id="fPrioridad">' + opcionesPrioridad('baja') + '</select>';
        html += '<p style="margin-top:10px;color:#555;font-size:12px;">Luego usa 🔌 Conectar para enlazarla a un switch.</p>';
    }
    else html += '<label>Nombre *</label><input type="text" id="fDescripcion">';

    abrirModal('Nuevo: ' + nombres[tipo], html);

    var selTipo = document.getElementById('fTipo');
    if (selTipo) {
        selTipo.addEventListener('change', function () {
            document.getElementById('secSwitch').style.display = (this.value === 'switch') ? 'block' : 'none';
            document.getElementById('secModem').style.display = (this.value === 'modem') ? 'block' : 'none';
            document.getElementById('secTrans').style.display = (this.value === 'transceiver') ? 'block' : 'none';
        });
    }

    var botones = '<div style="margin-top:20px;"><button class="btn-add" id="btnConfirmarCrear" style="margin-right:8px;">Crear</button><button class="btn-del" id="btnCancelarCrear">Cancelar</button></div>';
    document.getElementById('modalCuerpo').innerHTML += botones;
    document.getElementById('btnCancelarCrear').addEventListener('click', cerrarModal);
    document.getElementById('btnConfirmarCrear').addEventListener('click', function () {
        var err = document.getElementById('msgError');
        err.textContent = '';
        var descripcion = val('fDescripcion');
        if (!descripcion) { err.textContent = 'La descripción es obligatoria.'; return; }
        var obj = null;
        var t = tamanosPorTipo(tipo);
        if (tipo === 'equipo') {
            var tipoFinal = document.getElementById('fTipo').value;
            var pr = val('fPR'), marca = val('fMarca'), modelo = val('fModelo');
            if (!pr || !marca || !modelo) { err.textContent = 'PR, marca y modelo son obligatorios (*).'; return; }
            var modoMon = val('fMonitoreo') || 'ping';
            if (tipoFinal === 'switch' && modoMon !== 'ninguno') {
                if (!validarIP(val('fIP'))) { err.textContent = 'IP inválida. Formato esperado: 192.168.1.10'; return; }
                if (ipYaExiste(val('fIP'), null)) { err.textContent = 'La IP ' + val('fIP') + ' ya está en uso en este municipio.'; return; }
            }
            t = tamanosPorTipo(tipoFinal);
            obj = {
                id: tipoFinal + '-' + Date.now(), tipo: tipoFinal, descripcion: descripcion, nombre: descripcion,
                pr: pr, sello: val('fSello'), marca: marca, modelo: modelo,
                fecha_instalacion: new Date().toISOString(), ubicacion: val('fUbic'),
                prioridad: val('fPrioridad') || 'baja',
                x: 50 + Math.floor(Math.random() * 150), y: 50 + Math.floor(Math.random() * 100),
                width: t.w, height: t.h
            };
            if (tipoFinal === 'switch') {
                obj.ip = val('fIP');
                obj.tipo_gestion = val('fTipoGestion');
                obj.gestionable = (obj.tipo_gestion !== 'No gestionable');
                obj.velocidad_enlace = val('fVelEnlace');
                obj.puertos_fibra = parseInt(val('fPuertosFibra'), 10) || 0;
                obj.puertos_fibra_en_uso = 0;
                obj.puertos_ethernet = parseInt(val('fPuertosEth'), 10) || 0;
                obj.puertos_ethernet_en_uso = 0;
            }
            if (tipoFinal === 'modem') {
                obj.puerto_ethernet = parseInt(val('fPuertosEthModem'), 10) || 0;
                obj.puerto_ethernet_en_uso = 0;
                obj.usa_adsl = document.getElementById('fAdsl').checked;
            }
            obj.monitoreo = val('fMonitoreo') || 'ping';
        }
        else if (tipo === 'servicio') {
            var tipoServ = document.getElementById('fTipoServ').value;
            if (!validarIP(val('fIP'))) { err.textContent = 'IP inválida. Formato esperado: 192.168.1.10'; return; }
            if (ipYaExiste(val('fIP'), null)) { err.textContent = 'La IP ' + val('fIP') + ' ya está en uso en este municipio.'; return; }
            t = tamanosPorTipo(tipoServ);
            obj = { id: tipoServ + '-' + Date.now(), tipo: tipoServ, descripcion: descripcion, nombre: descripcion, ip: val('fIP'), prioridad: val('fPrioridad') || 'baja', x: 50 + Math.floor(Math.random() * 150), y: 50 + Math.floor(Math.random() * 100), width: t.w, height: t.h };
        }
        else if (tipo === 'pc') {
            var prPC = val('fPR'), ipPC = val('fIP');
            if (!prPC) { err.textContent = 'El PR es obligatorio (*).'; return; }
            if (!validarIP(ipPC)) { err.textContent = 'IP inválida. Formato esperado: 192.168.1.100'; return; }
            if (ipYaExiste(ipPC, null)) { err.textContent = 'La IP ' + ipPC + ' ya está en uso en este municipio.'; return; }
            t = tamanosPorTipo('pc');
            obj = { id: 'pc-' + Date.now(), tipo: 'pc', descripcion: descripcion, nombre: descripcion, pr: prPC, ip: ipPC, sistemas_atiende: val('fSistemas'), prioridad: val('fPrioridad') || 'baja', x: 60 + Math.floor(Math.random() * 150), y: 60 + Math.floor(Math.random() * 100), width: t.w, height: t.h };
        }
        else {
            obj = { id: tipo + '-' + Date.now(), tipo: tipo, descripcion: descripcion, nombre: descripcion, x: (tipo === 'unidad') ? 40 : 50, y: 40, width: t.w, height: t.h };
        }
        pushEnPadre(padre, obj);
        cerrarModal();
        renderizar(); guardar();
        seleccionar(obj);
    });
}

function mostrarFormularioConexion(a, b) {
    var nombreA = a.descripcion || a.nombre;
    var nombreB = b.descripcion || b.nombre;
    var hayPC = esPC(a.tipo) || esPC(b.tipo);
    if (esPC(a.tipo) && esPC(b.tipo)) {
        abrirModal('🔌 CONEXIÓN INVÁLIDA', '<p style="color:red;">No se puede conectar una PC directamente con otra PC. Una PC se conecta a un switch o modem.</p><button class="btn-del" id="btnCerrarErr" style="margin-top:15px;">Cerrar</button>');
        document.getElementById('btnCerrarErr').addEventListener('click', cerrarModal);
        return;
    }
    var pc = null, otro = null;
    if (hayPC) {
        pc = esPC(a.tipo) ? a : b;
        otro = esPC(a.tipo) ? b : a;
        if (!esEquipo(otro.tipo)) {
            abrirModal('🔌 CONEXIÓN INVÁLIDA', '<p style="color:red;">La PC solo puede conectarse a un switch o un modem, no a: ' + esc(otro.descripcion || otro.nombre) + '.</p><button class="btn-del" id="btnCerrarErr" style="margin-top:15px;">Cerrar</button>');
            document.getElementById('btnCerrarErr').addEventListener('click', cerrarModal);
            return;
        }
        if (pcYaConectada(pc.id, null)) {
            abrirModal('🔌 CONEXIÓN INVÁLIDA', '<p style="color:red;">La PC "' + esc(pc.descripcion || pc.nombre) + '" ya tiene una conexión. Elimínala primero.</p><button class="btn-del" id="btnCerrarErr" style="margin-top:15px;">Cerrar</button>');
            document.getElementById('btnCerrarErr').addEventListener('click', cerrarModal);
            return;
        }
    }
    var html = '<p id="msgErrorCon" style="color:red;font-size:12px;"></p>';
    html += '<p><strong>Desde:</strong> ' + esc(nombreA) + '</p>';
    html += '<p><strong>Hasta:</strong> ' + esc(nombreB) + '</p>';
    if (hayPC) {
        html += '<label>Medio</label><select id="fTipoCon" disabled><option value="Ethernet" selected>Ethernet (obligatorio para PC)</option></select>';
        var velBasePC = (otro.tipo === 'switch') ? (otro.velocidad_enlace || '1 Gbps') : '100 Mbps';
        html += '<label>Velocidad</label><select id="fVelCon">' + opcionesVelFiltradas(velBasePC, '100 Mbps') + '</select>';
        html += '<label>Puerto en ' + esc(otro.descripcion || otro.nombre) + ' *</label><input type="number" id="fPuertoEq" min="1">';
    } else {
        html += '<label>Medio</label><select id="fTipoCon"><option value="FO">Fibra óptica (FO)</option><option value="Ethernet">Ethernet</option></select>';
        var velMax = '100 Gbps';
        if (a.tipo === 'switch' && a.velocidad_enlace) velMax = a.velocidad_enlace;
        if (b.tipo === 'switch' && b.velocidad_enlace && VEL_MBPS[b.velocidad_enlace] < VEL_MBPS[velMax]) velMax = b.velocidad_enlace;
        html += '<label>Velocidad</label><select id="fVelCon">' + opcionesVelFiltradas(velMax, '1 Gbps') + '</select>';
        if (esEquipo(a.tipo)) html += '<label>Puerto en ' + esc(nombreA) + '</label><input type="number" id="fPuertoA" min="1">';
        if (esEquipo(b.tipo)) html += '<label>Puerto en ' + esc(nombreB) + '</label><input type="number" id="fPuertoB" min="1">';
    }
    abrirModal('🔌 NUEVA CONEXIÓN', html);
    var botones = '<div style="margin-top:20px;"><button class="btn-add" id="btnConfirmarCon" style="margin-right:8px;">Crear conexión</button><button class="btn-del" id="btnCancelarCon">Cancelar</button></div>';
    document.getElementById('modalCuerpo').innerHTML += botones;
    document.getElementById('btnCancelarCon').addEventListener('click', cerrarModal);
    document.getElementById('btnConfirmarCon').addEventListener('click', function () {
        var err = document.getElementById('msgErrorCon');
        var medio = document.getElementById('fTipoCon').value;
        var vel = document.getElementById('fVelCon').value;
        if (hayPC) {
            medio = 'Ethernet';
            var puerto = parseInt(val('fPuertoEq'), 10);
            if (!puerto || !puertoDisponible(otro, medio, puerto)) { err.textContent = 'Puerto inválido en ' + (otro.descripcion || otro.nombre) + '.'; return; }
            if (puertoUsadoEnEquipo(otro.id, puerto, null, medio)) { err.textContent = 'El puerto ' + puerto + ' (' + medio + ') ya está ocupado por otra conexión en ' + (otro.descripcion || otro.nombre) + '.'; return; }
            if (otro.tipo === 'switch' && VEL_MBPS[vel] > VEL_MBPS[otro.velocidad_enlace || '100 Gbps']) { err.textContent = 'Velocidad ' + vel + ' excede la del switch (' + otro.velocidad_enlace + ').'; return; }
            var puertoDesde = esEquipo(a.tipo) ? puerto : null;
            var puertoHasta = esEquipo(b.tipo) ? puerto : null;
            datos.conexiones.push({ id: 'con-' + Date.now(), desde: a.id, hasta: b.id, tipo: medio, velocidad: vel, puertoDesde: puertoDesde, puertoHasta: puertoHasta });
            sumarPuertoEnUso(otro, medio, 1);
            cerrarModal(); guardar(); renderizar();
            return;
        }
        var elA = document.getElementById('fPuertoA');
        var elB = document.getElementById('fPuertoB');
        var pA = elA ? parseInt(elA.value, 10) : null;
        var pB = elB ? parseInt(elB.value, 10) : null;
        if (!puertoDisponible(a, medio, pA)) { err.textContent = 'El puerto ' + pA + ' no existe en ' + nombreA + ' para ' + medio + '.'; return; }
        if (!puertoDisponible(b, medio, pB)) { err.textContent = 'El puerto ' + pB + ' no existe en ' + nombreB + ' para ' + medio + '.'; return; }
        if (puertoUsadoEnEquipo(a.id, pA, null, medio)) { err.textContent = 'El puerto ' + pA + ' (' + medio + ') ya está ocupado por otra conexión en ' + nombreA + '.'; return; }
        if (puertoUsadoEnEquipo(b.id, pB, null, medio)) { err.textContent = 'El puerto ' + pB + ' (' + medio + ') ya está ocupado por otra conexión en ' + nombreB + '.'; return; }
        if (a.tipo === 'switch' && VEL_MBPS[vel] > VEL_MBPS[a.velocidad_enlace || '100 Gbps']) { err.textContent = 'Velocidad ' + vel + ' excede la del switch ' + nombreA + ' (' + a.velocidad_enlace + ')'; return; }
        if (b.tipo === 'switch' && VEL_MBPS[vel] > VEL_MBPS[b.velocidad_enlace || '100 Gbps']) { err.textContent = 'Velocidad ' + vel + ' excede la del switch ' + nombreB + ' (' + b.velocidad_enlace + ')'; return; }
        datos.conexiones.push({ id: 'con-' + Date.now(), desde: a.id, hasta: b.id, tipo: medio, velocidad: vel, puertoDesde: pA, puertoHasta: pB });
        sumarPuertoEnUso(a, medio, 1);
        sumarPuertoEnUso(b, medio, 1);
        cerrarModal(); guardar(); renderizar();
    });
}

function mostrarModalEdicion(obj) {
    var nombreActual = obj.descripcion || obj.nombre || '';
    var html = '<p id="msgErrorEdit" style="color:red;font-size:12px;"></p>';
    html += '<h4 style="border-bottom:2px solid #0f3460;padding-bottom:5px;margin-bottom:10px;">— Datos generales —</h4>';
    html += '<label>Descripción *</label><input type="text" id="eDescripcion" value="' + esc(nombreActual) + '">';
    html += '<label>PR / Código</label><input type="text" id="ePR" value="' + esc(obj.pr || '') + '">';
    if (esEquipo(obj.tipo)) {
        html += '<label>Sello</label><input type="text" id="eSello" value="' + esc(obj.sello || '') + '">';
        html += '<label>Marca *</label><input type="text" id="eMarca" value="' + esc(obj.marca || '') + '">';
        html += '<label>Modelo *</label><input type="text" id="eModelo" value="' + esc(obj.modelo || '') + '">';
        html += '<label>Fecha instalación</label><input type="text" readonly value="' + (obj.fecha_instalacion ? esc(obj.fecha_instalacion.substring(0, 10)) : '') + '">';
        html += '<label>Ubicación</label><input type="text" readonly value="' + esc(obj.ubicacion || '') + '">';
    }
    if (obj.tipo === 'switch') {
        var usados = puertosUsadosReales(obj);
        html += '<h4 style="border-bottom:2px solid #0f3460;padding-bottom:5px;margin:15px 0 10px 0;">— Datos del switch —</h4>';
        html += '<label>IP *</label><input type="text" id="eIP" value="' + esc(obj.ip || '') + '">';
        html += '<label>Tipo de gestión</label><select id="eTipoGestion">' + ['SSH', 'Telnet', 'Web', 'No gestionable'].map(function (g) { return '<option' + (obj.tipo_gestion === g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select>';
        html += '<label>Velocidad de enlace</label><select id="eVelEnlace">' + opcionesVel(obj.velocidad_enlace) + '</select>';
        html += '<label>Puertos de fibra</label><input type="number" id="ePuertosFibra" value="' + (obj.puertos_fibra || 0) + '">';
        html += '<label>Puertos ethernet</label><input type="number" id="ePuertosEth" value="' + (obj.puertos_ethernet || 0) + '">';
        html += '<p style="font-size:11px;color:#555;">En uso: ' + usados.fibraCount + ' fibra / ' + usados.ethCount + ' ethernet. Puerto más alto usado: fibra ' + usados.fibraMax + ' / ethernet ' + usados.ethMax + '.</p>';
    }
    if (obj.tipo === 'modem') {
        var usadosM = puertosUsadosReales(obj);
        html += '<h4 style="border-bottom:2px solid #0f3460;padding-bottom:5px;margin:15px 0 10px 0;">— Datos del modem —</h4>';
        html += '<label>Puertos ethernet</label><input type="number" id="ePuertosEthModem" value="' + (obj.puerto_ethernet || 0) + '">';
        html += '<label style="margin-top:8px;"><input type="checkbox" id="eAdsl"' + (obj.usa_adsl ? ' checked' : '') + '> Usa ADSL</label>';
        html += '<p style="font-size:11px;color:#555;">Puerto más alto usado: ethernet ' + usadosM.ethMax + '.</p>';
    }
    if (esPC(obj.tipo) || esServicio(obj.tipo)) html += '<label>IP *</label><input type="text" id="eIP" value="' + esc(obj.ip || '') + '">';
    if (esPC(obj.tipo)) html += '<label>Sistemas que atiende</label><textarea id="eSistemas" rows="3">' + esc(obj.sistemas_atiende || '') + '</textarea>';
    if (esEquipo(obj.tipo) || esServicio(obj.tipo) || esPC(obj.tipo)) html += '<label>Prioridad de alertas</label><select id="ePrioridad">' + opcionesPrioridad(obj.prioridad || 'baja') + '</select>';
    if (esEquipo(obj.tipo)) {
        html += '<label>Modo de monitoreo</label><select id="eMonitoreo"><option value="ping"' + ((obj.monitoreo || 'ping') === 'ping' ? ' selected' : '') + '>Ping / SSH (normal)</option><option value="inferido"' + (obj.monitoreo === 'inferido' ? ' selected' : '') + '>Inferido (switch cascada / sin gestión)</option><option value="ninguno"' + (obj.monitoreo === 'ninguno' ? ' selected' : '') + '>No monitorear (almacén / inactivo)</option></select>';
    }
    html += '<div style="margin-top:20px;"><button class="btn-add" id="btnActualizar" style="margin-right:8px;">💾 Actualizar</button><button class="btn-del" id="btnEliminarModal">🗑️ Eliminar</button></div>';
    html += '<button class="btn-del" id="btnCerrarModal" style="margin-top:10px;background:#555;">Cerrar sin guardar</button>';
    abrirModal('✏️ Editar: ' + esc(nombreActual), html);
    document.getElementById('btnCerrarModal').addEventListener('click', cerrarModal);
    document.getElementById('btnActualizar').addEventListener('click', function () {
        var err = document.getElementById('msgErrorEdit');
        err.textContent = '';
        var cambios = {};
        var nDesc = val('eDescripcion');
        if (!nDesc) { err.textContent = 'La descripción es obligatoria.'; return; }
        if (nDesc !== nombreActual) cambios.descripcion = nDesc;
        if (val('ePR') !== (obj.pr || '')) cambios.pr = val('ePR');
        if (esEquipo(obj.tipo)) {
            if (val('eSello') !== (obj.sello || '')) cambios.sello = val('eSello');
            var nMarca = val('eMarca'), nModelo = val('eModelo');
            if (!nMarca || !nModelo) { err.textContent = 'Marca y modelo son obligatorios.'; return; }
            if (nMarca !== (obj.marca || '')) cambios.marca = nMarca;
            if (nModelo !== (obj.modelo || '')) cambios.modelo = nModelo;
        }
        var eIP = document.getElementById('eIP');
        if (eIP) {
            var nIP = eIP.value.trim();
            if (nIP !== (obj.ip || '')) {
                var modoMon = val('eMonitoreo') || obj.monitoreo || 'ping';
                if (modoMon !== 'ninguno') {
                    if (!validarIP(nIP)) { err.textContent = 'IP inválida.'; return; }
                    if (ipYaExiste(nIP, obj.id)) { err.textContent = 'La IP ' + nIP + ' ya está en uso.'; return; }
                }
                cambios.ip = nIP;
            }
        }
        if (obj.tipo === 'switch') {
            var usados2 = puertosUsadosReales(obj);
            var nFibra = parseInt(val('ePuertosFibra'), 10) || 0;
            var nEth = parseInt(val('ePuertosEth'), 10) || 0;
            if (nFibra !== (obj.puertos_fibra || 0)) {
                if (nFibra < usados2.fibraMax) { err.textContent = 'No puede reducir los puertos de fibra a ' + nFibra + ': hay una conexión usando el puerto ' + usados2.fibraMax + '.'; return; }
                if (nFibra < (obj.puertos_fibra_en_uso || 0)) { err.textContent = 'Hay ' + (obj.puertos_fibra_en_uso || 0) + ' puertos de fibra en uso.'; return; }
                cambios.puertos_fibra = nFibra;
            }
            if (nEth !== (obj.puertos_ethernet || 0)) {
                if (nEth < usados2.ethMax) { err.textContent = 'No puede reducir los puertos ethernet a ' + nEth + ': hay una conexión usando el puerto ' + usados2.ethMax + '.'; return; }
                if (nEth < (obj.puertos_ethernet_en_uso || 0)) { err.textContent = 'Hay ' + (obj.puertos_ethernet_en_uso || 0) + ' puertos ethernet en uso.'; return; }
                cambios.puertos_ethernet = nEth;
            }
            if (val('eTipoGestion') !== (obj.tipo_gestion || '')) { cambios.tipo_gestion = val('eTipoGestion'); cambios.gestionable = (val('eTipoGestion') !== 'No gestionable'); }
            var nVel = val('eVelEnlace');
            if (nVel !== (obj.velocidad_enlace || '')) {
                if (VEL_MBPS[nVel] < maxVelocidadConexiones(obj)) { err.textContent = 'No puede bajar la velocidad a ' + nVel + ': hay conexiones funcionando por encima de esa velocidad.'; return; }
                cambios.velocidad_enlace = nVel;
            }
        }
        if (obj.tipo === 'modem') {
            var usados3 = puertosUsadosReales(obj);
            var nEthM = parseInt(val('ePuertosEthModem'), 10) || 0;
            if (nEthM < usados3.ethMax) { err.textContent = 'No puede reducir los puertos a ' + nEthM + ': hay una conexión usando el puerto ' + usados3.ethMax + '.'; return; }
            if (nEthM !== (obj.puerto_ethernet || 0)) cambios.puerto_ethernet = nEthM;
            var nAdsl = document.getElementById('eAdsl').checked;
            if (nAdsl !== !!obj.usa_adsl) cambios.usa_adsl = nAdsl;
        }
        if (esPC(obj.tipo)) { if (val('eSistemas') !== (obj.sistemas_atiende || '')) cambios.sistemas_atiende = val('eSistemas'); }
        var ePrio = document.getElementById('ePrioridad');
        if (ePrio && val('ePrioridad') !== (obj.prioridad || 'baja')) cambios.prioridad = val('ePrioridad');
        var eMon = document.getElementById('eMonitoreo');
        if (eMon && val('eMonitoreo') !== (obj.monitoreo || 'ping')) cambios.monitoreo = val('eMonitoreo');
        var hayCambios = false;
        for (var k in cambios) { hayCambios = true; break; }
        if (!hayCambios) { err.textContent = 'No hay cambios que actualizar.'; return; }
        if (!confirm('¿Desea actualizar los datos de "' + nombreActual + '"?')) return;
        for (var kk in cambios) obj[kk] = cambios[kk];
        if (cambios.descripcion) obj.nombre = cambios.descripcion;
        cerrarModal(); guardar(); renderizar(); seleccionar(obj);
    });
    var btnDel = document.getElementById('btnEliminarModal');
    var confirmando = false;
    btnDel.addEventListener('click', function () {
        if (!confirmando) { confirmando = true; this.textContent = '¿Confirmar eliminación?'; this.style.background = 'red'; return; }
        eliminarObjeto(obj);
    });
}

function eliminarObjeto(obj) {
    for (var k2 = 0; k2 < datos.conexiones.length; k2++) {
        var cn2 = datos.conexiones[k2];
        if (cn2.desde === obj.id || cn2.hasta === obj.id) {
            var otroId = cn2.desde === obj.id ? cn2.hasta : cn2.desde;
            sumarPuertoEnUso(buscarObjPorId(otroId), cn2.tipo, -1);
        }
    }
    eliminarPorId(obj.id);
    datos.conexiones = datos.conexiones.filter(function (c) { return c.desde !== obj.id && c.hasta !== obj.id; });
    seleccion = null;
    cerrarModal(); guardar(); renderizar(); panelVacio();
}

function mostrarPanelConexion(con) {
    var a = buscarObjPorId(con.desde);
    var b = buscarObjPorId(con.hasta);
    var hayPC = (a && esPC(a.tipo)) || (b && esPC(b.tipo));
    var html = '<p><strong>Desde:</strong> ' + esc(a ? (a.descripcion || a.nombre) : '?') + '</p>';
    html += '<p><strong>Hasta:</strong> ' + esc(b ? (b.descripcion || b.nombre) : '?') + '</p>';
    if (hayPC) html += '<label>Medio</label><select id="cTipo" disabled><option value="Ethernet" selected>Ethernet (PC)</option></select>';
    else html += '<label>Medio</label><select id="cTipo"><option value="FO"' + (con.tipo === 'FO' ? ' selected' : '') + '>Fibra óptica (FO)</option><option value="Ethernet"' + (con.tipo === 'Ethernet' ? ' selected' : '') + '>Ethernet</option></select>';
    var velMax = '100 Gbps';
    if (a && a.tipo === 'switch' && a.velocidad_enlace) velMax = a.velocidad_enlace;
    if (b && b.tipo === 'switch' && b.velocidad_enlace && VEL_MBPS[b.velocidad_enlace] < VEL_MBPS[velMax]) velMax = b.velocidad_enlace;
    if (hayPC) velMax = (a && a.tipo === 'switch') ? (a.velocidad_enlace || '1 Gbps') : ((b && b.tipo === 'switch') ? (b.velocidad_enlace || '1 Gbps') : '100 Mbps');
    html += '<label>Velocidad</label><select id="cVel">' + opcionesVelFiltradas(velMax, con.velocidad) + '</select>';
    if (a && esEquipo(a.tipo)) html += '<label>Puerto en ' + esc(a.descripcion || a.nombre) + '</label><input type="number" id="cPuertoA" value="' + (con.puertoDesde == null ? '' : con.puertoDesde) + '">';
    if (b && esEquipo(b.tipo)) html += '<label>Puerto en ' + esc(b.descripcion || b.nombre) + '</label><input type="number" id="cPuertoB" value="' + (con.puertoHasta == null ? '' : con.puertoHasta) + '">';
    html += '<p style="font-size:11px;color:#555;margin-top:8px;">Curvas: arrastra los puntos tenues del medio de la línea. Clic derecho sobre un punto sólido lo elimina.</p>';
    document.getElementById('panel-contenido').innerHTML = html + '<button class="btn-del" id="btnEliminarCon" style="margin-top:15px;">Eliminar conexión</button>';
    var cTipo = document.getElementById('cTipo');
    if (cTipo && !cTipo.disabled) cTipo.addEventListener('change', function () { con.tipo = this.value; guardar(); dibujarConexiones(); });
    document.getElementById('cVel').addEventListener('change', function () { con.velocidad = this.value; guardar(); dibujarConexiones(); });
    var cA = document.getElementById('cPuertoA');
    if (cA) cA.addEventListener('change', function () {
        var v = this.value === '' ? null : parseInt(this.value, 10);
        if (v != null && (puertoUsadoEnEquipo(a.id, v, con.id, con.tipo) || !puertoDisponible(a, con.tipo, v))) { this.value = con.puertoDesde == null ? '' : con.puertoDesde; return; }
        con.puertoDesde = v; guardar(); dibujarConexiones();
    });
    var cB = document.getElementById('cPuertoB');
    if (cB) cB.addEventListener('change', function () {
        var v = this.value === '' ? null : parseInt(this.value, 10);
        if (v != null && (puertoUsadoEnEquipo(b.id, v, con.id, con.tipo) || !puertoDisponible(b, con.tipo, v))) { this.value = con.puertoHasta == null ? '' : con.puertoHasta; return; }
        con.puertoHasta = v; guardar(); dibujarConexiones();
    });
    var btnDel = document.getElementById('btnEliminarCon');
    var confirmando = false;
    btnDel.addEventListener('click', function () {
        if (!confirmando) { confirmando = true; this.textContent = '¿Confirmar eliminación?'; this.style.background = 'red'; }
        else eliminarConexion(con);
    });
    if (!puedeEditar()) {
        var soloCon = document.querySelectorAll('#panel-contenido input, #panel-contenido select, #panel-contenido button');
        for (var s2 = 0; s2 < soloCon.length; s2++) soloCon[s2].disabled = true;
    }
}

function mostrarPanelGlobal(cg) {
    var esDesde = cg.desde_municipio_id === municipioId;
    var otroMun = esDesde ? cg.hasta_municipio_nombre : cg.desde_municipio_nombre;
    var otroMunId = esDesde ? cg.hasta_municipio_id : cg.desde_municipio_id;
    var otroEq = esDesde ? cg.hasta_id : cg.desde_id;
    var localEq = esDesde ? cg.desde_id : cg.hasta_id;
    var pLocal = esDesde ? cg.puerto_desde : cg.puerto_hasta;
    var pRemoto = esDesde ? cg.puerto_hasta : cg.puerto_desde;
    var h = '<h3>🔗 ENLACE INTER-MUNICIPIO</h3>';
    h += '<p><strong>Equipo local:</strong> ' + esc(nombreDe(buscarObjPorId(localEq))) + '</p>';
    h += '<p><strong>Puerto local:</strong> ' + (pLocal == null ? '—' : pLocal) + '</p>';
    h += '<p><strong>Municipio remoto:</strong> ' + esc(otroMun) + '</p>';
    h += '<p><strong>Equipo remoto:</strong> ' + esc(otroEq) + '</p>';
    h += '<p><strong>Puerto remoto:</strong> ' + (pRemoto == null ? '—' : pRemoto) + '</p>';
    h += '<p><strong>Medio:</strong> ' + esc(cg.tipo) + ' · <strong>Velocidad:</strong> ' + esc(cg.velocidad || '—') + '</p>';
    h += '<p style="font-size:11px;color:#9fb3c8;margin-top:8px;">Curvas: arrastra los puntos tenues del medio de la línea. Clic derecho sobre un punto sólido lo elimina.</p>';
    h += '<button class="btn-add" id="btnIrOtro" style="margin-top:10px;">↗ Ir a ' + esc(otroMun) + '</button>';
    if (puedeEditar()) h += '<button class="btn-del" id="btnEliminarGlobal" style="margin-top:8px;">Eliminar enlace</button>';
    document.getElementById('panel-contenido').innerHTML = h;
    document.getElementById('btnIrOtro').addEventListener('click', function () { window.open('/private/topologia.html?municipio=' + encodeURIComponent(otroMunId) + '&enfocar=' + encodeURIComponent(otroEq), '_blank'); });
    var be = document.getElementById('btnEliminarGlobal');
    if (be) {
        var conf = false;
        be.addEventListener('click', function () {
            if (!conf) { conf = true; this.textContent = '¿Confirmar eliminación?'; this.style.background = 'red'; return; }
            fetch('/api/topologia/conexiones-globales/' + encodeURIComponent(cg.id), { method: 'DELETE', credentials: 'same-origin' })
                .then(function () { conexionSeleccionada = null; dibujarConexiones(); panelVacio(); });
        });
    }
}

function pushEnPadre(padre, obj) {
    if (!padre) { datos.unidades.push(obj); return; }
    if (obj.tipo === 'edificio') { padre.edificios = padre.edificios || []; padre.edificios.push(obj); return; }
    if (obj.tipo === 'local') {
        if (padre.tipo === 'local') { padre.sublocales = padre.sublocales || []; padre.sublocales.push(obj); }
        else { padre.locales = padre.locales || []; padre.locales.push(obj); }
        return;
    }
    if (esEquipo(obj.tipo)) { padre.equipos = padre.equipos || []; padre.equipos.push(obj); return; }
    if (esServicio(obj.tipo)) { padre.servicios = padre.servicios || []; padre.servicios.push(obj); return; }
    if (esPC(obj.tipo)) { padre.pcs = padre.pcs || []; padre.pcs.push(obj); return; }
}

function eliminarPorId(id) {
    function eliminarEnArray(arr, id) {
        for (var i = 0; i < arr.length; i++) if (arr[i].id === id) { arr.splice(i, 1); return true; }
        return false;
    }
    function eliminarRecursivo(obj, id) {
        if (obj.edificios && eliminarEnArray(obj.edificios, id)) return true;
        if (obj.locales && eliminarEnArray(obj.locales, id)) return true;
        if (obj.sublocales && eliminarEnArray(obj.sublocales, id)) return true;
        if (obj.equipos && eliminarEnArray(obj.equipos, id)) return true;
        if (obj.servicios && eliminarEnArray(obj.servicios, id)) return true;
        if (obj.pcs && eliminarEnArray(obj.pcs, id)) return true;
        var hijos = hijosDe(obj);
        for (var i = 0; i < hijos.length; i++) if (esContenedor(hijos[i].tipo) && eliminarRecursivo(hijos[i], id)) return true;
        return false;
    }
    if (eliminarEnArray(datos.unidades, id)) return;
    for (var u = 0; u < datos.unidades.length; u++) if (eliminarRecursivo(datos.unidades[u], id)) return;
}

function abrirModalDetallesEquipo(e) {
    function filaD(k, v) {
        if (v === null || v === undefined || v === '') return '';
        return '<div style="border-bottom:1px solid #eee;padding:6px 0;"><span style="display:inline-block;width:40%;color:#555;font-size:12px;">' + k + '</span><span style="display:inline-block;width:58%;font-size:13px;font-weight:600;">' + esc(String(v)) + '</span></div>';
    }
    var html = '<p style="font-size:11px;color:#555;">👁️ Vista de solo lectura (todos los roles).</p>';
    html += filaD('Tipo', e.tipo);
    html += filaD('Descripción', e.descripcion);
    html += filaD('PR / Código', e.pr);
    html += filaD('Sello', e.sello);
    html += filaD('Marca', e.marca);
    html += filaD('Modelo', e.modelo);
    html += filaD('Fecha instalación', e.fecha_instalacion ? String(e.fecha_instalacion).slice(0, 10) : '');
    html += filaD('Ubicación', e.ubicacion);
    html += filaD('Municipio', e.municipio);
    html += filaD('IP', e.ip);
    if (e.tipo === 'switch') {
        html += filaD('Tipo de gestión', e.tipo_gestion);
        html += filaD('Gestionable', e.gestionable ? 'Sí' : 'No');
        html += filaD('Velocidad de enlace', e.velocidad_enlace);
        html += filaD('Puertos fibra', (e.puertos_fibra_en_uso || 0) + ' / ' + (e.puertos_fibra || 0) + ' en uso');
        html += filaD('Puertos ethernet', (e.puertos_ethernet_en_uso || 0) + ' / ' + (e.puertos_ethernet || 0) + ' en uso');
    }
    if (e.tipo === 'modem') {
        html += filaD('Puertos ethernet', (e.puerto_ethernet_en_uso || 0) + ' / ' + (e.puerto_ethernet || 0) + ' en uso');
        html += filaD('Usa ADSL', e.usa_adsl ? 'Sí' : 'No');
    }
    if (e.tipo === 'pc') html += filaD('Sistemas que atiende', e.sistemas_atiende);
    html += filaD('Prioridad de alertas', e.prioridad);
    html += filaD('Modo de monitoreo', e.monitoreo);
    html += '<div style="text-align:center;margin-top:16px;"><button class="btn-del" id="btnCerrarDet" style="background:#555;">Cerrar</button></div>';
    abrirModal('👁️ Detalles: ' + esc(e.descripcion), html);
    document.getElementById('btnCerrarDet').addEventListener('click', cerrarModal);
}
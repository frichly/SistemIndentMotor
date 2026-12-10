/**
 * ============================================================================
 * DATABASE.JS (v3.0 - FULL ADMIN CRUD & RBAC ENFORCED)
 * Penyimpanan Data Terpisah: Unit Motor, Transaksi Indent, dan Log Audit
 * ============================================================================
 */

const AutoIndentDB = (() => {
    const KEYS = {
        MOTORS: 'autoindent_db_motors_v3',
        TRANSACTIONS: 'autoindent_db_transactions_v3',
        AUDIT_LOGS: 'autoindent_db_audit_logs_v3'
    };

    const USERS = {
        admin: { username: 'admin', password: 'admin123', role: 'admin', full_name: 'Administrator Dealer' },
        sales: { username: 'sales', password: 'sales123', role: 'sales', full_name: 'Agent & Sales Resmi' },
        customer: { username: 'customer', password: 'user123', role: 'customer', full_name: 'Calon Pembeli Indent' }
    };

    function generateMotorSVG(type, accentColor) {
        const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160" width="320" height="160">
            <rect width="320" height="160" fill="#0f172a" rx="12"/>
            <circle cx="80" cy="115" r="28" fill="none" stroke="#94a3b8" stroke-width="6"/>
            <circle cx="80" cy="115" r="10" fill="${accentColor}"/>
            <circle cx="240" cy="115" r="28" fill="none" stroke="#94a3b8" stroke-width="6"/>
            <circle cx="240" cy="115" r="10" fill="${accentColor}"/>
            <path d="M80 115 L125 75 L195 75 L240 115" fill="none" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>
            <path d="M115 75 L155 52 L215 62 L230 85 L175 88 Z" fill="${accentColor}"/>
            <path d="M195 55 L218 42 L228 48" fill="none" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/>
            <text x="16" y="28" fill="#94a3b8" font-family="monospace" font-size="11" font-weight="bold">${type.toUpperCase()}</text>
        </svg>`;
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg.trim());
    }

    const DEFAULT_MOTORS = [
        {
            id: 1,
            sku: 'KWS-ZX25R',
            name: 'Kawasaki Ninja ZX-25R ABS SE',
            category: 'Sport Fairing',
            stock: 2,
            min_stock: 3,
            unit: 'Unit',
            price: 125700000,
            image_name: 'kawasaki-zx25r.svg',
            image_src: generateMotorSVG('Sport Fairing - ZX25R', '#e11d48')
        },
        {
            id: 2,
            sku: 'YMH-NMAX',
            name: 'Yamaha NMAX Turbo Tech Max',
            category: 'Maxi Scooter',
            stock: 8,
            min_stock: 4,
            unit: 'Unit',
            price: 43250000,
            image_name: 'yamaha-nmax-turbo.svg',
            image_src: generateMotorSVG('Maxi Scooter - NMAX', '#dc2626')
        },
        {
            id: 3,
            sku: 'HND-PCX160',
            name: 'Honda PCX 160 ABS RoadSync',
            category: 'Maxi Scooter',
            stock: 6,
            min_stock: 5,
            unit: 'Unit',
            price: 37350000,
            image_name: 'honda-pcx160.svg',
            image_src: generateMotorSVG('Maxi Scooter - PCX160', '#b91c1c')
        },
        {
            id: 4,
            sku: 'KWS-W175',
            name: 'Kawasaki W175 Cafe Classic',
            category: 'Classic Retro',
            stock: 1,
            min_stock: 3,
            unit: 'Unit',
            price: 35900000,
            image_name: 'kawasaki-w175-cafe.svg',
            image_src: generateMotorSVG('Classic Retro - W175', '#ea580c')
        }
    ];

    const DEFAULT_TRANSACTIONS = [
        {
            id: 101,
            indent_code: 'IDN-8829',
            motor_id: 2,
            motor_sku: 'YMH-NMAX',
            motor_name: 'Yamaha NMAX Turbo Tech Max',
            customer_name: 'Budi Santoso',
            ktp_number: '3201123456780001',
            dp_amount: 5000000,
            status: 'Proses Alokasi Pabrik',
            notes: 'Warna Hitam Doff, DP Transfer Lunas',
            created_by: 'customer',
            created_at: '2026-12-10 09:30'
        }
    ];

    const DEFAULT_AUDIT_LOGS = [
        {
            id: 1,
            action: 'INISIALISASI',
            target: 'Database v3.0',
            detail: 'Sistem penyimpanan siap dengan fitur penuh Tambah, Edit, dan Hapus untuk Admin.',
            actor: 'system',
            timestamp: '2026-12-11 00:30:00'
        }
    ];

    function getTimestamp() {
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    }

    function init() {
        if (!localStorage.getItem(KEYS.MOTORS)) {
            localStorage.setItem(KEYS.MOTORS, JSON.stringify(DEFAULT_MOTORS));
        }
        if (!localStorage.getItem(KEYS.TRANSACTIONS)) {
            localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(DEFAULT_TRANSACTIONS));
        }
        if (!localStorage.getItem(KEYS.AUDIT_LOGS)) {
            localStorage.setItem(KEYS.AUDIT_LOGS, JSON.stringify(DEFAULT_AUDIT_LOGS));
        }
    }

    function recordAudit(action, target, detail, actor) {
        const logs = getAuditLogs();
        const newLog = {
            id: logs.length ? Math.max(...logs.map(l => l.id)) + 1 : 1,
            action: action,
            target: target,
            detail: detail,
            actor: actor || 'anonim',
            timestamp: getTimestamp()
        };
        logs.unshift(newLog);
        localStorage.setItem(KEYS.AUDIT_LOGS, JSON.stringify(logs));
    }

    function verifyRole(actor, allowedRoles, actionName) {
        const user = USERS[actor];
        if (!user || !allowedRoles.includes(user.role)) {
            recordAudit(
                'AKSES_DITOLAK',
                actionName,
                `Percobaan '${actionName}' oleh aktor '${actor || 'anonim'}' ditolak oleh sistem keamanan database.`,
                actor || 'anonim'
            );
            return false;
        }
        return true;
    }

    // --- READ ---
    function getUsers() { return USERS; }
    function getMotors() { return JSON.parse(localStorage.getItem(KEYS.MOTORS)) || []; }
    function getTransactions() { return JSON.parse(localStorage.getItem(KEYS.TRANSACTIONS)) || []; }
    function getAuditLogs() { return JSON.parse(localStorage.getItem(KEYS.AUDIT_LOGS)) || []; }

    // --- CRUD UNIT MOTOR (KHUSUS ADMIN) ---
    function addMotor(motorData, actor) {
        if (!verifyRole(actor, ['admin'], 'Tambah Unit Motor')) {
            return { success: false, message: 'Akses Ditolak: Hanya Admin yang dapat menambah unit motor.' };
        }
        const motors = getMotors();
        if (motors.some(m => m.sku === motorData.sku)) {
            return { success: false, message: `Kode SKU '${motorData.sku}' sudah terdaftar.` };
        }
        const newId = motors.length ? Math.max(...motors.map(m => m.id)) + 1 : 1;
        const fileName = motorData.image_name || `${motorData.sku.toLowerCase()}.svg`;
        const newMotor = {
            id: newId,
            sku: motorData.sku,
            name: motorData.name,
            category: motorData.category,
            stock: motorData.stock,
            min_stock: motorData.min_stock,
            unit: 'Unit',
            price: motorData.price,
            image_name: fileName,
            image_src: generateMotorSVG(`${motorData.category} - ${motorData.sku}`, '#dc2626')
        };
        motors.unshift(newMotor);
        localStorage.setItem(KEYS.MOTORS, JSON.stringify(motors));

        recordAudit(
            'TAMBAH',
            `Unit [${newMotor.sku}] ${newMotor.name}`,
            `Menambahkan unit baru kategori ${newMotor.category} (Kuota: ${newMotor.stock} unit, Harga: Rp ${newMotor.price.toLocaleString('id-ID')}, Gambar: ${fileName}).`,
            actor
        );
        return { success: true, data: newMotor };
    }

    function updateMotor(id, updatedData, actor) {
        if (!verifyRole(actor, ['admin'], 'Edit Unit Motor')) {
            return { success: false, message: 'Akses Ditolak: Hanya Admin yang dapat mengedit unit motor.' };
        }
        const motors = getMotors();
        const idx = motors.findIndex(m => m.id === id);
        if (idx === -1) return { success: false, message: 'Data motor tidak ditemukan.' };

        if (motors.some(m => m.sku === updatedData.sku && m.id !== id)) {
            return { success: false, message: `Kode SKU '${updatedData.sku}' sudah digunakan unit lain.` };
        }

        const oldMotor = { ...motors[idx] };
        const fileName = updatedData.image_name || oldMotor.image_name;
        motors[idx] = {
            ...oldMotor,
            sku: updatedData.sku,
            name: updatedData.name,
            category: updatedData.category,
            stock: updatedData.stock,
            min_stock: updatedData.min_stock,
            price: updatedData.price,
            image_name: fileName,
            image_src: generateMotorSVG(`${updatedData.category} - ${updatedData.sku}`, '#dc2626')
        };
        localStorage.setItem(KEYS.MOTORS, JSON.stringify(motors));

        recordAudit(
            'EDIT',
            `Unit [${motors[idx].sku}] ${motors[idx].name}`,
            `Mengubah data unit (Kuota: ${oldMotor.stock} -> ${motors[idx].stock}, Harga: Rp ${oldMotor.price.toLocaleString('id-ID')} -> Rp ${motors[idx].price.toLocaleString('id-ID')}).`,
            actor
        );
        return { success: true, data: motors[idx] };
    }

    function deleteMotor(id, actor) {
        if (!verifyRole(actor, ['admin'], 'Hapus Unit Motor')) {
            return { success: false, message: 'Akses Ditolak: Hanya Admin yang dapat menghapus unit motor.' };
        }
        const motors = getMotors();
        const target = motors.find(m => m.id === id);
        if (!target) return { success: false, message: 'Data motor tidak ditemukan.' };

        const remaining = motors.filter(m => m.id !== id);
        localStorage.setItem(KEYS.MOTORS, JSON.stringify(remaining));

        recordAudit(
            'HAPUS',
            `Unit [${target.sku}] ${target.name}`,
            `Menghapus permanen unit motor beserta referensi gambar (${target.image_name}) dari penyimpanan.`,
            actor
        );
        return { success: true };
    }

    // --- CRUD TRANSAKSI INDENT ---
    function createIndentTransaction(payload, actor) {
        if (!verifyRole(actor, ['admin', 'customer'], 'Pemesanan Indent')) {
            return { success: false, message: 'Akses Ditolak: Aktor Sales tidak memiliki wewenang membuat pemesanan.' };
        }
        const motors = getMotors();
        const motorIdx = motors.findIndex(m => m.id === payload.motor_id);
        if (motorIdx === -1) return { success: false, message: 'Unit motor tidak valid.' };

        const motor = motors[motorIdx];
        if (motor.stock > 0) {
            motors[motorIdx].stock -= 1;
            localStorage.setItem(KEYS.MOTORS, JSON.stringify(motors));
        }

        const transactions = getTransactions();
        const randomCode = 'IDN-' + Math.floor(1000 + Math.random() * 9000);
        const newTrx = {
            id: transactions.length ? Math.max(...transactions.map(t => t.id)) + 1 : 1,
            indent_code: randomCode,
            motor_id: motor.id,
            motor_sku: motor.sku,
            motor_name: motor.name,
            customer_name: payload.customer_name,
            ktp_number: payload.ktp_number,
            dp_amount: payload.dp_amount,
            status: 'Terverifikasi - Antrean Pabrik',
            notes: payload.notes || 'Persetujuan MoU Digital Disetujui',
            created_by: actor,
            created_at: getTimestamp()
        };

        transactions.unshift(newTrx);
        localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(transactions));

        recordAudit(
            'TRANSAKSI',
            `Indent ${randomCode} (${motor.sku})`,
            `Pemesanan indent baru oleh ${payload.customer_name} dengan DP Rp ${Number(payload.dp_amount).toLocaleString('id-ID')}.`,
            actor
        );
        return { success: true, data: newTrx };
    }

    function updateTransaction(id, updatedData, actor) {
        if (!verifyRole(actor, ['admin'], 'Edit Transaksi Indent')) {
            return { success: false, message: 'Akses Ditolak: Hanya Admin yang dapat mengedit transaksi indent.' };
        }
        const transactions = getTransactions();
        const idx = transactions.findIndex(t => t.id === id);
        if (idx === -1) return { success: false, message: 'Data transaksi tidak ditemukan.' };

        const oldTrx = { ...transactions[idx] };
        transactions[idx] = {
            ...oldTrx,
            customer_name: updatedData.customer_name,
            dp_amount: updatedData.dp_amount,
            status: updatedData.status,
            notes: updatedData.notes
        };
        localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(transactions));

        recordAudit(
            'EDIT',
            `Indent ${oldTrx.indent_code}`,
            `Mengubah data pemesan '${transactions[idx].customer_name}' (Status: ${oldTrx.status} -> ${transactions[idx].status}, DP: Rp ${Number(transactions[idx].dp_amount).toLocaleString('id-ID')}).`,
            actor
        );
        return { success: true, data: transactions[idx] };
    }

    function deleteTransaction(id, actor) {
        if (!verifyRole(actor, ['admin'], 'Hapus Transaksi Indent')) {
            return { success: false, message: 'Akses Ditolak: Hanya Admin yang dapat menghapus transaksi indent.' };
        }
        const transactions = getTransactions();
        const target = transactions.find(t => t.id === id);
        if (!target) return { success: false, message: 'Data transaksi tidak ditemukan.' };

        const remaining = transactions.filter(t => t.id !== id);
        localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(remaining));

        recordAudit(
            'HAPUS',
            `Indent ${target.indent_code} (${target.customer_name})`,
            `Menghapus permanen riwayat pemesanan indent unit ${target.motor_name} dari penyimpanan.`,
            actor
        );
        return { success: true };
    }

    function resetAll(actor) {
        if (!verifyRole(actor, ['admin'], 'Reset Seluruh Database')) return;
        localStorage.setItem(KEYS.MOTORS, JSON.stringify(DEFAULT_MOTORS));
        localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(DEFAULT_TRANSACTIONS));
        localStorage.setItem(KEYS.AUDIT_LOGS, JSON.stringify(DEFAULT_AUDIT_LOGS));
        recordAudit('RESET', 'Seluruh Database', 'Mengembalikan seluruh data katalog dan transaksi ke pengaturan pabrik.', actor);
    }

    init();

    return {
        getUsers,
        getMotors,
        getTransactions,
        getAuditLogs,
        addMotor,
        updateMotor,
        deleteMotor,
        createIndentTransaction,
        updateTransaction,
        deleteTransaction,
        resetAll
    };
})();

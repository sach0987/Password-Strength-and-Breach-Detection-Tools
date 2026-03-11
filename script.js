const passwordInput = document.getElementById('passwordInput');
const togglePassword = document.getElementById('togglePassword');
const copyPassword = document.getElementById('copyPassword');
const generateBtn = document.getElementById('generateBtn');
const meter = document.getElementById('meter');
const strengthBadge = document.getElementById('strengthText');
const timeToCrackText = document.getElementById('timeToCrack');
const entropyScoreText = document.getElementById('entropyScore');
const breachAlert = document.getElementById('breachAlert');

// Requirement Elements
const reqLength = document.getElementById('req-length');
const reqUpper = document.getElementById('req-upper');
const reqNumber = document.getElementById('req-number');
const reqSymbol = document.getElementById('req-symbol');

// UI Interactions
togglePassword.addEventListener('click', function () {
    const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
    passwordInput.setAttribute('type', type);
    this.classList.toggle('fa-eye-slash');
});

copyPassword.addEventListener('click', async () => {
    if (!passwordInput.value) return;
    await navigator.clipboard.writeText(passwordInput.value);
    copyPassword.className = 'fa-solid fa-check';
    copyPassword.style.color = '#10b981';
    setTimeout(() => { copyPassword.className = 'fa-solid fa-copy'; copyPassword.style.color = ''; }, 1500);
});

// Generator
generateBtn.addEventListener('click', () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+~`|}{[]:;?><,./-=";
    let newPassword = "";
    const array = new Uint32Array(20); // Stronger 20 char length
    window.crypto.getRandomValues(array);
    for (let i = 0; i < array.length; i++) newPassword += chars[array[i] % chars.length];
    
    passwordInput.value = newPassword;
    passwordInput.dispatchEvent(new Event('input'));
});

// Analytics Math
function calculateMetrics(password) {
    if (password.length === 0) return { time: "Instant", entropy: 0 };
    
    let pool = 0;
    if (/[a-z]/.test(password)) pool += 26;
    if (/[A-Z]/.test(password)) pool += 26;
    if (/[0-9]/.test(password)) pool += 10;
    if (/[$@#&!%*?&^()\-=_+[\]{}|;:'",.<>/`]/.test(password)) pool += 32;

    // Entropy calculation (E = L * log2(R))
    const entropy = Math.round(password.length * Math.log2(pool || 1));
    
    const combinations = Math.pow(pool, password.length);
    const hashesPerSecond = 100000000000; 
    const seconds = combinations / hashesPerSecond;

    let timeStr = "Instant";
    if (seconds >= 1 && seconds < 60) timeStr = `${Math.round(seconds)} Seconds`;
    else if (seconds >= 60 && seconds < 3600) timeStr = `${Math.round(seconds / 60)} Minutes`;
    else if (seconds >= 3600 && seconds < 86400) timeStr = `${Math.round(seconds / 3600)} Hours`;
    else if (seconds >= 86400 && seconds < 31536000) timeStr = `${Math.round(seconds / 86400)} Days`;
    else if (seconds >= 31536000 && seconds < 3153600000) timeStr = `${Math.round(seconds / 31536000)} Years`;
    else if (seconds >= 3153600000) timeStr = "Centuries 🛡️";

    return { time: timeStr, entropy: entropy };
}

// Update Dashboard
function updateUI(password) {
    // Requirements
    const updateReq = (el, valid) => {
        el.className = valid ? 'valid' : 'invalid';
        el.querySelector('i').className = valid ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark';
    };
    updateReq(reqLength, password.length >= 8);
    updateReq(reqUpper, /[A-Z]/.test(password));
    updateReq(reqNumber, /[0-9]/.test(password));
    updateReq(reqSymbol, /[$@#&!%*?&]/.test(password));

    // Metrics
    const metrics = calculateMetrics(password);
    timeToCrackText.textContent = metrics.time;
    entropyScoreText.textContent = `${metrics.entropy} bits`;

    // Strength Meter
    let strength = 0;
    if (password.length >= 8) strength += 25;
    if (password.match(/[a-z]+/)) strength += 25;
    if (password.match(/[A-Z]+/)) strength += 25;
    if (password.match(/[0-9]+/)) strength += 25;
    if (password.match(/[$@#&!%*?&]+/)) strength += 25;
    strength = Math.min(strength, 100);

    const updateBadge = (text, bg, color) => {
        strengthBadge.textContent = text;
        strengthBadge.style.background = bg;
        strengthBadge.style.color = color;
    };

    if (password.length === 0) {
        meter.style.width = '0%';
        updateBadge('Awaiting Input', 'var(--border-color)', 'var(--text-muted)');
    } else if (strength <= 50) {
        meter.style.width = '25%'; meter.style.backgroundColor = 'var(--danger)';
        updateBadge('Critical Risk', 'rgba(239, 68, 68, 0.2)', 'var(--danger)');
    } else if (strength === 75) {
        meter.style.width = '60%'; meter.style.backgroundColor = 'var(--warning)';
        updateBadge('Moderate', 'rgba(245, 158, 11, 0.2)', 'var(--warning)');
    } else if (strength >= 100) {
        meter.style.width = '100%'; meter.style.backgroundColor = 'var(--success)';
        updateBadge('Secure', 'rgba(16, 185, 129, 0.2)', 'var(--success)');
    }
}

// API Check
async function sha1(password) {
    const buffer = new TextEncoder("utf-8").encode(password);
    const hashBuffer = await crypto.subtle.digest("SHA-1", buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).toUpperCase();
}

async function checkBreach(password) {
    if (!password) {
        breachAlert.innerHTML = `<p class="safe-text"><i class="fa-solid fa-shield-check"></i> System idle.</p>`;
        return;
    }

    breachAlert.innerHTML = `<p style="color: var(--text-muted)"><i class="fa-solid fa-spinner fa-spin"></i> Querying HIBP Database...</p>`;

    const hash = await sha1(password);
    const prefix = hash.substring(0, 5);
    const suffix = hash.substring(5);

    try {
        const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
        const data = await response.text();
        const hashes = data.split('\n');

        let isPwned = false;
        let breachCount = 0;

        for (let line of hashes) {
            const [hashSuffix, count] = line.split(':');
            if (hashSuffix.trim() === suffix) {
                isPwned = true;
                breachCount = count.trim();
                break;
            }
        }

        if (isPwned) {
            breachAlert.innerHTML = `
                <div class="danger-text">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    CRITICAL: Password Compromised<br>
                    <span style="font-size: 14px; color: var(--text-main); font-weight: normal;">Exposed in ${Number(breachCount).toLocaleString()} known data breaches.</span>
                </div>
            `;
            meter.style.backgroundColor = 'var(--danger)';
            strengthBadge.textContent = 'Compromised';
            strengthBadge.style.background = 'rgba(239, 68, 68, 0.2)';
            strengthBadge.style.color = 'var(--danger)';
        } else {
            breachAlert.innerHTML = `<p class="safe-text"><i class="fa-solid fa-shield-check"></i> Clean. No known breaches detected.</p>`;
        }
    } catch (error) {
        breachAlert.innerHTML = `<p style="color: var(--warning)"><i class="fa-solid fa-wifi"></i> API Connection Failed</p>`;
    }
}

let timeout = null;
passwordInput.addEventListener('input', (e) => {
    const pwd = e.target.value;
    updateUI(pwd);
    clearTimeout(timeout);
    timeout = setTimeout(() => { checkBreach(pwd); }, 600); 
});
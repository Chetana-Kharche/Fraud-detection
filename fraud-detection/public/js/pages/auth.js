const AuthPage = {
  render() {
    document.getElementById('app').innerHTML = `
      <div class="auth-page">
        <div class="auth-bg"></div>
        <div class="auth-grid"></div>
        <div class="auth-box">
          <div class="auth-header">
            <div class="auth-logo">FG</div>
            <div class="auth-title">FraudGuard</div>
            <div class="auth-sub">AI-Powered Credit Card Fraud Detection</div>
          </div>
          <div class="auth-body">
            <div class="auth-tabs">
              <button class="auth-tab active" id="tab-login" onclick="AuthPage.switchTab('login')">Sign In</button>
              <button class="auth-tab" id="tab-register" onclick="AuthPage.switchTab('register')">Register</button>
            </div>
            <div id="auth-form-container"></div>
            <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border)">
              <div style="font-size:11px;color:var(--text3);font-family:var(--mono);text-align:center;margin-bottom:10px;">DEMO ACCOUNTS</div>
              <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
                <button class="btn btn-ghost btn-sm" onclick="AuthPage.fillDemo('admin@fraudguard.com','admin123')">Admin</button>
                <button class="btn btn-ghost btn-sm" onclick="AuthPage.fillDemo('analyst@fraudguard.com','analyst123')">Analyst</button>
                <button class="btn btn-ghost btn-sm" onclick="AuthPage.fillDemo('customer1@example.com','customer123')">Customer</button>
              </div>
              <button class="btn btn-ghost btn-sm" style="width:100%;margin-top:8px" onclick="AuthPage.seedData()">⟳ Initialize Demo Data</button>
            </div>
          </div>
        </div>
      </div>`;
    this.switchTab('login');
  },

  switchTab(tab) {
    document.getElementById('tab-login').classList.toggle('active', tab === 'login');
    document.getElementById('tab-register').classList.toggle('active', tab === 'register');
    document.getElementById('auth-form-container').innerHTML = tab === 'login' ? this.loginForm() : this.registerForm();
  },

  loginForm() {
    return `
      <div class="form-group">
        <label>Email Address</label>
        <input type="email" id="login-email" placeholder="your@email.com" />
      </div>
      <div class="form-group">
        <label>Password</label>
        <input type="password" id="login-password" placeholder="••••••••" onkeydown="if(event.key==='Enter')AuthPage.login()" />
      </div>
      <button class="btn btn-primary" style="width:100%" onclick="AuthPage.login()">Sign In →</button>`;
  },

  registerForm() {
    return `
      <div class="form-row">
        <div class="form-group"><label>Full Name</label><input id="reg-name" placeholder="John Smith" /></div>
        <div class="form-group"><label>Phone</label><input id="reg-phone" placeholder="+1-555-0000" /></div>
      </div>
      <div class="form-group"><label>Email Address</label><input type="email" id="reg-email" placeholder="your@email.com" /></div>
      <div class="form-group"><label>Password</label><input type="password" id="reg-password" placeholder="••••••••" /></div>
      <div class="form-group">
        <label>Account Type</label>
        <select id="reg-role">
          <option value="customer">Customer</option>
          <option value="analyst">Fraud Analyst</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <button class="btn btn-primary" style="width:100%" onclick="AuthPage.register()">Create Account →</button>`;
  },

  async login() {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    if (!email || !password) return toast('Please fill all fields', 'warning');
    try {
      const { token, user } = await API.login(email, password);
      API.setAuth(token, user);
      App.navigate('dashboard');
    } catch (e) { toast(e.message, 'error'); }
  },

  async register() {
    const data = {
      name: document.getElementById('reg-name').value.trim(),
      email: document.getElementById('reg-email').value.trim(),
      password: document.getElementById('reg-password').value,
      phone: document.getElementById('reg-phone').value.trim(),
      role: document.getElementById('reg-role').value,
    };
    if (!data.name || !data.email || !data.password) return toast('Please fill required fields', 'warning');
    try {
      const { token, user } = await API.register(data);
      API.setAuth(token, user);
      App.navigate('dashboard');
      toast('Account created successfully!', 'success');
    } catch (e) { toast(e.message, 'error'); }
  },

  fillDemo(email, password) {
    this.switchTab('login');
    setTimeout(() => {
      document.getElementById('login-email').value = email;
      document.getElementById('login-password').value = password;
    }, 50);
  },

  async seedData() {
    try {
      toast('Seeding demo data...', 'info');
      const result = await API.seed();
      toast('Demo data initialized! Use demo accounts to log in.', 'success');
    } catch (e) { toast(e.message, 'error'); }
  }
};

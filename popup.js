/**
 * Popup Script for TrustID Extension
 * Handles UI interactions and displays analysis results
 */

class TrustIDPopup {
  constructor() {
    this.currentTab = 'privacy';
    this.analysisData = null;
    this.init();
  }

  async init() {
    this.setupEventListeners();
    await this.loadAnalysis();
  }

  setupEventListeners() {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.switchTab(e.target.dataset.tab);
      });
    });

    // Refresh button
    document.getElementById('refreshBtn').addEventListener('click', () => {
      this.refreshAnalysis();
    });
  }

  async loadAnalysis() {
    try {
      // Get current tab
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tabs[0]) return;

      const tabId = tabs[0].id;

      // Request analysis from background script
      const response = await chrome.runtime.sendMessage({
        action: 'getAnalysis',
        tabId: tabId
      });

      this.analysisData = response;
      this.updateUI();
      
    } catch (error) {
      console.error('Error loading analysis:', error);
      this.showError('Failed to load analysis');
    }
  }

  async refreshAnalysis() {
    document.getElementById('loading').style.display = 'flex';
    document.getElementById('content').style.display = 'none';

    try {
      await chrome.runtime.sendMessage({ action: 'analyzeCurrentTab' });
      
      // Wait a moment for analysis to complete
      setTimeout(async () => {
        await this.loadAnalysis();
      }, 2000);
      
    } catch (error) {
      console.error('Error refreshing analysis:', error);
      this.showError('Failed to refresh analysis');
    }
  }

  updateUI() {
    if (!this.analysisData) return;

    // Hide loading, show content
    document.getElementById('loading').style.display = 'none';
    document.getElementById('content').style.display = 'block';

    this.updateScoreSection();
    this.updateSummary();
    this.updateStats();
    this.updatePrivacyTab();
    this.updateSecurityTab();
    this.updatePermissionsTab();
    this.updateFooter();
  }

  updateScoreSection() {
    const score = this.analysisData.securityScore || 0;
    const riskLevel = this.analysisData.riskLevel || 'unknown';

    // Update score number
    const scoreElement = document.getElementById('scoreNumber');
    if (scoreElement) {
      scoreElement.textContent = Math.round(score);
    }

    // Update progress ring
    const circle = document.querySelector('.progress-ring-circle');
    if (circle) {
      const radius = circle.r.baseVal.value;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference - (score / 100) * circumference;
      
      // Set initial styles if not already set
      circle.style.strokeDasharray = `${circumference} ${circumference}`;
      circle.style.strokeDashoffset = offset;
      
      // Set color based on score
      if (score >= 80) {
        circle.style.stroke = '#10B981'; // Green
      } else if (score >= 50) {
        circle.style.stroke = '#F59E0B'; // Yellow
      } else {
        circle.style.stroke = '#EF4444'; // Red
      }
    }

    // Update risk level
    const riskBadge = document.getElementById('riskBadge');
    const riskLevelElement = document.getElementById('riskLevel');
    if (riskBadge && riskLevelElement) {
      const displayText = riskLevel.charAt(0).toUpperCase() + riskLevel.slice(1) + ' Risk';
      riskLevelElement.textContent = displayText;
      
      // Update risk level styling
      riskBadge.className = 'risk-badge ' + riskLevel.toLowerCase();
    }
  }

  updateSummary() {
    const summaryText = this.analysisData.summary || 'No analysis available';
    document.getElementById('summaryText').textContent = summaryText;
  }

  updateStats() {
    const cookies = this.analysisData.cookies || {};
    const trackers = this.analysisData.trackers || {};
    const scripts = this.analysisData.scripts || {};
    const security = this.analysisData.security || {};

    document.getElementById('cookieCount').textContent = cookies.total || 0;
    document.getElementById('trackerCount').textContent = trackers.detected?.length || 0;
    document.getElementById('httpsStatus').textContent = security.https ? 'Yes' : 'No';
    document.getElementById('scriptCount').textContent = scripts.total || 0;
  }

  updatePrivacyTab() {
    const cookies = this.analysisData.cookies || {};
    const trackers = this.analysisData.trackers || {};

    // Update cookie details
    document.getElementById('totalCookies').textContent = cookies.total || 0;
    document.getElementById('trackingCookies').textContent = cookies.tracking || 0;
    document.getElementById('secureCookies').textContent = cookies.secure || 0;

    // Update tracker list
    const trackerList = document.getElementById('trackerList');
    trackerList.innerHTML = '';

    if (trackers.detected && trackers.detected.length > 0) {
      trackers.detected.forEach(tracker => {
        const item = document.createElement('div');
        item.className = 'tracker-item';
        item.innerHTML = `
          <div class="tracker-domain">${tracker.domain}</div>
          <div class="tracker-category">${tracker.category}<span class="tracker-type">${tracker.type}</span></div>
        `;
        trackerList.appendChild(item);
      });
    } else {
      trackerList.innerHTML = '<div class="empty-state">No trackers detected</div>';
    }
  }

  updateSecurityTab() {
    const security = this.analysisData.security || {};
    const scripts = this.analysisData.scripts || {};

    // Update security checks
    const securityChecks = document.getElementById('securityChecks');
    securityChecks.innerHTML = '';

    const checks = [
      { label: 'HTTPS Encryption', status: security.https, key: 'https' },
      { label: 'Content Security Policy', status: security.csp, key: 'csp' },
      { label: 'HTTP Strict Transport Security', status: security.hsts, key: 'hsts' },
      { label: 'X-Frame-Options', status: security.xframe, key: 'xframe' },
      { label: 'XSS Protection', status: security.xss, key: 'xss' }
    ];

    checks.forEach(check => {
      const item = document.createElement('div');
      item.className = 'security-check';
      
      const statusClass = check.status ? 'status-pass' : 'status-fail';
      const statusText = check.status ? 'Pass' : 'Fail';
      const statusIcon = check.status ? '✓' : '✗';

      item.innerHTML = `
        <span class="security-check-label">${check.label}</span>
        <div class="security-check-status ${statusClass}">
          <span class="status-icon">${statusIcon}</span>
          <span>${statusText}</span>
        </div>
      `;
      securityChecks.appendChild(item);
    });

    // Update script details
    document.getElementById('totalScripts').textContent = scripts.total || 0;
    document.getElementById('externalScripts').textContent = scripts.external || 0;
    document.getElementById('inlineScripts').textContent = scripts.inline || 0;
  }

  updatePermissionsTab() {
    const permissions = this.analysisData.permissions || {};

    const permissionList = document.getElementById('permissionList');
    permissionList.innerHTML = '';

    const permissionItems = [
      { name: 'Location Access', icon: '📍', key: 'geolocation' },
      { name: 'Camera Access', icon: '📷', key: 'camera' },
      { name: 'Microphone Access', icon: '🎤', key: 'microphone' },
      { name: 'Notifications', icon: '🔔', key: 'notifications' },
      { name: 'Local Storage', icon: '💾', key: 'localStorage' },
      { name: 'Session Storage', icon: '🗃️', key: 'sessionStorage' }
    ];

    permissionItems.forEach(item => {
      const hasPermission = permissions[item.key];
      const statusClass = hasPermission === true ? 'permission-granted' : 
                         hasPermission === false ? 'permission-denied' : 'permission-unknown';
      const statusText = hasPermission === true ? 'Granted' : 
                        hasPermission === false ? 'Denied' : 'Unknown';

      const element = document.createElement('div');
      element.className = 'permission-item';
      element.innerHTML = `
        <div class="permission-name">
          <span class="permission-icon">${item.icon}</span>
          <span>${item.name}</span>
        </div>
        <span class="permission-status ${statusClass}">${statusText}</span>
      `;
      permissionList.appendChild(element);
    });
  }

  updateFooter() {
    const domain = this.analysisData.domain || 'Unknown';
    const timestamp = this.analysisData.timestamp ? 
      new Date(this.analysisData.timestamp).toLocaleTimeString() : 'Unknown';

    document.getElementById('domainName').textContent = domain;
    document.getElementById('timestamp').textContent = `Updated: ${timestamp}`;
  }

  switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update tab panels
    document.querySelectorAll('.tab-panel').forEach(panel => {
      panel.classList.remove('active');
    });
    document.getElementById(`${tabName}-panel`).classList.add('active');

    this.currentTab = tabName;
  }

  getScoreColor(score) {
    if (score >= 80) return '#28a745'; // Green
    if (score >= 60) return '#ffc107'; // Yellow
    if (score >= 40) return '#fd7e14'; // Orange
    return '#dc3545'; // Red
  }

  showError(message) {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('content').innerHTML = `
      <div class="empty-state">
        <p>⚠️ ${message}</p>
        <button onclick="window.location.reload()">Try Again</button>
      </div>
    `;
    document.getElementById('content').style.display = 'block';
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new TrustIDPopup();
});

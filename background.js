/**
 * Background Service Worker for TrustID Extension
 * Handles data collection, storage, and communication between components
 */

// Store analysis results for each tab
const tabAnalysis = new Map();

// Security scoring weights
const SECURITY_WEIGHTS = {
  https: 25,
  cookies: 20,
  trackers: 20,
  permissions: 15,
  scripts: 10,
  headers: 10
};

// Known tracker domains (subset for demo - in production, use comprehensive list)
const KNOWN_TRACKERS = [
  'google-analytics.com',
  'googletagmanager.com',
  'facebook.com',
  'doubleclick.net',
  'googlesyndication.com',
  'amazon-adsystem.com',
  'adsystem.amazon.com',
  'scorecardresearch.com',
  'quantserve.com',
  'outbrain.com',
  'taboola.com',
  'addthis.com',
  'sharethis.com'
];

/**
 * Initialize extension on install
 */
chrome.runtime.onInstalled.addListener(() => {
  console.log('TrustID Extension installed');
});

/**
 * Listen for tab updates to trigger analysis
 */
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && !tab.url.startsWith('chrome://')) {
    analyzeTab(tabId, tab.url);
  }
});

/**
 * Handle messages from content script and popup
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Add error handling for extension context invalidation
  if (chrome.runtime.lastError) {
    console.error('Runtime error:', chrome.runtime.lastError);
    return true; // Keep the message channel open for async responses
  }
  switch (request.action) {
    case 'getTabId':
      // Get the current tab ID for the content script
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          sendResponse({ tabId: tabs[0].id });
        } else {
          sendResponse({ error: 'No active tab found' });
        }
      });
      return true; // Keep message channel open for async response
      
    case 'getAnalysis':
      const analysis = tabAnalysis.get(request.tabId) || getDefaultAnalysis();
      sendResponse(analysis);
      break;
      
    case 'updateAnalysis':
      // Use the tab ID from the message if available, otherwise fall back to sender.tab.id
      const tabId = request.tabId || sender.tab.id;
      if (tabId) {
        updateTabAnalysis(tabId, request.data);
        sendResponse({ success: true });
      } else {
        console.error('No tab ID available for updateAnalysis');
        sendResponse({ success: false, error: 'No tab ID available' });
      }
      break;
      
    case 'analyzeCurrentTab':
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          analyzeTab(tabs[0].id, tabs[0].url);
          sendResponse({ success: true });
        }
      });
      return true; // Keep message channel open for async response
  }
});

/**
 * Analyze a specific tab
 */
async function analyzeTab(tabId, url) {
  try {
    const analysis = getDefaultAnalysis();
    analysis.url = url;
    analysis.timestamp = Date.now();
    
    // Basic URL analysis
    const urlObj = new URL(url);
    analysis.domain = urlObj.hostname;
    analysis.protocol = urlObj.protocol;
    
    // HTTPS check
    analysis.security.https = urlObj.protocol === 'https:';
    
    // Get cookies
    await analyzeCookies(urlObj.hostname, analysis);
    
    // Store initial analysis
    tabAnalysis.set(tabId, analysis);
    
    // Update badge with preliminary score
    updateBadge(tabId, calculateSecurityScore(analysis));
    
  } catch (error) {
    console.error('Error analyzing tab:', error);
  }
}

/**
 * Analyze cookies for the domain
 */
async function analyzeCookies(domain, analysis) {
  try {
    const cookies = await chrome.cookies.getAll({ domain });
    
    analysis.cookies = {
      total: cookies.length,
      session: cookies.filter(c => !c.expirationDate).length,
      persistent: cookies.filter(c => c.expirationDate).length,
      secure: cookies.filter(c => c.secure).length,
      httpOnly: cookies.filter(c => c.httpOnly).length,
      sameSite: cookies.filter(c => c.sameSite && c.sameSite !== 'no_restriction').length
    };
    
    // Check for tracking cookies
    analysis.cookies.tracking = cookies.filter(cookie => 
      isTrackingCookie(cookie.name) || KNOWN_TRACKERS.some(tracker => 
        cookie.domain.includes(tracker)
      )
    ).length;
    
  } catch (error) {
    console.error('Error analyzing cookies:', error);
  }
}

/**
 * Check if cookie name suggests tracking
 */
function isTrackingCookie(name) {
  const trackingPatterns = [
    '_ga', '_gid', '_gat', 'utm_', 'fbp', 'fbc', '_fbp', 
    'IDE', 'test_cookie', 'NID', 'DSID', '__utma', '__utmb', 
    '__utmc', '__utmz', '_dc_gtm_'
  ];
  
  return trackingPatterns.some(pattern => name.includes(pattern));
}

/**
 * Update analysis data from content script
 */
function updateTabAnalysis(tabId, data) {
  const analysis = tabAnalysis.get(tabId) || getDefaultAnalysis();
  
  // Merge data from content script
  if (data.trackers) {
    analysis.trackers = data.trackers;
  }
  
  if (data.permissions) {
    analysis.permissions = data.permissions;
  }
  
  if (data.scripts) {
    analysis.scripts = data.scripts;
  }
  
  if (data.security) {
    analysis.security = { ...analysis.security, ...data.security };
  }
  
  // Recalculate security score
  analysis.securityScore = calculateSecurityScore(analysis);
  analysis.riskLevel = getRiskLevel(analysis.securityScore);
  analysis.summary = generateSummary(analysis);
  
  tabAnalysis.set(tabId, analysis);
  updateBadge(tabId, analysis.securityScore);
}

/**
 * Calculate security score (0-100)
 */
function calculateSecurityScore(analysis) {
  let score = 0;
  
  // HTTPS (25 points)
  if (analysis.security.https) {
    score += SECURITY_WEIGHTS.https;
  }
  
  // Cookie security (20 points)
  const cookieScore = calculateCookieScore(analysis.cookies);
  score += (cookieScore / 100) * SECURITY_WEIGHTS.cookies;
  
  // Tracker analysis (20 points)
  const trackerScore = calculateTrackerScore(analysis.trackers);
  score += (trackerScore / 100) * SECURITY_WEIGHTS.trackers;
  
  // Permissions (15 points)
  const permissionScore = calculatePermissionScore(analysis.permissions);
  score += (permissionScore / 100) * SECURITY_WEIGHTS.permissions;
  
  // Script analysis (10 points)
  const scriptScore = calculateScriptScore(analysis.scripts);
  score += (scriptScore / 100) * SECURITY_WEIGHTS.scripts;
  
  // Security headers (10 points)
  const headerScore = calculateHeaderScore(analysis.security);
  score += (headerScore / 100) * SECURITY_WEIGHTS.headers;
  
  return Math.round(Math.max(0, Math.min(100, score)));
}

/**
 * Calculate cookie security score
 */
function calculateCookieScore(cookies) {
  if (!cookies || cookies.total === 0) return 100;
  
  let score = 100;
  
  // Deduct points for tracking cookies
  score -= Math.min(30, cookies.tracking * 5);
  
  // Deduct points for insecure cookies
  const insecureRatio = (cookies.total - cookies.secure) / cookies.total;
  score -= insecureRatio * 20;
  
  // Deduct points for non-httpOnly cookies
  const nonHttpOnlyRatio = (cookies.total - cookies.httpOnly) / cookies.total;
  score -= nonHttpOnlyRatio * 15;
  
  return Math.max(0, score);
}

/**
 * Calculate tracker score
 */
function calculateTrackerScore(trackers) {
  if (!trackers) return 100;
  
  const trackerCount = trackers.detected?.length || 0;
  return Math.max(0, 100 - (trackerCount * 10));
}

/**
 * Calculate permission score
 */
function calculatePermissionScore(permissions) {
  if (!permissions) return 100;
  
  let score = 100;
  const riskyPermissions = ['geolocation', 'camera', 'microphone', 'notifications'];
  
  riskyPermissions.forEach(perm => {
    if (permissions[perm]) {
      score -= 15;
    }
  });
  
  return Math.max(0, score);
}

/**
 * Calculate script security score
 */
function calculateScriptScore(scripts) {
  if (!scripts) return 100;
  
  let score = 100;
  
  // Deduct for inline scripts
  score -= Math.min(30, (scripts.inline || 0) * 5);
  
  // Deduct for external scripts from unknown domains
  score -= Math.min(20, (scripts.external || 0) * 2);
  
  return Math.max(0, score);
}

/**
 * Calculate security header score
 */
function calculateHeaderScore(security) {
  if (!security) return 50;
  
  let score = 0;
  
  if (security.csp) score += 25;
  if (security.hsts) score += 25;
  if (security.xframe) score += 25;
  if (security.xss) score += 25;
  
  return score;
}

/**
 * Get risk level based on score
 */
function getRiskLevel(score) {
  if (score >= 80) return 'low';
  if (score >= 60) return 'medium';
  if (score >= 40) return 'high';
  return 'critical';
}

/**
 * Generate user-friendly summary
 */
function generateSummary(analysis) {
  const score = analysis.securityScore;
  const risk = analysis.riskLevel;
  const trackerCount = analysis.trackers?.detected?.length || 0;
  const cookieCount = analysis.cookies?.total || 0;
  
  if (score >= 80) {
    return `This website appears secure with ${analysis.security.https ? 'HTTPS encryption' : 'basic security'}. ${trackerCount > 0 ? `${trackerCount} tracker(s) detected.` : 'No major tracking concerns.'}`;
  } else if (score >= 60) {
    return `This website has moderate privacy concerns. ${trackerCount} tracker(s) and ${cookieCount} cookies detected. Consider reviewing permissions.`;
  } else {
    return `This website has significant privacy and security risks. ${trackerCount} tracker(s) detected, ${!analysis.security.https ? 'no HTTPS encryption, ' : ''}and multiple privacy concerns identified.`;
  }
}

/**
 * Update extension badge
 */
function updateBadge(tabId, score) {
  const color = score >= 80 ? '#4CAF50' : score >= 60 ? '#FF9800' : '#F44336';
  const text = score.toString();
  
  chrome.action.setBadgeText({ text, tabId });
  chrome.action.setBadgeBackgroundColor({ color, tabId });
}

/**
 * Get default analysis structure
 */
function getDefaultAnalysis() {
  return {
    url: '',
    domain: '',
    protocol: '',
    timestamp: Date.now(),
    securityScore: 0,
    riskLevel: 'unknown',
    summary: 'Analyzing website...',
    security: {
      https: false,
      csp: false,
      hsts: false,
      xframe: false,
      xss: false
    },
    cookies: {
      total: 0,
      session: 0,
      persistent: 0,
      secure: 0,
      httpOnly: 0,
      sameSite: 0,
      tracking: 0
    },
    trackers: {
      detected: [],
      categories: {}
    },
    permissions: {},
    scripts: {
      total: 0,
      inline: 0,
      external: 0,
      suspicious: []
    }
  };
}

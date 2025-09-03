/**
 * Content Script for TrustID Extension
 * Scans the current webpage for privacy and security indicators
 */

(function() {
  'use strict';

  // Known tracker domains and patterns
  const TRACKER_DOMAINS = [
    'google-analytics.com', 'googletagmanager.com', 'facebook.com', 'doubleclick.net',
    'googlesyndication.com', 'amazon-adsystem.com', 'scorecardresearch.com',
    'quantserve.com', 'outbrain.com', 'taboola.com', 'addthis.com', 'sharethis.com',
    'hotjar.com', 'fullstory.com', 'mixpanel.com', 'segment.com', 'amplitude.com'
  ];

  // Tracker categories
  const TRACKER_CATEGORIES = {
    'google-analytics.com': 'Analytics',
    'googletagmanager.com': 'Analytics',
    'facebook.com': 'Social Media',
    'doubleclick.net': 'Advertising',
    'googlesyndication.com': 'Advertising',
    'amazon-adsystem.com': 'Advertising',
    'hotjar.com': 'User Behavior',
    'fullstory.com': 'User Behavior',
    'mixpanel.com': 'Analytics',
    'segment.com': 'Analytics'
  };

  let analysisData = {
    trackers: { detected: [], categories: {} },
    permissions: {},
    scripts: { total: 0, inline: 0, external: 0, suspicious: [] },
    security: {}
  };

  /**
   * Initialize content script analysis
   */
  function initializeAnalysis() {
    try {
      analyzeScripts();
      analyzeTrackers();
      analyzePermissions();
      analyzeSecurityHeaders();
      injectDetectionScript();
      
      // Get the current tab ID and send analysis to background script
      chrome.runtime.sendMessage({ action: 'getTabId' }, (response) => {
        if (chrome.runtime.lastError) {
          console.error('Error getting tab ID:', chrome.runtime.lastError);
          return;
        }
        
        const tabId = response && response.tabId;
        if (tabId) {
          chrome.runtime.sendMessage({
            action: 'updateAnalysis',
            tabId: tabId,
            data: analysisData
          });
        } else {
          console.error('Could not determine tab ID');
        }
      });
      
    } catch (error) {
      console.error('TrustID: Error during analysis:', error);
    }
  }

  /**
   * Analyze all scripts on the page
   */
  function analyzeScripts() {
    const scripts = document.querySelectorAll('script');
    analysisData.scripts.total = scripts.length;
    
    scripts.forEach(script => {
      if (script.src) {
        // External script
        analysisData.scripts.external++;
        
        // Check if script is from known tracker
        const scriptDomain = extractDomain(script.src);
        if (TRACKER_DOMAINS.some(tracker => scriptDomain.includes(tracker))) {
          addTracker(scriptDomain, script.src);
        }
        
        // Check for suspicious patterns
        if (isSuspiciousScript(script.src)) {
          analysisData.scripts.suspicious.push(script.src);
        }
      } else {
        // Inline script
        analysisData.scripts.inline++;
        
        // Check inline script content for tracking patterns
        if (script.textContent && containsTrackingCode(script.textContent)) {
          analysisData.scripts.suspicious.push('inline-tracking');
        }
      }
    });
  }

  /**
   * Analyze network requests for trackers
   */
  function analyzeTrackers() {
    // Analyze existing resources
    const resources = performance.getEntriesByType('resource');
    
    resources.forEach(resource => {
      const domain = extractDomain(resource.name);
      
      if (TRACKER_DOMAINS.some(tracker => domain.includes(tracker))) {
        addTracker(domain, resource.name);
      }
    });

    // Analyze images (often used for tracking pixels)
    const images = document.querySelectorAll('img');
    images.forEach(img => {
      if (img.src && img.width <= 1 && img.height <= 1) {
        const domain = extractDomain(img.src);
        if (TRACKER_DOMAINS.some(tracker => domain.includes(tracker))) {
          addTracker(domain, img.src, 'Tracking Pixel');
        }
      }
    });

    // Analyze iframes
    const iframes = document.querySelectorAll('iframe');
    iframes.forEach(iframe => {
      if (iframe.src) {
        const domain = extractDomain(iframe.src);
        if (TRACKER_DOMAINS.some(tracker => domain.includes(tracker))) {
          addTracker(domain, iframe.src, 'Embedded Content');
        }
      }
    });
  }

  /**
   * Check for API permissions being used
   */
  function analyzePermissions() {
    // Check geolocation
    if (navigator.geolocation) {
      analysisData.permissions.geolocation = checkGeolocationUsage();
    }

    // Check camera/microphone
    if (navigator.mediaDevices) {
      analysisData.permissions.camera = checkMediaUsage('videoinput');
      analysisData.permissions.microphone = checkMediaUsage('audioinput');
    }

    // Check notifications
    if ('Notification' in window) {
      analysisData.permissions.notifications = Notification.permission !== 'default';
    }

    // Check storage usage
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      navigator.storage.estimate().then(estimate => {
        analysisData.permissions.storage = estimate.usage > 0;
      });
    }

    // Check for localStorage usage
    try {
      analysisData.permissions.localStorage = localStorage.length > 0;
    } catch (e) {
      analysisData.permissions.localStorage = false;
    }

    // Check for sessionStorage usage
    try {
      analysisData.permissions.sessionStorage = sessionStorage.length > 0;
    } catch (e) {
      analysisData.permissions.sessionStorage = false;
    }
  }

  /**
   * Analyze security headers (limited from content script)
   */
  function analyzeSecurityHeaders() {
    // Check for CSP meta tag
    const cspMeta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
    analysisData.security.csp = !!cspMeta;

    // Check for X-Frame-Options meta tag
    const frameMeta = document.querySelector('meta[http-equiv="X-Frame-Options"]');
    analysisData.security.xframe = !!frameMeta;

    // Check if page is loaded over HTTPS
    analysisData.security.https = location.protocol === 'https:';

    // Check for mixed content
    analysisData.security.mixedContent = checkMixedContent();
  }

  /**
   * Inject script to detect additional API usage
   */
  function injectDetectionScript() {
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('injected.js');
    script.onload = function() {
      this.remove();
    };
    (document.head || document.documentElement).appendChild(script);
  }

  /**
   * Add detected tracker to analysis
   */
  function addTracker(domain, url, type = 'Script') {
    if (!analysisData.trackers.detected.find(t => t.domain === domain)) {
      const category = TRACKER_CATEGORIES[domain] || 'Unknown';
      
      analysisData.trackers.detected.push({
        domain,
        url,
        type,
        category
      });

      // Update category count
      analysisData.trackers.categories[category] = 
        (analysisData.trackers.categories[category] || 0) + 1;
    }
  }

  /**
   * Extract domain from URL
   */
  function extractDomain(url) {
    try {
      return new URL(url).hostname;
    } catch (e) {
      return url;
    }
  }

  /**
   * Check if script URL looks suspicious
   */
  function isSuspiciousScript(url) {
    const suspiciousPatterns = [
      /track/i, /analytics/i, /pixel/i, /beacon/i, 
      /collect/i, /gather/i, /monitor/i
    ];
    
    return suspiciousPatterns.some(pattern => pattern.test(url));
  }

  /**
   * Check if script content contains tracking code
   */
  function containsTrackingCode(content) {
    const trackingPatterns = [
      /gtag\(/i, /ga\(/i, /fbq\(/i, /_gaq/i,
      /google-analytics/i, /googletagmanager/i,
      /facebook\.com\/tr/i, /doubleclick/i
    ];
    
    return trackingPatterns.some(pattern => pattern.test(content));
  }

  /**
   * Check if geolocation is being used
   */
  function checkGeolocationUsage() {
    // This is a simplified check - in reality, we'd need to monitor API calls
    return document.body.innerHTML.includes('getCurrentPosition') ||
           document.body.innerHTML.includes('watchPosition');
  }

  /**
   * Check if media devices are being accessed
   */
  function checkMediaUsage(kind) {
    // Check if getUserMedia is being called
    return document.body.innerHTML.includes('getUserMedia') ||
           document.body.innerHTML.includes('mediaDevices');
  }

  /**
   * Check for mixed content issues
   */
  function checkMixedContent() {
    if (location.protocol !== 'https:') return false;
    
    const httpResources = Array.from(document.querySelectorAll('img, script, link')).filter(el => {
      const src = el.src || el.href;
      return src && src.startsWith('http://');
    });
    
    return httpResources.length > 0;
  }

  /**
   * Monitor for dynamic content changes
   */
  function setupMutationObserver() {
    const observer = new MutationObserver(mutations => {
      let shouldReanalyze = false;
      
      mutations.forEach(mutation => {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.tagName === 'SCRIPT' || node.tagName === 'IMG' || node.tagName === 'IFRAME') {
                shouldReanalyze = true;
              }
            }
          });
        }
      });
      
      if (shouldReanalyze) {
        // Re-analyze after a short delay to batch changes
        setTimeout(() => {
          analyzeScripts();
          analyzeTrackers();
          
          chrome.runtime.sendMessage({
            action: 'updateAnalysis',
            data: analysisData
          });
        }, 500);
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /**
   * Listen for messages from background script
   */
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'reanalyze') {
      initializeAnalysis();
      sendResponse({ success: true });
    }
  });

  // Enhanced initialization that works on all pages
  function startAnalysis() {
    try {
      // Check if we're in a valid context
      if (document.contentType && !document.contentType.includes('text/html')) {
        console.log('TrustID: Not an HTML document, skipping analysis');
        return;
      }

      // Use requestIdleCallback if available, otherwise use a small delay
      if (window.requestIdleCallback) {
        window.requestIdleCallback(() => initializeAnalysis(), { timeout: 2000 });
      } else {
        setTimeout(initializeAnalysis, 500);
      }
    } catch (error) {
      console.error('TrustID: Error in startAnalysis:', error);
    }
  }

  // Start analysis when DOM is ready or immediately if already loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startAnalysis);
  } else {
    startAnalysis();
  }

  // Set up mutation observer for dynamic content
  if (document.body) {
    setupMutationObserver();
  } else {
    document.addEventListener('DOMContentLoaded', setupMutationObserver);
  }

})();

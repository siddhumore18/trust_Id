/**
 * Injected Script for TrustID Extension
 * Runs in the page context to detect API usage that content scripts cannot access
 */

(function() {
  'use strict';

  const detectedAPIs = {
    geolocation: false,
    camera: false,
    microphone: false,
    notifications: false,
    storage: false,
    webrtc: false,
    battery: false,
    deviceMotion: false,
    deviceOrientation: false
  };

  // Override navigator.geolocation methods
  if (navigator.geolocation) {
    const originalGetCurrentPosition = navigator.geolocation.getCurrentPosition;
    const originalWatchPosition = navigator.geolocation.watchPosition;

    navigator.geolocation.getCurrentPosition = function(...args) {
      detectedAPIs.geolocation = true;
      return originalGetCurrentPosition.apply(this, args);
    };

    navigator.geolocation.watchPosition = function(...args) {
      detectedAPIs.geolocation = true;
      return originalWatchPosition.apply(this, args);
    };
  }

  // Override getUserMedia
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    const originalGetUserMedia = navigator.mediaDevices.getUserMedia;

    navigator.mediaDevices.getUserMedia = function(constraints) {
      if (constraints.video) detectedAPIs.camera = true;
      if (constraints.audio) detectedAPIs.microphone = true;
      return originalGetUserMedia.apply(this, arguments);
    };
  }

  // Override Notification.requestPermission
  if (window.Notification && Notification.requestPermission) {
    const originalRequestPermission = Notification.requestPermission;

    Notification.requestPermission = function(...args) {
      detectedAPIs.notifications = true;
      return originalRequestPermission.apply(this, args);
    };
  }

  // Override storage APIs
  if (navigator.storage) {
    const originalPersist = navigator.storage.persist;
    if (originalPersist) {
      navigator.storage.persist = function(...args) {
        detectedAPIs.storage = true;
        return originalPersist.apply(this, args);
      };
    }
  }

  // Detect WebRTC usage
  if (window.RTCPeerConnection || window.webkitRTCPeerConnection || window.mozRTCPeerConnection) {
    const RTCPeerConnection = window.RTCPeerConnection || window.webkitRTCPeerConnection || window.mozRTCPeerConnection;
    const originalRTC = RTCPeerConnection;

    window.RTCPeerConnection = function(...args) {
      detectedAPIs.webrtc = true;
      return new originalRTC(...args);
    };
  }

  // Detect battery API usage
  if (navigator.getBattery) {
    const originalGetBattery = navigator.getBattery;
    navigator.getBattery = function(...args) {
      detectedAPIs.battery = true;
      return originalGetBattery.apply(this, args);
    };
  }

  // Detect device motion/orientation
  window.addEventListener('devicemotion', function() {
    detectedAPIs.deviceMotion = true;
  }, { once: true });

  window.addEventListener('deviceorientation', function() {
    detectedAPIs.deviceOrientation = true;
  }, { once: true });

  // Send detected APIs to content script
  function sendDetectedAPIs() {
    window.postMessage({
      type: 'TRUSTID_API_DETECTION',
      apis: detectedAPIs
    }, '*');
  }

  // Send initial state and then periodically
  setTimeout(sendDetectedAPIs, 1000);
  setInterval(sendDetectedAPIs, 5000);

})();

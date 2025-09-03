# TrustID - Privacy & Security Analyzer Chrome Extension

A comprehensive Chrome extension that analyzes website privacy and security, providing users with detailed insights about trackers, permissions, cookies, and security measures.

## Features

### 🔍 **Comprehensive Analysis**
- **Security Score (0-100)**: Real-time scoring based on HTTPS, cookies, trackers, permissions, scripts, and security headers
- **Privacy Assessment**: Detects and categorizes trackers, cookies, and data collection practices
- **Permission Monitoring**: Tracks API usage including geolocation, camera, microphone, notifications, and storage
- **Script Analysis**: Identifies inline vs external scripts, suspicious patterns, and potential security risks

### 🎯 **User-Friendly Interface**
- **Visual Security Score**: Circular progress indicator with color-coded risk levels
- **Tabbed Interface**: Organized privacy, security, and permissions information
- **Real-time Updates**: Automatic analysis refresh and dynamic content monitoring
- **Clear Summaries**: Plain-language explanations of privacy concerns and security status

### 🛡️ **Security Features**
- **HTTPS Detection**: Verifies secure connection and mixed content issues
- **Security Headers**: Checks for CSP, HSTS, X-Frame-Options, and XSS protection
- **Cookie Analysis**: Evaluates cookie security, tracking patterns, and compliance
- **Tracker Detection**: Identifies known tracking domains and categorizes by purpose

## Installation

### From Source (Developer Mode)
1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension directory
5. The TrustID extension icon should appear in your toolbar

### From Chrome Web Store
*Coming soon - extension will be published to the Chrome Web Store*

## Usage

1. **Navigate to any website** - The extension automatically analyzes the current page
2. **Click the TrustID icon** in your toolbar to view the analysis
3. **Review the security score** and risk level in the popup
4. **Explore detailed information** using the Privacy, Security, and Permissions tabs
5. **Refresh analysis** using the refresh button for updated results

## Architecture

### Manifest V3 Structure
```
trustid-extension/
├── manifest.json          # Extension configuration and permissions
├── background.js          # Service worker for data collection and analysis
├── content.js            # Content script for webpage scanning
├── injected.js           # Injected script for API detection
├── popup.html            # Main UI interface
├── popup.css             # Styling for the popup interface
├── popup.js              # Popup logic and user interactions
├── icons/                # Extension icons (16, 32, 48, 128px)
└── README.md             # Documentation
```

### Key Components

#### **Background Service Worker** (`background.js`)
- Manages tab analysis and data storage
- Implements security scoring algorithm
- Handles cookie analysis and tracker detection
- Coordinates communication between components

#### **Content Script** (`content.js`)
- Scans webpage for scripts, trackers, and security features
- Analyzes DOM elements and network requests
- Monitors dynamic content changes
- Detects tracking pixels and embedded content

#### **Injected Script** (`injected.js`)
- Runs in page context to detect API usage
- Monitors geolocation, media, and notification requests
- Tracks WebRTC and storage API calls
- Provides deep API access that content scripts cannot reach

#### **Popup Interface** (`popup.html/css/js`)
- Modern, responsive UI with tabbed navigation
- Real-time security score visualization
- Detailed privacy and security information
- User-friendly summaries and recommendations

## Security Scoring Algorithm

The extension calculates a security score (0-100) based on weighted factors:

- **HTTPS (25 points)**: Secure connection and mixed content analysis
- **Cookies (20 points)**: Security attributes, tracking patterns, and compliance
- **Trackers (20 points)**: Number and type of detected tracking services
- **Permissions (15 points)**: Risky API usage and data access patterns
- **Scripts (10 points)**: Inline vs external scripts and suspicious patterns
- **Headers (10 points)**: Security headers like CSP, HSTS, X-Frame-Options

### Risk Levels
- **Low Risk (80-100)**: Excellent security and privacy practices
- **Medium Risk (60-79)**: Good security with minor privacy concerns
- **High Risk (40-59)**: Significant privacy and security issues
- **Critical Risk (0-39)**: Major security vulnerabilities and privacy risks

## Privacy Policy

TrustID analyzes websites locally in your browser and does not:
- Send your browsing data to external servers
- Store personal information or browsing history
- Track your online activity
- Share data with third parties

All analysis is performed locally, and results are stored temporarily in your browser's local storage.

## Development

### Prerequisites
- Chrome browser (version 88+)
- Basic knowledge of JavaScript, HTML, and CSS
- Understanding of Chrome Extension APIs

### Local Development
1. Make changes to the source files
2. Reload the extension in `chrome://extensions/`
3. Test on various websites
4. Check the browser console for any errors

### Testing
- Test on websites with different security configurations
- Verify tracker detection accuracy
- Ensure UI responsiveness across different screen sizes
- Test permission detection with various APIs

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes with clear commit messages
4. Test thoroughly on multiple websites
5. Submit a pull request with detailed description

## Known Limitations

- **Content Security Policy**: Some websites may block the injected script
- **Dynamic Content**: Heavy AJAX sites may require manual refresh
- **Tracker Database**: Limited to known tracker domains (expandable)
- **Security Headers**: Only detects meta tag headers, not HTTP headers

## Future Enhancements

- [ ] Expanded tracker database with regular updates
- [ ] Integration with security vulnerability databases
- [ ] Export functionality for privacy reports
- [ ] Whitelist/blacklist management for trusted sites
- [ ] Advanced filtering and search capabilities
- [ ] Integration with privacy-focused DNS services

## License

MIT License - see LICENSE file for details

## Support

For issues, feature requests, or questions:
- Create an issue on GitHub
- Check existing documentation
- Review the troubleshooting guide

---

**Version**: 1.0.0  
**Last Updated**: September 2025  
**Compatibility**: Chrome 88+, Manifest V3

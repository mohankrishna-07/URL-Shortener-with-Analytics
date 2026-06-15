const express = require('express');
const router = express.Router();
const requestIp = require('request-ip');
const Url = require('../models/Url');
const Visit = require('../models/Visit');

// Mock Countries for Localhost testing to populate analytics beautifully
const mockCountries = ['United States', 'India', 'United Kingdom', 'Germany', 'Canada', 'Australia', 'Japan', 'France'];
const getRandomCountry = () => {
  return mockCountries[Math.floor(Math.random() * mockCountries.length)];
};

// @route   GET /r/:code
// @desc    Redirect short code to original URL and log analytics
// @access  Public
router.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;

    // Find the URL
    const url = await Url.findOne({ shortCode: code });

    if (!url) {
      // Return beautiful HTML 404
      return res.status(404).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Link Not Found | Shortify</title>
          <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&display=swap" rel="stylesheet">
          <style>
            body {
              font-family: 'Outfit', sans-serif;
              background-color: #0b0f19;
              color: #f8fafc;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              height: 100vh;
              margin: 0;
              background-image: 
                radial-gradient(at 0% 0%, hsla(253,16%,7%,1) 0, transparent 50%), 
                radial-gradient(at 50% 0%, hsla(225,39%,30%,0.2) 0, transparent 50%), 
                radial-gradient(at 100% 0%, hsla(339,49%,30%,0.1) 0, transparent 50%);
            }
            .card {
              background: rgba(17, 24, 39, 0.7);
              backdrop-filter: blur(16px);
              padding: 3rem 2rem;
              border-radius: 24px;
              text-align: center;
              border: 1px solid rgba(255, 255, 255, 0.08);
              box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
              max-width: 480px;
              width: 90%;
            }
            .icon {
              font-size: 4rem;
              margin-bottom: 1rem;
            }
            h1 {
              color: #ef4444;
              margin-top: 0;
              font-size: 2.2rem;
              font-weight: 700;
              letter-spacing: -0.025em;
            }
            p {
              color: #94a3b8;
              font-size: 1.1rem;
              line-height: 1.6;
              margin-bottom: 2rem;
            }
            .btn {
              display: inline-block;
              padding: 0.8rem 1.8rem;
              background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
              color: white;
              text-decoration: none;
              border-radius: 12px;
              font-weight: 600;
              transition: all 0.2s ease;
              box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
            }
            .btn:hover {
              transform: translateY(-2px);
              box-shadow: 0 6px 20px rgba(59, 130, 246, 0.4);
            }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="icon">🔍</div>
            <h1>Link Not Found</h1>
            <p>The shortened URL you are looking for does not exist or has been deleted by its owner.</p>
            <a href="http://localhost:5173" class="btn">Go to Dashboard</a>
          </div>
        </body>
        </html>
      `);
    }

    // Check expiration
    if (url.expiresAt && new Date(url.expiresAt) < new Date()) {
      return res.status(410).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Link Expired | Shortify</title>
          <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&display=swap" rel="stylesheet">
          <style>
            body {
              font-family: 'Outfit', sans-serif;
              background-color: #0b0f19;
              color: #f8fafc;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              height: 100vh;
              margin: 0;
              background-image: 
                radial-gradient(at 0% 0%, hsla(253,16%,7%,1) 0, transparent 50%), 
                radial-gradient(at 50% 0%, hsla(225,39%,30%,0.2) 0, transparent 50%), 
                radial-gradient(at 100% 0%, hsla(339,49%,30%,0.1) 0, transparent 50%);
            }
            .card {
              background: rgba(17, 24, 39, 0.7);
              backdrop-filter: blur(16px);
              padding: 3rem 2rem;
              border-radius: 24px;
              text-align: center;
              border: 1px solid rgba(255, 255, 255, 0.08);
              box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
              max-width: 480px;
              width: 90%;
            }
            .icon {
              font-size: 4rem;
              margin-bottom: 1rem;
            }
            h1 {
              color: #f59e0b;
              margin-top: 0;
              font-size: 2.2rem;
              font-weight: 700;
              letter-spacing: -0.025em;
            }
            p {
              color: #94a3b8;
              font-size: 1.1rem;
              line-height: 1.6;
              margin-bottom: 2rem;
            }
            .btn {
              display: inline-block;
              padding: 0.8rem 1.8rem;
              background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
              color: white;
              text-decoration: none;
              border-radius: 12px;
              font-weight: 600;
              transition: all 0.2s ease;
              box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
            }
            .btn:hover {
              transform: translateY(-2px);
              box-shadow: 0 6px 20px rgba(59, 130, 246, 0.4);
            }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="icon">⏳</div>
            <h1>Link Expired</h1>
            <p>This shortened URL has expired and is no longer active. Expiration limit was reached.</p>
            <a href="http://localhost:5173" class="btn">Go to Dashboard</a>
          </div>
        </body>
        </html>
      `);
    }

    // Increment click count
    url.clicks += 1;
    await url.save();

    // Get visitor information
    const clientIp = requestIp.getClientIp(req) || 'Unknown';
    
    // Set mock country for localhost addresses so analytics data is rich
    let country = 'Localhost';
    if (
      clientIp === '127.0.0.1' || 
      clientIp === '::1' || 
      clientIp === '::ffff:127.0.0.1' || 
      clientIp.startsWith('192.168.') || 
      clientIp.startsWith('10.')
    ) {
      country = getRandomCountry();
    } else {
      country = 'United States';
    }

    // Parse user agent
    let browser = 'Unknown';
    let os = 'Unknown';
    let device = 'Desktop';
    const userAgentString = req.headers['user-agent'] || 'Unknown';

    if (req.useragent) {
      browser = req.useragent.browser || 'Unknown';
      os = req.useragent.os || 'Unknown';
      if (req.useragent.isMobile) {
        device = 'Mobile';
      } else if (req.useragent.isTablet) {
        device = 'Tablet';
      } else {
        device = 'Desktop';
      }
    }

    // Create visit record
    await Visit.create({
      urlId: url._id,
      ipAddress: clientIp,
      userAgent: userAgentString,
      browser,
      os,
      device,
      country,
    });

    // Server-side redirect (302 Found)
    return res.redirect(302, url.originalUrl);
  } catch (error) {
    console.error('Redirect Error:', error);
    return res.status(500).send('Server Error during redirection.');
  }
});

module.exports = router;

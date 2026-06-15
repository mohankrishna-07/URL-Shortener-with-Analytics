const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Url = require('../models/Url');
const Visit = require('../models/Visit');

// Helper: Auto-prefix HTTP protocol if missing
const cleanUrl = (urlStr) => {
  if (!urlStr) return '';
  let url = urlStr.trim();
  if (!/^https?:\/\//i.test(url)) {
    url = 'http://' + url;
  }
  return url;
};

// Helper: Simple URL Validation
const isValidUrl = (urlStr) => {
  try {
    const cleaned = cleanUrl(urlStr);
    const parsed = new URL(cleaned);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (err) {
    return false;
  }
};

// Helper: Generate Unique Short Code
const generateShortCode = async (length = 6) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let isUnique = false;
  let code = '';
  let attempts = 0;

  while (!isUnique && attempts < 10) {
    code = '';
    for (let i = 0; i < length; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    // Check if it's already in the DB
    const existing = await Url.findOne({ shortCode: code });
    if (!existing) {
      isUnique = true;
    }
    attempts++;
  }

  if (!isUnique) {
    throw new Error('Failed to generate a unique short code.');
  }
  return code;
};

// @route   POST api/url/shorten
// @desc    Create a shortened URL
// @access  Private
router.post('/shorten', protect, async (req, res) => {
  try {
    const { originalUrl, title, customAlias, expiresAt } = req.body;

    if (!originalUrl) {
      return res.status(400).json({ message: 'Original URL is required' });
    }

    if (!isValidUrl(originalUrl)) {
      return res.status(400).json({ message: 'Please provide a valid URL' });
    }

    const targetUrl = cleanUrl(originalUrl);
    let finalCode = '';

    if (customAlias) {
      // Clean and validate custom alias
      const alias = customAlias.trim();
      if (alias.length < 3) {
        return res.status(400).json({ message: 'Custom alias must be at least 3 characters long' });
      }
      if (!/^[a-zA-Z0-9-_]+$/.test(alias)) {
        return res.status(400).json({ message: 'Custom alias can only contain letters, numbers, hyphens, and underscores' });
      }

      // Check if alias is already used
      const existing = await Url.findOne({ shortCode: alias });
      if (existing) {
        return res.status(400).json({ message: 'Custom alias is already taken' });
      }
      finalCode = alias;
    } else {
      finalCode = await generateShortCode();
    }

    // Parse expiresAt
    let parsedExpiry = null;
    if (expiresAt) {
      parsedExpiry = new Date(expiresAt);
      if (isNaN(parsedExpiry.getTime())) {
        return res.status(400).json({ message: 'Invalid expiration date' });
      }
      if (parsedExpiry <= new Date()) {
        return res.status(400).json({ message: 'Expiration date must be in the future' });
      }
    }

    // Determine Title
    let finalTitle = title ? title.trim() : '';
    if (!finalTitle) {
      try {
        finalTitle = new URL(targetUrl).hostname;
      } catch (err) {
        finalTitle = 'Shortened Link';
      }
    }

    const newUrl = await Url.create({
      originalUrl: targetUrl,
      shortCode: finalCode,
      title: finalTitle,
      customAlias: customAlias ? finalCode : undefined,
      userId: req.user.id,
      expiresAt: parsedExpiry,
    });

    return res.status(201).json(newUrl);
  } catch (error) {
    console.error('Shorten Error:', error);
    res.status(500).json({ message: 'Server Error during URL shortening', error: error.message });
  }
});

// @route   GET api/url/my-urls
// @desc    Get all shortened URLs for the logged in user
// @access  Private
router.get('/my-urls', protect, async (req, res) => {
  try {
    const urls = await Url.find({ userId: req.user.id }).sort({ createdAt: -1 });
    return res.json(urls);
  } catch (error) {
    console.error('Fetch URLs Error:', error);
    res.status(500).json({ message: 'Server Error fetching URLs', error: error.message });
  }
});

// @route   PUT api/url/:id
// @desc    Update a shortened URL's destination or title
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const { originalUrl, title, expiresAt } = req.body;
    const url = await Url.findById(req.params.id);

    if (!url) {
      return res.status(404).json({ message: 'URL not found' });
    }

    // Verify ownership
    if (url.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to edit this URL' });
    }

    if (originalUrl) {
      if (!isValidUrl(originalUrl)) {
        return res.status(400).json({ message: 'Please provide a valid URL' });
      }
      url.originalUrl = cleanUrl(originalUrl);
    }

    if (title !== undefined) {
      url.title = title.trim() || new URL(url.originalUrl).hostname;
    }

    if (expiresAt !== undefined) {
      if (expiresAt === null || expiresAt === '') {
        url.expiresAt = null;
      } else {
        const parsedExpiry = new Date(expiresAt);
        if (isNaN(parsedExpiry.getTime())) {
          return res.status(400).json({ message: 'Invalid expiration date' });
        }
        if (parsedExpiry <= new Date()) {
          return res.status(400).json({ message: 'Expiration date must be in the future' });
        }
        url.expiresAt = parsedExpiry;
      }
    }

    await url.save();
    return res.json(url);
  } catch (error) {
    console.error('Update URL Error:', error);
    res.status(500).json({ message: 'Server Error updating URL', error: error.message });
  }
});

// @route   DELETE api/url/:id
// @desc    Delete a shortened URL
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const url = await Url.findById(req.params.id);

    if (!url) {
      return res.status(404).json({ message: 'URL not found' });
    }

    // Verify ownership
    if (url.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this URL' });
    }

    // Delete associated visits
    await Visit.deleteMany({ urlId: url._id });
    
    // Delete the URL
    await Url.findByIdAndDelete(req.params.id);

    return res.json({ message: 'URL and analytics deleted successfully' });
  } catch (error) {
    console.error('Delete URL Error:', error);
    res.status(500).json({ message: 'Server Error deleting URL', error: error.message });
  }
});

// @route   POST api/url/bulk
// @desc    Bulk create shortened URLs
// @access  Private
router.post('/bulk', protect, async (req, res) => {
  try {
    const { urls } = req.body; // Expecting array of { originalUrl, title, expiresAt, customAlias }

    if (!urls || !Array.isArray(urls)) {
      return res.status(400).json({ message: 'Invalid bulk data format. Expected an array of URLs.' });
    }

    const results = {
      success: [],
      failed: [],
    };

    for (let index = 0; index < urls.length; index++) {
      const item = urls[index];
      const { originalUrl, title, customAlias, expiresAt } = item;

      if (!originalUrl) {
        results.failed.push({ index, url: originalUrl || 'Empty', error: 'Original URL is required' });
        continue;
      }

      if (!isValidUrl(originalUrl)) {
        results.failed.push({ index, url: originalUrl, error: 'Invalid URL structure' });
        continue;
      }

      const targetUrl = cleanUrl(originalUrl);
      let finalCode = '';

      if (customAlias) {
        const alias = customAlias.trim();
        if (alias.length < 3 || !/^[a-zA-Z0-9-_]+$/.test(alias)) {
          results.failed.push({ index, url: originalUrl, error: 'Custom alias has invalid characters or is too short' });
          continue;
        }

        const existing = await Url.findOne({ shortCode: alias });
        if (existing) {
          results.failed.push({ index, url: originalUrl, error: `Alias '${alias}' is already in use` });
          continue;
        }
        finalCode = alias;
      } else {
        try {
          finalCode = await generateShortCode();
        } catch (err) {
          results.failed.push({ index, url: originalUrl, error: 'Short code generator collision limit reached' });
          continue;
        }
      }

      let parsedExpiry = null;
      if (expiresAt) {
        parsedExpiry = new Date(expiresAt);
        if (isNaN(parsedExpiry.getTime()) || parsedExpiry <= new Date()) {
          results.failed.push({ index, url: originalUrl, error: 'Expiration date must be in the future' });
          continue;
        }
      }

      let finalTitle = title ? title.trim() : '';
      if (!finalTitle) {
        try {
          finalTitle = new URL(targetUrl).hostname;
        } catch (err) {
          finalTitle = 'Shortened Link';
        }
      }

      try {
        const createdUrl = await Url.create({
          originalUrl: targetUrl,
          shortCode: finalCode,
          title: finalTitle,
          customAlias: customAlias ? finalCode : undefined,
          userId: req.user.id,
          expiresAt: parsedExpiry,
        });
        results.success.push(createdUrl);
      } catch (dbErr) {
        results.failed.push({ index, url: originalUrl, error: dbErr.message });
      }
    }

    return res.status(200).json(results);
  } catch (error) {
    console.error('Bulk Shorten Error:', error);
    res.status(500).json({ message: 'Server Error during bulk shortening', error: error.message });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Url = require('../models/Url');
const Visit = require('../models/Visit');

// @route   GET api/analytics/:id
// @desc    Get detailed analytics for a short URL
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const url = await Url.findById(req.params.id);

    if (!url) {
      return res.status(404).json({ message: 'URL not found' });
    }

    // Verify ownership
    if (url.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to view analytics for this URL' });
    }

    // Get all visits for this URL
    const visits = await Visit.find({ urlId: url._id }).sort({ timestamp: -1 });

    const totalClicks = url.clicks;
    const lastVisited = visits.length > 0 ? visits[0].timestamp : null;

    // Compile distributions
    const deviceDist = {};
    const browserDist = {};
    const osDist = {};
    const countryDist = {};
    const dailyClicks = {};

    // Initialize the last 7 days with 0 clicks
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0]; // YYYY-MM-DD
      last7Days.push(dateStr);
      dailyClicks[dateStr] = 0;
    }

    visits.forEach((visit) => {
      // Devices
      const dev = visit.device || 'Desktop';
      deviceDist[dev] = (deviceDist[dev] || 0) + 1;

      // Browsers
      const browser = visit.browser || 'Unknown';
      browserDist[browser] = (browserDist[browser] || 0) + 1;

      // OS
      const os = visit.os || 'Unknown';
      osDist[os] = (osDist[os] || 0) + 1;

      // Countries
      const country = visit.country || 'Localhost';
      countryDist[country] = (countryDist[country] || 0) + 1;

      // Click trend (by date in local ISO format)
      try {
        const visitDate = new Date(visit.timestamp);
        // Offset timezone difference for clean date groupings
        const offset = visitDate.getTimezoneOffset();
        const localDate = new Date(visitDate.getTime() - (offset * 60 * 1000));
        const dateStr = localDate.toISOString().split('T')[0];

        if (dateStr in dailyClicks) {
          dailyClicks[dateStr] += 1;
        } else {
          // Store dates outside last 7 days too if we want a complete trend
          dailyClicks[dateStr] = 1;
        }
      } catch (dateErr) {
        console.error('Error grouping date:', dateErr);
      }
    });

    // Format daily click stats for line chart (sorted by date)
    const dailyStats = Object.keys(dailyClicks)
      .sort()
      .map((date) => ({
        date,
        clicks: dailyClicks[date],
      }));

    // Convert distributions to array format for Recharts pie/bar charts
    const formatDist = (distObj) => {
      return Object.keys(distObj).map((name) => ({
        name,
        value: distObj[name],
      }));
    };

    return res.json({
      url,
      totalClicks,
      lastVisited,
      recentVisits: visits.slice(0, 20), // Last 20 visits
      dailyStats,
      deviceStats: formatDist(deviceDist),
      browserStats: formatDist(browserDist),
      osStats: formatDist(osDist),
      countryStats: formatDist(countryDist),
    });
  } catch (error) {
    console.error('Analytics Fetch Error:', error);
    res.status(500).json({ message: 'Server Error fetching analytics', error: error.message });
  }
});

module.exports = router;

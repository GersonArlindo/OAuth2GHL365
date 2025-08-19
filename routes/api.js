const express = require('express');
const axios = require('axios');
const router = express.Router();

// Refresh access token
router.post('/refresh-token', async (req, res) => {
    const { refresh_token } = req.body;
    
    if (!refresh_token) {
        return res.status(400).json({ error: 'Refresh token is required' });
    }
    
    try {
        console.log('🔄 Refreshing access token...');
        
        const response = await axios.post(`${process.env.GHL_API_BASE_URL}/oauth/token`, {
            client_id: process.env.GHL_CLIENT_ID,
            client_secret: process.env.GHL_CLIENT_SECRET,
            grant_type: 'refresh_token',
            refresh_token: refresh_token
        }, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        
        console.log('✅ Token refreshed successfully');
        res.json(response.data);
        
    } catch (error) {
        console.error('❌ Token refresh failed:', error.response?.data || error.message);
        res.status(400).json({ 
            error: 'Token refresh failed',
            details: error.response?.data || error.message
        });
    }
});

// Validate access token
router.post('/validate-token', async (req, res) => {
    const { access_token } = req.body;
    
    if (!access_token) {
        return res.status(400).json({ error: 'Access token is required' });
    }
    
    try {
        console.log('🔄 Validating access token...');
        
        // Try to make a simple API call to validate the token
        const response = await axios.get(`${process.env.GHL_API_BASE_URL}/locations/search`, {
            headers: {
                'Authorization': `Bearer ${access_token}`,
                'Version': '2021-07-28'
            }
        });
        
        console.log('✅ Token is valid');
        res.json({ 
            valid: true, 
            locations: response.data 
        });
        
    } catch (error) {
        console.error('❌ Token validation failed:', error.response?.data || error.message);
        res.status(401).json({ 
            valid: false,
            error: 'Invalid or expired token',
            details: error.response?.data || error.message
        });
    }
});

// Get user/location information
router.get('/user-info', async (req, res) => {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Authorization header required' });
    }
    
    const accessToken = authHeader.split(' ')[1];
    
    try {
        console.log('🔄 Fetching user information...');
        
        // Get locations
        const locationsResponse = await axios.get(`${process.env.GHL_API_BASE_URL}/locations/search`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Version': '2021-07-28'
            }
        });
        
        // Get user info (if available)
        let userInfo = null;
        try {
            const userResponse = await axios.get(`${process.env.GHL_API_BASE_URL}/users/search`, {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Version': '2021-07-28'
                }
            });
            userInfo = userResponse.data;
        } catch (userError) {
            console.warn('⚠️ Could not retrieve user info:', userError.message);
        }
        
        console.log('✅ User information retrieved');
        res.json({
            locations: locationsResponse.data,
            user: userInfo
        });
        
    } catch (error) {
        console.error('❌ Failed to fetch user info:', error.response?.data || error.message);
        res.status(400).json({ 
            error: 'Failed to fetch user information',
            details: error.response?.data || error.message
        });
    }
});

module.exports = router;


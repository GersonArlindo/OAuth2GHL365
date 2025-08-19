const express = require('express');
const axios = require('axios');
const router = express.Router();

// OAuth scopes for GoHighLevel
const SCOPES = [
    "businesses.readonly",
    "businesses.write",
    "calendars.readonly",
    "calendars.write",
    "calendars/events.readonly",
    "calendars/events.write",
    "calendars/groups.readonly",
    "calendars/groups.write",
    "calendars/resources.readonly",
    "calendars/resources.write",
    "campaigns.readonly",
    "conversations.readonly",
    "conversations.write",
    "conversations/message.readonly",
    "conversations/message.write",
    "contacts.readonly",
    "contacts.write",
    "forms.readonly",
    "forms.write",
    "invoices.readonly",
    "invoices.write",
    "invoices/schedule.readonly",
    "invoices/schedule.write",
    "invoices/template.readonly",
    "invoices/template.write",
    "links.readonly",
    "links.write",
    "locations.write",
    "locations.readonly",
    "locations/customValues.readonly",
    "locations/customValues.write",
    "locations/customFields.readonly",
    "locations/customFields.write",
    "locations/tasks.readonly",
    "locations/tasks.write",
    "locations/tags.readonly",
    "locations/tags.write",
    "locations/templates.readonly",
    "medias.readonly",
    "medias.write",
    "opportunities.readonly",
    "opportunities.write",
    "saas/company.read",
    "saas/company.write",
    "saas/location.read",
    "saas/location.write",
    "surveys.readonly",
    "users.readonly",
    "users.write",
    "workflows.readonly",
    "snapshots.readonly",
    "oauth.write",
    "oauth.readonly",
    "snapshots.write"
];

// Initiate OAuth flow
router.get('/initiate', (req, res) => {
    const authUrl = `${process.env.GHL_BASE_URL}/oauth/chooselocation?` +
        `response_type=code&` +
        `redirect_uri=${encodeURIComponent(process.env.APP_BASE_URL + '/auth/callback')}&` +
        `client_id=${process.env.GHL_CLIENT_ID}&` +
        `scope=${encodeURIComponent(SCOPES.join(' '))}`;
    
    console.log('🔄 Initiating OAuth flow...');
    console.log('📍 Redirect URL:', authUrl);
    
    res.redirect(authUrl);
});

// OAuth callback handler
router.get('/callback', async (req, res) => {
    const { code, error } = req.query;
    
    if (error) {
        console.error('❌ OAuth error:', error);
        return res.redirect(`/?error=${encodeURIComponent(error)}`);
    }
    
    if (!code) {
        console.error('❌ No authorization code received');
        return res.redirect('/?error=no_code');
    }
    
    try {
        console.log('🔄 Exchanging code for tokens...');
        
        // Exchange authorization code for access token
        const tokenResponse = await axios.post(`${process.env.GHL_API_BASE_URL}/oauth/token`, {
            client_id: process.env.GHL_CLIENT_ID,
            client_secret: process.env.GHL_CLIENT_SECRET,
            grant_type: 'authorization_code',
            code: code,
            redirect_uri: process.env.APP_BASE_URL + '/auth/callback'
        }, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        
        const tokens = tokenResponse.data;
        console.log('✅ Tokens received successfully');
        
        // Get location information
        let locationInfo = null;
        try {
            const locationResponse = await axios.get(`${process.env.GHL_API_BASE_URL}/locations/search`, {
                headers: {
                    'Authorization': `Bearer ${tokens.access_token}`,
                    'Version': '2021-07-28'
                }
            });
            locationInfo = locationResponse.data;
            console.log('✅ Location info retrieved');
        } catch (locationError) {
            console.warn('⚠️ Could not retrieve location info:', locationError.message);
        }
        
        // Redirect to success page with tokens
        const successUrl = `/success?` +
            `access_token=${encodeURIComponent(tokens.access_token)}&` +
            `refresh_token=${encodeURIComponent(tokens.refresh_token)}&` +
            `company_id=${encodeURIComponent(tokens.companyId)}&` +
            `location_id=${encodeURIComponent(tokens.locationId)}&` +
            `user_id=${encodeURIComponent(tokens.userId)}&` +
            `code=${encodeURIComponent(code)}&` +
            `token_type=${encodeURIComponent(tokens.token_type || 'Bearer')}&` +
            `expires_in=${encodeURIComponent(tokens.expires_in || '86400')}&` +
            `scope=${encodeURIComponent(tokens.scope || SCOPES.join(' '))}` +
            (locationInfo ? `&location_info=${encodeURIComponent(JSON.stringify(locationInfo))}` : '');
        
        res.redirect(successUrl);
        
    } catch (error) {
        console.error('❌ Token exchange failed:', error.response?.data || error.message);
        res.redirect(`/?error=${encodeURIComponent('token_exchange_failed')}`);
    }
});

module.exports = router;


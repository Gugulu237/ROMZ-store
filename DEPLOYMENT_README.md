# ROMZ App - Hostinger Deployment Guide

## What's Included

This ZIP contains a production-ready deployment of the ROMZ React application for Hostinger.

## File Structure

All files in this ZIP should be extracted directly into your Hostinger `public_html/` directory:
```
index.html       - Main SPA entry point
assets/          - CSS and JS bundles
bar/             - Bar section assets
kitchen/         - Kitchen section assets
menu/            - Menu section assets
[other images and icons]
.htaccess        - Copy to public_html/ for proper SPA routing
```

## Deployment Steps

### 1. Extract Files
- Extract this ZIP file
- Copy all contents from `public_html/` folder to your Hostinger `public_html/` directory

### 2. Upload .htaccess
- Copy the `.htaccess` file from this ZIP to Hostinger's `public_html/` directory
- This file is critical for React Router to work properly with client-side routing
- Make sure hidden files are visible in your file manager

### 3. Check File Permissions
- Ensure all HTML, CSS, JS, and image files are readable (644 or 755)
- The web server should have read access to all files

### 4. Enable mod_rewrite (if using Apache)
- Contact Hostinger support to ensure Apache's `mod_rewrite` module is enabled
- Most standard hosting plans have this enabled by default

### 5. Verify Deployment
- Visit your domain to verify the site loads
- Check browser console for any errors
- Test navigation within the app to ensure React Router works

## Troubleshooting

**Blank page or 404 errors:**
- Ensure `.htaccess` is in the correct location (public_html/)
- Verify `mod_rewrite` is enabled
- Check that index.html is in public_html/

**Asset files not loading (CSS/JS showing 404):**
- Verify assets/ folder exists in public_html/
- Check file permissions
- Clear browser cache

**JavaScript errors:**
- Open browser DevTools (F12) to check console
- Verify all assets loaded correctly
- Check for CORS issues if calling external APIs

## Support

For Hostinger-specific help:
- LoginControl Panel → Support → Live Chat
- Reference: The app is a React SPA (Single Page Application)
- All static files are in public_html/

## Notes

- This is a production build optimized for performance
- All assets are minified and optimized
- The app requires a modern browser with JavaScript enabled

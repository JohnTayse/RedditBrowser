<?php
// Check if the request is POST and URL parameter exists
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['url'])) {
    $url = $_POST['url'];
    
    // Basic URL validation
    if (!filter_var($url, FILTER_VALIDATE_URL)) {
        http_response_code(400);
        die('Invalid URL provided');
    }
    
    // Initialize cURL
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 300);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); // Use with caution in production
    
    // Execute download
    $fileContent = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $contentType = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
    
    curl_close($ch);
    
    // Check if download was successful
    if ($fileContent === false || $httpCode !== 200) {
        http_response_code(500);
        die('Failed to download file from URL');
    }
    
    // Extract filename from URL
    $filename = basename(parse_url($url, PHP_URL_PATH));
    if (empty($filename)) {
        $filename = 'download_' . time();
    }
    
    // Set headers to force download
    header('Content-Type: ' . ($contentType ?: 'application/octet-stream'));
    header('Content-Disposition: attachment; filename="' . $filename . '"');
    header('Content-Length: ' . strlen($fileContent));
    header('Cache-Control: no-cache, must-revalidate');
    header('Pragma: no-cache');
    
    // Output file content
    echo $fileContent;
    exit;
    
} else {
    http_response_code(400);
    die('No URL provided');
}
?>
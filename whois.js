// Extract domain from URL using regex
function extractDomain(url) {
    try {
        // Remove protocol if present
        let domain = url.trim();

        // Remove protocol (http://, https://, ftp://, etc.)
        domain = domain.replace(/^[a-zA-Z]+:\/\//, '');

        // Remove www. prefix
        domain = domain.replace(/^www\./, '');

        // Remove path, query string, and fragment
        domain = domain.split('/')[0].split('?')[0].split('#')[0];

        // Remove port if present
        domain = domain.split(':')[0];

        // Extract main domain (handle subdomains)
        // Match pattern: something.com, something.co.uk, etc.
        const domainMatch = domain.match(/([a-zA-Z0-9-]+\.[a-zA-Z]{2,}(\.[a-zA-Z]{2,})?)$/);

        if (domainMatch) {
            return domainMatch[1];
        }

        // If no match, return the cleaned domain
        return domain || null;
    } catch (error) {
        console.error('Error extracting domain:', error);
        return null;
    }
}

// Parse WHOIS JSON data to extract key information
function parseWhoisData(jsonData, domain) {
    const info = {
        domain: domain,
        creationDate: 'N/A'
    };

    if (!jsonData) {
        return info;
    }

    try {
        // Parse the API response structure
        const data = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;

        // Check if the API call was successful
        if (data.status === 1 && data.data && data.data.info) {
            const whoisInfo = data.data.info;

            // Extract creation time from data.info.creation_time
            if (whoisInfo.creation_time) {
                info.creationDate = whoisInfo.creation_time;
            }
        } else {
            // If status is not 1, mark as error
            info.creationDate = 'Query Failed';
        }

    } catch (error) {
        console.error('Error parsing WHOIS JSON:', error);
        info.creationDate = 'Parse Error';
    }

    return info;
}

// Create result element for display (table row)
function createResultElement(domain, info, isLoading = false, errorMessage = null) {
    const row = document.createElement('tr');
    row.id = `result-${domain.replace(/\./g, '-')}`;

    if (isLoading) {
        row.classList.add('loading');
        row.innerHTML = `
            <td class="domain-name">${domain}</td>
            <td class="loading-message">Querying...</td>
        `;
    } else if (errorMessage) {
        row.classList.add('error');
        row.innerHTML = `
            <td class="domain-name">${domain}</td>
            <td class="error-message">${errorMessage}</td>
        `;
    } else {
        row.innerHTML = `
            <td class="domain-name">${domain}</td>
            <td class="creation-date">${info.creationDate}</td>
        `;
    }

    return row;
}

// Query WHOIS information for a single domain with retry mechanism
async function queryWhois(domain, maxRetries = 3) {
    const apiUrl = `https://api.whoiscx.com/whois/?domain=${encodeURIComponent(domain)}`;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const response = await fetch(apiUrl);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            // Check if the API returned status 0 (rate limit or error)
            if (data.status === 0) {
                console.log(`Domain ${domain}: API returned status 0, attempt ${attempt}/${maxRetries}`);

                if (attempt < maxRetries) {
                    // Wait 3 seconds before retrying
                    console.log(`Waiting 3 seconds before retry...`);
                    await new Promise(resolve => setTimeout(resolve, 3000));
                    continue;
                } else {
                    // Max retries reached
                    return {
                        success: false,
                        error: data.error || 'Query failed after multiple retries'
                    };
                }
            }

            // Success: status is 1
            return { success: true, data: data };

        } catch (error) {
            console.error(`Error querying WHOIS for ${domain}:`, error);

            if (attempt < maxRetries) {
                console.log(`Waiting 3 seconds before retry...`);
                await new Promise(resolve => setTimeout(resolve, 3000));
            } else {
                return { success: false, error: error.message };
            }
        }
    }

    return { success: false, error: 'Max retries exceeded' };
}

// Update existing result element
function updateResultElement(domain, info, errorMessage = null) {
    const resultId = `result-${domain.replace(/\./g, '-')}`;
    const existingResult = document.getElementById(resultId);

    if (existingResult) {
        const newResult = createResultElement(domain, info, false, errorMessage);
        existingResult.replaceWith(newResult);
    }
}

// Update status bar
function updateStatus(message) {
    const statusBar = document.getElementById('statusBar');
    statusBar.textContent = message;
    statusBar.style.display = 'block';
}

// Process all URLs
async function processUrls() {
    const urlInput = document.getElementById('urlInput').value;
    const resultsTable = document.getElementById('resultsTable');
    const resultsBody = document.getElementById('resultsBody');
    const queryButton = document.getElementById('queryButton');

    // Get URLs from input (one per line)
    const urls = urlInput.split('\n').filter(url => url.trim() !== '');

    if (urls.length === 0) {
        alert('Please enter at least one URL');
        return;
    }

    // Disable button during processing
    queryButton.disabled = true;
    queryButton.textContent = 'Processing...';

    // Clear previous results and show table
    resultsBody.innerHTML = '';
    resultsTable.style.display = 'table';

    updateStatus(`Processing ${urls.length} domain(s)...`);

    let processed = 0;

    // Process each URL
    for (const url of urls) {
        const domain = extractDomain(url);

        if (!domain) {
            const errorResult = createResultElement(url, null, false, 'Invalid URL: Could not extract domain');
            resultsBody.appendChild(errorResult);
            processed++;
            updateStatus(`Processed ${processed} of ${urls.length} domain(s)`);
            continue;
        }

        // Show loading state
        const loadingResult = createResultElement(domain, null, true);
        resultsBody.appendChild(loadingResult);

        // Query WHOIS
        const result = await queryWhois(domain);

        if (result.success) {
            const info = parseWhoisData(result.data, domain);
            updateResultElement(domain, info);
        } else {
            updateResultElement(domain, null, `Error: ${result.error}`);
        }

        processed++;
        updateStatus(`Processed ${processed} of ${urls.length} domain(s)`);

        // Add 3 second delay between requests to avoid rate limiting
        if (processed < urls.length) {
            await new Promise(resolve => setTimeout(resolve, 3000));
        }
    }

    // Re-enable button
    queryButton.disabled = false;
    queryButton.textContent = 'Query WHOIS Information';
    updateStatus(`Completed! Processed ${processed} domain(s)`);
}

// Event listeners
document.getElementById('queryButton').addEventListener('click', processUrls);

document.getElementById('clearButton').addEventListener('click', function() {
    document.getElementById('resultsBody').innerHTML = '';
    document.getElementById('resultsTable').style.display = 'none';
    document.getElementById('statusBar').style.display = 'none';
});

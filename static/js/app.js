document.addEventListener('DOMContentLoaded', () => {
    // State Variables
    let allReleaseNotes = [];
    let activeFilter = 'all';
    let searchQuery = '';

    // DOM Elements
    const btnRefresh = document.getElementById('btn-refresh');
    const refreshIcon = document.getElementById('refresh-icon');
    const searchInput = document.getElementById('search-input');
    const btnClearSearch = document.getElementById('btn-clear-search');
    const filterButtons = document.querySelectorAll('.filter-btn');
    const notesFeed = document.getElementById('notes-feed');
    
    // State Containers
    const stateLoading = document.getElementById('state-loading');
    const stateError = document.getElementById('state-error');
    const stateEmpty = document.getElementById('state-empty');
    const btnRetry = document.getElementById('btn-retry');
    const btnResetFilters = document.getElementById('btn-reset-filters');

    // Tweet Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCancelTweet = document.getElementById('btn-cancel-tweet');
    const btnSendTweet = document.getElementById('btn-send-tweet');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCount = document.getElementById('char-count');
    const previewItemTitle = document.getElementById('preview-item-title');
    const previewItemMeta = document.getElementById('preview-item-meta');

    // Fetch Release Notes from API
    async function fetchReleaseNotes() {
        showState('loading');
        btnRefresh.disabled = true;
        btnRefresh.classList.add('loading');

        try {
            const response = await fetch('/api/release-notes');
            const data = await response.json();

            if (data.success && data.entries) {
                // Process and cache the notes
                allReleaseNotes = data.entries.map(entry => {
                    return {
                        ...entry,
                        items: parseFeedContent(entry.content)
                    };
                });
                
                renderFeed();
            } else {
                showError(data.error || 'Failed to fetch release notes.');
            }
        } catch (error) {
            console.error('Error fetching release notes:', error);
            showError('Network error. Please make sure the Flask backend is running.');
        } finally {
            btnRefresh.disabled = false;
            btnRefresh.classList.remove('loading');
        }
    }

    // Helper to parse the feed entry HTML content into structured list of updates
    function parseFeedContent(htmlContent) {
        if (!htmlContent) return [];

        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlContent;

        const items = [];
        let currentType = 'General';
        let currentContentElements = [];

        // Check if there are any h3 tags at all
        const hasHeadings = tempDiv.querySelector('h3, h2, h4') !== null;

        if (!hasHeadings) {
            // No headings, just return the entire body as a single general update
            return [{
                type: 'General',
                html: htmlContent,
                text: tempDiv.textContent.trim()
            }];
        }

        const childNodes = Array.from(tempDiv.childNodes);
        
        childNodes.forEach((node) => {
            const isHeading = node.nodeType === Node.ELEMENT_NODE && 
                              ['H2', 'H3', 'H4'].includes(node.tagName);

            if (isHeading) {
                // Save previous item if it exists
                if (currentContentElements.length > 0) {
                    const tempItemDiv = document.createElement('div');
                    currentContentElements.forEach(el => tempItemDiv.appendChild(el.cloneNode(true)));
                    
                    items.push({
                        type: currentType,
                        html: tempItemDiv.innerHTML,
                        text: tempItemDiv.textContent.trim().replace(/\s+/g, ' ')
                    });
                    currentContentElements = [];
                }
                
                // Set new type
                currentType = node.textContent.trim();
            } else {
                // Accumulate content nodes
                currentContentElements.push(node);
            }
        });

        // Save last item
        if (currentContentElements.length > 0) {
            const tempItemDiv = document.createElement('div');
            currentContentElements.forEach(el => tempItemDiv.appendChild(el.cloneNode(true)));
            
            items.push({
                type: currentType,
                html: tempItemDiv.innerHTML,
                text: tempItemDiv.textContent.trim().replace(/\s+/g, ' ')
            });
        }

        return items;
    }

    // Show/Hide page states
    function showState(state) {
        stateLoading.style.display = state === 'loading' ? 'flex' : 'none';
        stateError.style.display = state === 'error' ? 'flex' : 'none';
        stateEmpty.style.display = state === 'empty' ? 'flex' : 'none';
        notesFeed.style.display = state === 'feed' ? 'flex' : 'none';
    }

    function showError(message) {
        document.getElementById('error-message').textContent = message;
        showState('error');
    }

    // Determine badge class for release item type
    function getBadgeClass(type) {
        const t = type.toLowerCase();
        if (t.includes('feature')) return 'badge-feature';
        if (t.includes('change')) return 'badge-change';
        if (t.includes('deprecation')) return 'badge-deprecation';
        if (t.includes('fix')) return 'badge-fix';
        return 'badge-general';
    }

    // Render the notes feed based on filters and search
    function renderFeed() {
        notesFeed.innerHTML = '';
        
        // Filter and search
        const filteredEntries = allReleaseNotes.map(entry => {
            // Filter sub-items within each date entry
            const matchingItems = entry.items.filter(item => {
                // Filter by type
                if (activeFilter !== 'all') {
                    const itemType = item.type.toLowerCase();
                    const targetFilter = activeFilter.toLowerCase();
                    if (!itemType.includes(targetFilter)) {
                        return false;
                    }
                }
                
                // Search query
                if (searchQuery) {
                    const q = searchQuery.toLowerCase();
                    const matchesType = item.type.toLowerCase().includes(q);
                    const matchesContent = item.text.toLowerCase().includes(q);
                    const matchesDate = entry.title.toLowerCase().includes(q);
                    return matchesType || matchesContent || matchesDate;
                }
                
                return true;
            });

            return {
                ...entry,
                items: matchingItems
            };
        }).filter(entry => entry.items.length > 0); // Only keep date entries that have matching items

        if (filteredEntries.length === 0) {
            showState('empty');
            return;
        }

        showState('feed');

        filteredEntries.forEach(entry => {
            const dateCard = document.createElement('article');
            dateCard.className = 'date-group';
            
            // Format ID for anchoring
            const anchorId = entry.id ? entry.id.split('#')[1] : '';
            
            // Build card header
            const headerHTML = `
                <div class="date-group-header">
                    <h2><i class="fa-solid fa-calendar-day"></i> ${entry.title}</h2>
                    ${entry.link ? `<a href="${entry.link}" target="_blank" class="date-link" rel="noopener noreferrer">
                        Official Docs <i class="fa-solid fa-up-right-from-square"></i>
                    </a>` : ''}
                </div>
            `;
            
            // Build card body items
            let itemsHTML = '<div class="date-group-content">';
            
            entry.items.forEach((item, index) => {
                const badgeClass = getBadgeClass(item.type);
                itemsHTML += `
                    <div class="note-item" data-index="${index}">
                        <div class="note-header">
                            <span class="type-badge ${badgeClass}">
                                <i class="fa-solid ${getIconForType(item.type)}"></i> ${item.type}
                            </span>
                            <button class="btn-tweet-item" data-date="${entry.title}" data-type="${item.type}" data-link="${entry.link}">
                                <i class="fa-brands fa-x-twitter"></i> Tweet This
                            </button>
                        </div>
                        <div class="note-body">
                            ${item.html}
                        </div>
                    </div>
                `;
            });
            
            itemsHTML += '</div>';
            
            dateCard.innerHTML = headerHTML + itemsHTML;
            notesFeed.appendChild(dateCard);
        });

        // Add event listeners to the dynamically created Tweet buttons
        document.querySelectorAll('.btn-tweet-item').forEach(button => {
            button.addEventListener('click', (e) => {
                const target = e.currentTarget;
                const date = target.getAttribute('data-date');
                const type = target.getAttribute('data-type');
                const link = target.getAttribute('data-link');
                
                // Get the clean text of the update item
                const noteItem = target.closest('.note-item');
                const noteBody = noteItem.querySelector('.note-body');
                const textContent = noteBody.textContent.trim().replace(/\s+/g, ' ');

                openTweetModal(date, type, textContent, link);
            });
        });
    }

    // Helper to select icon based on type
    function getIconForType(type) {
        const t = type.toLowerCase();
        if (t.includes('feature')) return 'fa-circle-plus';
        if (t.includes('change')) return 'fa-sliders';
        if (t.includes('deprecation')) return 'fa-ban';
        if (t.includes('fix')) return 'fa-screwdriver-wrench';
        return 'fa-circle-info';
    }

    // Calculate Twitter characters limit considering 23 chars for URLs
    function getTwitterCharCount(text, link) {
        // Twitter counts any URL as exactly 23 characters
        const urlPlaceholder = 'https://t.co/xxxxxxxxxx'; // 23 characters
        const fullTweetText = text + '\n\n' + (link ? urlPlaceholder : '');
        return fullTweetText.length;
    }

    // Open Interactive Tweet Composer Modal
    function openTweetModal(date, type, textContent, link) {
        previewItemTitle.textContent = `${type} update`;
        previewItemMeta.textContent = date;
        
        // Generate pre-populated text that fits within the Twitter character limit
        const prefix = `📢 BigQuery [${type}] (${date}): `;
        const suffix = link ? `\n\nLink: ${link}` : '';
        
        // Max characters available for the text body (taking into account URL placeholder counts as 23 chars)
        const totalMax = 280;
        const linkCost = link ? 25 : 0; // 23 for short link + 2 for double newline
        const prefixCost = prefix.length;
        const availableForBody = totalMax - prefixCost - linkCost;

        let bodyText = textContent;
        if (bodyText.length > availableForBody) {
            bodyText = bodyText.substring(0, availableForBody - 3) + '...';
        }

        tweetTextarea.value = `${prefix}${bodyText}${suffix}`;
        updateCharCount();
        
        // Save link to send button for click handler
        btnSendTweet.setAttribute('data-link', link || '');
        
        // Show modal
        tweetModal.style.display = 'flex';
        tweetTextarea.focus();
    }

    // Close Tweet Modal
    function closeTweetModal() {
        tweetModal.style.display = 'none';
    }

    // Update Tweet character counter and styles
    function updateCharCount() {
        const text = tweetTextarea.value;
        const totalCount = text.length; // Approximate, but good enough for plain text editing
        
        charCount.textContent = totalCount;
        
        if (totalCount > 280) {
            charCount.className = 'char-counter danger';
            btnSendTweet.disabled = true;
        } else if (totalCount > 250) {
            charCount.className = 'char-counter warning';
            btnSendTweet.disabled = false;
        } else {
            charCount.className = 'char-counter';
            btnSendTweet.disabled = false;
        }
    }

    // Handle posting tweet
    function postTweet() {
        const tweetText = tweetTextarea.value;
        if (tweetText.length > 280) return;
        
        // Open Twitter Web Intent URL
        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
        window.open(twitterIntentUrl, '_blank', 'noopener,noreferrer');
        closeTweetModal();
    }

    // EVENT LISTENERS

    // Refresh button
    btnRefresh.addEventListener('click', fetchReleaseNotes);
    btnRetry.addEventListener('click', fetchReleaseNotes);

    // Filter Buttons
    filterButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            e.currentTarget.classList.add('active');
            activeFilter = e.currentTarget.getAttribute('data-type');
            renderFeed();
        });
    });

    // Search Input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        if (searchQuery) {
            btnClearSearch.style.display = 'block';
        } else {
            btnClearSearch.style.display = 'none';
        }
        renderFeed();
    });

    // Clear Search
    btnClearSearch.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        btnClearSearch.style.display = 'none';
        renderFeed();
        searchInput.focus();
    });

    // Reset Filters Empty State
    btnResetFilters.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        btnClearSearch.style.display = 'none';
        
        filterButtons.forEach(btn => btn.classList.remove('active'));
        document.getElementById('filter-all').classList.add('active');
        activeFilter = 'all';
        
        renderFeed();
    });

    // Tweet Modal Event Listeners
    btnCloseModal.addEventListener('click', closeTweetModal);
    btnCancelTweet.addEventListener('click', closeTweetModal);
    btnSendTweet.addEventListener('click', postTweet);
    tweetTextarea.addEventListener('input', updateCharCount);

    // Close modal on escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && tweetModal.style.display === 'flex') {
            closeTweetModal();
        }
    });

    // Initial Fetch
    fetchReleaseNotes();
});

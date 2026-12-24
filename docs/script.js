const categoryInfo = {
    ONLINE: 'Online',
    IN_PERSON: 'In person',
    BOTH: 'All',
};
const mapElement = document.getElementById('map');
const map = L.map('map');
map.setView([43.4723, -80.5449], 14);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);

let selectedCategory = 'BOTH';
let query = '';
let claimFilter = 'ALL';
let allOffers = [];
let offerMarkers = [];
let markersByCoordinates = new Map();
let userMarker, accuracyCircle;

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}
function isMapped(place) {
    return place && place.status === 'matched' && Number.isFinite(place.lat) && Number.isFinite(place.lon)
        && Math.abs(place.lat) <= 90 && Math.abs(place.lon) <= 180;
}
function coordinateKey(place) { return `${place.lat},${place.lon}`; }
function showOfferLocations() {
    if (offerMarkers.length) map.fitBounds(L.featureGroup(offerMarkers).getBounds(), { padding: [45, 45], maxZoom: 16 });
}
document.getElementById('show-offers').addEventListener('click', showOfferLocations);

const userLocationIcon = L.icon({
    iconUrl: 'icons/user-location.svg',
    className: 'user-location-dot',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    tooltipAnchor: [0, -12],
});

const locationButton = document.getElementById('locate-user');
const locationStatus = document.getElementById('location-status');
if (!navigator.geolocation) {
    locationButton.disabled = true;
    locationButton.title = 'Location is unavailable in this browser';
}
locationButton.addEventListener('click', () => {
    if (!navigator.geolocation) return;
    locationButton.disabled = true;
    locationStatus.hidden = false;
    locationStatus.textContent = 'Finding your location…';
    navigator.geolocation.getCurrentPosition((position) => {
        const { latitude, longitude, accuracy } = position.coords;
        if (userMarker) { map.removeLayer(userMarker); map.removeLayer(accuracyCircle); }
        userMarker = L.marker([latitude, longitude], {
            icon: userLocationIcon, title: 'Your location', alt: 'Your location', zIndexOffset: 1000,
        }).addTo(map).bindTooltip(element('span', '', 'Your location'));
        accuracyCircle = L.circle([latitude, longitude], { radius: accuracy, color: '#4285f4', fillOpacity: 0.06, weight: 1 }).addTo(map);
        map.fitBounds(accuracyCircle.getBounds(), { maxZoom: 16, padding: [30, 30] });
        locationStatus.hidden = true;
        locationButton.disabled = false;
    }, () => {
        locationStatus.textContent = 'Location unavailable. You can still explore all offers.';
        locationButton.disabled = false;
    }, { timeout: 10000 });
});

function conciseAddress(place) {
    const address = place.address_details || {};
    const street = [address.house_number, address.road].filter(Boolean).join(' ');
    const city = address.city || address.town || address.village;
    const state = address.state === 'Ontario' ? 'ON' : address.state;
    const parts = [place.precision === 'building' ? address.building || 'Student Life Centre' : street, city, state, address.postcode].filter(Boolean);
    return parts.length ? parts.join(', ') : place.display_name || place.address || 'Address not listed';
}
function safeLink(value) {
    try {
        const url = new URL(value);
        return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url : null;
    } catch { return null; }
}
function sourceLinks(offer, destination) {
    const links = [...new Set(Array.isArray(offer.links) ? offer.links : [])].map(safeLink).filter(Boolean);
    for (const url of links) {
        const wrapper = element('div', 'source-wrapper');
        const poster = /download_file|\.(pdf|png|jpe?g|webp)$/i.test(url.pathname);
        const link = element('a', 'source-link', poster ? 'Offer poster' : 'View offer');
        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        wrapper.append(link, element('p', 'source-host', url.hostname.replace(/^www\./, '')));
        destination.append(wrapper);
    }
    if (!links.length) destination.append(element('p', 'lookup-message', 'No link available.'));
}
function focusPlace(place) {
    map.setView([place.lat, place.lon], 17);
    markersByCoordinates.get(coordinateKey(place))?.openPopup();
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (window.matchMedia('(max-width: 850px)').matches) document.querySelector('.map-frame').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
}
function renderDestination(offer, destination) {
    if (offer.classification?.category === 'ONLINE') {
        sourceLinks(offer, destination);
        return;
    }
    const places = Array.isArray(offer.geocoded_locations) ? offer.geocoded_locations : [];
    for (const place of places) {
        const block = element('div', 'destination-place');
        const line = element('p', 'address-line');
        line.textContent = conciseAddress(place);
        block.append(line);
        if (place.precision === 'building') block.append(element('p', 'place-context', place.address));
        if (place.precision === 'address') block.append(element('p', 'place-context', 'Street-address location.'));
        if (isMapped(place)) {
            const button = element('button', 'map-link', 'Show on map');
            button.type = 'button';
            button.addEventListener('click', () => focusPlace(place));
            block.append(button);
        } else {
            block.append(element('p', 'lookup-message', place.status === 'ambiguous' ? 'Several possible locations. This address needs review.' : 'This location does not have a confirmed map pin yet.'));
        }
        destination.append(block);
    }
    if (!places.length) {
        const addresses = offer.classification?.addresses;
        const locations = offer.classification?.locations;
        const found = Array.isArray(addresses) && addresses.length ? addresses : Array.isArray(locations) ? locations : [];
        for (const address of found) destination.append(element('p', 'address-line', address));
        destination.append(element('p', 'lookup-message', found.length ? 'Map location not confirmed.' : 'Address not listed.'));
    }
    sourceLinks(offer, destination);
}
function offerClaimed(offer) {
    if (typeof offer.claimed === 'boolean') return offer.claimed;
    const claimedDetail = (Array.isArray(offer.details) ? offer.details : [])
        .find((detail) => typeof detail === 'string' && /^Claimed:/i.test(detail));
    if (!claimedDetail) return null;
    const value = claimedDetail.replace(/^Claimed:\s*/i, '').trim().toLowerCase();
    if (['yes', 'true', 'claimed', '1'].includes(value)) return true;
    if (['no', 'false', 'unclaimed', '0'].includes(value)) return false;
    return null;
}
function redemptionLabel(category) {
    return { ONLINE: 'Online', IN_PERSON: 'In person', BOTH: 'Both' }[category] || 'Unclassified';
}
function isCategoryMatch(offer, category) {
    const type = offer.classification?.category;
    return category === 'BOTH' || type === category || type === 'BOTH';
}
function matchingSearch(offer) {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const locations = Array.isArray(offer.geocoded_locations) ? offer.geocoded_locations : [];
    const text = [
        offer.title, ...(Array.isArray(offer.details) ? offer.details : []),
        redemptionLabel(offer.classification?.category),
        ...locations.filter(Boolean).flatMap(place => [place.address, place.display_name, conciseAddress(place)]),
        ...(Array.isArray(offer.classification?.locations) ? offer.classification.locations : []),
        ...(Array.isArray(offer.classification?.addresses) ? offer.classification.addresses : [])
    ].filter(Boolean).join(' ').toLowerCase();
    return words.every(word => text.includes(word));
}
function matchingClaim(offer) {
    const claim = offerClaimed(offer);
    return claimFilter === 'ALL' || (claimFilter === 'CLAIMED' && claim === true)
        || (claimFilter === 'UNCLAIMED' && claim === false) || (claimFilter === 'UNKNOWN' && claim === null);
}
function renderOfferList(offers) {
    const list = document.getElementById('offer-locations');
    list.replaceChildren();
    offers.forEach((offer) => {
        const row = element('li', 'offer-row');
        const info = element('div', 'offer-info');
        const copy = element('div', 'offer-copy');
        const details = (Array.isArray(offer.details) ? offer.details : []).filter(detail => typeof detail === 'string');
        const type = offer.classification?.category;
        const meta = element('div', 'offer-meta');
        meta.append(element('span', 'offer-type ' + ({ ONLINE: 'is-online', IN_PERSON: 'is-in-person', BOTH: 'is-both' }[type] || ''), redemptionLabel(type)));
        const claimed = offerClaimed(offer);
        if (claimed !== null) {
            meta.append(element('span', `offer-claim-status ${claimed ? 'is-claimed' : 'is-available'}`, claimed ? 'Already claimed' : 'Not claimed'));
        }
        copy.append(meta, element('strong', 'offer-name', offer.title));
        const description = details.filter(detail => !/^(Category|Expires|Claimed):/i.test(detail)).join(' ');
        copy.append(element('p', 'offer-description', description || 'See the offer for full details and redemption instructions.'));
        const expiry = details.find(detail => /^Expires:/i.test(detail));
        if (expiry) copy.append(element('p', 'offer-expiry', 'Until ' + expiry.replace(/^Expires:\s*/i, '')));
        info.append(copy);
        const destination = element('div', 'offer-destination');
        renderDestination(offer, destination);
        row.append(info, destination);
        list.append(row);
    });
    document.getElementById('result-count').textContent = `${offers.length} of ${allOffers.length}`;
    document.getElementById('empty-message').textContent = 'Try changing your search or filters.';
    document.getElementById('offers-empty').hidden = offers.length !== 0;
}
function addPins(offers, fit = true) {
    for (const pin of offerMarkers) map.removeLayer(pin);
    offerMarkers = [];
    markersByCoordinates = new Map();
    const groups = new Map();
    let mappedOffers = 0;
    let unresolved = 0;
    for (const offer of offers) {
        const places = Array.isArray(offer.geocoded_locations) ? offer.geocoded_locations : [];
        if (places.some(isMapped)) mappedOffers += 1;
        if (!places.length) unresolved += 1;
        for (const place of places) {
            if (!isMapped(place)) { unresolved += 1; continue; }
            const key = coordinateKey(place);
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push({ offer, place });
        }
    }
    for (const [key, entries] of groups) {
        const popup = element('div', 'offer-popup');
        popup.append(element('p', 'popup-address', conciseAddress(entries[0].place)));
        for (const { offer, place } of entries) {
            const item = element('div', 'popup-item');
            item.append(element('strong', '', offer.title), element('p', '', place.address));
            const claimed = offerClaimed(offer);
            if (claimed !== null) {
                item.append(element('p', `offer-claim-status ${claimed ? 'is-claimed' : 'is-available'}`, claimed ? 'Already claimed' : 'Not claimed'));
            }
            if (place.precision === 'building') item.append(element('p', '', 'Building location; see the offer for the counter or floor.'));
            if (place.precision === 'address') item.append(element('p', '', 'Address location; the exact storefront has not been confirmed.'));
            popup.append(item);
        }
        const tooltip = element('span', '', entries.length > 1 ? `${conciseAddress(entries[0].place).split(',')[0]} · ${entries.length} offers` : entries[0].offer.title);
        const icon = L.divIcon({ className: 'offer-count-pin', html: `<span class="pin-face"><b>${entries.length}</b></span>`, iconSize: [34, 40], iconAnchor: [17, 40], popupAnchor: [0, -34] });
        const { lat, lon } = entries[0].place;
        const pin = L.marker([lat, lon], { icon, riseOnHover: true }).addTo(map).bindPopup(popup).bindTooltip(tooltip);
        offerMarkers.push(pin);
        markersByCoordinates.set(key, pin);
    }
    document.getElementById('show-offers').disabled = !offerMarkers.length;
    const status = document.getElementById('map-status');
    status.textContent = offers.length
        ? `${mappedOffers} of ${offers.length} location-based offers mapped.` + (unresolved ? ` ${unresolved} ${unresolved === 1 ? 'location needs' : 'locations need'} review.` : '')
        : 'No matching in-person offers to display on the map.';
    document.getElementById('stat-mapped').textContent = mappedOffers;
    document.getElementById('stat-locations').textContent = groups.size;
    if (fit) showOfferLocations();
}
function renderFiltered(fit = true) {
    const offers = allOffers.filter(offer => isCategoryMatch(offer, selectedCategory) && matchingSearch(offer) && matchingClaim(offer));
    const physicalOffers = offers.filter(offer => ['IN_PERSON', 'BOTH'].includes(offer.classification?.category));
    addPins(physicalOffers, fit);
    renderOfferList(offers);
    document.getElementById('stat-offers').textContent = offers.length;
}
function selectCategory(category) {
    if (!categoryInfo[category]) return;
    selectedCategory = category;
    for (const tab of document.querySelectorAll('[data-category]')) {
        const active = tab.dataset.category === category;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
    }
    document.getElementById('offers-panel').setAttribute('aria-labelledby', `tab-${category}`);
    renderFiltered();
}
const searchInput = document.getElementById('offer-search');
const clearSearch = document.getElementById('clear-search');
const claimSelect = document.getElementById('claim-filter');
searchInput.addEventListener('input', () => {
    query = searchInput.value;
    clearSearch.hidden = !query;
    renderFiltered(false);
});
clearSearch.addEventListener('click', () => {
    searchInput.value = '';
    query = '';
    clearSearch.hidden = true;
    renderFiltered();
    searchInput.focus();
});
claimSelect.addEventListener('change', () => {
    claimFilter = claimSelect.value;
    renderFiltered();
});
function resetFilters() {
    query = '';
    searchInput.value = '';
    clearSearch.hidden = true;
    claimFilter = 'ALL';
    claimSelect.value = 'ALL';
}
document.getElementById('reset-filters').addEventListener('click', () => {
    resetFilters();
    selectCategory('BOTH');
});
const tabs = [...document.querySelectorAll('[data-category]')];
for (const tab of tabs) {
    tab.addEventListener('click', () => selectCategory(tab.dataset.category));
    tab.addEventListener('keydown', (event) => {
        let index = tabs.indexOf(tab);
        if (event.key === 'ArrowRight') index = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') index = (index + tabs.length - 1) % tabs.length;
        else if (event.key === 'Home') index = 0;
        else if (event.key === 'End') index = tabs.length - 1;
        else return;
        event.preventDefault();
        tabs[index].focus();
        selectCategory(tabs[index].dataset.category);
    });
}
function validateOfferFile(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.offers)) {
        throw new Error('The JSON file needs an offers array.');
    }
    if (data.offers.some((offer) => !offer || typeof offer !== 'object' || typeof offer.title !== 'string')) {
        throw new Error('Each offer needs a title.');
    }
    if (data.offers.some(offer => Array.isArray(offer.geocoded_locations)
        && offer.geocoded_locations.some(place => !place || typeof place !== 'object'))) {
        throw new Error('Location records must be objects.');
    }
    return data.offers;
}
function showOffers(data, sourceLabel) {
    allOffers = validateOfferFile(data);
    resetFilters();
    for (const count of document.querySelectorAll('[data-count]')) {
        count.textContent = count.dataset.count === 'BOTH'
            ? allOffers.length
            : allOffers.filter((offer) => isCategoryMatch(offer, count.dataset.count)).length;
    }
    document.getElementById('data-source-status').textContent = sourceLabel;
    const description = document.getElementById('data-description');
    if (description) {
        description.textContent = sourceLabel === 'Demo data'
            ? 'Exploring fictional sample offers. Import a JSON file to view your own offers.'
            : 'Exploring your locally imported file. Your data has not been uploaded.';
    }

    selectCategory(selectedCategory);
}
async function loadDemo() {
    try {
        const response = await fetch(mapElement.dataset.demoUrl, { cache: 'no-store' });
        if (!response.ok) throw new Error(`Demo data HTTP ${response.status}`);
        const data = await response.json();
        validateOfferFile(data);
        selectedCategory = 'BOTH';
        showOffers(data, 'Demo data');
    } catch (error) {
        document.getElementById('map-status').textContent = 'Demo offers could not be loaded.';
        document.getElementById('data-source-status').textContent = 'Could not load demo data';
        const empty = document.getElementById('offers-empty');
        document.getElementById('empty-message').textContent = location.protocol === 'file:' ? 'Open this page through a local web server to load the demo file.' : 'Refresh the page to try again.';
        empty.hidden = false;
        console.error(error);
    }
}
async function importOffers(file) {
    if (file.size > 20 * 1024 * 1024) {
        document.getElementById('data-source-status').textContent = 'Import failed: choose a JSON file smaller than 20 MB.';
        return;
    }
    try {
        const data = JSON.parse(await file.text());
        validateOfferFile(data);
        selectedCategory = 'BOTH';
        showOffers(data, `Imported ${file.name}`);
    } catch (error) {
        document.getElementById('data-source-status').textContent = `Import failed: ${error.message}`;
    }
}
document.getElementById('load-demo').addEventListener('click', loadDemo);
const fileInput = document.getElementById('offers-file');
document.getElementById('choose-json').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
    const [file] = fileInput.files || [];
    if (file) importOffers(file);
    fileInput.value = '';
});
loadDemo();

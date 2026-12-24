# WUSA Rewards Map

An interactive web GIS application that helps University of Waterloo students explore the locations of student membership offers. The project combines a Python data-processing pipeline with a Leaflet map and searchable offer directory.

**[Open the live demo](https://henryy842.github.io/WusaMembershipScraper/?v=20261224-1)** · [Local setup](SETUP.md)

The public demo uses fictional offers. No WUSA account, API key, or installation is required.

![WUSA Rewards Map showing the searchable offer directory, grouped location markers, and a map of the University of Waterloo campus](assets/wusa-map-demo.jpg)

*Public demo: five sample offers, three mapped offers, and two distinct locations.*

## Project overview

Student offers can be difficult to explore when they are presented as a list rather than by location. This project demonstrates how offer information can be transformed into structured, geographically referenced data and displayed through an interactive map.

Developed as an independent University of Waterloo course project, with AI-assisted development. This is an unofficial student project, not an official WUSA service.

## Key features

- **Interactive web map:** Leaflet markers display offer details; offers at the same location are grouped together.
- **Searchable directory:** Search offer names, descriptions, and addresses, and filter by redemption type and claim status.
- **Geocoding:** Nominatim converts identified businesses and addresses into map coordinates. Unresolved locations remain unmapped rather than being assigned an arbitrary point.
- **Data processing:** A local Python scraper normalizes offer records, supports optional AI-assisted classification, and exports structured JSON.
- **Local data import:** Import an offers JSON file into the browser without uploading it, or return to the fictional sample dataset.
- **Deployment:** The front end is hosted with GitHub Pages and runs independently of the private scraper.

## Data workflow

```mermaid
flowchart LR
    A["Authorized offer data"] --> B["Python extraction and normalization"]
    B --> C["Optional Gemini classification"]
    C --> D["Nominatim geocoding"]
    D --> E["Structured JSON"]
    E --> F["Leaflet map and directory"]
    G["Fictional demo JSON"] --> F
```

The scraper can also export data without classification, or geocode an existing offers file. Only offers with matched coordinates are displayed as markers. Online-only offers remain available in the directory.

The public site is a static demonstration; it does not scrape WUSA, connect to members' accounts, or redeem offers.

## Technologies

| Technology | Purpose |
| --- | --- |
| Python, Requests, Beautiful Soup | Data retrieval and normalization |
| JavaScript, HTML, CSS | Interactive interface and client-side filtering |
| Leaflet, OpenStreetMap | Web mapping and basemap |
| Nominatim | Location matching and geocoding |
| Gemini API (optional) | Classifying redemption methods and extracting location information |
| JSON | Structured data exchange between the pipeline and map |
| GitHub Pages | Public demonstration hosting |

## Try it locally

From the repository root, start a local server:

```bash
python -m http.server 8000
```

Open [http://localhost:8000/docs/](http://localhost:8000/docs/) in your browser. On Windows, you can also use `start-demo.bat`. Leave the terminal open while using the map, and press Ctrl+C when finished.

The demo loads automatically. Try searching for **market**, switching to **In person**, or selecting a map marker. The sample dataset is fictional and public.

For optional local scraping, classification, geocoding, and scheduled updates, see the [setup guide](SETUP.md).

## Repository structure

```text
docs/                    Interactive website and fictional sample data
scraper/                 Local Python data pipeline
  wusa_scraper.py        Data extraction, normalization, and export
  gemini_classifier.py   Optional offer classification
  location_finder.py     Geocoding and location matching
  offer_source_reader.py Optional linked-source processing
  tests/                 Scraper test files
assets/                  Project documentation screenshot
SETUP.md                 Local setup and privacy guidance
start-demo.bat           Windows demo launcher
```

## Limitations and privacy

- The public demo contains fictional offers, not actual membership benefits.
- Geocoding and AI-assisted classifications can be incomplete or inaccurate and should be reviewed.
- Claim status reflects the imported dataset, not a live account state.
- Only use the private pipeline with information you are authorized to access and process. Never publish membership data, session cookies, API keys, or private exports. See [SETUP.md](SETUP.md).
- The current map is designed for location discovery and visualization, not route planning or spatial accessibility analysis.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Mapping powered by [Leaflet](https://leafletjs.com/).

**Author:** Henry Yuan · University of Waterloo, Geospatial Data Science

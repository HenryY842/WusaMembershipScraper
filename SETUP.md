# Local setup

The [public demo](https://henryy842.github.io/WusaMembershipScraper/?v=20261224-1) is the recommended way to evaluate the project. It does not require credentials, Python dependencies, or a WUSA account.

## 1. Run the demo locally

Download or clone the repository. Open the directory containing `README.md`, `docs/`, and `scraper/` in your terminal.

```bash
python -m http.server 8000
```

Open [http://localhost:8000/docs/](http://localhost:8000/docs/). On Windows, you can also double-click `start-demo.bat`. Keep the terminal open and press Ctrl+C to stop the server. Do not open the HTML file directly.

The demo starts with fictional sample offers. Use **Import JSON** to select an authorized offers file stored on your computer or **Demo data** to return to the sample.

## 2. Optional local data pipeline

Only use the scraper with your own authorized account and data, in accordance with applicable service terms. Do not scrape or share restricted offers without permission.

**Important:** the current implementation reads request configuration from `scraper/requests.example.py`, which is a tracked example file. To prevent accidentally committing session credentials, run the real-data pipeline in a separate private copy of the project without a `.git` directory (for example, an extracted source ZIP). Keep the public Git checkout's starter file unchanged. Do not put credentials or private outputs inside `docs/` or any published directory. Never paste session cookies into another website, chat, screenshot, recording, or issue.

Install the Python dependencies in your private project directory:

```powershell
python -m pip install -r .\scraper\requirements.txt
```

If you already have an authorized exported offers JSON file, the pipeline can process it without a session request. For example, to geocode existing location information:

```powershell
python -m scraper.wusa_scraper --offers-file scraper/offers.json --geocode --output scraper/offers.json
```

The input must be compatible with the pipeline's offers JSON structure.

For your own authorized account, sign in normally and use your browser's Developer Tools Network panel to inspect your own offers request. Configure only the required request fields in the private copy of `scraper/requests.example.py`. The scraper reads literal Python dictionaries named `cookies` and `headers`, rather than executing the request file. Keep the values local and private; do not share them or use an external converter.

To export offers without AI classification:

```powershell
python -m scraper.wusa_scraper --output scraper/offers.json
```

On the map, select **Import JSON** and choose that output file. Claim status is a snapshot of the exported data. Regenerate and reimport it if the underlying offers change.

If the session becomes invalid, sign in again and update your local request configuration. If credentials are exposed, invalidate or rotate them with the issuing service.

## 3. Optional classification and geocoding

Gemini can classify offer redemption methods and identify location information from permitted offer content. It may process linked pages or posters, so only submit content you are authorized to share with that service. The public demo does not use Gemini.

Create your own API key in [Google AI Studio](https://aistudio.google.com/apikey). In a private PowerShell terminal (do not record or share the screen), set the key for that session:

```powershell
$env:GEMINI_API_KEY = Read-Host "Paste your Gemini API key"
```

This input is visible in the terminal. Keep it private. Then run:

```powershell
python -m scraper.wusa_scraper --classify --output scraper/offers.json
```

Geocoding is enabled by default with `--classify`. The pipeline sends identified place search terms to Nominatim to match locations. Review the results; unmatched locations will not receive map markers.

If you do not want the classifier to follow linked sources, add `--no-follow-links`. To skip geocoding, add `--no-geocode`. Review the command options with:

```powershell
python -m scraper.wusa_scraper --help
```

When finished:

```powershell
Remove-Item Env:GEMINI_API_KEY
```

Close the terminal and import the locally exported JSON privately.

## 4. Optional monthly update on Windows

The repository includes PowerShell scripts for saving a Gemini key encrypted for the current Windows account and scheduling a local monthly update.

In your separate private copy, review the scripts before running them:

```powershell
.\scraper\setup-gemini-key.ps1
.\scraper\install-monthly-task.ps1
```

These are optional; the public demonstration does not require them. If a script is blocked by your execution policy, review your organization's policy rather than disabling protections. The scheduled update is intended to run at 9:00 a.m. on the first day of each month while the Windows user is signed in. Inspect `scraper/logs/` for failures. Session credentials may expire and require a refresh.

## 5. Public repository and deployment

Keep the GitHub repository and GitHub Pages demo free of real session information and restricted offers. The public website is deployed from `docs/` using GitHub Pages.

Before committing or sharing:

- Review all staged files with `git diff --cached --name-only` and `git diff --cached`.
- Never stage a file containing credentials, private offers, or private caches or logs.
- Keep `scraper/requests.example.py` as the credential-free starter file in the public checkout.
- Publish only the fictional demo data.

The public project is a student demonstration and is not affiliated with or endorsed by WUSA.

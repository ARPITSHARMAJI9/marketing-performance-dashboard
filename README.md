# PulseCRM Marketing Performance Dashboard

A lightweight HTML, CSS, and JavaScript dashboard for counsellor daily performance reporting and admin analytics. It runs immediately in demo mode and can use Google Sheets as its live database through the included Google Apps Script backend.

## Run The Dashboard

Open `index.html` directly in a browser, or serve the folder on a local/static host:

```powershell
python -m http.server 5500
```

Then visit `http://localhost:5500`.

Demo access:

- Counsellor: `ananya@pulsecrm.in`
- Admin ID: `admin`
- Admin password: `Market@2026`

## Included Features

- Email-only counsellor identification with name, team, and TL lookup
- PD, Google, and Meta source-wise daily input form
- Auto-calculated conversion, timestamped submissions, comments, and custom metric field
- Admin KPI cards, four team cards, counsellor rankings, expandable comments, and filters
- Team score, overall score, comparison bars, funnel, source comparisons, and weekly revenue trend
- Responsive dark/light corporate UI with no framework or chart dependency
- Demo data stored in browser `localStorage` until Google Sheets is connected

## Connect Google Sheets

1. Create a Google Sheet with a worksheet named `Master`.
2. Put these headers in row 1 of `Master`: `Email`, `Name`, `Team`, `TL`.
3. Add counsellor records below the header row.
4. Open **Extensions > Apps Script** in that Google Sheet.
5. Paste the contents of `google-apps-script/Code.gs` into the Apps Script editor.
6. In `setupAdminCredentials()`, change the default admin password, then run that function once.
7. Select **Deploy > New deployment > Web app**.
8. Set execution as yourself and choose the access setting appropriate to your organization.
9. Copy the deployed Web App URL.
10. Paste it into `CONFIG.GOOGLE_APPS_SCRIPT_URL` near the top of `app.js`:

```js
GOOGLE_APPS_SCRIPT_URL: "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec",
```

After the URL is set, the app automatically changes from demo mode to Google Sheets mode. A `Submissions` worksheet is created automatically on the first form submission, with rows for each lead source.

## Submission Columns

`Date`, `Time`, `Timestamp`, `Email`, `Counsellor`, `Team`, `TL`, `Source`, `Leads`, `Connectivity`, `Lead Intent`, `Positive`, `Won`, `Revenue`, `Follow-ups`, `Pending`, `Conversion %`, `Custom Metric`, `Comment`

## Score Formula

Each counsellor score uses aggregated totals for the selected period:

- Connectivity rate: `Connectivity / Leads`, weighted `40%`
- Positive rate: `Positive / Lead Intent`, weighted `20%`
- Won rate: `Won / Positive`, weighted `20%`
- Revenue achievement: `Revenue / (Won x INR 50,000)`, capped at `100`, weighted `20%`

Change `CONFIG.REVENUE_TARGET_PER_WON` in `app.js` to suit your counselling program fee or revenue target.

The team score is the average score of counsellors who have submitted within the selected filters. The overall score is the average of reporting team scores.

## Hosting

The frontend is static and suitable for free hosting on GitHub Pages, Netlify, or Vercel. Google Apps Script remains the no-cost backend and Google Sheets database.

## Production Notes

- Replace the demo admin password before going live.
- Live admin analytics calls require a temporary admin session token returned after successful login.
- For stronger authentication later, add OTP or Google Workspace sign-in rather than relying only on email entry.
- Because admin data is sensitive, restrict the Apps Script deployment to approved accounts whenever possible.

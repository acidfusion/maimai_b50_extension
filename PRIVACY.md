# Privacy policy for maimai B50 Generator

This independent browser extension creates a Best 50 image and an optional JSON export. It has no developer-operated backend, analytics or advertising.

## What happens when you use B50

On supported maimai DX NET pages, the extension adds a B50 button. Clicking it requests your profile and score pages on the same site using your existing browser session. The extension does not read your password or extract login cookies.

The extension uses your player name, rating, chart details, achievements, badges and DX scores to select charts and render the result locally. Some versions also record the region and generation time. The latest retrieved result is held in Chrome session storage until replaced or the browser session ends. Versions with a language selector keep the preference in local extension storage until you change it or remove the extension.

## External requests

The extension downloads song metadata and the selected jacket images from the arcade-songs CDN at `dp4p6x0xfi5o9.cloudfront.net`. The CDN receives standard network information such as your IP address and requested file paths. Image requests can reveal which songs appear in your selection. The extension does not send your player name, rating, numeric scores or login credentials to the CDN.

## Your controls

Close the browser completely to clear session results. Saved or copied images and JSON files may contain identifying player information. Saved files remain on your device until you delete them. Review files before sharing them. The developer does not sell your data or use it for advertising.

For privacy questions, contact the [project maintainer](https://github.com/acidfusion). Do not post account details or private scores in public issues.

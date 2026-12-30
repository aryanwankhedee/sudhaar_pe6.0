#!/bin/sh
# Puts the two demos and their pictures beside index.html, so the site has /, /v1 and /v2.
set -e
cd "$(dirname "$0")"
mkdir -p v1 v2 img
cp ../demos/v1-sudhaar/Sudhaar-v1.html v1/index.html
cp ../demos/v2-aaple-sarkar/Sudhaar-v2-in-Aaple-Sarkar.html v2/index.html
cp ../docs/screenshots/v1/01-home.jpg img/v1.jpg
cp ../docs/screenshots/v2/00-cover.jpg img/v2.jpg
cp ../docs/logo/sudhaar-logo.svg img/logo.svg
cp ../docs/logo/sudhaar-mark.svg img/mark.svg

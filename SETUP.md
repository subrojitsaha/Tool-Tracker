# Set up Day tasks

You need a Google account, this repo on GitHub, and Node.js on the laptop.

## 1. The Google Sheet

1. Make a new, empty Google Sheet. Keep it private. It never needs to be shared.
2. In it, open **Extensions > Apps Script**. Delete what is there, paste all of [`script/Code.gs`](script/Code.gs), and save.
3. Pick `setup` in the function list and press **Run**. Allow access when Google asks. Google warns that it hasn't verified the app; it is your own script.
4. Open **View > Execution log** and copy your code from the line that starts with "Ready".
5. Get a free key at [Google AI Studio](https://aistudio.google.com/apikey). In Apps Script open **Project Settings > Script properties**, and add a property called `GEMINI_KEY` with the key as its value. On the free plan Google may use what you send to improve its products, so keep confidential work out of the briefs.
6. Press **Deploy > New deployment**, choose **Web app**, set **Execute as** to **Me** and **Who has access** to **Anyone**, and deploy. Copy the URL that ends in `/exec`.

Your private link is that URL, then `?code=`, then your code:

    https://script.google.com/macros/s/…/exec?code=YOUR_CODE

Anyone who has this whole link can read and change your tasks. Never commit it or post it.

If you change `Code.gs` later, paste it again and use **Deploy > Manage deployments > Edit > New version**. The URL stays the same.

## 2. The web page

In the GitHub repo open **Settings > Pages**, choose **Deploy from a branch**, then `main` and the folder `/docs`. After about a minute the page is at `https://YOUR-USERNAME.github.io/REPO-NAME/`.

## 3. The iPhone

1. Open the page in **Safari**, then **Share > Add to Home Screen**.
2. Open it from the new icon and paste your private link there. The icon and Safari keep separate data, so paste it in the icon.
3. To dictate, tap the box and then the mic on the keyboard.

## 4. The Windows arrow

    cd desktop
    npm install
    npm start

Click the arrow and paste your private link once. **Ctrl + Shift + Space** opens and folds it from anywhere. To dictate, use **Windows + H** or any dictation app that types into a text box. The tray icon has Quit and Move back to the corner.

If the window doesn't appear and `npm start` says Electron failed to install, run `npx install-electron` and try again.

To get a normal app you can start without a terminal, run `npm run pack`. The app is in `desktop/dist`. Start it, then turn on **Start with Windows** from its tray icon.

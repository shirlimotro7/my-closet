# לוקלי (Lookli)

ארון בגדים דיגיטלי: מעלים תמונה שלך לבושה, כותבים מה לחלץ, ו-Gemini יוצר צילום קטלוג של הבגד על רקע לבן ומתייג אותו.

- סטייליסטית שמרכיבה לוקים מהארון, לוק יומי לפי מזג האוויר (Open-Meteo) וחיפוש פריטים חסרים בחנויות
- יומן לבוש וספירה של כמה פעמים כל פריט נלבש
- בדיקה של בגד מחנות מול הארון לפני שקונים
- לוחות השראה ולוקים, ושיתוף כתמונה

הכול רץ בדפדפן. הארון נשמר ב-IndexedDB של המכשיר, ומפתח ה-API של Gemini נשמר רק במכשיר ונשלח רק ל-Google.

## מבנה הקוד

- `index.html`: מבנה המסכים. `style.css`: העיצוב.
- `cloud.js`: התחברות עם Google וסנכרון לחשבון (Firebase).
- `js/`: האפליקציה עצמה, מחולקת לפי נושא ונטענת לפי הסדר:
  `01-core` (קבועים, עזרים, אחסון), `02-gemini` (קריאות ל-Gemini והנחיות), `03-closet` (הארון, הוספה, יומן לבוש), `04-shopping` (חיפוש בחנויות ורשימת קניות), `05-stylist` (סטייליסטית ולוק יומי), `06-boards` (לוחות), `07-tryon` (מדידה), `08-album` (אלבום הלוקים), `09-settings` (הגדרות, חשבון, שחזור), `10-main` (הפעלה).

## בדיקות

בדיקות מקצה לקצה בדפדפן אמיתי (Chromium), עם Gemini ו-Firebase מדומים ותמונות סינתטיות, כך שלא נשלח שום דבר לשירות אמיתי:

```
npm install
npx playwright install chromium
npm test
```

הבדיקות רצות אוטומטית ב-GitHub בכל דחיפה ל-main (`.github/workflows/test.yml`).

## Free pictures server (functions/)
New accounts (the first 100) get 20 free AI pictures. Requests from accounts without a personal key go to the Cloud Functions in `functions/`, which use the owner's Gemini key (Secret Manager, `GEMINI_KEY`) and keep counts in Firestore `credits/{uid}` (written only by the server; clients have no access by the existing rules). Limits are in `functions/lib.js`.

Deploy (Cloud Shell in the Firebase project):
```
git clone https://github.com/shirlimotro7/my-closet && cd my-closet
npx -y firebase-tools@latest login --no-localhost
npx -y firebase-tools@latest functions:secrets:set GEMINI_KEY --project my-closet-11165
npx -y firebase-tools@latest deploy --only functions --project my-closet-11165
```

### New-account e-mails
`tools/notify-apps-script.gs` is a Google Apps Script web app that e-mails the owner (number and time only, nothing about the person). Deploy it as a web app (execute as me, access: anyone), then:
```
npx -y firebase-tools@latest functions:secrets:set NOTIFY_URL --project my-closet-11165
```
and deploy the functions.

### Languages
Hebrew in Israel, English elsewhere: `js/i18n.js` decides from the browser's time zone (Asia/Jerusalem) and languages, or the visitor's choice (the language button, or `?lang=en` / `?lang=he`). In English it swaps every Hebrew text that reaches the page for its translation in `js/i18n-en.js` (keys are the Hebrew as shown, `{0}` stands for inserted values), and the AI is asked to answer in English. A new Hebrew text in the app needs a line in `js/i18n-en.js`; the "language" test fails while any Hebrew is left on the main screens in English.

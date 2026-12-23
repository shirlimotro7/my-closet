// Lookli: e-mail the owner when a new account signs in for the first time.
// Paste into a new project at script.google.com, then Deploy > New deployment > Web app,
// Execute as: Me, Who has access: Anyone. Put the web app URL in the NOTIFY_URL secret.
function doPost(e) {
  var d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) {}
  var n = Number(d.n) || 0;
  var subject = 'משתמשת חדשה בלוקלי 🎉' + (n ? ' (#' + n + ')' : '');
  var body = 'נרשמה משתמשת חדשה בלוקלי!\n\n' +
    (n ? 'מספר משתמשות עם מתנה: ' + n + ' מתוך 100\n' : '') +
    (d.gift ? 'היא קיבלה 20 תמונות במתנה.\n' : 'מכסת המתנות כבר נגמרה, היא לא קיבלה תמונות חינם.\n') +
    'זמן: ' + String(d.at || '').slice(0, 40) + '\n\n' +
    'כל המשתמשות: https://console.firebase.google.com/project/my-closet-11165/authentication/users';
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), subject, body);
  return ContentService.createTextOutput('ok');
}
